import type { Metadata } from "next";
import FaqList from "./faq-list";

// Časté otázky: veřejná stránka (bez přihlášení), zatím jen česky
export const metadata: Metadata = {
  title: "Časté otázky · Aloiz",
  description: "Jak Aloiz funguje: přidávání a mazání záznamů, seznamy, připojení školy, jídelny, e-mailu a kalendáře, rodina, data a soukromí, Lojzíci a ceny.",
};

export default function Faq() {
  const contact = (process.env.CONTACT_EMAIL || "support@aloiz.eu").trim();
  return (
    <main className="faq" lang="cs">
      <p><a href="/" className="faqback">← Zpět do Aloize</a></p>
      <h1 className="h faqh1">Časté otázky</h1>
      <p className="lead">Jak Aloiz funguje, co umí, jak zachází s daty a co je zdarma.</p>
      <FaqList />
      <section className="faqend">
        <h2>Nenašel jsi odpověď?</h2>
        <p>Napiš nám na <a href={"mailto:" + contact}>{contact}</a> nebo v aplikaci v menu ≡ klepni na obálku Kontaktuj mě. Každou zprávu čteme.</p>
        <p className="note"><a href="/soukromi">Ochrana soukromí</a> · <a href="/podminky">Podmínky používání</a></p>
      </section>
    </main>
  );
}
