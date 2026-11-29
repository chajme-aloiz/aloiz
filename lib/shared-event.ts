// Jedna akce sdílená odkazem /akce/<kód>: načte aktuální podobu akce a úkoly k ní.
// Lidé bez účtu uvidí jen název, termín, místo, poznámku a úkoly k akci, jména dětí ne.
import { adminClient } from "@/lib/supabase-server";

export type SharedEvent = {
  id: string; title: string; date: string; time: string; place: string; note: string;
  /** Konec akce: poslední den (prázdné = stejný den) a čas konce */
  endDate: string; endTime: string;
  weekly: boolean; until: string; next: string; tasks: string[];
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
const plus = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

/** Nejbližší termín opakované akce od dneška (bez vynechaných dnů). */
function nextOccurrence(start: string, until: string, skip: string[], today: string) {
  let d = start;
  if (d < today) { const weeks = Math.ceil((Date.parse(today) - Date.parse(d)) / (7 * 864e5)); d = plus(d, weeks * 7); }
  for (let i = 0; i < 60; i++, d = plus(d, 7)) {
    if (until && d > until) return "";
    if (!skip.includes(d)) return d;
  }
  return "";
}

export async function loadSharedEvent(token: string): Promise<SharedEvent | null> {
  if (!/^[a-f0-9]{16,64}$/.test(token)) return null;
  const db = adminClient();
  const { data: share } = await db.from("item_shares").select("item_id,family_id").eq("token", token).maybeSingle();
  if (!share) return null;
  const { data: it } = await db.from("items").select("*").eq("id", share.item_id).maybeSingle();
  if (!it || (share.family_id && it.family_id && it.family_id !== share.family_id)) return null;
  const { data: kids } = await db.from("items").select("title,done,due_date").eq("parent_id", it.id).eq("family_id", it.family_id);
  const today = iso(new Date());
  const weekly = it.repeat_rule === "weekly" && !!it.due_date;
  return {
    id: it.id, title: it.title || "", date: it.due_date || "", time: it.due_time || "", place: it.place || "", note: it.note || "",
    endDate: it.type === "udalost" ? it.end_date || "" : "", endTime: it.type === "udalost" ? it.end_time || "" : "",
    weekly, until: it.repeat_until || "", next: weekly ? nextOccurrence(it.due_date, it.repeat_until || "", it.skip_dates || [], today) : it.due_date || "",
    tasks: (kids || []).filter((k) => !k.done).map((k) => k.title).filter(Boolean),
  };
}
