// POST /api/inbound?key=...: Postmark sem pošle přeposlaný školní e-mail.
// Rodič se pozná podle adresy odesílatele, nalezené položky čekají v aplikaci na kontrolu.
import type { ImageInput, PdfInput } from "@/lib/extract";
import { ingest, saveSource, type SourceFile } from "@/lib/ingest";
import { NoLojzikError } from "@/lib/lojzik";
import { TooLongError } from "@/lib/msg-limits";
import { dictText } from "@/lib/i18n-dict";
import { forwardedTo } from "@/lib/mail-who.js";
import { mailAge, senderProven } from "@/lib/mail-auth.js";
import { sendMail } from "@/lib/mail-send";
import { sendToUser } from "@/lib/push";
import { remindSender } from "@/lib/senders";
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { S, normLang } from "@/lib/i18n-server";

export const maxDuration = 60;
/** Po kolika hodinách už na další pokus Postmarku nespoléhat */
const LAST_TRY = 4;

type PostmarkAttachment = { Name: string; Content: string; ContentType: string; ContentLength?: number };
type PostmarkInbound = {
  From?: string; FromFull?: { Email?: string }; ReplyTo?: string; Subject?: string;
  Date?: string; Headers?: { Name: string; Value: string }[];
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
  let found = await db.from("profiles").select("*").ilike("email", from.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle();
  if (!found.data && !found.error) found = await db.from("profiles").select("*").contains("sender_emails", [from]).limit(1).maybeSingle();
  // Výpadek databáze není neznámý odesílatel: Postmark zprávu pošle znovu
  if (found.error) { console.error("inbound profile failed", found.error.message); return Response.json({ ok: false }, { status: 500 }); }
  const profile = found.data;
  // Odpovídáme 200, aby Postmark zprávu neposílal znovu. Neznámý odesílatel se jen zapíše do logu.
  if (!profile) { console.warn("inbound: unknown sender"); await remindSender(db, from).catch((e) => console.error(e instanceof Error ? e.message : e)); return Response.json({ ok: true, matched: false }); }
  if (!emailAllowed(profile.email)) return Response.json({ ok: true, matched: false });

  const lang = normLang(profile.lang);
  const L = S[lang];
  const text = [mail.Subject ? L.subject + mail.Subject : "", mail.TextBody?.trim() || htmlToText(mail.HtmlBody || "")]
    .filter(Boolean).join("\n\n");
  const images: ImageInput[] = [];
  const pdfs: PdfInput[] = [];
  const kept: SourceFile[] = [];
  let skipped = 0; // přílohy, které číst neumíme (Word, tabulka, HEIC, moc velké)
  for (const a of mail.Attachments || []) {
    if ((a.ContentLength || a.Content.length) > 8_000_000) { skipped++; continue; }
    // Drobné obrázky (logo v podpisu, ikonky) nečteme a do limitu fotek nepočítáme
    if (/^image\//.test(a.ContentType) && Buffer.byteLength(a.Content || "", "base64") < 20_000) continue;
    const file = { data: Buffer.from(a.Content, "base64"), type: a.ContentType, name: a.Name || "" };
    if (a.ContentType === "application/pdf" && pdfs.length < 5) { pdfs.push({ data: a.Content }); kept.push(file); }
    else if (/^image\/(jpeg|png|webp|gif)$/.test(a.ContentType) && images.length < 10) {
      images.push({ media_type: a.ContentType as ImageInput["media_type"], data: a.Content }); kept.push(file);
    } else if (!/^(text\/(calendar|x-vcard|vcard|html|plain)|application\/(ics|pgp-signature|pkcs7-signature|x-pkcs7-signature|ms-tnef))\b/i.test(a.ContentType)) skipped++;
  }
  // Nic se nenašlo a příloha zůstala nepřečtená: dát vědět, jinak by e-mail tiše zmizel
  const subject = (mail.Subject || L.noSubject).slice(0, 80);
  const tellUnread = async () => {
    await sendToUser(db, profile.id, { title: dictText(lang, "mail.noReadH"), body: dictText(lang, "mail.noRead", subject), tag: "mail", url: "/" }).catch((x) => console.error(x));
    await sendMail(String(profile.email || from), "Re: " + (mail.Subject || L.noSubject).slice(0, 150), dictText(lang, "mail.noRead", subject));
  };

  // Od: si může kdokoli napsat jakékoli. Bez doložené schránky odesílatele se nic neuloží samo, jen se to nabídne ke schválení.
  const unverified = !senderProven(mail.Headers, from);
  const label = L.email + (mail.Subject || L.noSubject).slice(0, 120) + (unverified ? " (" + dictText(lang, "mail.unproven") + ")" : "");
  if (unverified) console.warn("inbound: sender not proven", mail.Headers?.some((h) => /^x-spam-tests$/i.test(h.Name)) ? "no match" : "no results");
  // Postmark nepřijatou zprávu posílá znovu, naposledy po 4 a 10 hodinách. Potom už by se ztratila: uloží se aspoň do archivu.
  const last = mailAge(mail.Date) >= LAST_TRY;
  // Jen nečitelná příloha a žádný text: AI nemá co číst, Lojzík zůstane
  if (skipped && !kept.length && !(mail.TextBody?.trim() || htmlToText(mail.HtmlBody || "").trim())) {
    if (!(await saveSource(db, profile.id, "email", label, text, "", kept))) return Response.json({ ok: false }, { status: 500 });
    await tellUnread();
    return Response.json({ ok: true, matched: true, unread: true });
  }
  try {
    const reading = ingest(db, profile, { text, images, pdfs, label, kind: "email", files: kept, recipients: forwardedTo(text), unverified });
    const r = last ? await Promise.race([reading, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), 45000))]) : await reading;
    if (skipped && !r.items.length && !r.receipts?.length && !r.receiptDuplicates?.length && !r.subs?.length && !r.cars && !r.blocked?.length && !r.same.length && !r.updated.length) await tellUnread();
    return Response.json({ ok: true, matched: true, found: r.items.length, saved: r.direct.length });
  } catch (e) {
    // Došli Lojzíci: e-mail aspoň uložíme do archivu, ať se neztratí (rodič ho najde v Hledání a zapíše ručně)
    if (e instanceof NoLojzikError) {
      if (!(await saveSource(db, profile.id, "email", label, text, "", kept))) return Response.json({ ok: false }, { status: 500 });
      return Response.json({ ok: true, matched: true, noLojzik: true });
    }
    // Moc dlouhý e-mail (lib/msg-limits.ts): nic se nečte ani neukládá, rodiči odpovíme hláškou
    if (e instanceof TooLongError) {
      await sendMail(from, "Re: " + (mail.Subject || L.noSubject).slice(0, 150), dictText(lang, "aiErr.too_long"));
      return Response.json({ ok: true, matched: true, tooLong: true });
    }
    console.error("inbound extract failed", e instanceof Error ? e.message : e);
    // Chvilkový výpadek AI nebo databáze: Postmark to zkusí znovu. Co přečíst nejde (vadná příloha) a poslední pokus = archiv a zpráva rodiči.
    const code = (e as { status?: number })?.status || 0;
    if (!last && !(code >= 400 && code < 500 && ![401, 403, 408, 409, 429].includes(code))) return Response.json({ ok: false, again: true }, { status: 500 });
    if (!(await saveSource(db, profile.id, "email", label, text, "", kept))) return Response.json({ ok: false }, { status: 500 });
    await sendToUser(db, profile.id, { title: dictText(lang, "mail.unreadH"), body: dictText(lang, "mail.unread", (mail.Subject || L.noSubject).slice(0, 80)), tag: "mail", url: "/" }).catch((x) => console.error(x));
    await sendMail(String(profile.email || from), "Re: " + (mail.Subject || L.noSubject).slice(0, 150), dictText(lang, "mail.unread", (mail.Subject || L.noSubject).slice(0, 80)));
    return Response.json({ ok: true, matched: true, unread: true });
  }
}
