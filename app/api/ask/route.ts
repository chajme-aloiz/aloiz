// /api/ask: dotaz rodiče nad kalendářem. mode "auto" nejdřív pozná, jestli jde o dotaz,
// nebo o novou věc k uložení (pak vrátí kind "add" a aplikace ji pošle do /api/extract).
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { normLang } from "@/lib/i18n-server";
import { answerQuestion, intentOf } from "@/lib/ask";
import { NoLojzikError, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";

export const maxDuration = 60;

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });

  let body: { text?: string; mode?: string; lang?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const text = String(body.text || "").trim().slice(0, 2000);
  if (!text) return Response.json({ error: "bad_input" }, { status: 400 });
  const lang = normLang(body.lang);

  try {
    const db = adminClient();
    // Rozpoznání dotazu se nepočítá: když jde o novou věc, Lojzíka spotřebuje až čtení (/api/extract)
    const model = await needLojzik(db, user);
    const meter = newMeter();
    if (body.mode === "auto" && (await intentOf(text, meter)) === "add") return Response.json({ kind: "add" });
    const { data: profile } = await db.from("profiles").select("id,tz").eq("id", user.id).maybeSingle();
    const answer = await answerQuestion(db, { id: user.id, tz: profile?.tz }, text, lang, model, meter);
    await spendLojzik(db, user.id, { kind: "dotaz", label: text, meter });
    return Response.json({ kind: "answer", answer });
  } catch (e) {
    if (e instanceof NoLojzikError) return Response.json({ error: "no_lojzik" }, { status: 402 });
    console.error("ask failed", e instanceof Error ? e.message : e);
    const status = e instanceof Error && /rate/i.test(e.constructor.name) ? 429 : 500;
    return Response.json({ error: status === 429 ? "rate_limited" : "failed" }, { status });
  }
}
