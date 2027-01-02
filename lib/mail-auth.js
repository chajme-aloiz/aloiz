// Přišel e-mail opravdu ze schránky, která je uvedená jako odesílatel? Od: si může kdokoli napsat jakékoli.
// Výsledky kontrol (podpis DKIM, SPF) přidává do hlaviček Postmark, který poštu přijímá.
const domainOf = (a) => String(a || "").trim().toLowerCase().split("@")[1]?.replace(/[>\s].*$/, "") || "";
const within = (d, parent) => !!d && !!parent && (d === parent || d.endsWith("." + parent));

/**
 * headers = [{Name, Value}], from = adresa odesílatele. true jen když to jde doložit:
 *  - platný podpis DKIM přímo od domény odesílatele (přežije i přeposlání přes schránku Aloize), nebo
 *  - SPF prošlo pro stejnou doménu (pošta přišla rovnou od ní).
 * Hlavičku se stejným názvem mohl podstrčit i odesílatel, proto musí souhlasit všechny.
 */
export function senderProven(headers, from) {
  const all = (n) => (headers || []).filter((h) => String(h?.Name || "").toLowerCase() === n).map((h) => String(h.Value || ""));
  const has = (v, test) => v.split(/[\s,]+/).includes(test);
  const tests = all("x-spam-tests"), domain = domainOf(from);
  if (!tests.length || !domain) return false;
  if (tests.every((v) => has(v, "DKIM_VALID_AU"))) return true;
  const spf = all("received-spf");
  return tests.every((v) => has(v, "SPF_PASS")) && spf.length > 0
    && spf.every((v) => /^\s*pass\b/i.test(v) && within(domainOf(/envelope-from="?<?([^;\s">]+)/i.exec(v)?.[1]), domain));
}

/** Kolik hodin je e-mail starý podle hlavičky Date; bez čitelného data Infinity (nemá se na co čekat) */
export function mailAge(date, now = Date.now()) {
  const t = Date.parse(String(date || ""));
  return Number.isFinite(t) ? Math.max(0, (now - t) / 3600000) : Infinity;
}
