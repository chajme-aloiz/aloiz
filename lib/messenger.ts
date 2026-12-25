// Facebook Messenger (Messenger Platform, stránka Aloiz). Běží jen na serveru.
// Proměnné: MESSENGER_PAGE_TOKEN (Secret), MESSENGER_VERIFY_TOKEN (Secret),
// MESSENGER_APP_SECRET (Secret; když chybí, použije se WHATSAPP_APP_SECRET – je to stejná Meta aplikace).
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Got } from "@/lib/chat";

export const GRAPH = "https://graph.facebook.com/" + (process.env.MESSENGER_API_VERSION || process.env.WHATSAPP_API_VERSION || "v23.0");
const token = () => process.env.MESSENGER_PAGE_TOKEN || "";
const MAX_TEXT = 2000; // Messenger víc znaků v jedné zprávě nepustí

/** Ověří podpis X-Hub-Signature-256, kterým Meta podepisuje každou zprávu tajným klíčem aplikace. */
export function validSignature(raw: string, header: string | null) {
  const secret = process.env.MESSENGER_APP_SECRET || process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(header.slice(7));
  return want.length === got.length && timingSafeEqual(want, got);
}

async function call(body: Record<string, unknown>) {
  return fetch(`${GRAPH}/me/messages?access_token=${encodeURIComponent(token())}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

/** Rozdělí dlouhý text na kusy do 2000 znaků, nejradši na konci řádku. */
export function chunks(text: string, max = MAX_TEXT): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = rest.lastIndexOf(" ", max);
    if (cut < max / 2) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/** Odpověď rodiči (jen do 24 hodin od jeho zprávy – Aloiz odpovídá hned, takže to stačí). */
export async function sendText(psid: string, text: string): Promise<boolean> {
  for (const part of chunks(text).slice(0, 4)) {
    const r = await call({ recipient: { id: psid }, messaging_type: "RESPONSE", message: { text: part } });
    if (!r.ok) { console.error("messenger send failed", r.status, (await r.text()).slice(0, 300)); return false; }
  }
  return true;
}

/** Označí zprávu jako přečtenou a ukáže „píše…“, než Aloiz odpoví. */
export async function typing(psid: string) {
  try {
    await call({ recipient: { id: psid }, sender_action: "mark_seen" });
    await call({ recipient: { id: psid }, sender_action: "typing_on" });
  } catch { /* nevadí */ }
}

/** Stáhne přílohu (fotku, soubor, hlasovku). Messenger dává přímý odkaz, který chvíli platí. */
export async function download(url: string, maxBytes: number): Promise<Got> {
  try {
    const r = await fetch(url);
    if (!r.ok) { console.error("messenger media download failed", r.status); return null; }
    const len = Number(r.headers.get("content-length") || 0);
    if (len && len > maxBytes) return "too_big";
    const data = Buffer.from(await r.arrayBuffer());
    if (data.length > maxBytes) return "too_big";
    return { data, type: (r.headers.get("content-type") || "").split(";")[0].trim() };
  } catch (e) {
    console.error("messenger media download failed", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Název souboru z odkazu (Messenger ho jinak neposílá). */
export function fileName(url: string) {
  try { return decodeURIComponent(new URL(url).pathname.split("/").pop() || ""); } catch { return ""; }
}
