// POST /api/admin/vstup: přihlášenému správci na hodinu otevře pomocné stránky /api/*/setup (lib/admin-setup.ts)
import { setupCookie } from "@/lib/admin-setup";
import { isAdmin } from "@/lib/link-health";
import { userFromRequest } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(user.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  return new Response(null, { status: 204, headers: { "Set-Cookie": setupCookie(), "Cache-Control": "no-store" } });
}
