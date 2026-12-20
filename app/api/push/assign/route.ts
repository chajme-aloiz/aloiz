// Upozornění při přidělení nových záznamů byla nahrazena souhrnem po otevření aplikace.
import { userFromRequest } from "@/lib/supabase-server";

export async function POST(req: Request) {
  if (!(await userFromRequest(req))) return Response.json({ error: "login" }, { status: 401 });
  return Response.json({ sent: 0 });
}
