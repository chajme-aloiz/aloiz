import type { Metadata } from "next";
import { pageLang } from "@/lib/page-lang";
import { dictText } from "@/lib/i18n-dict";
import { isRtl } from "@/lib/i18n-server";
import { PRIVACY } from "./texts";
import { PRIVACY_MORE } from "./extra";
import { LangFont } from "@/lib/lang-font";

const s = { wrap: { maxWidth: 640, margin: "0 auto", padding: "32px 0 80px", lineHeight: 1.6 }, h2: { fontSize: 20, fontWeight: 500, marginTop: 32 } } as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: PRIVACY[await pageLang()].title + " · Aloiz" };
}

export default async function Soukromi() {
  const lang = await pageLang();
  const p = PRIVACY[lang], m = PRIVACY_MORE[lang];
  const contact = (process.env.CONTACT_EMAIL || "support@aloiz.eu").trim();
  // Údaje provozovatele (jméno, adresa, případně IČO) z Vercelu, jinak obecná věta
  const operator = (process.env.OPERATOR_INFO || process.env.NEXT_PUBLIC_OPERATOR_NAME || "").trim();
  return (
    <main style={s.wrap} lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <p><a href="/" style={{ color: "inherit" }}>{p.back}</a></p>
      <h1 style={{ fontSize: 34, marginTop: 16 }}>{p.title}</h1>
      <p className="muted">{p.valid}</p>

      <p>{p.intro}</p>

      <h2 style={s.h2}>{m.opH}</h2>
      {operator ? <p style={{ whiteSpace: "pre-line" }}>{operator.replace(/\\n/g, "\n")}</p> : <p>{m.opNone}</p>}

      <h2 style={s.h2}>{p.dataH}</h2>
      <ul>{[...p.data, ...m.dataMore].map((x) => <li key={x}>{x}</li>)}</ul>

      <h2 style={s.h2}>{m.kidsH}</h2>
      <p>{m.kids}</p>

      <h2 style={s.h2}>{p.useH}</h2>
      <p>{p.use}</p>
      <p>{m.basis}</p>

      <h2 style={s.h2}>{p.whoH}</h2>
      <ul>
        {[...p.who, ...m.whoMore].map(([name, what]) => <li key={name}><b>{name}</b>{": "}{what}</li>)}
        <li>{p.whoNote}</li>
      </ul>
      <p>{m.abroad}</p>

      <h2 style={s.h2}>{p.seeH}</h2>
      <p>{p.see}</p>
      <p>{m.family}</p>

      <h2 style={s.h2}>{m.keepH}</h2>
      <p>{m.keep}</p>
      <p>{m.askHistory}</p>
      <p>{dictText(lang, "poll.privacy")}</p>

      <h2 style={s.h2}>{m.exportH}</h2>
      <p>{m.export}</p>

      <h2 id="smazani" style={s.h2}>{p.delH}</h2>
      <p>{p.del[0]}<b>{p.del[1]}</b>{p.del[2]}</p>

      <h2 style={s.h2}>{m.rightsH}</h2>
      <p>{m.rights}</p>

      <h2 style={s.h2}>{p.cookiesH}</h2>
      <p>{p.cookies}</p>

      {contact ? (<><h2 style={s.h2}>{p.contactH}</h2><p><a href={"mailto:" + contact}>{contact}</a></p></>) : null}

      <p style={{ marginTop: 40 }}><a href="/podminky" style={{ color: "inherit" }}>{m.termsLink}</a></p>
    </main>
  );
}
