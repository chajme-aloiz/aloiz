// Jazyk stránek ze serveru (Ochrana soukromí, Podmínky): volba z aplikace (cookie), jinak jazyk prohlížeče, jinak angličtina.
import { cookies, headers } from "next/headers";
import { LANG_CODES, normLang, type Lang } from "@/lib/i18n-server";

export async function pageLang(): Promise<Lang> {
  const c = (await cookies()).get("aloiz-lang")?.value;
  if (c && (LANG_CODES as readonly string[]).includes(c)) return normLang(c);
  const accept = (await headers()).get("accept-language") || "";
  for (const part of accept.split(",")) {
    const code = part.trim().split(/[-_;]/)[0].toLowerCase();
    if ((LANG_CODES as readonly string[]).includes(code)) return normLang(code);
  }
  return "en";
}
