// GET /api/admin/lojzici/vse: kolik Lojzíků utratili všichni dohromady, za 24 h, 7 dní, po měsících a celkem (pro správce, ADMIN_EMAILS).
// Rozdělení podle toho, jaký účet je TEĎ: zkouška bez registrace, zdarma, tarif / navíc (ai_plans), bez omezení.
// Jen čte tabulky ai_usage a ai_plans, nic nemění.
import type { User } from "@supabase/supabase-js";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { isAdmin } from "@/lib/link-health";
import { defaultLimit, unlimitedEmail } from "@/lib/lojzik";

export const dynamic = "force-dynamic";

type Kind = "trial" | "free" | "plan" | "unlimited" | "gone";
type Row = { month: string; total: number; users: number } & Record<Kind, number>;
const empty = (month: string): Row => ({ month, total: 0, users: 0, trial: 0, free: 0, plan: 0, unlimited: 0, gone: 0 });

/** Měsíc podle pražského času, např. "2026-12". */
const monthKey = (iso: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit" })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return p.year + "-" + p.month;
};

export async function GET(req: Request) {
  const me = await userFromRequest(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(me.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  const db = adminClient();

  // Všechny účty (i anonymní zkoušky) a jejich vlastní nastavení Lojzíků
  const users = new Map<string, User>();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return Response.json({ error: "users" }, { status: 500 });
    data.users.forEach((u) => users.set(u.id, u));
    if (data.users.length < 1000) break;
  }
  type Plan = { user_id: string; ai_limit?: number | null; bonus?: number | null; model?: string | null };
  const plans = new Map<string, Plan>();
  const pl = await db.from("ai_plans").select("*");
  ((pl.data || []) as Plan[]).forEach((p) => plans.set(p.user_id, p));
  const def = defaultLimit();
  const kindOf = (id: string): Kind => {
    const u = users.get(id);
    if (!u) return "gone";
    if (u.is_anonymous) return "trial";
    const p = plans.get(id);
    if (unlimitedEmail(u.email) || (typeof p?.ai_limit === "number" && p.ai_limit < 0)) return "unlimited";
    if (p && ((typeof p.ai_limit === "number" && p.ai_limit > def) || Number(p.bonus) > 0 || p.model === "sonnet")) return "plan";
    return "free";
  };

  // Všechna použití AI, po stránkách
  const rows = new Map<string, Row>();
  const who = new Map<string, Set<string>>();
  const all = new Set<string>();
  const sum = empty("total");
  // Posledních 24 hodin a posledních 7 dní (klouzavě od teď)
  const now = Date.now();
  const day = empty("day"), week = empty("week");
  const dayWho = new Set<string>(), weekWho = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("ai_usage").select("user_id, created_at").order("created_at", { ascending: true }).range(from, from + 999);
    if (error) return Response.json({ sql: false, months: [], total: sum });
    for (const u of data as { user_id: string; created_at: string }[]) {
      const m = monthKey(u.created_at);
      const r = rows.get(m) || empty(m);
      const k = kindOf(u.user_id);
      r.total++; r[k]++; sum.total++; sum[k]++;
      rows.set(m, r);
      if (!who.has(m)) who.set(m, new Set());
      who.get(m)!.add(u.user_id);
      all.add(u.user_id);
      const age = now - new Date(u.created_at).getTime();
      if (age <= 7 * 864e5) { week.total++; week[k]++; weekWho.add(u.user_id); }
      if (age <= 864e5) { day.total++; day[k]++; dayWho.add(u.user_id); }
    }
    if (data.length < 1000) break;
  }
  const months = [...rows.values()].map((r) => ({ ...r, users: who.get(r.month)!.size })).sort((a, b) => b.month.localeCompare(a.month));
  return Response.json({ sql: true, months, total: { ...sum, users: all.size },
    day: { ...day, users: dayWho.size }, week: { ...week, users: weekWho.size }, current: monthKey(new Date().toISOString()) });
}
