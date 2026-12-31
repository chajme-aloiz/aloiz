// Přehled „Na čem AI pracovala“: u dotazu se text záměrně neukládá (jen „Dotaz“).
// Dokud je dotaz v historii (90 dní), najde se podle času: zapisuje se těsně před spotřebou Lojzíka.
const NEAR = 30_000;
/** usage = [{kind, created_at}], asks = [{thread_id, question, created_at}]; k dotazům doplní question a thread. */
export function matchAsks(usage, asks){
  const free = new Set(asks);
  return usage.map(u => {
    if (u.kind !== "dotaz") return u;
    const at = Date.parse(u.created_at); let best = null, gap = NEAR;
    for (const a of free){ const d = at - Date.parse(a.created_at); if (d >= -1000 && d <= gap){ best = a; gap = d; } }
    if (!best) return u;
    free.delete(best);
    return {...u, question: String(best.question || "").replace(/\s+/g, " ").trim().slice(0, 160), thread: best.thread_id};
  });
}
