// POST /api/share: fotka nebo PDF nasdílené do Aloize z jiné aplikace (Sdílet > Aloiz).
// Aplikace pošle soubory a poznámku a vrátí se na Dnes s horním stavem čtení.
// Po dokončení přijde výsledek do otevřené aplikace.
import { after } from "next/server";
import { adminClient, emailAllowed, userFromRequest, isAnon, registerOnly } from "@/lib/supabase-server";
import { ingest, type Profile, type SourceFile } from "@/lib/ingest";
import { isTarget, type ImageInput, type PdfInput } from "@/lib/extract";
import { againToken, NoLojzikError } from "@/lib/lojzik";
import { TooLongError, checkSize, tooLongResponse } from "@/lib/msg-limits";
import { broadcastNews } from "@/lib/news";
import { pushConfigured, sendToUser } from "@/lib/push";
import { S, normLang } from "@/lib/i18n-server";
import { blockedText } from "@/lib/own-entries.js";
import { dictText } from "@/lib/i18n-dict";

export const maxDuration = 60;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  if (isAnon(user)) return registerOnly(); // zkouška bez registrace
  if (!emailAllowed(user.email)) return Response.json({ error: "not_allowed" }, { status: 403 });

  // bg = fotka, text nebo hlasovka z obrazovky Přidat (čtení na pozadí, apka mezitím jde používat)
  let body: { note?: string; label?: string; images?: ImageInput[]; pdfs?: (PdfInput & { name?: string })[]; bg?: boolean; shared?: boolean; text?: string; kind?: string; target?: string; again?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "bad_input" }, { status: 400 }); }
  const images = (body.images || []).filter((i) => IMAGE_TYPES.has(i.media_type) && typeof i.data === "string").slice(0, 10)
    .map((i) => ({ media_type: i.media_type, data: i.data, ...(/^\d{4}-\d\d-\d\d$/.test(String(i.day || "")) ? { day: String(i.day) } : {}) }));
  const pdfs = (body.pdfs || []).filter((p) => typeof p.data === "string").slice(0, 5);
  const bg = body.bg === true;
  const text = bg ? String(body.text || "").slice(0, 20000) : "";
  if (!images.length && !pdfs.length && !text.trim()) return Response.json({ error: "bad_input" }, { status: 400 });

  // Kam to zapsat, když to člověk vybral sám (řada ikon v Přidat, okno „Kam s tím?“)
  const target = isTarget(body.target) ? body.target : undefined;
  const again = String(body.again || "").slice(0, 200);
  const note = String(body.note || "").slice(0, 2000);
  // Limit velikosti (lib/msg-limits.ts): moc dlouhé aplikace ohlásí hned, nic se nečte ani nestrhne
  try { checkSize({ text, note, images, pdfs }); }
  catch (e) { if (e instanceof TooLongError) return tooLongResponse(e); throw e; }

  const db = adminClient();
  const { data: profile } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (!profile) return Response.json({ error: "login" }, { status: 401 });

  const label = String(body.label || "").slice(0, 140);
  const files: SourceFile[] = [
    ...pdfs.map((p) => ({ data: Buffer.from(p.data, "base64"), type: "application/pdf", name: String(p.name || "dokument.pdf").slice(0, 120) })),
    ...images.map((i, k) => ({ data: Buffer.from(i.data, "base64"), type: i.media_type, name: "fotka" + (images.length > 1 ? "-" + (k + 1) : "") + ".jpg" })),
  ];

  after(async () => {
    let n = 0, rc = 0, sb = 0, car = 0, kr = 0, ex = 0, wk = 0, hb = 0, wkAsk: { id: string; kid: string; k: string; d: string; s: string; x: string }[] = [], blocked: string[] = [], into: { m: string; n: number; id?: string; url?: string }[] = [], asks: NonNullable<Parameters<typeof broadcastNews>[1]["asks"]> = [], u = "", src = "", duplicate = false, timetable = false, notificationUrl = "/", result: "added" | "same" | "none" | "fail" | "noLojzik" = "fail";
    try {
      const kind = pdfs.length ? "pdf" : images.length ? "foto" : body.kind === "hlas" ? "hlas" : "text";
      const r = await ingest(db, profile as Profile, { text, note, images, pdfs: pdfs.map((p) => ({ data: p.data })), files, label, kind, target, again, timetable: true });
      n = r.direct.length + r.updated.length + r.review.length;
      rc = r.receipts?.length || 0;
      duplicate = !!r.receiptDuplicates?.length;
      sb = r.subs?.length || 0;
      car = r.cars || 0;
      kr = r.chron?.n || 0;
      ex = r.expenses?.n || 0;
      wk = r.work?.n || 0;
      hb = (r.habits?.n || 0) + (r.own?.find((p) => p.m === "hb")?.n || 0);
      wkAsk = (r.workAsk || []).filter((w) => r.direct.some((i) => i.id === w.id));
      blocked = r.blocked || [];
      into = (r.places || []).map((p) => ({ m: p.m, n: p.n, ...(p.id ? { id: p.id } : {}), ...(p.url ? { url: p.url } : {}) }));
      asks = (r.asks || []).filter((a) => r.direct.some((i) => i.id === a.id));
      notificationUrl = r.notificationUrl || "/";
      src = r.sourceId || "";
      result = n || rc || sb || car || kr || ex || wk || hb || into.length ? "added" : (r.receiptDuplicates?.length || r.same.length) ? "same" : "none";
      timetable = !!r.timetable;
      if ((result === "none" || timetable) && !target && !blocked.length && r.usage) u = againToken(profile.id, r.usage);
    } catch (e) {
      result = e instanceof NoLojzikError ? "noLojzik" : "fail";
      console.error("share failed", e instanceof Error ? e.message : e);
    }
    // Otevřená aplikace ukáže výsledek; uložené záznamy se neoznamují push notifikací.
    await broadcastNews([profile.id], { n, share: result, url: notificationUrl, ...(rc ? { rc } : {}), ...(sb ? { sb } : {}), ...(car ? { car } : {}), ...(kr ? { kr } : {}), ...(ex ? { ex } : {}), ...(wk ? { wk } : {}), ...(hb ? { hb } : {}), ...(wkAsk.length ? { wkAsk } : {}), ...(into.length ? { into } : {}), ...(asks.length ? { asks } : {}), ...(blocked.length ? { blocked } : {}), ...(u ? { u } : {}), ...(duplicate ? { duplicate: true } : {}), ...(timetable ? { rz: 1 } : {}), ...(bg ? { bg: 1 } : {}), ...(bg && src ? { src } : {}) });
    // Po sdílení se aplikace zavře: když se nic neuložilo, jinak by se to rodič nedozvěděl (public/sw.js to v otevřené aplikaci neukáže)
    if (body.shared === true && (["none", "fail", "noLojzik"].includes(result) || blocked.length || timetable) && pushConfigured()) {
      const lang = normLang(profile.lang), L = S[lang];
      const line = blocked.length && result !== "fail" ? blockedText(blocked[0], (k: string, ...a: string[]) => dictText(lang, k, ...a)) : timetable ? dictText(lang, "tt.found") : result === "none" ? L.shareNone : result === "noLojzik" ? L.shareNoLojzik : L.shareFail;
      await sendToUser(db, profile.id, { title: line, body: label, tag: "share-fail", url: timetable ? "/?go=timetable" : blocked.includes("ex.needOk") ? "/?vydaje=1" : "/" }).catch(() => 0);
    }
  });
  return Response.json({ ok: true }, { status: 202 });
}
