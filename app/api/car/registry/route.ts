import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { carFor } from "@/lib/cars";
import { CarRegistryError, syncCarRegistry } from "@/lib/car-registry";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  if (!(await carFor(db, user))) return Response.json({ error: "forbidden" }, { status: 403 });

  let body: { carId?: string };
  try { body = await req.json(); }
  catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  if (!body.carId || typeof body.carId !== "string") return Response.json({ error: "bad_input" }, { status: 400 });

  const [family, result] = await Promise.all([
    db.from("family_members").select("family_id").eq("user_id", user.id).maybeSingle(),
    db.from("cars").select("id,user_id,family_id,vin,model,stk_until,registry_country,registry_checked_at,registry_attempted_at")
      .eq("id", body.carId).maybeSingle(),
  ]);
  const car = result.data;
  const canAccess = car && (family.data?.family_id
    ? car.family_id === family.data.family_id
    : car.user_id === user.id);
  if (result.error || !canAccess) return Response.json({ error: "not_found" }, { status: 404 });

  try {
    const synced = await syncCarRegistry(db, car);
    if (synced.status === "not_configured") return Response.json({ error: "not_configured" }, { status: 503 });
    if (synced.status === "unsupported") return Response.json({ error: "unsupported_country" }, { status: 400 });
    return Response.json(synced);
  } catch (error) {
    if (error instanceof CarRegistryError) return Response.json({ error: error.code }, { status: error.status });
    console.error("car registry route failed", error instanceof Error ? error.message : error);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
