// POST /api/extract: aplikace pošle text, fotky nebo PDF, vrátí nalezené položky ke kontrole.
import { todayIn } from "@/lib/tz.js";
import { userTz } from "@/lib/user-tz";
import { extractItems, ExtractError, type FoundCar, type FoundReceipt, type FoundSub, type ImageInput, type Kid, type KnownCar, type KnownEvent, type PdfInput } from "@/lib/extract";
import { adminClient, emailAllowed, isAnon, userFromRequest } from "@/lib/supabase-server";
import { NoLojzikError, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { normLang } from "@/lib/i18n-server";
import { modulesOpen } from "@/lib/open-modules";
import { saveSource, type SourceFile } from "@/lib/ingest";
import { saveReceipts } from "@/lib/receipts";
import { saveSubs } from "@/lib/subs-server";
import { familyCars, saveCarEntries } from "@/lib/cars";
import { TooLongError, checkSize, tooLongResponse } from "@/lib/msg-limits";
import { TrialError, checkHuman, ipHash, releaseTrial, reserveTrial, trialLimits } from "@/lib/trial";

export const maxDuration = 60;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });

  let body: { text?: string; note?: string; images?: ImageInput[]; pdfs?: PdfInput[]; kids?: Kid[]; events?: KnownEvent[]; lang?: string; kind?: string; label?: string; human?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }

  const images = (body.images || []).filter((i) => IMAGE_TYPES.has(i.media_type) && typeof i.data === "string").slice(0, 10);
  const pdfs = (body.pdfs || []).filter((p) => typeof p.data === "string").slice(0, 5);
  const kids = (body.kids || []).filter((k) => k && typeof k.id === "string" && typeof k.name === "string").slice(0, 12);
  const events = (body.events || []).filter((e) => e && typeof e.id === "string" && typeof e.title === "string")
    .slice(0, 100).map((e) => ({
      id: e.id, title: e.title.slice(0, 140), date: String(e.date || ""), childId: String(e.childId || ""),
      type: String(e.type || "udalost"), time: String(e.time || ""), place: String(e.place || "").slice(0, 140),
      repeat: String(e.repeat || ""), until: String(e.until || ""),
      endDate: String(e.endDate || ""), endTime: String(e.endTime || ""),
    }));

  // Zkouška bez registrace: jedno čtení rozumně velké zprávy (lib/trial.ts)
  const trial = isAnon(user);
  const L = trialLimits();
  if (trial) {
    const text = String(body.text || ""), note = String(body.note || "");
    const pdfBytes = (body.pdfs || []).reduce((n, p) => n + (typeof p?.data === "string" ? p.data.length * 0.75 : 0), 0);
    if (images.length + pdfs.length > 1 || (body.images || []).length > L.images || (body.pdfs || []).length > L.pdfs
      || text.length > L.maxChars || note.length > L.maxNote || pdfBytes > L.maxPdfBytes) return Response.json({ error: "trial_big" }, { status: 413 });
  }
  // Limit velikosti pro všechny (lib/msg-limits.ts): moc dlouhé se nečte a Lojzík se nestrhne
  try { checkSize({ text: String(body.text || ""), note: String(body.note || ""), images, pdfs }); }
  catch (e) { if (e instanceof TooLongError) return tooLongResponse(e); throw e; }
  const db = adminClient();
  let reserved = false;
  try {
    const model = await needLojzik(db, user);
    if (trial) { await checkHuman(req, body.human); await reserveTrial(db, user.id, ipHash(req)); reserved = true; }
    const meter = newMeter();
    // Zkouška v testovacím období (lib/open-modules.ts): čtou se i Účtenky, Předplatné a Auto.
    // Registrovaným je čte a ukládá lib/ingest.ts, zkouška tudy nechodí, proto se ukládají tady.
    const mods = trial && modulesOpen();
    const found: Modules = { receipts: [], subs: [], car: [] };
    const cars = mods ? await familyCars(db, user.id) : null;
    const tz = await userTz(db, user.id);
    const items = await extractItems({ tz, kids, text: String(body.text || ""), note: String(body.note || ""), images, pdfs, events, lang: normLang(body.lang), model, meter,
      trial: trial ? { maxTokens: L.maxTokens } : undefined,
      onReceipts: mods ? (r) => { found.receipts = r; } : undefined,
      onSubs: mods ? (s) => { found.subs = s; } : undefined,
      car: cars ? { cars, on: (c) => { found.car = c; } } : undefined });
    const kind = ["foto", "pdf", "text", "hlas"].includes(String(body.kind)) ? String(body.kind) : images.length ? "foto" : pdfs.length ? "pdf" : "text";
    const usage = await spendLojzik(db, user.id, { kind, label: String(body.label || "") + (body.text ? ": " + String(body.text).slice(0, 120) : body.note ? ": " + String(body.note).slice(0, 120) : ""), meter });
    const saved = mods ? await saveModules(db, user.id, found, cars || [], usage, { kind, label: String(body.label || ""), text: String(body.text || ""), note: String(body.note || ""), images, pdfs, payDue: items.filter((i) => i.kind === "pay" && i.date).map((i) => i.date), lang: normLang(body.lang) }) : {};
    return Response.json({ items, usage, ...saved });
  } catch (e) {
    // Zkouška: moc velká zpráva (poznáno ještě před čtením) se nepočítá, jde to zkusit znovu s menší.
    // Výpadek AI (outage) pokus taky vrací.
    // Když AI už četla (i neúspěšně), pokus propadá, ať se limit nedá obcházet chybnými soubory.
    if (reserved && e instanceof ExtractError && (e.outage || e.code === "too_big" || e.code === "bad_input" || e.code === "rate_limited")) await releaseTrial(db, user.id).catch(() => {});
    if (e instanceof NoLojzikError) return Response.json({ error: "no_lojzik" }, { status: 402 });
    if (e instanceof TrialError) return Response.json({ error: e.code }, { status: e.code === "no_lojzik" ? 402 : e.code === "trial_busy" ? 429 : 403 });
    if (trial && e instanceof ExtractError && e.code === "too_big") return Response.json({ error: "trial_big" }, { status: 413 });
    const code = e instanceof ExtractError ? e.code : "failed";
    console.error("extract failed", code, e instanceof Error ? e.message : e);
    const status = code === "rate_limited" ? 429 : code === "bad_input" ? 400 : code === "refused" ? 422 : 500;
    return Response.json({ error: code }, { status });
  }
}

type Modules = { receipts: FoundReceipt[]; subs: FoundSub[]; car: FoundCar[] };

/** Uloží účtenky, předplatné a záznamy auta nalezené při zkoušce bez registrace. Chyba nezkazí přečtené události a úkoly. */
async function saveModules(db: ReturnType<typeof adminClient>, userId: string, found: Modules, cars: KnownCar[], usage: string | null,
  src: { kind: string; label: string; text: string; note: string; images: ImageInput[]; pdfs: PdfInput[]; payDue: string[]; lang: ReturnType<typeof normLang> }) {
  if (!found.receipts.length && !found.subs.length && !found.car.length) return {};
  const out: { sourceId?: string; rc?: number; sb?: number; car?: number } = {};
  try {
    const files: SourceFile[] = [
      ...src.pdfs.map((p) => ({ data: Buffer.from(p.data, "base64"), type: "application/pdf", name: "dokument.pdf" })),
      ...src.images.map((i) => ({ data: Buffer.from(i.data, "base64"), type: i.media_type, name: "fotka.jpg" })),
    ];
    const sourceId = await saveSource(db, userId, src.kind, src.label.slice(0, 140), src.text, src.note, files, found.receipts.length > 0 || found.subs.length > 0);
    if (sourceId) {
      out.sourceId = sourceId;
      if (usage) await db.from("ai_usage").update({ source_id: sourceId }).eq("id", usage);
    }
    // Připomínky (konec záruky, výpověď) patří prvnímu členovi, tedy tomu, kdo Aloize zkouší
    const kid = await db.from("children").select("id").eq("user_id", userId).order("created_at").limit(1).maybeSingle();
    const owner = (kid.data?.id as string | undefined) || "";
    const today = todayIn(await userTz(db, userId));
    if (found.receipts.length) out.rc = (await saveReceipts(db, userId, found.receipts, sourceId, owner, today, src.lang)).saved.length;
    if (found.subs.length) out.sb = (await saveSubs(db, userId, found.subs, sourceId, owner, today, src.lang, "dot", src.payDue)).length;
    if (found.car.length) out.car = await saveCarEntries(db, userId, found.car, cars, sourceId);
  } catch (e) {
    console.error("trial modules failed", e instanceof Error ? e.message : e);
  }
  return out;
}
