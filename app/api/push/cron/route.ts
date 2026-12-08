// GET /api/push/cron: volá ho každých 5 minut plánovač v Supabase (pg_cron).
// Pošle ranní a večerní souhrn a připomínky položek, každé jen jednou.
import { after } from "next/server";
import { adminClient } from "@/lib/supabase-server";
import { syncDue } from "@/lib/school-sync";
import { cleanupSources } from "@/lib/source-cleanup";
import { cleanupTrials } from "@/lib/trial";
import { accessOf, familiesOf, kidsAsSeenBy, seesMember, sharedKidsOf } from "@/lib/family";
import { normLang } from "@/lib/i18n-server";
import { pushConfigured, sendToUser } from "@/lib/push";
import { addDays, dueNotes, localNow, type Item, type Kid, type Settings } from "@/lib/notify";
import { holidaySkips, memberDistrict } from "@/lib/holidays.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || new URL(req.url).searchParams.get("key");
  if (!secret || given !== secret) return new Response("forbidden", { status: 403 });
  const db = adminClient();
  // Školní systémy (Bakaláři): stáhnout propojení, na která přišla řada. Běží až po odpovědi plánovači.
  after(() => syncDue(db).then(() => undefined, (e) => console.error("school sync failed", e)));
  // Jednou denně (ve 3:00) smazat zdroje, které už nejsou potřeba (šetří místo na fotky)
  const clock = localNow(new Date(), "Europe/Prague").time;
  if (clock >= "03:00" && clock < "03:05")
    after(() => cleanupSources(db).then((r) => console.log("sources cleanup", r), (e) => console.error("sources cleanup failed", e)));
  // Neregistrované účty na zkoušku starší než TRIAL_DAYS: smazat i s daty (pár v každém běhu)
  after(() => cleanupTrials(db).then((r) => { if (r.deleted) console.log("trial cleanup", r); }, (e) => console.error("trial cleanup failed", e)));
  if (!pushConfigured()) return Response.json({ ok: false, error: "not_configured" });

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
  const itemOf = (i: I, key: string) => owner(i) === key || (!!i.child_id && !!shared.get(key)?.includes(i.child_id));
  const now = new Date();
  let sent = 0;
  for (const p of profiles || []) {
    const s = p as Settings & { id: string };
    const key = keyOf(p.id);
    // Chůva nebo babička s přístupem jen k vybraným dětem dostává jen jejich věci
    const acc = access.get(p.id);
    const mine = kids.filter((k) => kidOf(k, key));
    const base = String((p as { district?: string }).district || "");
    const own = new Map(mine.map((k) => [k.id, String((k as { district?: string }).district || "")]));
    const userItems = withHolidays(items.filter((i) => itemOf(i, key) && seesMember(acc, i.child_id)),
      (id) => memberDistrict(base, id ? own.get(id) || "" : ""), localNow(now, "Europe/Prague").date);
    let notes = dueNotes(now, s, userItems, mine);
    if (!notes.length) continue;
    // Až když je co poslat, zjistíme, jak členy rodiny vidí tento rodič („Já“, vlastní pojmenování)
    notes = dueNotes(now, s, userItems, await kidsAsSeenBy(db, p.id, mine, normLang((p as { lang?: string }).lang)));
    // Zapsat do deníku; vrátí jen ty, které tam ještě nebyly
    const { data: fresh } = await db.from("notify_log")
      .upsert(notes.map((n) => ({ user_id: p.id, key: n.key })), { onConflict: "user_id,key", ignoreDuplicates: true })
      .select("key");
    const freshKeys = new Set((fresh || []).map((r) => r.key));
    for (const n of notes) {
      if (!freshKeys.has(n.key) || !n.body) continue; // prázdný souhrn se neposílá
      sent += await sendToUser(db, p.id, { title: n.title, body: n.body, tag: n.tag, url: n.url }, byUser.get(p.id));
    }
  }
  // Úklid deníku staršího dvou týdnů
  const old = addDays(localNow(now, "UTC").date, -14);
  await db.from("notify_log").delete().lt("sent_at", old);
  return Response.json({ ok: true, users: ids.length, sent });
}

// Rozvrh o prázdninách a svátcích odpadá: ty dny přidá k vynechaným termínům (podle okresu školy dítěte, jinak rodiče)
function withHolidays<T extends Item & { parent_id?: string | null }>(list: T[], district: (childId: string | null) => string, today: string): T[] {
  const title = new Map(list.map((i) => [i.id, i.title]));
  return list.map((i) => {
    const off = holidaySkips({ date: i.due_date, repeat: i.repeat_rule, until: i.repeat_until, title: i.title },
      i.parent_id ? title.get(i.parent_id) || "" : "", district(i.child_id), addDays(today, -2), addDays(today, 9));
    return off.length ? { ...i, skip_dates: [...(i.skip_dates || []), ...off] } : i;
  });
}
