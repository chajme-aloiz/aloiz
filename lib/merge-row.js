// Úpravy více lidí najednou: posílá se jen to, co se v telefonu opravdu změnilo, a pokládá se to na čerstvý stav.
// Stejně to dělá databáze (supabase/soubeh-a-email.sql, save_items). Řádky = podoba v databázi, old = z čeho telefon vycházel.

// Dny opakovaného záznamu (vynechané, hotové): každý přidá nebo ubere jen ty svoje
const DAYS = ["skip_dates", "done_dates"];
// Databáze vrací klíče v pay v jiném pořadí, než v jakém je telefon poslal
const flat = (x) => JSON.stringify(x ?? null, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const same = (a, b) => flat(a) === flat(b);

/** Co se změnilo: {old, new} jen se změněnými sloupci, nebo null. Sloupec, který výchozí podoba neznala, se neposílá. */
export function rowDiff(old, row) {
  const keys = Object.keys(row).filter((k) => k !== "id" && k in old && !same(old[k], row[k]));
  return keys.length ? { old: Object.fromEntries(keys.map((k) => [k, old[k]])), new: Object.fromEntries(keys.map((k) => [k, row[k]])) } : null;
}

/** Čerstvý řádek ze serveru s mými změnami navrch */
export function mergeRow(old, mine, server) {
  const d = rowDiff(old, mine);
  if (!d) return server;
  const out = { ...server, ...d.new };
  for (const k of DAYS) if (k in d.new) {
    const was = d.old[k] || [], now = d.new[k] || [];
    out[k] = [...new Set([...(server[k] || []), ...now])].filter((x) => now.includes(x) || !was.includes(x)).sort();
  }
  return out;
}
