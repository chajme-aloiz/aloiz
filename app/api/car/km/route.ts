// POST /api/car/km {carId, image:{data, media_type}}: fotka tachometru z obrazovky Auto. Levný model vyčte stav kilometrů
// a krátký popis palubní desky (podle něj AI příště pozná auto i z fotky poslané odjinud). Lojzík se nestrhne (uživatel 17. 12.:
// „občas připomenout vyfotit tachometr“, ať to nikoho nestojí). Od tarifu Zlatá klasika (lib/cars.ts).
import Anthropic from "@anthropic-ai/sdk";
import { adminClient, isAnon, userFromRequest } from "@/lib/supabase-server";
import { carFor } from "@/lib/cars";
import { freeModel } from "@/lib/lojzik";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  if (!(await carFor(db, user))) return Response.json({ error: "forbidden" }, { status: 403 });
  // Zkouška bez registrace (jen v testovacím období, lib/open-modules.ts): čtení je zdarma, proto nejvýš 5 na účet
  if (isAnon(user)) {
    const n = await db.from("car_log").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("kind", "km");
    if (n.error || (n.count || 0) >= 5) return Response.json({ error: "register" }, { status: 403 });
  }
  let body: { carId?: string; image?: { data?: string; media_type?: string }; eventDate?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const type = TYPES.find((x) => x === body.image?.media_type);
  const data = String(body.image?.data || "");
  if (!body.carId || !type || !data || data.length > 6_000_000) return Response.json({ error: "bad_input" }, { status: 400 });
  // Auto musí patřit do rodiny přihlášeného
  const fam = await db.from("family_members").select("family_id").eq("user_id", user.id).maybeSingle();
  const car = await db.from("cars").select("id,family_id,user_id,dash").eq("id", body.carId).maybeSingle();
  if (car.error || !car.data || (fam.data?.family_id ? car.data.family_id !== fam.data.family_id : car.data.user_id !== user.id))
    return Response.json({ error: "not_found" }, { status: 404 });

  let text = "";
  try {
    const res = await new Anthropic().messages.create({
      model: freeModel(),
      max_tokens: 300,
      system: `Na fotce je palubní deska auta. Najdi celkový stav kilometrů (odometr, ne denní počítadlo "trip"). Odpověz přesně dvěma řádky:
km: číslo bez mezer, nebo "-", když celkový stav není vidět
deska: krátký popis vzhledu palubní desky, podle kterého jde auto příště poznat (tvar a barvy budíků, displej, logo na volantu), nejvýš 30 slov`,
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: type, data } }, { type: "text", text: "Fotka tachometru." }] }],
    });
    text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
  } catch (e) {
    console.error("car km failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "failed" }, { status: 502 });
  }
  const m = text.match(/km\s*:\s*([\d\s.,]+)/i);
  const km = m ? Number(m[1].replace(/[\s.,]/g, "")) : NaN;
  const dash = (text.match(/deska\s*:\s*(.+)/i)?.[1] || "").trim().slice(0, 300);
  if (!Number.isFinite(km) || km <= 0 || km > 5_000_000) return Response.json({ error: "no_km" }, { status: 422 });
  const parsedEventDate = /^\d{4}-\d{2}-\d{2}$/.test(body.eventDate || "")
    ? new Date(`${body.eventDate}T00:00:00Z`)
    : null;
  const day = parsedEventDate && Number.isFinite(parsedEventDate.getTime()) &&
    parsedEventDate.toISOString().slice(0, 10) === body.eventDate ? body.eventDate! : null;
  const ins = await db.from("car_log").insert({ user_id: user.id, car_id: car.data.id, kind: "km", day, km, title: "", dash }).select("*").single();
  if (ins.error) return Response.json({ error: "failed" }, { status: 500 });
  if (!car.data.dash && dash) await db.from("cars").update({ dash }).eq("id", car.data.id);
  return Response.json({ km, log: ins.data });
}
