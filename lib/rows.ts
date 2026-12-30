// Dotazy, které můžou vrátit hodně řádků. Supabase vydá na jeden dotaz nejvýš 1000 řádků a zbytek tiše vynechá,
// proto se čte po stránkách; dlouhý seznam id by se navíc nevešel do adresy dotazu, proto po částech.
const PAGE = 1000, IDS = 100;
type Res = { data: unknown; error: { message: string } | null };

/** Všechny řádky dotazu. make(from, to) musí mít pevné pořadí (.order podle jedinečného sloupce) a .range(from, to). */
export async function allRows<T>(make: (from: number, to: number) => PromiseLike<Res>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await make(from, from + PAGE - 1);
    if (error) throw new Error("rows load failed: " + error.message);
    const list = (data || []) as T[];
    out.push(...list);
    if (list.length < PAGE) return out;
  }
}

/** Totéž pro dlouhý seznam id: make dostane vždy jen část seznamu (do .in). */
export async function rowsIn<T>(ids: string[], make: (part: string[], from: number, to: number) => PromiseLike<Res>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += IDS) out.push(...await allRows<T>((a, b) => make(ids.slice(i, i + IDS), a, b)));
  return out;
}
