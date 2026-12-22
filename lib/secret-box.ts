// Šifrování přístupových klíčů ke školním systémům (AES-256-GCM).
// Klíč je jen v proměnné SCHOOL_SECRET na Vercelu, v databázi leží jen zašifrovaná podoba.
// Kdo by získal kopii databáze, klíče ke školním účtům z ní nepřečte.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

const key = () => {
  const s = process.env.SCHOOL_SECRET || "";
  if (s.length < 24) throw new Error("SCHOOL_SECRET missing");
  return createHash("sha256").update(s).digest();
};

export const secretConfigured = () => (process.env.SCHOOL_SECRET || "").length >= 24;

/** Zašifruje text; `bind` (např. id účtu) musí při dešifrování sedět, takže klíč nejde přenést k jinému účtu. */
export function seal(plain: string, bind: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(bind));
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return "v1:" + Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}

export function open(sealed: string, bind: string) {
  if (!sealed?.startsWith("v1:")) throw new Error("bad sealed value");
  const raw = Buffer.from(sealed.slice(3), "base64");
  const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  d.setAAD(Buffer.from(bind));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
}

/** Otisk textu pro porovnání (např. „tenhle pohyb už mám“). Bez klíče ze serveru ho nejde spočítat ani zkoušet uhodnout. */
export const fingerprint = (text: string) => createHmac("sha256", key()).update(text).digest("base64url").slice(0, 32);
