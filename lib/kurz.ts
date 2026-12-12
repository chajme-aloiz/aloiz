// Kurz dolaru v Kč pro /admin (kalkulačka výdělku, cena AI z Claude Console).

/** Dnešní kurz dolaru podle ČNB (Kč za 1 USD), při chybě null. */
export async function usdRate(): Promise<{ rate: number; date: string } | null> {
  try {
    const r = await fetch("https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const lines = (await r.text()).split("\n");
    const row = lines.find((l) => l.split("|")[3] === "USD");
    if (!row) return null;
    const [, , amount, , rate] = row.split("|");
    const v = parseFloat(rate.replace(",", ".")) / (parseFloat(amount) || 1);
    return isFinite(v) && v > 0 ? { rate: v, date: (lines[0] || "").split(" ")[0] + " (ČNB)" } : null;
  } catch { return null; }
}

/** Záloha, když ČNB neodpoví: kurz Evropské centrální banky přes Frankfurter. */
export async function usdRateEcb(): Promise<{ rate: number; date: string } | null> {
  try {
    const r = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=CZK", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const j = await r.json();
    const v = Number(j?.rates?.CZK);
    return isFinite(v) && v > 0 ? { rate: v, date: String(j.date || "").split("-").reverse().join(".") + " (ECB)" } : null;
  } catch { return null; }
}

/** Kurz z ČNB, při chybě z ECB, jinak null. */
export const usdToCzk = async () => (await usdRate()) || (await usdRateEcb());
