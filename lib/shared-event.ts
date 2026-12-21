// Jedna akce sdílená odkazem /akce/<kód>: načte aktuální podobu akce a úkoly k ní.
// Lidé bez účtu uvidí jen název, termín, místo, poznámku a úkoly k akci, jména dětí ne.
import { adminClient } from "@/lib/supabase-server";
import { isRepeat, nextOccurrence, rrule } from "@/lib/repeat.js";

export type SharedEvent = {
  id: string; title: string; date: string; time: string; place: string; note: string;
  /** Konec akce: poslední den (prázdné = stejný den) a čas konce */
  endDate: string; endTime: string;
  weekly: boolean; rule: string; rrule: string; until: string; next: string; tasks: string[];
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Nejbližší termín opakované akce od dneška (bez vynechaných dnů). */

export async function loadSharedEvent(token: string): Promise<SharedEvent | null> {
  if (!/^[a-f0-9]{16,64}$/.test(token)) return null;
  const db = adminClient();
  const { data: share } = await db.from("item_shares").select("item_id,family_id").eq("token", token).maybeSingle();
  if (!share) return null;
  const { data: it } = await db.from("items").select("*").eq("id", share.item_id).maybeSingle();
  if (!it || it.is_private || (share.family_id && it.family_id && it.family_id !== share.family_id)) return null;
  const { data: kids } = await db.from("items").select("*").eq("parent_id", it.id).eq("family_id", it.family_id);
  const today = iso(new Date());
  const weekly = isRepeat(it.repeat_rule) && !!it.due_date;
  return {
    id: it.id, title: it.title || "", date: it.due_date || "", time: it.due_time || "", place: it.place || "", note: it.note || "",
    endDate: it.type === "udalost" ? it.end_date || "" : "", endTime: it.type === "udalost" ? it.end_time || "" : "",
    weekly, rule: weekly ? it.repeat_rule : "", rrule: weekly ? rrule(it.repeat_rule, it.due_date) : "",
    until: it.repeat_until || "", next: weekly ? nextOccurrence(it.repeat_rule, it.due_date, today, it.repeat_until || "", it.skip_dates || []) : it.due_date || "",
    tasks: (kids || []).filter((k) => !k.done && !k.is_private).map((k) => k.title).filter(Boolean),
  };
}
