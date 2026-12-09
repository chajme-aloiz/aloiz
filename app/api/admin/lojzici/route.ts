// GET /api/admin/lojzici?email=…: kolik Lojzíků utratil jeden účet (pro správce, ADMIN_EMAILS).
// Jen čte tabulky ai_usage a ai_plans, nic nemění.
import type { User } from "@supabase/supabase-js";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { isAdmin } from "@/lib/link-health";
import { quota } from "@/lib/lojzik";

export const dynamic = "force-dynamic";

/** Najde účet podle e-mailu (Supabase nemá hledání podle e-mailu, procházíme po stránkách). */
async function findByEmail(email: string): Promise<User | null> {
  const db = adminClient();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    const hit = data.users.find((u) => (u.email || "").toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

export async function GET(req: Request) {
  const me = await userFromRequest(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(me.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  const email = (new URL(req.url).searchParams.get("email") || "").trim().toLowerCase();
  if (!email.includes("@")) return Response.json({ error: "email" }, { status: 400 });

  const user = await findByEmail(email);
  if (!user) return Response.json({ found: false, email });

  const db = adminClient();
  const [q, total, last] = await Promise.all([
    quota(db, user),
    db.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    db.from("ai_usage").select("created_at, label").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return Response.json({
    found: true,
    email: user.email,
    sql: q.on,
    unlimited: q.unlimited,
    month: q.used,
    limit: q.limit,
    monthLeft: q.unlimited ? null : q.monthLeft ?? Math.max(0, q.limit - q.used),
    bonus: q.bonus || 0,
    left: q.unlimited ? null : q.left,
    total: total.count || 0,
    lastAt: last.data?.created_at || null,
    lastLabel: last.data?.label || null,
    since: user.created_at || null,
  });
}
