// Krátký e-mail od Aloize přes Postmark (odesílatel jako u zpětné vazby: FEEDBACK_FROM). Vrací, jestli odešel.
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const token = process.env.POSTMARK_SERVER_TOKEN, sender = (process.env.FEEDBACK_FROM || process.env.FEEDBACK_EMAIL || "").trim();
  if (!token || !sender || !to) return false;
  try {
    const r = await fetch((process.env.POSTMARK_URL || "https://api.postmarkapp.com") + "/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-Postmark-Server-Token": token },
      body: JSON.stringify({ From: "Aloiz <" + sender + ">", To: to, Subject: subject, TextBody: text, MessageStream: "outbound" }),
    });
    if (!r.ok) console.error("mail failed", r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) { console.error("mail failed", e instanceof Error ? e.message : e); return false; }
}
