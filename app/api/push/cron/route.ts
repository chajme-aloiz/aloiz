// GET /api/push/cron: volá ho každých 5 minut plánovač v Supabase (pg_cron).
// S ?jen=upozorneni i v minutách mezi tím, když je co poslat (supabase/upozorneni-na-minutu.sql): jen upozornění, bez údržby.
// Pošle ranní a večerní souhrn a připomínky položek, každé jen jednou.
import { safeTz } from "@/lib/tz.js";
import { after } from "next/server";
import { adminClient } from "@/lib/supabase-server";
import { syncDue } from "@/lib/school-sync";
import { cleanupSources } from "@/lib/source-cleanup";
import { dailyHealthCheck } from "@/lib/link-health";
import { cleanupTrials } from "@/lib/trial";
import { refreshSubscriptions } from "@/lib/play";
import { rollAdvances } from "@/lib/subs-server";
import { remindDocs } from "@/lib/hlidac-server";
import { digestLines } from "@/lib/timetable-server";
import { pocketLines } from "@/lib/pocket-server";
import { habitsDue, habitsNow, habitsPaid, type Habit } from "@/lib/habits-server";
import { syncDueCarRegistry } from "@/lib/car-registry";
import { localTask, remindCars } from "@/lib/cars";
import { accessOf, familiesOf, kidsAsSeenBy, privateToOtherUser, seesItem, seesMember, sharedKidsOf } from "@/lib/family";
import { allRows, rowsIn } from "@/lib/rows";
import { normLang } from "@/lib/i18n-server";
import { remindLimits, remindStatements } from "@/lib/expenses-server";
import { pushConfigured, pushRetry, sendToUserDetailed } from "@/lib/push";
import { addDays, dueNotes, LOCALE, localNow, snoozedNote, SNOOZE, parseSnooze, type Item, type Kid, type Note, type Settings } from "@/lib/notify";
import { dictText } from "@/lib/i18n-dict";
import { doneTicket } from "@/lib/push-act";
import { modsOffOf } from "@/lib/modules-off";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** Kolik minut po svém čase se upozornění ještě pošle, když ho výpadek zdržel. */
const WINDOW = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || new URL(req.url).searchParams.get("key");
  if (!secret || given !== secret) return new Response("forbidden", { status: 403 });
  const db = adminClient();
  const quick = new URL(req.url).searchParams.get("jen") === "upozorneni";
  const clock = localNow(new Date(), "Europe/Prague").time;
  if (!quick) maintenance(db, clock);
  if (!pushConfigured()) return Response.json({ ok: false, error: "not_configured" });

  // Výdaje: překročený měsíční limit připomenout v podvečer, nejvýš jednou za měsíc a kategorii
  if (!quick && clock >= "18:00" && clock < "18:05") after(() => remindLimits(db, localNow(new Date(), "Europe/Prague").date).then((n) => { if (n) console.log("expense limits", n); }, (e) => console.error("expense limits failed", e)));

  const subs = await allRows<{ endpoint: string; p256dh: string; auth: string; user_id: string }>((a, b) => db.from("push_subs").select("endpoint,p256dh,auth,user_id").order("endpoint").range(a, b));
  const byUser = new Map<string, { endpoint: string; p256dh: string; auth: string }[]>();
  for (const s of subs) { if (!byUser.has(s.user_id)) byUser.set(s.user_id, []); byUser.get(s.user_id)!.push(s); }
  const ids = [...byUser.keys()];
  if (!ids.length) return Response.json({ ok: true, users: 0, sent: 0 });

  // Každý rodič dostává souhrn a připomínky z celé své rodiny
  const [fams, access] = await Promise.all([familiesOf(db, ids), accessOf(db, ids)]);
  const keyOf = (id: string) => fams.get(id) || id;
  const famIds = [...new Set(ids.filter((id) => fams.has(id)).map((id) => fams.get(id)!))];
  const soloIds = ids.filter((id) => !fams.has(id));
  // Střídavá péče: společné děti s jinou domácností a jejich položky patří i k této rodině
  const shared = await sharedKidsOf(db, famIds);
  const sharedIds = [...new Set([...shared.values()].flat())];
  type K = Kid & { user_id: string; family_id?: string };
  type I = Item & { user_id: string; family_id?: string };
  // Po stránkách a po částech: jeden dotaz vydá nejvýš 1000 řádků, od pár desítek rodin by se upozornění ztrácela
  const load = <T,>(table: string, col: string, list: string[]) => rowsIn<T>(list, (part, a, b) => db.from(table).select("*").in(col, part).order("id").range(a, b));
  const [profiles, kidsF, itemsF, kidsU, itemsU, kidsS, itemsS] = await Promise.all([
    load<Settings & { id: string }>("profiles", "id", ids),
    load<K>("children", "family_id", famIds), load<I>("items", "family_id", famIds),
    load<K>("children", "user_id", soloIds), load<I>("items", "user_id", soloIds),
    load<K>("children", "id", sharedIds), load<I>("items", "child_id", sharedIds),
  ]);
  // Návyky (bez supabase/navyky.sql tabulka není): připomínají se tomu, kdo je založil
  const habits = await load<Habit>("habits", "user_id", ids).catch(() => [] as Habit[]);
  const uniq = <T extends { id: string }>(l: T[]) => [...new Map(l.map((x) => [x.id, x])).values()];
  const kids = uniq([...kidsF, ...kidsU, ...kidsS]);
  const items = uniq([...itemsF, ...itemsU, ...itemsS]);
  const owner = (r: { user_id: string; family_id?: string }) => (r.family_id && famIds.includes(r.family_id) ? r.family_id : r.user_id);
  const kidOf = (k: K, key: string) => owner(k) === key || !!shared.get(key)?.includes(k.id);
  const itemOf = (i: I, key: string) => owner(i) === key || [i.child_id, ...(i.also_ids || [])].some((id) => !!id && !!shared.get(key)?.includes(id));
  const now = new Date();
  // Odložená upozornění, na která přišel čas. Smazáním si je tento běh zabere, další už je nepošle.
  const { data: woken, error: wokenErr } = await db.from("notify_log").delete()
    .like("key", SNOOZE + "%").lte("sent_at", now.toISOString()).select("user_id,key,sent_at");
  if (wokenErr) console.error("snoozed failed", wokenErr.message);
  let sent = 0;
  // Odložené, které se kvůli výpadku neposlalo, se vrátí a zkusí se v dalším běhu (nejdéle hodinu)
  const putBack = async (rows: { user_id: string; key: string; sent_at: string }[]) => {
    const again = rows.filter((w) => now.getTime() - Date.parse(w.sent_at) < WINDOW * 60000);
    if (again.length) { const { error } = await db.from("notify_log").upsert(again, { onConflict: "user_id,key", ignoreDuplicates: true }); if (error) console.error("snoozed retry failed", error.message); }
  };
  const run = async (p: (typeof profiles)[number]) => {
    const s = p;
    const key = keyOf(p.id);
    // Chůva nebo babička s přístupem jen k vybraným dětem dostává jen jejich věci
    const acc = access.get(p.id);
    const mine = kids.filter((k) => kidOf(k, key));
    const userItems = items.filter((i) => itemOf(i, key) && !privateToOtherUser(i, p.id) && seesItem(acc, i)).map((i) => localTask(i, normLang((p as { lang?: string }).lang)));
    let notes = dueNotes(now, s, userItems, mine, WINDOW, p.id);
    const mineWoken = (woken || []).filter((w) => w.user_id === p.id);
    const local = localNow(now, safeTz(s.tz));
    const myHabits = acc?.full === false ? [] : habits.filter((h) => h.user_id === p.id && owner({ user_id: h.user_id, family_id: h.family_id || undefined }) === key);
    const dueHabits = habitsDue(myHabits, local, WINDOW);
    if (!notes.length && !mineWoken.length && !dueHabits.length) return;
    // Až když je co poslat, zjistíme, jak členy rodiny vidí tento rodič („Já“, vlastní pojmenování)
    const lang = normLang((p as { lang?: string }).lang);
    const seen = await kidsAsSeenBy(db, p.id, mine, lang);
    // Tlačítka Hotovo (jen úkol a jen kdo smí měnit záznamy) a Odložit
    const push = (n: Note) => sendToUserDetailed(db, p.id, { title: n.title, body: n.body, tag: n.tag, url: n.url,
      ...(n.act ? { act: { snooze: dictText(lang, "snz.btn"),
        ...(n.act.task && acc?.full !== false ? { done: dictText(lang, "done"), token: doneTicket(p.id, n.act.item, n.act.occ, undefined, n.act.kind), fail: dictText(lang, "snz.actFail") } : {}) } } : {}),
    }, byUser.get(p.id));
    // Souhrn je právě na řadě (ráno, večer): přidat rozvrh dětí
    const digest = notes.some((n) => /^(morning|evening):/.test(n.key)), wokenHabits = mineWoken.map((w) => w.key).filter((k) => parseSnooze(k)?.kind === "h"), eve = notes.some((n) => n.key.startsWith("evening:"));
    const askHabits = myHabits.length > 0 && (eve || dueHabits.length > 0 || wokenHabits.length > 0);
    const off = digest || askHabits ? await modsOffOf(db, p.id) : [];
    const hb = askHabits && !off.includes("habits") && await habitsPaid(db, { id: p.id, email: (p as { email?: string }).email })
      ? await habitsNow(db, { habits: myHabits, due: dueHabits, woken: wokenHabits, evening: eve, kids: seen, items: userItems, today: local.date, lang, district: (p as { district?: string }).district || "" })
        .catch((e) => { console.error("habits failed", e instanceof Error ? e.message : e); return null; }) : null;
    for (const w of mineWoken) {
      const n = (hb?.snoozed || []).find((x) => x.key === w.key) || snoozedNote(w.key, now, s, userItems, seen);
      if (n) { const r = await push(n); sent += r.ok; if (pushRetry(r)) await putBack([w]); }
      waiting.delete(w);
    }
    const school = digest && !off.includes("tt")
      ? { head: dictText(lang, "tt.title").toLocaleUpperCase(lang), ...await digestLines(db, seen.filter((k) => seesMember(acc, k.id)), userItems, lang, (p as { district?: string }).district || "") } : undefined;
    // Kapesné vidí jen dospělí s plným přístupem, stejně jako v aplikaci
    const pocket = !off.includes("pocket") && notes.some((n) => n.key.startsWith("morning:")) && acc?.full !== false && fams.has(p.id)
      ? await pocketLines(db, fams.get(p.id)!, seen, localNow(now, safeTz(s.tz)).date, dictText(lang, "pm.title").toLocaleUpperCase(lang), LOCALE[lang]) : undefined;
    notes = [...dueNotes(now, s, userItems, seen, WINDOW, p.id, school, pocket, hb?.evening), ...(hb?.notes || [])];
    if (!notes.length) return;
    // Zapsat do deníku, aby je souběžný běh neposlal taky; vrátí jen ty, které tam ještě nebyly
    const { data: fresh } = await db.from("notify_log")
      .upsert(notes.map((n) => ({ user_id: p.id, key: n.key })), { onConflict: "user_id,key", ignoreDuplicates: true })
      .select("key");
    const freshKeys = new Set((fresh || []).map((r) => r.key));
    for (const n of notes) {
      if (!freshKeys.has(n.key) || !n.body) continue; // prázdný souhrn se neposílá
      const r = await push(n);
      sent += r.ok;
      // Neodešlo kvůli výpadku: zápis zrušit, další běh to zkusí znovu
      if (pushRetry(r)) { const { error } = await db.from("notify_log").delete().eq("user_id", p.id).eq("key", n.key); if (error) console.error("notify retry failed", error.message); }
    }
  };
  // Chyba u jednoho člověka nesmí umlčet ostatní
  const waiting = new Set(woken || []);
  for (const p of profiles) await run(p).catch((e) => console.error("notify failed", e instanceof Error ? e.message : e));
  if (waiting.size) await putBack([...waiting].filter((w) => profiles.some((p) => p.id === w.user_id)));
  // Úklid deníku staršího dvou týdnů
  const old = addDays(localNow(now, "UTC").date, -14);
  await db.from("notify_log").delete().lt("sent_at", old);
  return Response.json({ ok: true, users: ids.length, sent });
}

/** Pravidelná údržba po odpovědi plánovači: školy, auta, úklid. Jen při pětiminutovém běhu. */
function maintenance(db: ReturnType<typeof adminClient>, clock: string) {
  after(() => syncDueCarRegistry(db).then(
    (r) => { if (r.checked || r.failed) console.log("car registry sync", r); },
    (e) => console.error("car registry sync failed", e instanceof Error ? e.message : e),
  ));
  // Školní systémy (Bakaláři): stáhnout propojení, na která přišla řada. Běží až po odpovědi plánovači.
  after(() => syncDue(db).then(() => undefined, (e) => console.error("school sync failed", e)));
  // Jednou denně (ve 3:00) smazat zdroje, které už nejsou potřeba (šetří místo na fotky)
  if (clock >= "03:00" && clock < "03:05") {
    after(() => cleanupSources(db).then((r) => console.log("sources cleanup", r), (e) => console.error("sources cleanup failed", e)));
    // Zálohy: po zaplacené připomenout další
    after(() => rollAdvances(db, localNow(new Date(), "Europe/Prague").date).then((r) => { if (r.made) console.log("advances", r); }, (e) => console.error("advances failed", e instanceof Error ? e.message : e)));
    // Hlídač termínů: dokladu se blíží konec platnosti → úkol
    after(() => remindDocs(db, localNow(new Date(), "Europe/Prague").date).then((r) => { if (r.made) console.log("docs", r); }, (e) => console.error("docs failed", e instanceof Error ? e.message : e)));
    // Auto: STK, ručení, známka, olej, přezutí a tachometr → úkoly, i když aplikaci nikdo neotevřel
    after(() => remindCars(db, localNow(new Date(), "Europe/Prague").date).then((r) => { if (r.made || r.changed) console.log("cars", r); }, (e) => console.error("car tasks failed", e instanceof Error ? e.message : e)));
    // Výdaje: začátkem měsíce úkol nahrát výpis z účtu
    after(() => remindStatements(db, localNow(new Date(), "Europe/Prague").date).then((r) => { if (r.made) console.log("statement tasks", r); }, (e) => console.error("statement tasks failed", e instanceof Error ? e.message : e)));
    // Semafor připojení: když některý školní systém nebo jídelna celý den nefunguje, e-mail správci
    after(() => dailyHealthCheck(db).then((r) => { if (r.red) console.log("link health", r); }, (e) => console.error("link health failed", e)));
    // Předplatná z Google Play: obnovení, zrušení, vrácení peněz (stav u Googlu)
    after(() => refreshSubscriptions(db).then((r) => console.log("play refresh", r), (e) => console.error("play refresh failed", e)));
    // Hlasování o termínu: po 90 dnech smazat i se jmény hostů, jak slibuje stránka hlasování. Bez SQL hlasovani.sql tabulka chybí.
    after(async () => {
      const { error } = await db.from("polls").delete().lt("created_at", new Date(Date.now() - 90 * 86400_000).toISOString());
      if (error && !/PGRST205|42P01/.test(error.code || "")) console.error("polls cleanup failed", error.message);
    });
    // Nákupy zrušených účtů (user_id null) nejdéle 3 roky, jak slibuje Ochrana soukromí (uživatel 16. 12.)
    after(async () => {
      const limit = new Date(Date.now() - 3 * 365.25 * 86400_000).toISOString();
      const { error } = await db.from("purchases").delete().is("user_id", null).lt("updated_at", limit);
      if (error) console.error("purchases cleanup failed", error.message);
    });
  }
  // Neregistrované účty na zkoušku: nejpozději do 24 hodin od založení smazat i s daty a soubory (pár v každém běhu)
  after(() => cleanupTrials(db).then((r) => { if (r.deleted) console.log("trial cleanup", r); }, (e) => console.error("trial cleanup failed", e)));
}
