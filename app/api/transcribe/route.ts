// /api/transcribe: aplikace pošle nahranou hlasovou zprávu (tělo = zvuk), vrátí přepsaný text.
// GET řekne, jestli je přepis zapnutý (jinak aplikace použije diktování prohlížeče).
import { emailAllowed, userFromRequest, adminClient, isAnon, registerOnly } from "@/lib/supabase-server";
import { normLang } from "@/lib/i18n-server";
import { inScope, scopeOf } from "@/lib/family";
import { transcribe, transcribeOn, TranscribeError } from "@/lib/transcribe";

export const maxDuration = 60;
const MAX_UPLOAD = 4_400_000; // Vercel přijme nejvýš 4,5 MB

export async function GET() {
  return Response.json({ on: transcribeOn() });
}

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });
  if (!transcribeOn()) return Response.json({ error: "not_configured" }, { status: 501 });

  const type = req.headers.get("content-type") || "audio/webm";
  const data = Buffer.from(await req.arrayBuffer());
  if (!data.length) return Response.json({ error: "bad_input" }, { status: 400 });
  if (data.length > MAX_UPLOAD) return Response.json({ error: "too_big" }, { status: 413 });
  const lang = normLang(new URL(req.url).searchParams.get("lang"));

  try {
    // Jména členů rodiny pomůžou přepisu napsat je správně
    const db = adminClient();
    const scope = await scopeOf(db, user.id);
    const { data: kids } = await inScope(db.from("children").select("name,nicks"), scope, "id");
    const hints = (kids || []).flatMap((k) => [k.name, ...String(k.nicks || "").split(",")]);
    const text = await transcribe(data, type, lang, hints);
    return Response.json({ text });
  } catch (e) {
    const code = e instanceof TranscribeError ? e.code : "failed";
    console.error("transcribe failed", code, e instanceof Error ? e.message : e);
    const status = code === "rate_limited" ? 429 : code === "too_big" ? 413 : code === "not_configured" ? 501 : 500;
    return Response.json({ error: code }, { status });
  }
}
