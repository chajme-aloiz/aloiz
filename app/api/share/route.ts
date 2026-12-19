// POST /api/share: fotka nebo PDF nasdílené do Aloize z jiné aplikace (Sdílet > Aloiz).
// Aplikace pošle soubory a poznámku a vrátí se na Dnes s horním stavem čtení.
// Po dokončení přijde upozornění s výsledkem (do otevřené aplikace i do telefonu).
import { after } from "next/server";
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { ingest, type Profile, type SourceFile } from "@/lib/ingest";
import type { ImageInput, PdfInput } from "@/lib/extract";
import { NoLojzikError } from "@/lib/lojzik";
import { TooLongError, checkSize } from "@/lib/msg-limits";
import { broadcastNews } from "@/lib/news";
import { pushConfigured, sendToUser } from "@/lib/push";
import { S, RC, normLang } from "@/lib/i18n-server";
import { subsSaved } from "@/lib/subs-server";
// Modul Auto: hláška zatím jen česky (ČEKÁ NA PŘEKLAD)
const CAR_SAVED = (n: number) => n > 1 ? "Zapsal jsem " + n + (n < 5 ? " záznamy" : " záznamů") + " do auta" : "Zapsal jsem to do auta";

export const maxDuration = 60;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });

  // bg = fotka, text nebo hlasovka z obrazovky Přidat (čtení na pozadí, apka mezitím jde používat)
  let body: { note?: string; label?: string; images?: ImageInput[]; pdfs?: (PdfInput & { name?: string })[]; bg?: boolean; text?: string; kind?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const images = (body.images || []).filter((i) => IMAGE_TYPES.has(i.media_type) && typeof i.data === "string").slice(0, 10);
  const pdfs = (body.pdfs || []).filter((p) => typeof p.data === "string").slice(0, 5);
  const bg = body.bg === true;
  const text = bg ? String(body.text || "").slice(0, 20000) : "";
  if (!images.length && !pdfs.length && !text.trim()) return Response.json({ error: "bad_input" }, { status: 400 });

  const note = String(body.note || "").slice(0, 2000);
  // Limit velikosti (lib/msg-limits.ts): moc dlouhé aplikace ohlásí hned, nic se nečte ani nestrhne
  try { checkSize({ text, note, images, pdfs }); }
  catch (e) { if (e instanceof TooLongError) return Response.json({ error: "too_long" }, { status: 413 }); throw e; }

  const db = adminClient();
  const { data: profile } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (!profile) return Response.json({ error: "login" }, { status: 401 });

  const label = String(body.label || "").slice(0, 140);
  const files: SourceFile[] = [
    ...pdfs.map((p) => ({ data: Buffer.from(p.data, "base64"), type: "application/pdf", name: String(p.name || "dokument.pdf").slice(0, 120) })),
    ...images.map((i, k) => ({ data: Buffer.from(i.data, "base64"), type: i.media_type, name: "fotka" + (images.length > 1 ? "-" + (k + 1) : "") + ".jpg" })),
  ];

  after(async () => {
    const L = S[normLang(profile.lang)];
    let n = 0, rc = 0, sb = 0, car = 0, notificationUrl = "/", result: "added" | "same" | "none" | "fail" | "noLojzik" = "fail";
    try {
      const kind = pdfs.length ? "pdf" : images.length ? "foto" : body.kind === "hlas" ? "hlas" : "text";
      const r = await ingest(db, profile as Profile, { text, note, images, pdfs: pdfs.map((p) => ({ data: p.data })), files, label, kind, push: false });
      n = r.direct.length + r.updated.length + r.review.length;
      rc = r.receipts?.length || 0;
      sb = r.subs?.length || 0;
      car = r.cars || 0;
      notificationUrl = r.notificationUrl || "/";
      result = n || rc || sb || car ? "added" : r.same.length ? "same" : "none";
    } catch (e) {
      result = e instanceof NoLojzikError ? "noLojzik" : "fail";
      console.error("share failed", e instanceof Error ? e.message : e);
    }
    // Otevřená aplikace ukáže hlášku dole, zavřená dostane upozornění (jen jeden řádek, bez dalšího textu)
    await broadcastNews([profile.id], { n, share: result, url: notificationUrl, ...(rc ? { rc } : {}), ...(sb ? { sb } : {}), ...(car ? { car } : {}), ...(bg ? { bg: 1 } : {}) });
    if (pushConfigured()) {
      const total = n + rc + sb + car;
      const moduleDetails = [
        rc ? RC[normLang(profile.lang)].saved(rc) : "",
        sb ? subsSaved(sb) : "",
        car ? CAR_SAVED(car) : "",
      ].filter(Boolean);
      const line = n && total > n ? L.shareAdded(total) + " · " + moduleDetails.join(" · ")
        : rc && !n ? RC[normLang(profile.lang)].saved(rc)
        : sb && !n ? subsSaved(sb)
        : car && !n ? CAR_SAVED(car)
        : result === "added" ? L.shareAdded(n)
        : result === "same" ? L.shareSame
        : result === "none" ? L.shareNone
        : result === "noLojzik" ? L.shareNoLojzik
        : L.shareFail;
      await sendToUser(db, profile.id, { title: line, body: "", tag: "share", url: result === "added" ? notificationUrl : "/" }).catch(() => 0);
    }
  });
  return Response.json({ ok: true }, { status: 202 });
}
