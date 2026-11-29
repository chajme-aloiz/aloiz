// Přepis hlasové zprávy na text. Claude zvuk neposlouchá, proto přepis dělá služba se Whisperem.
// Výchozí je Groq (zdarma s denním limitem), funguje i OpenAI nebo jiná služba se stejným rozhraním.
// Proměnné: TRANSCRIBE_API_KEY (povinná), TRANSCRIBE_URL, TRANSCRIBE_MODEL (volitelné).
import type { Lang } from "./i18n-server";

const DEFAULT_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const DEFAULT_MODEL = "whisper-large-v3-turbo";
/** Limit velikosti nahrávky (Vercel přijme nejvýš 4,5 MB, z WhatsAppu stahujeme sami). */
export const MAX_AUDIO_BYTES = 20_000_000;

export const transcribeOn = () => !!process.env.TRANSCRIBE_API_KEY;

export class TranscribeError extends Error {
  constructor(public code: "not_configured" | "rate_limited" | "too_big" | "failed", message: string) { super(message); }
}

const EXT: Record<string, string> = {
  "audio/ogg": "ogg", "audio/opus": "ogg", "audio/webm": "webm", "video/webm": "webm", "audio/mp4": "m4a", "audio/x-m4a": "m4a",
  "audio/m4a": "m4a", "audio/aac": "m4a", "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
  "audio/flac": "flac", "video/mp4": "mp4", "audio/amr": "amr",
};
export const audioExt = (type: string) => EXT[type.split(";")[0].trim().toLowerCase()] || "";

/**
 * Přepíše nahrávku. lang je jazyk rodiče (zpřesní přepis krátkých vět),
 * hints jsou jména členů rodiny a přezdívky, aby je přepis napsal správně.
 */
export async function transcribe(data: Buffer | Uint8Array, type: string, lang: Lang, hints: string[] = []): Promise<string> {
  const key = process.env.TRANSCRIBE_API_KEY;
  if (!key) throw new TranscribeError("not_configured", "TRANSCRIBE_API_KEY chybí");
  if (data.byteLength > MAX_AUDIO_BYTES) throw new TranscribeError("too_big", "Nahrávka je moc velká");
  const ext = audioExt(type) || "ogg";
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(data)], { type: type.split(";")[0] || "audio/ogg" }), "voice." + ext);
  form.append("model", process.env.TRANSCRIBE_MODEL || DEFAULT_MODEL);
  form.append("language", lang);
  form.append("response_format", "json");
  form.append("temperature", "0");
  const names = [...new Set(hints.map((s) => s.trim()).filter(Boolean))].join(", ").slice(0, 400);
  if (names) form.append("prompt", names + ".");

  const r = await fetch(process.env.TRANSCRIBE_URL || DEFAULT_URL, { method: "POST", headers: { Authorization: "Bearer " + key }, body: form });
  if (r.status === 429) throw new TranscribeError("rate_limited", "Moc přepisů");
  if (r.status === 413) throw new TranscribeError("too_big", "Nahrávka je moc velká");
  if (!r.ok) throw new TranscribeError("failed", "Přepis selhal: " + r.status + " " + (await r.text()).slice(0, 300));
  const out = (await r.json().catch(() => ({}))) as { text?: string };
  return String(out.text || "").replace(/\s+/g, " ").trim();
}
