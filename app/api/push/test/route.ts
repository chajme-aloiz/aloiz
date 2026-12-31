// POST /api/push/test: pošle přihlášenému rodiči zkušební upozornění s dnešním souhrnem.
// Tělo může nést {endpoint} tohoto zařízení: odpověď pak řekne, jak dopadlo právě tady
// (here: ok | gone | fail | missing = zařízení u tohoto účtu není uložené).
import { safeTz } from "@/lib/tz.js";
import { adminClient, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { accessFor, kidsAsSeenBy, inScope, privateToOtherUser, scopeOf, seesItem } from "@/lib/family";
import { pushConfigured, sendToUserDetailed } from "@/lib/push";
import { dayDigest, localNow, type Item, type Kid } from "@/lib/notify";
import { S, normLang } from "@/lib/i18n-server";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!pushConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const mine = typeof b?.endpoint === "string" ? b.endpoint : "";
  const db = adminClient();
  const scope = await scopeOf(db, user.id);
  const [{ data: profile }, { data: kids }, { data: all }, acc] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    inScope(db.from("children").select("id,name"), scope, "id"),
    inScope(db.from("items").select("*"), scope, "child_id").neq("due_date", ""),
    accessFor(db, user.id),
  ]);
  const items = (all || []).filter((i) => !privateToOtherUser(i, user.id) && seesItem(acc, i));
  const day = localNow(new Date(), safeTz(profile?.tz)).date;
  const lang = normLang(profile?.lang);
  const body = dayDigest((items || []) as Item[], await kidsAsSeenBy(db, user.id, (kids || []) as Kid[], lang), day, lang);
  const r = await sendToUserDetailed(db, user.id, {
    title: S[lang].testTitle,
    body: body ? S[lang].testBody + body : S[lang].testEmpty,
    tag: "test",
  });
  const hit = mine ? r.results.find((x) => x.endpoint === mine) : undefined;
  const here = !mine ? "" : hit ? hit.status : "missing";
  // others = kolik jiných zařízení zprávu převzalo
  return Response.json({ sent: r.ok, total: r.total, here, code: hit?.code, others: r.ok - (hit?.status === "ok" ? 1 : 0) });
}
