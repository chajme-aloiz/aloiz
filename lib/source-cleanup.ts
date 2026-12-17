// Úklid zdrojů (fotky, PDF, texty zpráv): šetří místo v úložišti Supabase.
// Zdroj se smaže den po tom, co skončily všechny akce a úkoly, které z něj vznikly:
//   - akce: poslední den (konec, u opakované „do kdy“) už je pryč
//   - úkol: navíc musí být hotový (nezaplacená platba nebo nepodepsaný papír si zdroj nechá)
//   - záznam bez data nebo opakovaný bez konce si zdroj nechá navždy
//   - zdroj, ze kterého nic nezůstalo (nic nenašel, vše smazané), se smaže po 30 dnech
// Zdroje, které čekají na schválení (karta ze školního systému), zůstávají.
// Spouští se jednou denně z /api/push/cron.
import type { SupabaseClient } from "@supabase/supabase-js";
import { localNow } from "@/lib/notify";

type Row = { source_id: string; type: string; due_date: string; end_date: string; repeat_rule: string; repeat_until: string; done: boolean };

const MIN_AGE_DAYS = 2;   // čerstvě uložené zdroje nechat být
const ORPHAN_DAYS = 30;   // zdroj bez záznamů (stejně dlouho jako Koš)
const PAGE = 500;
const MAX_PAGES = 20;

/** Ještě je zdroj potřeba kvůli tomuto záznamu? */
export function stillNeeded(i: Omit<Row, "source_id">, today: string) {
  if (!i.due_date) return true;
  if (i.repeat_rule && !i.repeat_until) return true;
  const last = i.repeat_rule ? i.repeat_until : i.end_date || i.due_date;
  if (last >= today) return true;               // „den po“: dnešek ještě patří akci
  if (i.type !== "udalost" && !i.done && !i.repeat_rule) return true; // nesplněný úkol
  return false;
}

const chunks = <T,>(l: T[], n: number) => Array.from({ length: Math.ceil(l.length / n) }, (_, k) => l.slice(k * n, k * n + n));

export async function cleanupSources(db: SupabaseClient, now = new Date()) {
  const today = localNow(now, "Europe/Prague").date;
  const minAge = new Date(now.getTime() - MIN_AGE_DAYS * 86400000).toISOString();
  const orphanAge = new Date(now.getTime() - ORPHAN_DAYS * 86400000).toISOString();
  let after = "1970-01-01T00:00:00Z", removed = 0, files = 0;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data: srcs, error } = await db.from("sources").select("id,files,created_at")
      .lt("created_at", minAge).gt("created_at", after).order("created_at").limit(PAGE);
    if (error) { console.error("cleanup sources", error.message); break; }
    if (!srcs?.length) break;
    after = srcs[srcs.length - 1].created_at;
    const ids = srcs.map((s) => s.id as string);
    const items: Row[] = [];
    const waiting = new Set<string>();
    for (const part of chunks(ids, 100)) {
      const [it, inbox, rc, sb, car] = await Promise.all([
        db.from("items").select("source_id,type,due_date,end_date,repeat_rule,repeat_until,done").in("source_id", part),
        db.from("inbox").select("source_id").in("source_id", part),
        // Účtenka (supabase/uctenky.sql) drží svůj zdroj, dokud ji rodič nesmaže; bez tabulky se nic nemění
        db.from("receipts").select("source_id").in("source_id", part),
        // Předplatné (supabase/predplatne-sluzby.sql) drží poslední fakturu stejně
        db.from("subs").select("source_id").in("source_id", part),
        // Doklad v servisní knize auta (supabase/auto.sql) taky
        db.from("car_log").select("source_id").in("source_id", part),
      ]);
      if (it.error || inbox.error) { console.error("cleanup items", it.error?.message || inbox.error?.message); return { removed, files }; }
      items.push(...((it.data || []) as Row[]));
      for (const r of inbox.data || []) if (r.source_id) waiting.add(r.source_id);
      for (const r of rc.error ? [] : rc.data || []) if (r.source_id) waiting.add(r.source_id);
      for (const r of sb.error ? [] : sb.data || []) if (r.source_id) waiting.add(r.source_id);
      for (const r of car.error ? [] : car.data || []) if (r.source_id) waiting.add(r.source_id);
    }
    const bySource = new Map<string, Row[]>();
    for (const i of items) { if (!bySource.has(i.source_id)) bySource.set(i.source_id, []); bySource.get(i.source_id)!.push(i); }
    const gone = srcs.filter((s) => {
      if (waiting.has(s.id)) return false;
      const list = bySource.get(s.id);
      if (!list?.length) return s.created_at < orphanAge;
      return !list.some((i) => stillNeeded(i, today));
    });
    if (!gone.length) continue;
    const paths = gone.flatMap((s) => ((s.files || []) as { path?: string }[]).map((f) => f.path).filter((p): p is string => !!p));
    for (const part of chunks(paths, 100)) {
      const r = await db.storage.from("sources").remove(part);
      if (r.error) { console.error("cleanup files", r.error.message); return { removed, files }; }
      files += part.length;
    }
    for (const part of chunks(gone.map((s) => s.id as string), 100)) {
      const r = await db.from("sources").delete().in("id", part);
      if (r.error) { console.error("cleanup delete", r.error.message); return { removed, files }; }
      removed += part.length;
    }
  }
  return { removed, files };
}
