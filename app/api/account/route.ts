// DELETE /api/account: zruší účet přihlášeného rodiče a smaže všechna jeho data (lib/account.ts).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { deleteAccount } from "@/lib/account";

export async function DELETE(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!(await deleteAccount(adminClient(), user))) return Response.json({ error: "failed" }, { status: 500 });
  return Response.json({ ok: true });
}

// POST /api/account: po registraci ze zkoušky (anonymní účet → e-mail nebo Google) zapíše e-mail do profilu,
// ať funguje přeposílání e-mailů a WhatsApp. Profil anonymního účtu vznikl bez e-mailu.
export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (user.is_anonymous || !user.email) return Response.json({ ok: false });
  const r = await adminClient().from("profiles").update({ email: user.email.toLowerCase() }).eq("id", user.id).is("email", null);
  if (r.error) console.error("profile email sync failed", r.error.message);
  return Response.json({ ok: !r.error });
}
