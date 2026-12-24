// Zachytí každou adresu, která nikam nevede. Chybová stránka je tady, ne v app/not-found.tsx:
// čte jazyk z cookie a v kořeni by kvůli tomu přestaly být předem připravené všechny stránky.
import { notFound } from "next/navigation";
import { pageLang } from "@/lib/page-lang";
import { dictText } from "@/lib/i18n-dict";

export async function generateMetadata() {
  return { title: dictText(await pageLang(), "nf.title") + " · Aloiz", robots: { index: false } };
}

export default function Neexistuje() {
  notFound();
}
