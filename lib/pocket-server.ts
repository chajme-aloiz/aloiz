// Kapesné a Táta Banka na serveru: příznaky pro aplikaci, řádek do ranního souhrnu a předání při zrušení účtu.
// Zápisy a výpočty dělá aplikace podle lib/pocket.js, k tabulkám ji pouští databáze (supabase/kapesne.sql).
import type { SupabaseClient } from "@supabase/supabase-js";
import { dueDays } from "@/lib/pocket.js";
import { money } from "@/lib/pay.js";
import type { SchoolLines } from "@/lib/notify";

export const POCKET_TABLES = ["pocket_accounts", "pocket_moves", "pocket_goals", "pocket_chores"] as const;
/** Tabulka ještě není (SQL nespuštěné) */
const missing = (e: { code?: string } | null) => e?.code === "42P01" || e?.code === "PGRST205";

/** pocket = modul ukázat, pocketAdd = smí měnit. Bez tabulek nic; po konci tarifu zůstane uložené ke čtení. */
export async function pocketFlags(db: SupabaseClient, userId: string, paid: boolean) {
  const me = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const fam = me.data?.family_id as string | undefined;
  const q = db.from("pocket_accounts").select("id", { count: "exact" }).limit(1);
  const r = await (fam ? q.eq("family_id", fam) : q.eq("user_id", userId));
  if (r.error) return {};
  return paid ? { pocket: true, pocketAdd: true } : (r.count || 0) > 0 ? { pocket: true } : {};
}

type Account = { child_id: string; currency: string; amount: number; period: string; pay_day: number; pay_from: string };
/** Ráno v den výplaty: „· Kubík: 100 Kč“ za každé dítě, kterému dnešní kapesné ještě nikdo nevyplatil. */
export async function pocketLines(db: SupabaseClient, family: string, kids: { id: string; name: string }[], day: string, head: string, locale: string): Promise<SchoolLines | undefined> {
  if (!kids.length) return;
  const acc = await db.from("pocket_accounts").select("child_id,currency,amount,period,pay_day,pay_from").eq("family_id", family).in("child_id", kids.map((k) => k.id));
  if (acc.error || !acc.data?.length) return;
  const paid = await db.from("pocket_moves").select("child_id,key").eq("family_id", family).eq("key", "pay:" + day);
  if (paid.error) return;
  const lines = kids.flatMap((k) => {
    const a = (acc.data as Account[]).find((x) => x.child_id === k.id);
    if (!a || !dueDays({ ...a, pay_from: a.pay_from > day ? a.pay_from : day }, paid.data.filter((m) => m.child_id === k.id), day).length) return [];
    return ["· " + k.name + ": " + money(Number(a.amount), a.currency, locale)];
  });
  return { head, morning: (d) => (d === day ? lines : []), evening: () => [] };
}

/** Zrušení účtu: kapesné rodiny převzít na dospělého, který zůstává (jinak zmizí s účtem) */
export async function handPocket(db: SupabaseClient, from: string, to: string, family: string) {
  for (const table of POCKET_TABLES) {
    const r = await db.from(table).update({ user_id: to }).eq("user_id", from).eq("family_id", family);
    if (r.error && !missing(r.error)) { console.error("pocket handover failed", r.error.message); return false; }
  }
  return true;
}
