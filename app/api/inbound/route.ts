// POST /api/inbound?key=...: Postmark sem pošle přeposlaný školní e-mail.
// Rodič se pozná podle adresy odesílatele, nalezené položky čekají v aplikaci na kontrolu.
import type { ImageInput, PdfInput } from "@/lib/extract";
import { ingest, saveSource, type SourceFile } from "@/lib/ingest";
import { NoLojzikError } from "@/lib/lojzik";
import { TooLongError } from "@/lib/msg-limits";
import { dictText } from "@/lib/i18n-dict";
import { forwardedTo } from "@/lib/mail-who.js";
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { S, normLang } from "@/lib/i18n-server";

export const maxDuration = 60;

type PostmarkAttachment = { Name: string; Content: string; ContentType: string; ContentLength?: number };
type PostmarkInbound = {
  From?: string; FromFull?: { Email?: string }; ReplyTo?: string; Subject?: string;
  Headers?: { Name: string; Value: string }[];
  TextBody?: string; HtmlBody?: string; Attachments?: PostmarkAttachment[];
};

function htmlToText(html: string) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
}

// Vlastní adresy aplikace (adresa pro přeposílání), nikdy to není rodič.
function ownAddresses() {
  return [process.env.NEXT_PUBLIC_INBOUND_ADDRESS || "", "aloiz@aloiz.eu"].map(a => a.trim().toLowerCase()).filter(Boolean);
}
function emailOf(v: string) {
  const m = v.match(/[^\s<>"',;]+@[^\s<>"',;]+/);
  return m ? m[0].toLowerCase() : "";
}

export async function POST(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!process.env.INBOUND_SECRET || key !== process.env.INBOUND_SECRET) return new Response("forbidden", { status: 403 });

  let mail: PostmarkInbound;
  try { mail = await req.json(); } catch { return new Response("bad json", { status: 400 }); }

  let from = (mail.FromFull?.Email || mail.From || "").trim().toLowerCase();
  // Schránka aloiz@aloiz.eu přeposílá poštu do Postmarku. Kdyby při tom přepsala odesílatele
  // na sebe, hledáme původního odesílatele v Reply-To nebo X-Original-From.
  if (ownAddresses().includes(from)) {
    const h = (n: string) => mail.Headers?.find(x => x.Name.toLowerCase() === n)?.Value || "";
    from = [h("x-original-from"), mail.ReplyTo || ""].map(emailOf).find(a => a && !ownAddresses().includes(a)) || "";
    if (!from) { console.warn("inbound: mail from own mailbox"); return Response.json({ ok: true, matched: false }); }
  }
  const db = adminClient();

  // 1) Najít rodiče: hlavní e-mail účtu, nebo další adresa zapsaná v nastavení
  let { data: profile } = await db.from("profiles").select("*").ilike("email", from.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle();
  if (!profile) {
    const r = await db.from("profiles").select("*").contains("sender_emails", [from]).limit(1).maybeSingle();
    profile = r.data;
  }
  // Odpovídáme 200, aby Postmark zprávu neposílal znovu. Neznámý odesílatel se jen zapíše do logu.
  if (!profile) { console.warn("inbound: unknown sender"); return Response.json({ ok: true, matched: false }); }
  if (!emailAllowed(profile.email)) return Response.json({ ok: true, matched: false });

  const lang = normLang(profile.lang);
  const L = S[lang];
  const text = [mail.Subject ? L.subject + mail.Subject : "", mail.TextBody?.trim() || htmlToText(mail.HtmlBody || "")]
    .filter(Boolean).join("\n\n");
  const images: ImageInput[] = [];
  const pdfs: PdfInput[] = [];
  const kept: SourceFile[] = [];
  for (const a of mail.Attachments || []) {
    if ((a.ContentLength || a.Content.length) > 8_000_000) continue;
    // Drobné obrázky (logo v podpisu, ikonky) nečteme a do limitu fotek nepočítáme
    if (/^image\//.test(a.ContentType) && Buffer.byteLength(a.Content || "", "base64") < 20_000) continue;
    const file = { data: Buffer.from(a.Content, "base64"), type: a.ContentType, name: a.Name || "" };
    if (a.ContentType === "application/pdf" && pdfs.length < 5) { pdfs.push({ data: a.Content }); kept.push(file); }
    else if (/^image\/(jpeg|png|webp|gif)$/.test(a.ContentType) && images.length < 10) {
      images.push({ media_type: a.ContentType as ImageInput["media_type"], data: a.Content }); kept.push(file);
    }
  }

  try {
    const label = L.email + (mail.Subject || L.noSubject).slice(0, 120);
    const r = await ingest(db, profile, { text, images, pdfs, label, kind: "email", files: kept, recipients: forwardedTo(text) });
    return Response.json({ ok: true, matched: true, found: r.items.length, saved: r.direct.length });
  } catch (e) {
    // Došli Lojzíci: e-mail aspoň uložíme do archivu, ať se neztratí (rodič ho najde v Hledání a zapíše ručně)
    if (e instanceof NoLojzikError) {
      await saveSource(db, profile.id, "email", L.email + (mail.Subject || L.noSubject).slice(0, 120), text, "", kept);
      return Response.json({ ok: true, matched: true, noLojzik: true });
    }
    // Moc dlouhý e-mail (lib/msg-limits.ts): nic se nečte ani neukládá, rodiči odpovíme hláškou
    if (e instanceof TooLongError) {
      await replyMail(from, "Re: " + (mail.Subject || L.noSubject).slice(0, 150), dictText(lang, "aiErr.too_long"));
      return Response.json({ ok: true, matched: true, tooLong: true });
    }
    console.error("inbound extract failed", e instanceof Error ? e.message : e);
    return Response.json({ ok: false }, { status: 200 });
  }
}

/** Krátká odpověď rodiči přes Postmark (odesílatel jako u zpětné vazby: FEEDBACK_FROM). */
async function replyMail(to: string, subject: string, text: string) {
  const token = process.env.POSTMARK_SERVER_TOKEN, sender = (process.env.FEEDBACK_FROM || process.env.FEEDBACK_EMAIL || "").trim();
  if (!token || !sender || !to) return;
  try {
    const r = await fetch("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-Postmark-Server-Token": token },
      body: JSON.stringify({ From: "Aloiz <" + sender + ">", To: to, Subject: subject, TextBody: text, MessageStream: "outbound" }),
    });
    if (!r.ok) console.error("inbound reply failed", r.status, (await r.text()).slice(0, 200));
  } catch (e) { console.error("inbound reply failed", e instanceof Error ? e.message : e); }
}
