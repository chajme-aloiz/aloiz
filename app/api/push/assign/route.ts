// POST /api/push/assign { ids: [...] }: rodič přidělil položky jinému dospělému z rodiny,
// dal někomu na starost, kdo to vyřeší, nebo si to vzal sám. Upozornění dostanou ti, koho se to týká
// (každé jen jednou).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { pushConfigured, sendToUser } from "@/lib/push";
import { S, normLang } from "@/lib/i18n-server";
import { scopeOf, seesMember, type Access } from "@/lib/family";

type Member = { user_id: string; self_child_id: string | null; display_name: string | null; role?: string; kids?: string[] };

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
  // Sloupce role a kids přibyly se spoluprace.sql; bez nich se načte starý tvar
  const load = (table: string, cols: string, old: string, col: string, val: string | string[]) => {
    const q = (c: string) => (Array.isArray(val) ? db.from(table).select(c).eq("family_id", scope.val).in(col, val) : db.from(table).select(c).eq(col, val));
    return q(cols).then((r) => (r.error ? q(old) : r));
  };
  const [mres, ires] = await Promise.all([
    load("family_members", "user_id,self_child_id,display_name,role,kids", "user_id,self_child_id,display_name", "family_id", scope.val),
    load("items", "id,title,type,child_id,handler_id,due_date,due_time,done", "id,title,type,child_id,due_date,due_time,done", "id", ids),
  ]);
  const members = (mres.data || []) as unknown as Member[];
  const items = (ires.data || []) as unknown as { id: string; title: string; type: string; child_id: string | null; handler_id?: string; due_date: string; due_time: string; done: boolean }[];
  const me = members.find((m) => m.user_id === user.id);
  const others = members.filter((m) => m.user_id !== user.id);
  const byChild = new Map(others.filter((m) => m.self_child_id).map((m) => [m.self_child_id as string, m.user_id]));
  const access = (m: Member): Access => ({ full: m.role !== "read", kids: m.role === "read" ? m.kids || [] : [], self: m.self_child_id || "" });
  const langs = new Map<string, ReturnType<typeof normLang>>();
  const langOf = async (id: string) => {
    if (!langs.has(id)) { const { data: p } = await db.from("profiles").select("lang").eq("id", id).maybeSingle(); langs.set(id, normLang(p?.lang)); }
    return langs.get(id)!;
  };
  let sent = 0;
  const notify = async (target: string, key: string, it: (typeof items)[number], title: (L: (typeof S)["cs"], who: string) => string) => {
    const { data: fresh } = await db.from("notify_log")
      .upsert({ user_id: target, key }, { onConflict: "user_id,key", ignoreDuplicates: true }).select("key");
    if (!fresh?.length) return;
    const L = S[await langOf(target)];
    const who = String(me?.display_name || "").trim() || L.someone;
    const when = [it.due_date ? it.due_date.split("-").reverse().map(Number).slice(0, 2).join(". ") + "." : "", it.due_time || ""].filter(Boolean).join(" ");
    sent += await sendToUser(db, target, { title: title(L, who), body: it.title + (when ? " · " + when : ""), tag: "assign-" + it.id });
  };
  for (const it of items) {
    if (it.done) continue;
    // Položka patří jinému dospělému
    const owner = it.child_id ? byChild.get(it.child_id) : undefined;
    if (owner) await notify(owner, "assign:" + it.id + ":" + it.child_id, it, (L, who) => (it.type === "udalost" ? L.assignEvent(who) : L.assignTask(who)));
    const h = it.handler_id || "";
    if (!h) continue;
    if (h === me?.self_child_id) {
      // Vzal si to sám: ať to ostatní dospělí, kteří položku vidí, už neřeší
      for (const m of others) if (seesMember(access(m), it.child_id)) await notify(m.user_id, "took:" + it.id + ":" + h, it, (L, who) => L.handleTook(who));
    } else {
      // Dal to na starost někomu jinému s účtem
      const target = byChild.get(h);
      if (target && target !== owner) await notify(target, "handle:" + it.id + ":" + h, it, (L, who) => L.handleYou(who));
    }
  }
  return Response.json({ sent });
}
