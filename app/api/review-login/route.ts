// POST /api/review-login: přihlášení recenzenta (Google Play apod.) jen zadáním e-mailu, bez otevírání schránky.
// Funguje JEN pro adresy v env REVIEW_EMAILS (výchozí aloiz-review@seznam.cz). Účet má 10 Lojzíků
// Je-li nastavené env REVIEW_CODE, chce i kód: bez něj vrátí {review:true, code:true} a apka se na něj zeptá.
// a všechny placené moduly (lib/review.ts). Ostatní adresy dostanou {review:false} a přihlásí se odkazem jako dřív.
import { adminClient } from "@/lib/supabase-server";
import { createHash, timingSafeEqual } from "node:crypto";
import { reviewEmails } from "@/lib/review";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email || "").trim().toLowerCase();
  if (!email || !reviewEmails().includes(email)) return Response.json({ review: false });
  const code = (process.env.REVIEW_CODE || "").trim();
  if (code) {
    const given = String(body?.code || "").trim();
    if (!given) return Response.json({ review: true, code: true });
    const sum = (s: string) => createHash("sha256").update(s).digest();
    if (!timingSafeEqual(sum(given), sum(code))) {
      await new Promise((ok) => setTimeout(ok, 1500)); // zpomalit hádání
      return Response.json({ review: true, code: true, error: "bad_code" }, { status: 403 });
    }
  }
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
