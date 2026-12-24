// Neexistující adresa: stránka s logem a cestou zpátky, v jazyce z aplikace / prohlížeče
import { pageLang } from "@/lib/page-lang";
import { isRtl } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";
import { LangFont } from "@/lib/lang-font";
import { LOGO } from "@/lib/logo";

export default async function NotFound() {
  const lang = await pageLang();
  return (
    <main className="notfound" lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <a href="/" aria-label="Aloiz" dangerouslySetInnerHTML={{ __html: LOGO }} />
      <h1 className="h">{dictText(lang, "nf.title")}</h1>
      <p className="lead">{dictText(lang, "nf.text")}</p>
      <a href="/" className="btn primary">{dictText(lang, "nf.back")}</a>
    </main>
  );
}
