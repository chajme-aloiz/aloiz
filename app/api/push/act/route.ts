// POST /api/push/act: co rodič udělal s upozorněním.
//  { done: <lístek> }              Hotovo přímo v upozornění (service worker, bez přihlášení, viz lib/push-act.ts)
//  { item, occ, kind, at }         Odložit: přihlášenému rodiči se upozornění pošle znovu v čase at (ms)
import { adminClient, isAnon, registerOnly, userFromRequest } from "@/lib/supabase-server";
import { accessFor, inScope, privateToOtherUser, scopeOf } from "@/lib/family";
import { addDays, parseSnooze, snoozeKey } from "@/lib/notify";
import { readDoneTicket } from "@/lib/push-act";
import { markAuthor } from "@/lib/item-author";
import { isRepeat } from "@/lib/repeat.js";
import { markHabitDone } from "@/lib/habits-server";

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  return b?.done ? markDone(b.done) : snooze(req, b);
}

async function markDone(token: unknown) {
  const t = readDoneTicket(token);
  if (!t) return bad("ticket", 403);
  const db = adminClient();
  // Rodič mohl mezitím z rodiny odejít nebo přijít o právo měnit záznamy
  const [scope, access] = await Promise.all([scopeOf(db, t.u), accessFor(db, t.u)]);
  if (!access.full) return bad("read", 403);
  if (t.k === "h") {
    const r = await markHabitDone(db, t.u, t.i, t.o);
    return r === "ok" ? Response.json({ ok: true }) : bad(r, r === "gone" ? 404 : 500);
  }
  const { data: it, error } = await inScope(db.from("items").select("*").eq("id", t.i), scope, "child_id").maybeSingle();
  if (error) { console.error("push done", error.message); return bad("db", 500); }
  if (!it || it.type === "udalost" || privateToOtherUser(it, t.u)) return bad("gone", 404);
  const patch: { done?: boolean; done_dates?: string[] } = {};
  if (isRepeat(it.repeat_rule)) {
    // Stejně jako v aplikaci: u opakovaného úkolu jen tento termín, staré termíny se zahazují
    const old = addDays(new Date().toISOString().slice(0, 10), -120);
    patch.done_dates = [...new Set([...((it.done_dates as string[] | null) || []), t.o])].filter((d) => d >= old).sort();
  } else patch.done = true;
  const up = await db.from("items").update(patch).eq("id", it.id);
  if (up.error) { console.error("push done", up.error.message); return bad("db", 500); }
  if (patch.done && !it.done) await markAuthor(db, it.id, t.u, "done");
  return Response.json({ ok: true });
}

async function snooze(req: Request, b: { item?: unknown; occ?: unknown; kind?: unknown; at?: unknown }) {
  const user = await userFromRequest(req);
  if (!user) return bad("login", 401);
  if (isAnon(user)) return registerOnly();
  const key = snoozeKey(b?.kind === "p" || b?.kind === "h" ? b.kind : "i", String(b?.item || ""), String(b?.occ || ""));
  const at = Number(b?.at), now = Date.now();
  if (!parseSnooze(key) || !(at > now - 60_000) || at > now + 366 * 86400_000) return bad("bad");
  const { error } = await adminClient().from("notify_log")
    .upsert({ user_id: user.id, key, sent_at: new Date(at).toISOString() }, { onConflict: "user_id,key" });
  if (error) { console.error("snooze", error.message); return bad("db", 500); }
  return Response.json({ ok: true });
}
