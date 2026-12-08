// Supabase na serveru: ověření přihlášeného rodiče a přístup pro webhooky.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Vrátí přihlášeného uživatele podle hlavičky Authorization: Bearer <token>, nebo null. */
export async function userFromRequest(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const sb = createClient(url(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  // Jen když Supabase řekne, že token neplatí, je to „přihlášení vypršelo“. Výpadek sítě nebo Supabase
  // zkusíme ještě jednou a pak vyhodíme chybu (500), aby aplikace neodhlašovala přihlášeného rodiče.
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await sb.auth.getUser(token);
    if (!error) return data.user || null;
    const status = (error as { status?: number }).status || 0;
    if (status >= 400 && status < 500) return null;
    if (attempt >= 1) throw new Error("auth check failed: " + (error.message || status));
    await new Promise((r) => setTimeout(r, 400));
  }
}

/** Klient se službou "service role": obchází pravidla RLS, používat jen na serveru. */
let admin: SupabaseClient | null = null;
export function adminClient() {
  if (!admin) admin = createClient(url(), process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  return admin;
}

export function emailAllowed(email: string | undefined | null) {
  const list = (process.env.ALLOWED_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return !list.length || (!!email && list.includes(email.toLowerCase()));
}

/** Anonymní účet = někdo zkouší Aloiz bez registrace (Supabase anonymous sign-in). */
export const isAnon = (user: { is_anonymous?: boolean } | null | undefined) => !!user?.is_anonymous;
/** Odpověď pro funkci, která je jen pro registrované. Aplikace na ni ukáže okno s registrací. */
export const registerOnly = () => Response.json({ error: "register" }, { status: 403 });
