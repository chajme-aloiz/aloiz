// Texty aplikace (lib/i18n/<jazyk>.js) pro server: odpovědi v chatu a e-mailu, úkoly a upozornění, které zakládá server.
// Stejný klíč = stejný text v aplikaci i na serveru, překládá se jen na jednom místě.
import type { Lang } from "@/lib/i18n-server";
import cs from "@/lib/i18n/cs.js";
import en from "@/lib/i18n/en.js";
import sk from "@/lib/i18n/sk.js";
import pl from "@/lib/i18n/pl.js";
import de from "@/lib/i18n/de.js";
import es from "@/lib/i18n/es.js";
import fr from "@/lib/i18n/fr.js";
import it from "@/lib/i18n/it.js";
import pt from "@/lib/i18n/pt.js";
import tr from "@/lib/i18n/tr.js";
import ar from "@/lib/i18n/ar.js";
import hi from "@/lib/i18n/hi.js";
import id from "@/lib/i18n/id.js";
import vi from "@/lib/i18n/vi.js";
import uk from "@/lib/i18n/uk.js";

type Text = string | ((...args: (string | number)[]) => string);
const DICTS = { cs, en, sk, pl, de, es, fr, it, pt, tr, ar, hi, id, vi, uk } as unknown as Record<Lang, Record<string, Text>>;

export const LANG_LIST = Object.keys(DICTS) as Lang[];

/** Text podle klíče v daném jazyce, bez překladu česky. */
export function dictText(lang: Lang, key: string, ...args: (string | number)[]): string {
  const v = DICTS[lang]?.[key] ?? DICTS.cs[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}

/** Všechny jazykové podoby jednoho textu (zdroj záznamu uložený v jazyce toho, komu vznikl). */
export const allDictTexts = (key: string): string[] => Object.values(DICTS).map((d) => d[key]).filter((v): v is string => typeof v === "string");
