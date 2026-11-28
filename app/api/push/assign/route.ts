// POST /api/push/assign { ids: [...] }: rodič přidělil položky jinému dospělému z rodiny.
// Tomu přijde upozornění (každé přidělení jen jednou).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { pushConfigured, sendToUser } from "@/lib/push";
import { S, normLang } from "@/lib/i18n-server";
import { scopeOf } from "@/lib/family";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!pushConfigured()) return Response.json({ sent: 0 });
  const body = await req.json().catch(() => ({}));
  const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).slice(0, 50);
  if (!ids.length) return Response.json({ sent: 0 });

  const db = adminClient();
  const scope = await scopeOf(db, user.id);
  if (scope.col !== "family_id") return Response.json({ sent: 0 });
  const [{ data: members }, { data: items }] = await Promise.all([
    db.from("family_members").select("user_id,self_child_id,display_name").eq("family_id", scope.val),
    db.from("items").select("id,title,type,child_id,due_date,due_time,done").eq("family_id", scope.val).in("id", ids),
  ]);
  const me = (members || []).find((m) => m.user_id === user.id);
  const byChild = new Map((members || []).filter((m) => m.self_child_id && m.user_id !== user.id).map((m) => [m.self_child_id as string, m.user_id as string]));
  let sent = 0;
  for (const it of items || []) {
    const target = it.child_id ? byChild.get(it.child_id) : undefined;
    if (!target || it.done) continue;
    const { data: fresh } = await db.from("notify_log")
      .upsert({ user_id: target, key: "assign:" + it.id + ":" + it.child_id }, { onConflict: "user_id,key", ignoreDuplicates: true })
      .select("key");
    if (!fresh?.length) continue;
    const { data: p } = await db.from("profiles").select("lang").eq("id", target).maybeSingle();
    const L = S[normLang(p?.lang)];
    const who = String(me?.display_name || "").trim() || L.someone;
    const when = [it.due_date ? it.due_date.split("-").reverse().map(Number).slice(0, 2).join(". ") + "." : "", it.due_time || ""].filter(Boolean).join(" ");
    sent += await sendToUser(db, target, {
      title: it.type === "udalost" ? L.assignEvent(who) : L.assignTask(who),
      body: it.title + (when ? " · " + when : ""),
      tag: "assign-" + it.id,
    });
  }
  return Response.json({ sent });
}
