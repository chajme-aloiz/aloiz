// POST /api/poll: hlas hosta z odkazu /hlasovani/<kód>. Účet není potřeba, kdo zná odkaz, může hlasovat.
//   key = náhodný kód z prohlížeče hosta, ať svůj hlas může změnit; v rodině se nikde neukazuje
import { adminClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
const MAX_GUESTS = 40;
const ANSWERS = ["yes", "maybe", "no"];

export async function POST(req: Request) {
  let b: { token?: unknown; key?: unknown; name?: unknown; answers?: unknown };
  try { b = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const token = String(b?.token || ""), key = String(b?.key || ""), name = String(b?.name || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!/^[a-f0-9]{16,64}$/.test(token) || !/^[a-f0-9-]{20,40}$/.test(key) || !name || !b.answers || typeof b.answers !== "object") return Response.json({ error: "bad_input" }, { status: 400 });
  const db = adminClient();
  const { data: poll, error } = await db.from("polls").select("id,options,picked").eq("token", token).maybeSingle();
  if (error) { console.error("poll load failed", error.message); return Response.json({ error: "failed" }, { status: 500 }); }
  if (!poll || poll.picked) return Response.json({ error: "gone" }, { status: 410 });
  const given = b.answers as Record<string, unknown>, answers: Record<string, string> = {};
  for (const o of poll.options as { id: string }[]) if (ANSWERS.includes(String(given[o.id]))) answers[o.id] = String(given[o.id]);
  if (Object.keys(answers).length !== (poll.options as unknown[]).length) return Response.json({ error: "bad_input" }, { status: 400 });
  const voter = "g:" + key;
  const { data: guests, error: e2 } = await db.from("poll_votes").select("voter").eq("poll_id", poll.id).is("user_id", null);
  if (e2) { console.error("poll votes failed", e2.message); return Response.json({ error: "failed" }, { status: 500 }); }
  if (guests.length >= MAX_GUESTS && !guests.some((g) => g.voter === voter)) return Response.json({ error: "full" }, { status: 429 });
  const { error: e3 } = await db.from("poll_votes").upsert({ poll_id: poll.id, voter, name, answers, updated_at: new Date().toISOString() }, { onConflict: "poll_id,voter" });
  if (e3) { console.error("poll vote failed", e3.message); return Response.json({ error: "failed" }, { status: 500 }); }
  return Response.json({ ok: true });
}
