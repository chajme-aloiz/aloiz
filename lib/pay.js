// Platby: převod českého čísla účtu na IBAN a text pro QR platbu (formát SPD, česká banka ho načte).
// Čisté funkce bez prohlížeče, aby šly vyzkoušet i na serveru.

const clean = s => String(s || "").replace(/\s+/g, "").toUpperCase();

/** Zbytek po dělení 97 pro dlouhé číslo v textu (kontrola IBAN). */
function mod97(digits){
  let r = 0;
  for (const ch of digits) r = (r * 10 + Number(ch)) % 97;
  return r;
}
const toDigits = s => s.replace(/[A-Z]/g, ch => String(ch.charCodeAt(0) - 55));

/** Platný IBAN (kontrolní číslice sedí). */
export function validIban(s){
  const v = clean(s);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v)) return false;
  return mod97(toDigits(v.slice(4) + v.slice(0, 4))) === 1;
}

/** Kontrola českého čísla účtu (váhy podle vyhlášky ČNB). */
function czOk(num, weights){
  const d = num.padStart(weights.length, "0");
  let s = 0; for (let k = 0; k < weights.length; k++) s += Number(d[k]) * weights[k];
  return s % 11 === 0;
}

/**
 * Číslo účtu nebo IBAN na IBAN. Bere „123-4567890123/0100“, „4567890123/0100“ i „CZ65 0800 …“.
 * Vrací "" když to číslo účtu není.
 */
export function toIban(account){
  const v = clean(account);
  if (!v) return "";
  if (/^[A-Z]{2}\d{2}/.test(v)) return validIban(v) ? v : "";
  const m = v.match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/);
  if (!m) return "";
  const [, pre = "", num, bank] = m;
  if (pre && !czOk(pre, [10, 5, 8, 4, 2, 1])) return "";
  if (!czOk(num, [6, 3, 7, 9, 10, 5, 8, 4, 2, 1])) return "";
  const bban = bank + pre.padStart(6, "0") + num.padStart(10, "0");
  const check = 98 - mod97(toDigits(bban + "CZ00"));
  return "CZ" + String(check).padStart(2, "0") + bban;
}

/** Částka z textu („350“, „350,50“, „1 200 Kč“) na číslo, nebo 0. */
export function parseAmount(s){
  if (typeof s === "number") return isFinite(s) && s > 0 ? Math.round(s * 100) / 100 : 0;
  const v = String(s || "").replace(/[^\d,.-]/g, "").replace(",", ".");
  const n = Number(v);
  return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

/** Text QR platby (SPD 1.0). Vrací "" když chybí platný účet nebo částka. */
export function spd({account, amount, currency, vs, msg, date}){
  const iban = toIban(account);
  const am = parseAmount(amount);
  if (!iban || !am) return "";
  const safe = s => String(s || "").replace(/\*/g, "").replace(/\s+/g, " ").trim();
  const parts = ["SPD", "1.0", "ACC:" + iban, "AM:" + am.toFixed(2), "CC:" + (/^[A-Z]{3}$/.test(currency || "") ? currency : "CZK")];
  if (/^\d{4}-\d{2}-\d{2}$/.test(date || "")) parts.push("DT:" + date.replace(/-/g, ""));
  const v = String(vs || "").replace(/\D/g, "").slice(0, 10);
  if (v) parts.push("X-VS:" + v);
  const m = safe(msg).slice(0, 60);
  if (m) parts.push("MSG:" + m);
  return parts.join("*");
}

/** „350 Kč“, „12,50 €“ podle jazyka. */
export function money(amount, currency, locale){
  const am = parseAmount(amount);
  if (!am) return "";
  const cur = /^[A-Z]{3}$/.test(currency || "") ? currency : "CZK";
  try{
    return new Intl.NumberFormat(locale || "cs-CZ", {style: "currency", currency: cur, minimumFractionDigits: am % 1 ? 2 : 0, maximumFractionDigits: 2}).format(am);
  }catch{ return am + " " + cur; }
}

/** Konec pololetí, do kterého patří dané datum: 31. 1. nebo 30. 6. (v létě konec příštího 1. pololetí). */
export function termEnd(isoDate){
  const y = Number(isoDate.slice(0, 4)), m = Number(isoDate.slice(5, 7));
  if (m === 1) return y + "-01-31";
  if (m >= 2 && m <= 6) return y + "-06-30";
  return (y + 1) + "-01-31";
}
