import { FONTS } from "@/lib/i18n.js";
import type { Lang } from "@/lib/i18n-server";

/** Písmo pro jazyk, který Urbanist celý nepokryje, na stránkách ze serveru (v aplikaci ho přidá setLang). */
export function LangFont({ lang }: { lang: Lang }) {
  return lang === "vi" || lang === "uk" ? <link rel="stylesheet" href={FONTS[lang]} precedence="default" /> : null;
}
