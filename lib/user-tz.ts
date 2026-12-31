// Časové pásmo účtu na serveru (profiles.tz, zapisuje ho aplikace podle telefonu).
import type { SupabaseClient } from "@supabase/supabase-js";
import { safeTz } from "@/lib/tz.js";

export async function userTz(db: SupabaseClient, userId: string | null | undefined): Promise<string> {
  if (!userId) return safeTz("");
  const { data } = await db.from("profiles").select("tz").eq("id", userId).maybeSingle();
  return safeTz(data?.tz);
}
