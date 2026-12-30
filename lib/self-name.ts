// „Já“ místo jména u člena rodiny, který je sám přihlášený uživatel (značka aloiz_self v údajích účtu)
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Lang } from "@/lib/i18n-server";

export const ME: Record<Lang, string> = { cs: "Já", sk: "Ja", en: "Me", de: "Ich", es: "Yo", fr: "Moi", pl: "Ja", it: "Io", pt: "Eu", tr: "Ben", ar: "أنا", hi: "मैं", id: "Aku", vi: "Tôi", uk: "Я" };

export async function selfIdOf(db: SupabaseClient, userId: string): Promise<string> {
  try {
    const { data } = await db.auth.admin.getUserById(userId);
    return String(data?.user?.user_metadata?.aloiz_self || "");
  } catch { return ""; }
}

export function withMe<T extends { id: string; name: string }>(kids: T[], selfId: string, lang: Lang): T[] {
  return selfId ? kids.map((k) => (k.id === selfId ? { ...k, name: ME[lang], self: true } : k)) : kids;
}
