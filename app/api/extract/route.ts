// POST /api/extract: aplikace pošle text, fotky nebo PDF, vrátí nalezené položky ke kontrole.
import { extractItems, ExtractError, type ImageInput, type Kid, type KnownEvent, type PdfInput } from "@/lib/extract";
import { adminClient, emailAllowed, userFromRequest } from "@/lib/supabase-server";
import { NoLojzikError, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { normLang } from "@/lib/i18n-server";

export const maxDuration = 60;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });

  let body: { text?: string; note?: string; images?: ImageInput[]; pdfs?: PdfInput[]; kids?: Kid[]; events?: KnownEvent[]; lang?: string; kind?: string; label?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }

  const images = (body.images || []).filter((i) => IMAGE_TYPES.has(i.media_type) && typeof i.data === "string").slice(0, 6);
  const pdfs = (body.pdfs || []).filter((p) => typeof p.data === "string").slice(0, 2);
  const kids = (body.kids || []).filter((k) => k && typeof k.id === "string" && typeof k.name === "string").slice(0, 12);
  const events = (body.events || []).filter((e) => e && typeof e.id === "string" && typeof e.title === "string")
    .slice(0, 100).map((e) => ({
      id: e.id, title: e.title.slice(0, 140), date: String(e.date || ""), childId: String(e.childId || ""),
      type: String(e.type || "udalost"), time: String(e.time || ""), place: String(e.place || "").slice(0, 140),
      repeat: String(e.repeat || ""), until: String(e.until || ""),
      endDate: String(e.endDate || ""), endTime: String(e.endTime || ""),
    }));

  try {
    const db = adminClient();
    const model = await needLojzik(db, user);
    const meter = newMeter();
    const items = await extractItems({ kids, text: String(body.text || ""), note: String(body.note || ""), images, pdfs, events, lang: normLang(body.lang), model, meter });
    const kind = ["foto", "pdf", "text", "hlas"].includes(String(body.kind)) ? String(body.kind) : images.length ? "foto" : pdfs.length ? "pdf" : "text";
    const usage = await spendLojzik(db, user.id, { kind, label: String(body.label || "") + (body.text ? ": " + String(body.text).slice(0, 120) : body.note ? ": " + String(body.note).slice(0, 120) : ""), meter });
    return Response.json({ items, usage });
  } catch (e) {
    if (e instanceof NoLojzikError) return Response.json({ error: "no_lojzik" }, { status: 402 });
    const code = e instanceof ExtractError ? e.code : "failed";
    console.error("extract failed", code, e instanceof Error ? e.message : e);
    const status = code === "rate_limited" ? 429 : code === "bad_input" ? 400 : code === "refused" ? 422 : 500;
    return Response.json({ error: code }, { status });
  }
}
