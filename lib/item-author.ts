import type { SupabaseClient } from "@supabase/supabase-js";

/** Kdo záznam upravil nebo vyřídil přes server (upozornění, e-mail, WhatsApp). Změny z aplikace zapisuje databáze sama.
 *  Zvlášť od samotné změny: bez spuštěného supabase/kdo-upravil.sql sloupce chybí a změna musí projít i tak. */
export async function markAuthor(db: SupabaseClient, id: string, userId: string, what: "edited" | "done") {
  const at = new Date().toISOString();
  const { error } = await db.from("items").update(what === "done" ? { done_by: userId, done_at: at } : { edited_by: userId, edited_at: at }).eq("id", id);
  if (error && !/edited_|done_|schema cache/i.test(error.message)) console.error("item author", error.message);
}
