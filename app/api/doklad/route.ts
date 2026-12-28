// POST /api/doklad {image:{data, media_type}}: fotka občanky, pasu a podobně z Hlídače termínů (1 Lojzík, od tarifu Zlatá klasika).
// Vrací jen druh dokladu, jméno a datum platnosti. Fotka ani číslo dokladu se nikam neukládají a nezapisují ani do logu.
import Anthropic from "@anthropic-ai/sdk";
import { adminClient, emailAllowed, isAnon, userFromRequest } from "@/lib/supabase-server";
import { NoLojzikError, measure, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { docsFor } from "@/lib/hlidac-server";
import { parseDoc } from "@/lib/hlidac.js";

export const maxDuration = 60;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });
  // Zkouška bez registrace má jediné čtení a to hlídá /api/extract; doklad jde zadat ručně
  if (isAnon(user)) return Response.json({ error: "register" }, { status: 403 });
  let body: { image?: { data?: string; media_type?: string } };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const type = TYPES.find((x) => x === body.image?.media_type);
  const data = String(body.image?.data || "");
  if (!type || !data || data.length > 6_000_000) return Response.json({ error: "bad_input" }, { status: 400 });

  const db = adminClient();
  if (!await docsFor(db, user)) return Response.json({ error: "plan" }, { status: 403 });
  const meter = newMeter();
  let text = "";
  try {
    const model = await needLojzik(db, user);
    const res = await new Anthropic().messages.create({
      model,
      max_tokens: 200,
      system: `Na fotce je osobní doklad. Zjisti jen druh, jméno držitele a do kdy platí. Číslo dokladu, rodné číslo, datum narození, adresu ani nic dalšího nikdy nepiš.
Pozor na záměnu: datum vydání ani datum narození není platnost. U řidičského průkazu je konec platnosti v poli 4b.
Odpověz přesně třemi řádky:
druh: id (občanský průkaz), passport (cestovní pas), licence (řidičský průkaz), health (průkaz zdravotního pojištění), other (jiný doklad), nebo "-", když na fotce doklad není
jmeno: jméno a příjmení držitele, nebo "-"
platnost: konec platnosti jako RRRR-MM-DD, nebo "-", když není vidět`,
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: type, data } }, { type: "text", text: "Fotka dokladu." }] }],
    });
    measure(meter, model, res.usage);
    text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
  } catch (e) {
    if (e instanceof NoLojzikError) return Response.json({ error: "no_lojzik" }, { status: 402 });
    console.error("doc read failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "failed" }, { status: 502 });
  }
  await spendLojzik(db, user.id, { kind: "doklad", label: "Doklad", meter });
  const doc = parseDoc(text);
  if (!doc.until) return Response.json({ error: "no_date", ...doc }, { status: 422 });
  return Response.json(doc);
}
