// /api/ask: dotaz rodiče nad kalendářem. mode "auto" nejdřív pozná, jestli jde o dotaz,
// nebo o novou věc k uložení (pak vrátí kind "add" a aplikace ji pošle do /api/extract).
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { normLang } from "@/lib/i18n-server";
import { answerQuestion, intentOf } from "@/lib/ask";
import { NoLojzikError, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { randomUUID } from "node:crypto";

export const maxDuration = 60;
const RETENTION_DAYS = 90;
const HISTORY_PAGE_SIZE = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type AskRow = { thread_id: string; question: string; answer: string; created_at: string };

async function registeredUser(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return { user: null, response: Response.json({ error: "login" }, { status: 401 }) };
  if (isAnon(user)) return { user: null, response: registerOnly() };
  if (!emailAllowed(user.email)) return { user: null, response: Response.json({ error: "not_allowed" }, { status: 403 }) };
  return { user, response: null };
}

export async function GET(req: Request) {
  const auth = await registeredUser(req);
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: "login" }, { status: 401 });
  const params = new URL(req.url).searchParams;
  const threadId = params.get("thread_id");
  if (threadId && !UUID.test(threadId)) return Response.json({ error: "bad_input" }, { status: 400 });
  const offset = Number(params.get("offset") || 0);
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1_000_000) return Response.json({ error: "bad_input" }, { status: 400 });
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 86400_000).toISOString();
  const db = adminClient();
  let query = db.from("ask_history").select("thread_id,question,answer,created_at")
    .eq("user_id", auth.user.id).gte("created_at", cutoff).order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + HISTORY_PAGE_SIZE - 1);
  if (threadId) query = query.eq("thread_id", threadId);
  const { data, error } = await query;
  if (error) {
    console.error("ask history load failed", error.message);
    return Response.json({ error: "failed" }, { status: 500 });
  }
  const grouped = new Map<string, AskRow[]>();
  for (const row of (data || []) as AskRow[]) {
    const turns = grouped.get(row.thread_id) || [];
    turns.push(row);
    grouped.set(row.thread_id, turns);
  }
  const conversations = [...grouped].map(([id, turns]) => {
    turns.reverse();
    return {
      id,
      title: turns[0]?.question || "",
      created_at: turns[0]?.created_at || "",
      updated_at: turns[turns.length - 1]?.created_at || "",
      messages: turns.map(({ question, answer, created_at }) => ({ question, answer, created_at })),
    };
  }).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return Response.json({ conversations, has_more: (data || []).length === HISTORY_PAGE_SIZE }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const auth = await registeredUser(req);
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: "login" }, { status: 401 });
  const { user } = auth;

  let body: { text?: string; mode?: string; lang?: string; thread_id?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const text = String(body.text || "").trim().slice(0, 2000);
  if (!text) return Response.json({ error: "bad_input" }, { status: 400 });
  if (body.thread_id && !UUID.test(body.thread_id)) return Response.json({ error: "bad_input" }, { status: 400 });
  const lang = normLang(body.lang);

  try {
    const db = adminClient();
    // Rozpoznání dotazu se nepočítá: když jde o novou věc, Lojzíka spotřebuje až čtení (/api/extract)
    const model = await needLojzik(db, user);
    const meter = newMeter();
    if (body.mode === "auto" && (await intentOf(text, meter)) === "add") return Response.json({ kind: "add" });
    const threadId = body.thread_id || randomUUID();
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 86400_000).toISOString();
    const { data: previous, error: historyError } = await db.from("ask_history").select("question,answer")
      .eq("user_id", user.id).eq("thread_id", threadId).gte("created_at", cutoff)
      .order("created_at", { ascending: false }).limit(10);
    // Bez historie se dá odpovědět taky, jen bez návaznosti na předchozí dotaz
    if (historyError) console.error("ask history read failed", historyError.message);
    const { data: profile } = await db.from("profiles").select("id,tz").eq("id", user.id).maybeSingle();
    const answer = await answerQuestion(db, { id: user.id, tz: profile?.tz }, text, lang, model, meter,
      ((previous || []) as { question: string; answer: string }[]).reverse());
    const { error: saveError } = await db.from("ask_history").insert({
      user_id: user.id, thread_id: threadId, question: text, answer,
    });
    // Hotová odpověď se ukáže, i když se ji nepodaří uložit do historie
    if (saveError) console.error("ask history save failed", saveError.message);
    await spendLojzik(db, user.id, { kind: "dotaz", label: "Dotaz", meter });
    return Response.json({ kind: "answer", answer, thread_id: threadId });
  } catch (e) {
    if (e instanceof NoLojzikError) return Response.json({ error: "no_lojzik" }, { status: 402 });
    console.error("ask failed", e instanceof Error ? e.message : e);
    const status = e instanceof Error && /rate/i.test(e.constructor.name) ? 429 : 500;
    return Response.json({ error: status === 429 ? "rate_limited" : "failed" }, { status });
  }
}

export async function DELETE(req: Request) {
  const auth = await registeredUser(req);
  if (auth.response) return auth.response;
  if (!auth.user) return Response.json({ error: "login" }, { status: 401 });
  const threadId = new URL(req.url).searchParams.get("thread_id");
  if (threadId && !UUID.test(threadId)) return Response.json({ error: "bad_input" }, { status: 400 });
  let query = adminClient().from("ask_history").delete().eq("user_id", auth.user.id);
  if (threadId) query = query.eq("thread_id", threadId);
  const { error } = await query;
  if (error) {
    console.error("ask history delete failed", error.message);
    return Response.json({ error: "failed" }, { status: 500 });
  }
  return Response.json({ ok: true });
}
