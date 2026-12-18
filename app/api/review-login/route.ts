// POST /api/review-login: přihlášení recenzenta (Google Play apod.) jen zadáním e-mailu, bez otevírání schránky.
// Funguje JEN pro adresy v env REVIEW_EMAILS (výchozí aloiz-review@seznam.cz). Účet je běžný neplatící
// (4 Lojzíci), nic dalšího se mu nepřidává. Ostatní adresy dostanou {review:false} a přihlásí se odkazem jako dřív.
import { adminClient } from "@/lib/supabase-server";

const reviewEmails = () =>
  (process.env.REVIEW_EMAILS ?? "aloiz-review@seznam.cz").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email || "").trim().toLowerCase();
  if (!email || !reviewEmails().includes(email)) return Response.json({ review: false });
  const admin = adminClient();
  // Účet založit, když ještě není (chyba „už existuje“ nevadí)
  const c = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (c.error && !/already|exists|registered/i.test(c.error.message || "")) console.warn("review createUser", c.error.message);
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const token_hash = data?.properties?.hashed_token;
  if (error || !token_hash) {
    console.error("review generateLink failed", error?.message);
    return Response.json({ review: true, error: "failed" }, { status: 500 });
  }
  return Response.json({ review: true, token_hash });
}
