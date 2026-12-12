// GET /api/admin/claude-cena: skutečná útrata za Claude z Claude Console (jen ADMIN_EMAILS).
// Čte Usage and Cost Analytics API (beta) admin klíčem ANTHROPIC_ADMIN_KEY (sk-ant-admin…).
// Vrací útratu po měsících a za posledních 14 dní, vždy rozdělenou po modelech. Jen čte, nic nemění.
import Anthropic from "@anthropic-ai/sdk";
import { userFromRequest } from "@/lib/supabase-server";
import { isAdmin } from "@/lib/link-health";
import { usdToCzk } from "@/lib/kurz";

export const dynamic = "force-dynamic";

// Od kdy počítat (Aloiz používá Claude API od konce listopadu 2026). API nejde dál než 365 dní zpět.
const START = Date.UTC(2026, 10, 1);
const DAY = 86400000;

type Row = { key: string; total: number; models: Record<string, number> };
type Params = Anthropic.Beta.Organization.Analytics.CostListParams;

/** Sečte útratu (v dolarech) po modelech; s klíčem podle začátku řádku (např. den). */
async function sum(client: Anthropic, params: Params, keyOf: (startIso: string) => string) {
  const rows = new Map<string, Row>();
  let refreshed: string | null = null;
  let page = await client.beta.organization.analytics.cost.list({ ...params, group_by: ["model"], limit: 1000 });
  for (let i = 0; i < 20; i++) {
    refreshed ||= page.data_refreshed_at;
    for (const it of page.data) {
      const usd = (parseFloat(it.cost.amount) || 0) / 100; // amount je v centech
      const key = keyOf(it.starting_at);
      const row = rows.get(key) || { key, total: 0, models: {} };
      const model = (it.group.model || "ostatní").replace(/^claude-/, "");
      row.total += usd;
      row.models[model] = (row.models[model] || 0) + usd;
      rows.set(key, row);
    }
    if (!page.hasNextPage()) break;
    page = await page.getNextPage();
  }
  return { rows: [...rows.values()], refreshed };
}

export async function GET(req: Request) {
  const me = await userFromRequest(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(me.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  const key = process.env.ANTHROPIC_ADMIN_KEY;
  if (!key) return Response.json({ key: false });

  const client = new Anthropic({ apiKey: key, authToken: null, maxRetries: 1, timeout: 20000 });
  const now = Date.now();
  const iso = (t: number) => new Date(t).toISOString().slice(0, 19) + "Z";
  try {
    // Po kalendářních měsících (UTC), každý měsíc zvlášť (jeden dotaz smí mít nejvýš 31 dní)
    const months: Row[] = [];
    let refreshed: string | null = null;
    const from = Math.max(START, now - 364 * DAY);
    const d0 = new Date(from);
    for (let y = d0.getUTCFullYear(), m = d0.getUTCMonth(); Date.UTC(y, m, 1) < now; m === 11 ? (y++, m = 0) : m++) {
      const a = Math.max(Date.UTC(y, m, 1), from);
      const b = Math.min(Date.UTC(y, m + 1, 1), now);
      const r = await sum(client, { starting_at: iso(a), ending_at: iso(b) }, () => y + "-" + String(m + 1).padStart(2, "0"));
      refreshed ||= r.refreshed;
      months.push(r.rows[0] || { key: y + "-" + String(m + 1).padStart(2, "0"), total: 0, models: {} });
    }
    // Posledních 14 celých dní po dnech (UTC); konec se zaokrouhlí dolů na půlnoc, dnešek se ukáže zítra
    const today = Math.floor(now / DAY) * DAY;
    const daysRes = await sum(client, { starting_at: iso(today - 14 * DAY), ending_at: iso(now), time_bucket_width: "1d", order_by: "time" },
      (s) => s.slice(0, 10));
    const days = daysRes.rows.sort((a, b) => b.key.localeCompare(a.key));
    const total = months.reduce((a, r) => a + r.total, 0);
    return Response.json({ key: true, since: iso(from), total, months: months.reverse(), days, refreshed: refreshed || daysRes.refreshed, usd: await usdToCzk() });
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : 0;
    const why = status === 401 ? "bad" : status === 403 || status === 404 ? "denied" : "fail";
    console.error("claude-cena", status, e instanceof Error ? e.message : e);
    return Response.json({ key: true, error: why });
  }
}
