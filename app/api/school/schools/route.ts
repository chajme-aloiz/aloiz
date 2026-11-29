// GET /api/school/schools?town=Brno: školy s Bakaláři v obci (z veřejného seznamu Bakalářů).
import { userFromRequest } from "@/lib/supabase-server";
import { findSchools } from "@/lib/bakalari";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const town = new URL(req.url).searchParams.get("town") || "";
  try {
    return Response.json({ schools: await findSchools(town) });
  } catch (e) {
    console.error("bakalari directory failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "unreachable", schools: [] }, { status: 502 });
  }
}
