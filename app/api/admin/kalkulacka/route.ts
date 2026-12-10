// GET /api/admin/kalkulacka: podklady pro kalkulačku výdělku na /admin (jen ADMIN_EMAILS).
// Kolik Lojzíků se použilo od začátku (přesně z ai_usage, před ní odhad z uložených zdrojů)
// a kolik průměrně utratí jeden běžný uživatel za měsíc. Jen čte, nic nemění.
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { isAdmin } from "@/lib/link-health";
import { unlimitedEmail } from "@/lib/lojzik";

export const dynamic = "force-dynamic";

/** Měsíc podle pražského času, např. "2026-12". */
const monthKey = (iso: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit" })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return p.year + "-" + p.month;
};

/** Dnešní kurz dolaru podle ČNB (Kč za 1 USD), při chybě null. */
async function usdRate(): Promise<{ rate: number; date: string } | null> {
  try {
    const r = await fetch("https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const lines = (await r.text()).split("\n");
    const row = lines.find((l) => l.split("|")[3] === "USD");
    if (!row) return null;
    const [, , amount, , rate] = row.split("|");
    const v = parseFloat(rate.replace(",", ".")) / (parseFloat(amount) || 1);
    return isFinite(v) && v > 0 ? { rate: v, date: (lines[0] || "").split(" ")[0] + " (ČNB)" } : null;
  } catch { return null; }
}

/** Záloha, když ČNB neodpoví: kurz Evropské centrální banky přes Frankfurter. */
async function usdRateEcb(): Promise<{ rate: number; date: string } | null> {
  try {
    const r = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=CZK", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const j = await r.json();
    const v = Number(j?.rates?.CZK);
    return isFinite(v) && v > 0 ? { rate: v, date: String(j.date || "").split("-").reverse().join(".") + " (ECB)" } : null;
  } catch { return null; }
}

export async function GET(req: Request) {
  const me = await userFromRequest(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(me.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  const db = adminClient();

  // Kdo se do průměru nepočítá: zkoušky bez registrace, účty bez omezení (správce, testeři) a smazané účty
  const skip = new Set<string>();
  const known = new Set<string>();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return Response.json({ error: "users" }, { status: 500 });
    for (const u of data.users) {
      known.add(u.id);
      if (u.is_anonymous || unlimitedEmail(u.email)) skip.add(u.id);
    }
    if (data.users.length < 1000) break;
  }
  const pl = await db.from("ai_plans").select("user_id, ai_limit");
  ((pl.data || []) as { user_id: string; ai_limit: number | null }[]).forEach((p) => { if (typeof p.ai_limit === "number" && p.ai_limit < 0) skip.add(p.user_id); });

  // Přesně zapsaná použití AI (od spuštění lojzici.sql)
  let exact = 0;
  let first: string | null = null;
  const perUserMonth = new Map<string, number>(); // "měsíc|uživatel" -> počet
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("ai_usage").select("user_id, created_at").order("created_at", { ascending: true }).range(from, from + 999);
    if (error) return Response.json({ sql: false });
    for (const u of data as { user_id: string; created_at: string }[]) {
      exact++;
      if (!first) first = u.created_at;
      if (skip.has(u.user_id) || !known.has(u.user_id)) continue;
      const k = monthKey(u.created_at) + "|" + u.user_id;
      perUserMonth.set(k, (perUserMonth.get(k) || 0) + 1);
    }
    if (data.length < 1000) break;
  }

  // Odhad před tím: uložené zdroje (zdroj se ukládal, jen když AI něco našla; uklizené zdroje chybí)
  let before = 0;
  const q = db.from("sources").select("id", { count: "exact", head: true });
  const { count } = first ? await q.lt("created_at", first) : await q;
  before = count || 0;

  // Průměr na uživatele za měsíc: jen měsíce, kdy uživatel AI aspoň jednou použil
  const vals = [...perUserMonth.values()];
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;

  return Response.json({ sql: true, exact, before, total: exact + before, first, avg, samples: vals.length, usd: (await usdRate()) || (await usdRateEcb()) });
}
