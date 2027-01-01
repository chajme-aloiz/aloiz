// Moduly, které si člověk vypnul v Nastavení > Moduly (user_metadata.aloiz_mods_off, zapisuje lib/aloiz-app.js).
// Vypnutý modul je jen schovaný: data zůstávají, ale do souhrnů a upozornění nepíše (uživatel 1. 1. 2027).
import type { SupabaseClient } from "@supabase/supabase-js";

export function modsOffIn(meta: unknown): string[] {
  const v = (meta as { aloiz_mods_off?: unknown } | null | undefined)?.aloiz_mods_off;
  return Array.isArray(v) ? v.map(String) : [];
}

/** Když se údaje účtu nepodaří načíst, bere se, že je zapnuté vše: radši upozornění navíc než chybějící. */
export async function modsOffOf(db: SupabaseClient, userId: string): Promise<string[]> {
  try {
    const { data } = await db.auth.admin.getUserById(userId);
    return modsOffIn(data?.user?.user_metadata);
  } catch { return []; }
}
