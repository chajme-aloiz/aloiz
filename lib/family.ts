// Společná rodina: víc účtů (např. oba rodiče) sdílí členy rodiny a položky.
// Když databáze rodiny ještě nezná (nespuštěné rodina.sql), funguje vše po staru podle user_id.
import type { SupabaseClient } from "@supabase/supabase-js";
import { selfIdOf, withMe } from "@/lib/self-name";
import type { Lang } from "@/lib/i18n-server";

export type Scope = { col: "family_id" | "user_id"; val: string };

/** Podle čeho hledat data účtu: jeho rodina, nebo (bez rodin) jen jeho vlastní záznamy. */
export async function scopeOf(db: SupabaseClient, userId: string): Promise<Scope> {
  const fams = await familiesOf(db, [userId]);
  const f = fams.get(userId);
  return f ? { col: "family_id", val: f } : { col: "user_id", val: userId };
}

/** Rodiny víc účtů najednou (účet → rodina). Prázdné, když rodiny v databázi nejsou. */
export async function familiesOf(db: SupabaseClient, userIds: string[]) {
  const map = new Map<string, string>();
  if (!userIds.length) return map;
  const { data, error } = await db.from("family_members").select("user_id,family_id").in("user_id", userIds);
  if (error) return map;
  for (const r of data || []) map.set(r.user_id, r.family_id);
  return map;
}

/** Vlastní pojmenování členů rodiny, která si účet nastavil (člen → jméno). */
export async function namesOf(db: SupabaseClient, userId: string) {
  const map = new Map<string, string>();
  const { data, error } = await db.from("member_names").select("child_id,name").eq("user_id", userId);
  if (error) return map;
  for (const r of data || []) if (r.name) map.set(r.child_id, r.name);
  return map;
}

/** Jména členů tak, jak je vidí daný účet: „Já“ u sebe, jinak jeho vlastní pojmenování nebo společné jméno. */
export async function kidsAsSeenBy<T extends { id: string; name: string }>(db: SupabaseClient, userId: string, kids: T[], lang: Lang): Promise<T[]> {
  const [names, self] = await Promise.all([namesOf(db, userId), selfIdOf(db, userId)]);
  const named = kids.map((k) => (names.has(k.id) ? { ...k, name: names.get(k.id)! } : k));
  return withMe(named, self, lang);
}
