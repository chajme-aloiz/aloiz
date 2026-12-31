// Společná rodina: víc účtů (např. oba rodiče) sdílí členy rodiny a položky.
// Když databáze rodiny ještě nezná (nespuštěné rodina.sql), funguje vše po staru podle user_id.
import type { SupabaseClient } from "@supabase/supabase-js";
import { selfIdOf, withMe } from "@/lib/self-name";
import { rowsIn } from "@/lib/rows";
import type { Lang } from "@/lib/i18n-server";

/** shared: společné děti s jinou domácností (střídavá péče), jejich položky patří k datům účtu. */
export type Scope = { col: "family_id" | "user_id"; val: string; shared: string[] };

/** Podle čeho hledat data účtu: jeho rodina, nebo (bez rodin) jen jeho vlastní záznamy. */
export async function scopeOf(db: SupabaseClient, userId: string): Promise<Scope> {
  const fams = await familiesOf(db, [userId]);
  const f = fams.get(userId);
  if (!f) return { col: "user_id", val: userId, shared: [] };
  return { col: "family_id", val: f, shared: (await sharedKidsOf(db, [f])).get(f) || [] };
}

/** Společné děti rodin (střídavá péče): rodina → id dětí, ať jsou u ní doma, nebo jí je nasdílela jiná.
 *  Prázdné, když stridava-pece.sql ještě neběželo. */
export async function sharedKidsOf(db: SupabaseClient, familyIds: string[]) {
  const map = new Map<string, string[]>();
  if (!familyIds.length) return map;
  const add = (f: string, c: string) => { const l = map.get(f) || []; if (!l.includes(c)) l.push(c); map.set(f, l); };
  const [inc, out] = await Promise.all([
    rowsIn<{ child_id: string; family_id: string }>(familyIds, (ids, a, b) => db.from("child_shares").select("child_id,family_id").in("family_id", ids).order("child_id").order("family_id").range(a, b)).catch(() => []),
    rowsIn<{ child_id: string; children: { family_id: string } | { family_id: string }[] }>(familyIds, (ids, a, b) => db.from("child_shares").select("child_id,children!inner(family_id)").in("children.family_id", ids).order("child_id").order("family_id").range(a, b)).catch(() => []),
  ]);
  for (const r of inc) add(r.family_id, r.child_id);
  for (const r of out) {
    const c = Array.isArray(r.children) ? r.children[0] : r.children;
    if (c?.family_id) add(c.family_id, r.child_id);
  }
  return map;
}

/** Filtr dotazu na data účtu: jeho rodina a k tomu společné děti (col = "id" u children, "child_id" u items). */
export function inScope<Q>(q: Q, s: Scope, col: "id" | "child_id"): Q {
  const b = q as unknown as { eq(c: string, v: string): unknown; or(f: string): unknown };
  const ids = s.shared.filter((x) => /^[\w-]+$/.test(x));
  return (ids.length ? b.or(`${s.col}.eq.${s.val},${col}.in.(${ids.join(",")})`) : b.eq(s.col, s.val)) as Q;
}

/** Rodiny víc účtů najednou (účet → rodina). Prázdné, když rodiny v databázi nejsou. */
export async function familiesOf(db: SupabaseClient, userIds: string[]) {
  const map = new Map<string, string>();
  if (!userIds.length) return map;
  const data = await rowsIn<{ user_id: string; family_id: string }>(userIds, (ids, a, b) => db.from("family_members").select("user_id,family_id").in("user_id", ids).order("user_id").range(a, b)).catch(() => []);
  for (const r of data) map.set(r.user_id, r.family_id);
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

/** Přístup účtu v rodině: plný, nebo jen ke čtení (chůva, babička), kids = koho vidí. */
export type Access = { full: boolean; kids: string[]; self: string };
const FULL: Access = { full: true, kids: [], self: "" };

/** Přístup víc účtů najednou. Bez spuštěného spoluprace.sql mají všichni plný přístup. */
export async function accessOf(db: SupabaseClient, userIds: string[]) {
  const map = new Map<string, Access>();
  if (!userIds.length) return map;
  const data = await rowsIn<{ user_id: string; role: string; kids: string[] | null; self_child_id: string | null }>(userIds, (ids, a, b) => db.from("family_members").select("user_id,role,kids,self_child_id").in("user_id", ids).order("user_id").range(a, b)).catch(() => []);
  for (const r of data) map.set(r.user_id, { full: r.role !== "read", kids: r.role === "read" ? r.kids || [] : [], self: r.self_child_id || "" });
  // Jen ke čtení a nikdo nevybraný zvlášť = všechny děti rodiny, ne dospělí (stejně jako can_see_member v pristup-chuvy.sql)
  const open = [...map].filter(([, a]) => !a.full && !a.kids.length).map(([id]) => id);
  if (open.length) {
    const fams = await familiesOf(db, open);
    const kids = await kidsOfFamilies(db, [...new Set(fams.values())]);
    for (const id of open) map.get(id)!.kids = kids.get(fams.get(id) || "") || [];
  }
  return map;
}

/** Děti rodin (rodina → id dětí): bez dospělých a bez lidí s vlastním účtem, i se společnými dětmi od druhé domácnosti. */
async function kidsOfFamilies(db: SupabaseClient, familyIds: string[]) {
  const map = new Map<string, string[]>();
  if (!familyIds.length) return map;
  type Row = { id: string; family_id: string; adult?: boolean | null };
  const [rows, accounts, shared] = await Promise.all([
    rowsIn<Row>(familyIds, (ids, a, b) => db.from("children").select("*").in("family_id", ids).order("id").range(a, b)).catch(() => [] as Row[]),
    rowsIn<{ user_id: string; self_child_id: string | null }>(familyIds, (ids, a, b) => db.from("family_members").select("user_id,self_child_id").in("family_id", ids).order("user_id").range(a, b)).catch(() => []),
    sharedKidsOf(db, familyIds),
  ]);
  const own = new Set(accounts.map((m) => m.self_child_id).filter(Boolean));
  for (const f of familyIds) {
    const home = rows.filter((c) => c.family_id === f && !(typeof c.adult === "boolean" ? c.adult : own.has(c.id))).map((c) => c.id);
    map.set(f, [...new Set([...home, ...(shared.get(f) || [])])]);
  }
  return map;
}
export const accessFor = async (db: SupabaseClient, userId: string) => (await accessOf(db, [userId])).get(userId) || FULL;

/** Vidí účet položky tohoto člena rodiny? (also = další členové u záznamu pro víc lidí) */
export const seesMember = (a: Access | undefined, childId: string | null | undefined, also?: string[] | null) =>
  !a || a.full || [childId, ...(also || [])].some((id) => !!id && (a.kids.includes(id) || id === a.self));

/** Vidí účet tento záznam? Úkoly pro rodiče jen plný přístup; záznam pro všechny děti (i celou rodinu) i chůva a babička. */
export const seesItem = (a: Access | undefined, i: { child_id?: string | null; also_ids?: string[] | null; for_parents?: boolean | null; for_kids?: boolean | null }) =>
  !a || a.full || !!i.for_kids || (!i.for_parents && seesMember(a, i.child_id, i.also_ids));

/** Všichni členové záznamu: hlavní child_id a další (also_ids, víc lidí u jednoho záznamu). */
export const memberIds = (i: { child_id?: string | null; also_ids?: string[] | null }) =>
  [i.child_id, ...(i.also_ids || [])].filter((x, k, a): x is string => !!x && a.indexOf(x) === k);

/** Whether a private item belongs to someone other than the requesting user. */
export const privateToOtherUser = (item: { is_private?: boolean; user_id?: string | null }, userId: string) =>
  item.is_private === true && item.user_id !== userId;
