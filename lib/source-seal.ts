// Šifrování zdrojů (původní e-mail, fotky, PDF, text) klíčem uživatele, který nikdy neopustí jeho zařízení.
// Aplikace v každém zařízení vytvoří pár klíčů (RSA-OAEP, soukromý klíč nejde z prohlížeče vytáhnout)
// a veřejný uloží do tabulky enc_keys. Server tu po přečtení AI zašifruje originál náhodným klíčem AES-256-GCM
// a ten zabalí veřejnými klíči uživatele. Odemknout umí jen aplikace v jeho zařízení (lib/source-lock.js).
// Formát musí sedět s lib/source-lock.js:
//   sources.enc = {v:1, keys:{<id klíče>: base64(RSA-OAEP-SHA256(klíč AES))}, data: base64(iv12 ‖ AES-GCM({body, note, names}))}
//   soubor v úložišti = iv12 ‖ AES-GCM(obsah), v sources.files je {path, type, name:"", enc:1}
import { constants, createCipheriv, createPublicKey, publicEncrypt, randomBytes, type JsonWebKey } from "node:crypto";
import type { adminClient } from "@/lib/supabase-server";

type Db = ReturnType<typeof adminClient>;
export type SealKey = { id: string; pub: JsonWebKey };
export type Sealer = { enc: { v: 1; keys: Record<string, string>; data: string }; file: (data: Buffer) => Buffer };

/** Kolik posledních zařízení uživatele dostane klíč ke zdroji. */
const MAX_DEVICES = 10;

/** Veřejné klíče zařízení uživatele (nejnověji použitá první). Bez tabulky enc_keys nebo bez klíče prázdné: zdroj se uloží
 *  nezašifrovaný a aplikace ho zašifruje sama při příštím otevření. */
export async function sealKeys(db: Db, userId: string): Promise<SealKey[]> {
  try {
    const { data, error } = await db.from("enc_keys").select("id,pub").eq("user_id", userId)
      .order("last_seen", { ascending: false }).limit(MAX_DEVICES);
    if (error) return [];
    return ((data || []) as SealKey[]).filter((k) => k.id && k.pub && k.pub.kty === "RSA");
  } catch { return []; }
}

const gcm = (key: Buffer, plain: Buffer) => {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  return Buffer.concat([iv, c.update(plain), c.final(), c.getAuthTag()]);
};

/** Zašifruje text zdroje a připraví šifrování souborů stejným klíčem. Null, když žádný klíč nejde použít. */
export function sealSource(keys: SealKey[], text: { body: string; note: string; names: string[] }): Sealer | null {
  const key = randomBytes(32);
  const wrapped: Record<string, string> = {};
  for (const k of keys) {
    try {
      const pub = createPublicKey({ key: k.pub, format: "jwk" });
      wrapped[k.id] = publicEncrypt({ key: pub, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, key).toString("base64");
    } catch (e) { console.error("seal key", k.id, e instanceof Error ? e.message : e); }
  }
  if (!Object.keys(wrapped).length) return null;
  return {
    enc: { v: 1, keys: wrapped, data: gcm(key, Buffer.from(JSON.stringify(text), "utf8")).toString("base64") },
    file: (data: Buffer) => gcm(key, data),
  };
}
