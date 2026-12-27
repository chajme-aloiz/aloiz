// Zámek školního propojení: obnovovací klíč jde použít jen jednou, takže dvě stahování najednou by se pohádala.
import type { SupabaseClient } from "@supabase/supabase-js";

/** Zabere propojení a vrátí jeho čerstvý řádek; null = právě ho používá jiné stahování. */
export async function claimLink<T>(db: SupabaseClient, id: string): Promise<T | null> {
  const stale = new Date(Date.now() - 120_000).toISOString();
  const { data } = await db.from("school_links").update({ locked_at: new Date().toISOString() })
    .eq("id", id).or("locked_at.is.null,locked_at.lt." + stale).select("*").maybeSingle();
  return (data as T) || null;
}
export async function releaseLink(db: SupabaseClient, id: string) {
  const r = await db.from("school_links").update({ locked_at: null }).eq("id", id);
  if (r.error) console.error("school link unlock failed", r.error.message);
}
