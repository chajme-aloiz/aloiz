// GET /api/admin/health: semafor připojení (školní systémy a jídelny) pro správce (ADMIN_EMAILS).
// Jen čte výsledky běžných stažení z tabulky school_links, nic nestahuje.
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { healthReport, isAdmin } from "@/lib/link-health";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(user.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  return Response.json(await healthReport(adminClient()));
}
