// Podepsaný lístek pro tlačítko Hotovo přímo v upozornění. Service worker nezná přihlášení rodiče,
// proto server k upozornění přiloží lístek, který platí jen pro tohoto rodiče, jeden úkol a jeden termín.
import { createHmac, timingSafeEqual } from "node:crypto";

export type DoneTicket = { u: string; i: string; o: string; x: number };
const DAYS = 3;
const sign = (body: string) => createHmac("sha256", process.env.CRON_SECRET!).update("push-done:" + body).digest();

export function doneTicket(userId: string, item: string, occ: string, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ u: userId, i: item, o: occ, x: now + DAYS * 86400_000 } satisfies DoneTicket)).toString("base64url");
  return body + "." + sign(body).toString("base64url");
}

/** Obsah lístku, nebo null, když podpis nesedí nebo vypršel. */
export function readDoneTicket(token: unknown, now = Date.now()): DoneTicket | null {
  if (!process.env.CRON_SECRET || typeof token !== "string" || token.length > 1000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = sign(body), got = Buffer.from(sig, "base64url");
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const t = JSON.parse(Buffer.from(body, "base64url").toString()) as DoneTicket;
  return t.x > now ? t : null;
}
