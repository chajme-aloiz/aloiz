// /adresa/<kód>: odkaz z e-mailu, kterým majitel schránky potvrdí, že zprávy z ní smí chodit do daného účtu.
// Potvrzuje až tlačítko: odkaz sám otevírají i antiviry a náhledy v poště.
import { adminClient } from "@/lib/supabase-server";
import { isRtl } from "@/lib/i18n-server";
import { pageLang } from "@/lib/page-lang";
import { dictText } from "@/lib/i18n-dict";
import { LangFont } from "@/lib/lang-font";
import { LOGO } from "@/lib/logo";
import { senderByToken } from "@/lib/senders";
import { ConfirmForm } from "./confirm-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Aloiz", robots: { index: false }, referrer: "no-referrer" as const };

export default async function SenderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [c, lang] = await Promise.all([senderByToken(adminClient(), token), pageLang()]);
  const T = (k: string, ...a: string[]) => dictText(lang, k, ...a);
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "20px 0 80px" }} lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <div className="top"><a href="/" aria-label="Aloiz" dangerouslySetInnerHTML={{ __html: LOGO }} /></div>
      <section style={{ marginTop: 32 }}>
        <div className="eyebrow">{T("mail.title")}</div>
        <h1 className="h" style={{ marginTop: 8, overflowWrap: "anywhere" }}>{T(c ? "sndr.h" : "sndr.gone")}</h1>
      </section>
      {c ? <ConfirmForm token={token} text={{ lead: T("sndr.lead", c.email, String(c.owner.email || "")), note: T("sndr.note"), yes: T("sndr.yes"), done: T("sndr.done", c.email), own: T("sndr.own"), gone: T("sndr.goneText"), fail: T("poll.fail") }} />
        : <p className="lead muted">{T("sndr.goneText")}</p>}
    </main>
  );
}
