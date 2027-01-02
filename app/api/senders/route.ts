// Další adresy pro přeposílání e-mailů (lib/senders.ts).
// GET: adresy, které čekají na potvrzení. POST {add|drop}: přidá adresu a pošle na ni odkaz (i znovu), nebo ji odebere.
// POST {token}: potvrzení ze stránky /adresa/<kód>, bez přihlášení (schránku může číst jiný telefon).
import { z } from "zod";
import { mailList } from "@/lib/mail-who.js";
import { askSender, confirmSender, dropSender, waiting } from "@/lib/senders";
import { adminClient, isAnon, registerOnly, userFromRequest } from "@/lib/supabase-server";

const Body = z.union([z.object({ token: z.string().max(100) }), z.object({ add: z.string().max(254) }), z.object({ drop: z.string().max(254) })]);
const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return fail("login", 401);
  return Response.json({ waiting: await waiting(adminClient(), user.id) });
}

export async function POST(req: Request) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("bad_input", 400);
  const db = adminClient();
  if ("token" in b.data) {
    const r = await confirmSender(db, b.data.token);
    return r === "gone" ? fail(r, 410) : Response.json({ ok: true, own: r === "own" });
  }
  const user = await userFromRequest(req);
  if (!user) return fail("login", 401);
  if (isAnon(user)) return registerOnly();
  const { data: p, error } = await db.from("profiles").select("id,email,lang,sender_emails").eq("id", user.id).maybeSingle();
  if (error || !p) return fail("failed", 500);
  if ("drop" in b.data) await dropSender(db, p, b.data.drop.trim().toLowerCase());
  else {
    const { list, bad } = mailList(b.data.add);
    if (list.length !== 1 || bad.length) return fail("bad", 400);
    const e = await askSender(db, p, list[0]);
    if (e) return Response.json({ error: e, waiting: await waiting(db, user.id) }, { status: e === "send" ? 502 : 409 });
  }
  return Response.json({ ok: true, waiting: await waiting(db, user.id) });
}
