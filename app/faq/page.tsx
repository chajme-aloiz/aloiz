import type { Metadata } from "next";
import { pageLang } from "@/lib/page-lang";
import { isRtl } from "@/lib/i18n-server";
import FaqList from "./faq-list";
import { FAQS, FAQ_UI } from "./faq-lang";
import { LangFont } from "@/lib/lang-font";

// Časté otázky: veřejná stránka (bez přihlášení) v jazyce z aplikace / prohlížeče
export async function generateMetadata(): Promise<Metadata> {
  const ui = FAQ_UI[await pageLang()];
  return { title: ui.title + " · Aloiz", description: ui.desc };
}

export default async function Faq() {
  const lang = await pageLang();
  const ui = FAQ_UI[lang];
  const contact = (process.env.CONTACT_EMAIL || "support@aloiz.eu").trim();
  return (
    <main className="faq" lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <p><a href="/" className="faqback">{ui.back}</a></p>
      <h1 className="h faqh1">{ui.title}</h1>
      <p className="lead">{ui.lead}</p>
      <FaqList faq={FAQS[lang]} ui={ui} />
      <section className="faqend">
        <h2>{ui.endH}</h2>
        <p>{ui.endPre} <a href={"mailto:" + contact}>{contact}</a> {ui.endPost}</p>
        <p className="note"><a href="/soukromi">{ui.privacy}</a> · <a href="/podminky">{ui.terms}</a></p>
      </section>
    </main>
  );
}
