// GET /api/push/cron: volá ho každých 5 minut plánovač v Supabase (pg_cron).
// S ?jen=upozorneni i v minutách mezi tím, když je co poslat (supabase/upozorneni-na-minutu.sql): jen upozornění, bez údržby.
// Pošle ranní a večerní souhrn a připomínky položek, každé jen jednou.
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
import { syncDueCarRegistry } from "@/lib/car-registry";
import { accessOf, familiesOf, kidsAsSeenBy, privateToOtherUser, seesMember, sharedKidsOf } from "@/lib/family";
import { normLang } from "@/lib/i18n-server";
import { remindLimits, remindStatements } from "@/lib/expenses-server";
import { pushConfigured, sendToUser } from "@/lib/push";
import { addDays, dueNotes, LOCALE, localNow, snoozedNote, SNOOZE, type Item, type Kid, type Note, type Settings } from "@/lib/notify";
import { dictText } from "@/lib/i18n-dict";
import { doneTicket } from "@/lib/push-act";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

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

  const { data: subs, error } = await db.from("push_subs").select("endpoint,p256dh,auth,user_id");
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  const byUser = new Map<string, { endpoint: string; p256dh: string; auth: string }[]>();
  for (const s of subs || []) { if (!byUser.has(s.user_id)) byUser.set(s.user_id, []); byUser.get(s.user_id)!.push(s); }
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
  const [{ data: profiles }, kidsF, itemsF, kidsU, itemsU, kidsS, itemsS] = await Promise.all([
    db.from("profiles").select("*").in("id", ids),
    famIds.length ? db.from("children").select("*").in("family_id", famIds) : Promise.resolve({ data: [] }),
    famIds.length ? db.from("items").select("*").in("family_id", famIds) : Promise.resolve({ data: [] }),
    soloIds.length ? db.from("children").select("*").in("user_id", soloIds) : Promise.resolve({ data: [] }),
    soloIds.length ? db.from("items").select("*").in("user_id", soloIds) : Promise.resolve({ data: [] }),
    sharedIds.length ? db.from("children").select("*").in("id", sharedIds) : Promise.resolve({ data: [] }),
    sharedIds.length ? db.from("items").select("*").in("child_id", sharedIds) : Promise.resolve({ data: [] }),
  ]);
  const uniq = <T extends { id: string }>(l: T[]) => [...new Map(l.map((x) => [x.id, x])).values()];
  const kids = uniq([...((kidsF.data || []) as K[]), ...((kidsU.data || []) as K[]), ...((kidsS.data || []) as K[])]);
  const items = uniq([...((itemsF.data || []) as I[]), ...((itemsU.data || []) as I[]), ...((itemsS.data || []) as I[])]);
  const owner = (r: { user_id: string; family_id?: string }) => (r.family_id && famIds.includes(r.family_id) ? r.family_id : r.user_id);
  const kidOf = (k: K, key: string) => owner(k) === key || !!shared.get(key)?.includes(k.id);
  const itemOf = (i: I, key: string) => owner(i) === key || [i.child_id, ...(i.also_ids || [])].some((id) => !!id && !!shared.get(key)?.includes(id));
  const now = new Date();
  // Odložená upozornění, na která přišel čas. Smazáním si je tento běh zabere, další už je nepošle.
  const { data: woken, error: wokenErr } = await db.from("notify_log").delete()
    .like("key", SNOOZE + "%").lte("sent_at", now.toISOString()).select("user_id,key");
  if (wokenErr) console.error("snoozed failed", wokenErr.message);
  let sent = 0;
  for (const p of profiles || []) {
    const s = p as Settings & { id: string };
    const key = keyOf(p.id);
    // Chůva nebo babička s přístupem jen k vybraným dětem dostává jen jejich věci
    const acc = access.get(p.id);
    const mine = kids.filter((k) => kidOf(k, key));
    const userItems = items.filter((i) => itemOf(i, key) && !privateToOtherUser(i, p.id) && seesMember(acc, i.child_id, i.also_ids));
    let notes = dueNotes(now, s, userItems, mine, 20, p.id);
    const mineWoken = (woken || []).filter((w) => w.user_id === p.id);
    if (!notes.length && !mineWoken.length) continue;
    // Až když je co poslat, zjistíme, jak členy rodiny vidí tento rodič („Já“, vlastní pojmenování)
    const lang = normLang((p as { lang?: string }).lang);
    const seen = await kidsAsSeenBy(db, p.id, mine, lang);
    // Tlačítka Hotovo (jen úkol a jen kdo smí měnit záznamy) a Odložit
    const push = (n: Note) => sendToUser(db, p.id, { title: n.title, body: n.body, tag: n.tag, url: n.url,
      ...(n.act ? { act: { snooze: dictText(lang, "snz.btn"),
        ...(n.act.task && acc?.full !== false ? { done: dictText(lang, "done"), token: doneTicket(p.id, n.act.item, n.act.occ), fail: dictText(lang, "snz.actFail") } : {}) } } : {}),
    }, byUser.get(p.id));
    for (const w of mineWoken) {
      const n = snoozedNote(w.key, now, s, userItems, seen);
      if (n) sent += await push(n);
    }
    // Souhrn je právě na řadě (ráno, večer): přidat rozvrh dětí
    const school = notes.some((n) => /^(morning|evening):/.test(n.key))
      ? { head: dictText(lang, "tt.title").toLocaleUpperCase(lang), ...await digestLines(db, seen.filter((k) => seesMember(acc, k.id)), userItems, lang, (p as { district?: string }).district || "") } : undefined;
    // Kapesné vidí jen dospělí s plným přístupem, stejně jako v aplikaci
    const pocket = notes.some((n) => n.key.startsWith("morning:")) && acc?.full !== false && fams.has(p.id)
      ? await pocketLines(db, fams.get(p.id)!, seen, localNow(now, s.tz || "Europe/Prague").date, dictText(lang, "pm.title").toLocaleUpperCase(lang), LOCALE[lang]) : undefined;
    notes = dueNotes(now, s, userItems, seen, 20, p.id, school, pocket);
    if (!notes.length) continue;
    // Zapsat do deníku; vrátí jen ty, které tam ještě nebyly
    const { data: fresh } = await db.from("notify_log")
      .upsert(notes.map((n) => ({ user_id: p.id, key: n.key })), { onConflict: "user_id,key", ignoreDuplicates: true })
      .select("key");
    const freshKeys = new Set((fresh || []).map((r) => r.key));
    for (const n of notes) {
      if (!freshKeys.has(n.key) || !n.body) continue; // prázdný souhrn se neposílá
      sent += await push(n);
    }
  }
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
    // Výdaje: začátkem měsíce úkol nahrát výpis z účtu
    after(() => remindStatements(db, localNow(new Date(), "Europe/Prague").date).then((r) => { if (r.made) console.log("statement tasks", r); }, (e) => console.error("statement tasks failed", e instanceof Error ? e.message : e)));
    // Semafor připojení: když některý školní systém nebo jídelna celý den nefunguje, e-mail správci
    after(() => dailyHealthCheck(db).then((r) => { if (r.red) console.log("link health", r); }, (e) => console.error("link health failed", e)));
    // Předplatná z Google Play: obnovení, zrušení, vrácení peněz (stav u Googlu)
    after(() => refreshSubscriptions(db).then((r) => console.log("play refresh", r), (e) => console.error("play refresh failed", e)));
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
