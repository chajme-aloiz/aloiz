// POST /api/receipts/logos {list:[{id, product, shop}]}: doplní značku (doménu pro logo) účtenkám uloženým dřív,
// než se značka četla. Jedno krátké volání levného modelu, Lojzík se nestrhne. Správci a placené tarify (lib/receipts.ts).
import Anthropic from "@anthropic-ai/sdk";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { receiptsFor } from "@/lib/receipts";
import { cleanDomain } from "@/lib/extract";
import { freeModel } from "@/lib/lojzik";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!(await receiptsFor(adminClient(), user))) return Response.json({ error: "forbidden" }, { status: 403 });
  let body: { list?: { id?: string; product?: string; shop?: string }[] };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const list = (body.list || []).filter((x) => x && typeof x.id === "string").slice(0, 50)
    .map((x, k) => ({ n: k + 1, id: String(x.id), product: String(x.product || "").slice(0, 140), shop: String(x.shop || "").slice(0, 80) }));
  if (!list.length) return Response.json({ logos: {} });
  const res = await new Anthropic().messages.create({
    model: freeModel(),
    max_tokens: 1500,
    system: `Ke každému nákupu napiš dvě webové domény: značky nebo výrobce koupené věci (např. "philips.com", "bata.cz", "ikea.com"), když je značka v názvu nebo jasná, a obchodu (např. "tesco.cz", "alza.cz", "sinsay.com"). Co nevíš jistě, vynech a napiš "-". Odpověz jen řádky ve tvaru "číslo: značka | obchod".`,
    messages: [{ role: "user", content: list.map((x) => x.n + ": " + [x.product, x.shop].filter(Boolean).join(" | ")).join("\n") }],
  });
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
  const logos: Record<string, { brand: string; shop: string }> = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*(\d+)\s*[:.)]\s*([^|]*)(?:\|\s*(.*))?$/);
    if (!m) continue;
    const it = list.find((x) => x.n === Number(m[1]));
    const brand = cleanDomain(m[2] || ""), shop = cleanDomain(m[3] || "");
    if (it && (brand || shop)) logos[it.id] = { brand, shop };
  }
  return Response.json({ logos });
}
