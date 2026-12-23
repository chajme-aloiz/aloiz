import type { Metadata } from "next";
import { pageLang } from "@/lib/page-lang";
import { isRtl } from "@/lib/i18n-server";
import { TERMS } from "./texts";
import { LangFont } from "@/lib/lang-font";

const s = { wrap: { maxWidth: 640, margin: "0 auto", padding: "32px 0 80px", lineHeight: 1.6 }, h2: { fontSize: 20, fontWeight: 500, marginTop: 32 } } as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: TERMS[await pageLang()].title + " · Aloiz" };
}

export default async function Podminky() {
  const lang = await pageLang();
  const p = TERMS[lang];
  const operator = (process.env.OPERATOR_INFO || process.env.NEXT_PUBLIC_OPERATOR_NAME || "").trim();
  const contact = (process.env.CONTACT_EMAIL || "support@aloiz.eu").trim();
  return (
    <main style={s.wrap} lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <p><a href="/" style={{ color: "inherit" }}>{p.back}</a></p>
      <h1 style={{ fontSize: 34, marginTop: 16 }}>{p.title}</h1>
      <p className="muted">{p.valid}</p>
      <p>{p.intro}</p>
      {p.parts.map(([h, text]) => (<section key={h}><h2 style={s.h2}>{h}</h2><p>{text}</p></section>))}
      {operator || contact ? (
        <p style={{ marginTop: 32, whiteSpace: "pre-line" }}>
          {operator.replace(/\\n/g, "\n")}{operator && contact ? "\n" : ""}{contact ? <a href={"mailto:" + contact}>{contact}</a> : null}
        </p>
      ) : null}
      <p style={{ marginTop: 40 }}><a href="/soukromi" style={{ color: "inherit" }}>{p.privacy}</a></p>
    </main>
  );
}
