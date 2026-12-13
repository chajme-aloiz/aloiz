// GET /api/admin/claude-cena: skutečná útrata za Claude z Claude Console (jen ADMIN_EMAILS).
// Čte Usage and Cost Analytics API (beta) admin klíčem ANTHROPIC_ADMIN_KEY (sk-ant-admin…).
// Vrací útratu po měsících a za posledních 14 dní, vždy rozdělenou po modelech. Jen čte, nic nemění.
import Anthropic from "@anthropic-ai/sdk";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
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

/** Záloha: starší cost_report (jen po dnech, bez dneška). Jde i osobním klíčem s rozsahem Organization. */
async function legacy(key: string, from: number, now: number, iso: (t: number) => string) {
  const daysMap = new Map<string, Row>();
  let page: string | null = null;
  for (let i = 0; i < 30; i++) {
    const q = new URLSearchParams({ starting_at: iso(from), ending_at: iso(now), bucket_width: "1d", limit: "31" });
    q.append("group_by[]", "description");
    if (page) q.set("page", page);
    const r = await fetch("https://api.anthropic.com/v1/organizations/cost_report?" + q, {
      headers: { "x-api-key": key, "anthropic-version": "2026-10-21" }, cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error(j?.error?.message || "HTTP " + r.status), { status: r.status });
    for (const b of (j?.data || []) as { starting_at: string; results: { amount: string; model?: string | null }[] }[]) {
      const k = b.starting_at.slice(0, 10);
      const row = daysMap.get(k) || { key: k, total: 0, models: {} };
      for (const it of b.results || []) {
        const usd = (parseFloat(it.amount) || 0) / 100;
        const model = (it.model || "ostatní").replace(/^claude-/, "");
        row.total += usd;
        row.models[model] = (row.models[model] || 0) + usd;
      }
      daysMap.set(k, row);
    }
    if (!j?.has_more || !j?.next_page) break;
    page = j.next_page;
  }
  const days = [...daysMap.values()].filter((d) => d.total > 0).sort((a, b) => b.key.localeCompare(a.key));
  const monthsMap = new Map<string, Row>();
  for (const d of days) {
    const k = d.key.slice(0, 7);
    const m = monthsMap.get(k) || { key: k, total: 0, models: {} };
    m.total += d.total;
    for (const [mo, v] of Object.entries(d.models)) m.models[mo] = (m.models[mo] || 0) + v;
    monthsMap.set(k, m);
  }
  const today = Math.floor(now / DAY) * DAY;
  return {
    months: [...monthsMap.values()].sort((a, b) => b.key.localeCompare(a.key)),
    days: days.filter((d) => Date.parse(d.key + "T00:00:00Z") >= today - 14 * DAY),
    total: days.reduce((a, d) => a + d.total, 0),
    all: days,
  };
}

const short = (m: string | null | undefined) => (m || "").replace(/^claude-/, "") || "neznámý";

/** Útrata po modelech za [from, to): nejdřív Analytics API po 31denních kusech, při odmítnutí starší cost_report. */
async function costRange(client: Anthropic, key: string, from: number, to: number, iso: (t: number) => string) {
  const models: Record<string, number> = {};
  try {
    for (let a = from; a < to; a += 31 * DAY) {
      const r = await sum(client, { starting_at: iso(a), ending_at: iso(Math.min(a + 31 * DAY, to)) }, () => "x");
      for (const row of r.rows) for (const [m, v] of Object.entries(row.models)) models[m] = (models[m] || 0) + v;
    }
    return { models, legacy: false };
  } catch (e) {
    if (e instanceof Anthropic.APIError && e.status === 401) throw e;
    const r = await legacy(key, from, to, iso);
    for (const d of r.all) for (const [m, v] of Object.entries(d.models)) models[m] = (models[m] || 0) + v;
    return { models, legacy: true };
  }
}

/** Kolik Lojzíků (záznamů ai_usage) bylo za [from, to), po hlavním modelu. */
async function lojziciRange(from: number, to: number) {
  const db = adminClient();
  const models: Record<string, number> = {};
  for (let off = 0; off < 200000; off += 1000) {
    const { data, error } = await db.from("ai_usage").select("model").gte("created_at", new Date(from).toISOString()).lt("created_at", new Date(to).toISOString()).order("created_at").range(off, off + 999);
    if (error && off === 0) { // sloupec model ještě není (ai-tokeny.sql nespuštěné)
      const r2 = await db.from("ai_usage").select("id", { count: "exact", head: true }).gte("created_at", new Date(from).toISOString()).lt("created_at", new Date(to).toISOString());
      return r2.error ? null : { neznámý: r2.count || 0 };
    }
    if (error) return null;
    for (const u of (data || []) as { model?: string | null }[]) { const k = short(u.model); models[k] = (models[k] || 0) + 1; }
    if (!data || data.length < 1000) break;
  }
  return models;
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

  // Vybrané období: ?od=RRRR-MM-DD&do=RRRR-MM-DD (oba dny včetně, UTC) → útrata a Lojzíci po modelech
  const url = new URL(req.url);
  const od = url.searchParams.get("od"), doo = url.searchParams.get("do");
  if (od && doo) {
    // ?hod=24: posledních N celých hodin místo celých dní
    const hod = Math.min(Number(url.searchParams.get("hod")) || 0, 24 * 31);
    const hourNow = Math.floor(now / 3600000) * 3600000;
    const from = hod > 0 ? hourNow - hod * 3600000 : Math.max(Date.parse(od + "T00:00:00Z"), now - 364 * DAY, Date.UTC(2026, 0, 1));
    const to = hod > 0 ? hourNow : Math.min(Date.parse(doo + "T00:00:00Z") + DAY, hourNow);
    if (!isFinite(from) || !isFinite(to) || to <= from) return Response.json({ key: true, range: true, error: "range" });
    try {
      const [cost, loj, usd] = await Promise.all([costRange(client, key, from, to, iso), lojziciRange(from, to), usdToCzk()]);
      return Response.json({ key: true, range: true, from: iso(from), to: iso(to), cost: cost.models, legacy: cost.legacy, lojzici: loj, usd });
    } catch (e) {
      const status = e instanceof Anthropic.APIError ? e.status : (e as { status?: number }).status || 0;
      const why = status === 401 ? "bad" : status === 403 || status === 404 ? "denied" : "fail";
      return Response.json({ key: true, range: true, error: why, detail: (e instanceof Error ? e.message : String(e)).slice(0, 300) });
    }
  }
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
    const first = e instanceof Error ? e.message : String(e);
    console.error("claude-cena analytics", status, first);
    if (status === 401) return Response.json({ key: true, error: "bad", detail: first });
    // Novější Analytics API nejde (např. osobní klíč nebo účet bez organizace): zkusit starší cost_report
    try {
      const from = Math.max(START, now - 364 * DAY);
      const r = await legacy(key, from, now, iso);
      return Response.json({ key: true, legacy: true, since: iso(from), ...r, refreshed: null, usd: await usdToCzk() });
    } catch (e2) {
      const s2 = (e2 as { status?: number }).status || 0;
      const second = e2 instanceof Error ? e2.message : String(e2);
      console.error("claude-cena legacy", s2, second);
      const why = s2 === 401 ? "bad" : s2 === 403 || s2 === 404 || status === 403 || status === 404 ? "denied" : "fail";
      return Response.json({ key: true, error: why, detail: (first + " | " + second).slice(0, 400) });
    }
  }
}
