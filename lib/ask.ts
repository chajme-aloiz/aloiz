// Dotazy rodiče nad vlastním kalendářem („Kdy má Ema příště tělocvik?“, „Co mám tento týden zaplatit?“).
// Stejná cesta pro aplikaci (/api/ask) i WhatsApp. Běží jen na serveru.
import { measure, type Meter } from "@/lib/lojzik";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AI_LANG, type Lang } from "./i18n-server";
import { kidsAsSeenBy, inScope, scopeOf } from "./family";
import { addDays, expand, localNow, type Item } from "./notify";
import { ruleCs } from "./repeat.js";

let client: Anthropic | null = null;
const anthropic = () => (client ||= new Anthropic());

export type Intent = "question" | "add";

const QUESTION_START = /^(kdy|kde|co|kdo|kolik|jak|jaký|jaká|jaké|mám|má|máme|musím|nemám|potřebuj|je|jsou|bude|budou|kedy|čo|kto|koľko|aký|when|where|what|who|how|which|is|are|do|does|did|have|has|kiedy|gdzie|co|kto|ile|czy|wann|wo|was|wer|wie|welche|habe|hat|muss|cuándo|dónde|qué|quién|cuánto|cómo|tengo|tiene|quand|où|que|quoi|qui|combien|comment|est-ce)\b/i;

/** Je zpráva dotaz na kalendář, nebo nová věc k uložení? Krátké otázky s otazníkem se poznají hned, jinak rozhodne Claude Haiku. */
export async function intentOf(text: string, meter?: Meter): Promise<Intent> {
  const s = text.trim();
  if (!s) return "add";
  if (s.length > 600) return "add"; // dlouhé texty jsou skoro vždy vložená zpráva ze školy
  if (s.length < 200 && /[?？]\s*$/.test(s) && QUESTION_START.test(s)) return "question";
  try {
    const fast = process.env.CLAUDE_FAST_MODEL || "claude-haiku-5-5";
    const res = await anthropic().messages.parse({
      model: fast,
      max_tokens: 200,
      system: `Rodič píše nebo namlouvá zprávu do aplikace Aloiz (rodinný kalendář a úkoly). Rozhodni, co chce:
- "question": ptá se na něco, co už v kalendáři nebo úkolech je (kdy, kde, co, kolik, co zaplatit, co zabalit, jestli něco má...).
- "add": sděluje nebo vkládá novou informaci k uložení (akce, termín, úkol, věc k donesení, přeposlaná zpráva ze školy), nebo chce něco zapsat či připomenout.
Když si nejsi jistý, zvol "add".`,
      messages: [{ role: "user", content: s }],
      output_config: { format: zodOutputFormat(z.object({ kind: z.enum(["question", "add"]) })) },
    });
    measure(meter, fast, res.usage);
    return res.parsed_output?.kind === "question" ? "question" : "add";
  } catch (e) {
    console.error("intent failed", e instanceof Error ? e.message : e);
    return /[?？]\s*$/.test(s) ? "question" : "add";
  }
}

// Sloupce položky, které AI k odpovědi nepotřebuje
const HIDDEN = new Set(["id", "user_id", "family_id", "child_id", "also_ids", "source_id", "parent_id", "created_ms", "created_at", "updated_at",
  "skip_dates", "remind", "pay", "kind", "handler_id", "type", "title", "due_date", "due_time", "place", "note", "done", "repeat_rule", "repeat_until", "source", "occ"]);

function payText(p: unknown) {
  if (!p || typeof p !== "object") return "";
  const x = p as { amount?: number; currency?: string; account?: string; vs?: string; carrier?: string; code?: string; pin?: string };
  if (x.carrier || x.code || x.pin) return [x.carrier ? "přepravce " + x.carrier : "", x.code ? "číslo zásilky " + x.code : "", x.pin ? "kód k vyzvednutí " + x.pin : ""].filter(Boolean).join(", ");
  return [x.amount ? "částka " + x.amount + " " + (x.currency || "CZK") : "", x.account ? "účet " + x.account : "", x.vs ? "VS " + x.vs : ""].filter(Boolean).join(", ");
}

/** Načte rodinu a její položky (opakované rozbalené na jednotlivé termíny) jako krátké řádky pro AI. */
async function familyContext(db: SupabaseClient, userId: string, lang: Lang, tz: string) {
  const scope = await scopeOf(db, userId);
  const [{ data: kidRows }, { data: itemRows }] = await Promise.all([
    inScope(db.from("children").select("id,name,nicks"), scope, "id"),
    inScope(db.from("items").select("*"), scope, "child_id").limit(3000),
  ]);
  const kids = await kidsAsSeenBy(db, userId, (kidRows || []) as { id: string; name: string; nicks?: string }[], lang);
  const nameOf = new Map(kids.map((k) => [k.id, k.name]));
  const today = localNow(new Date(), tz).date;
  const from = addDays(today, -60), to = addDays(today, 180);
  const rows = (itemRows || []) as (Item & Record<string, unknown>)[];
  const dated = expand(rows, from, to) as (Item & Record<string, unknown> & { occ: string })[];
  const undated = rows.filter((i) => !i.due_date).map((i) => ({ ...i, occ: "" }));
  const all = [...dated, ...undated].sort((a, b) => (a.occ || "9999").localeCompare(b.occ || "9999") || (a.due_time || "99").localeCompare(b.due_time || "99"));
  // Kolem dneška je nejvíc dotazů: když je položek moc, nech hlavně budoucnost
  const future = all.filter((i) => !i.occ || i.occ >= addDays(today, -14));
  const pick = future.length > 700 ? future.slice(0, 700) : [...all.filter((i) => i.occ && i.occ < addDays(today, -14)).slice(-(700 - future.length)), ...future];
  const wd = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("cs-CZ", { weekday: "short", timeZone: "UTC" });
  const lines = pick.map((i) => {
    const extra = Object.entries(i).filter(([k, v]) => !HIDDEN.has(k) && v !== null && v !== "" && v !== false && typeof v !== "object")
      .map(([k, v]) => k + "=" + String(v).slice(0, 80));
    return [
      i.occ ? i.occ + " (" + wd(i.occ) + ")" : "bez data",
      i.due_time || "",
      [i.child_id, ...(i.also_ids || [])].map((id) => nameOf.get(id || "")).filter(Boolean).join(", ") || "nepřiřazeno",
      i.type === "udalost" ? "událost" : "úkol",
      i.title,
      i.place ? "místo: " + i.place : "",
      (i as Record<string, unknown>).note ? "pozn.: " + String((i as Record<string, unknown>).note).slice(0, 200) : "",
      ruleCs(i.repeat_rule),
      i.type !== "udalost" ? (i.done ? "HOTOVO" : "nesplněno") : "",
      i.kind === "pay" ? "platba" : i.kind === "parcel" ? "vyzvednutí zásilky" : "",
      payText(i.pay),
      ...extra,
    ].filter(Boolean).join(" | ");
  });
  return { kids, today, lines };
}

/** Odpoví na dotaz rodiče podle jeho kalendáře a úkolů. Vrací prostý text (hodí se i do WhatsAppu). */
export async function answerQuestion(db: SupabaseClient, profile: { id: string; tz?: string }, question: string, lang: Lang, model?: string, meter?: Meter): Promise<string> {
  const tz = profile.tz || "Europe/Prague";
  const { kids, today, lines } = await familyContext(db, profile.id, lang, tz);
  const weekday = new Date(today + "T12:00:00Z").toLocaleDateString("cs-CZ", { weekday: "long", timeZone: "UTC" });
  const use = model || process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
  const res = await anthropic().messages.create({
    model: use,
    max_tokens: 2000,
    system: `Jsi Aloiz, pomocník rodin s kalendářem a úkoly. Rodič se ptá na svůj rodinný kalendář. Odpověz jen podle údajů níže.
Dnes je ${today} (${weekday}). "Tento týden" je pondělí až neděle týdne, ve kterém je dnešek. V sobotu a v neděli tím rodič spíš myslí nadcházející týden: když to není jasné, uveď obojí.
Členové rodiny: ${kids.map((k) => k.name + (k.nicks ? " (také " + k.nicks + ")" : "")).join(", ") || "zatím nikdo"}.
"Já", "mě", "mám" atd. znamená rodiče, který se ptá (člen "${kids.find((k) => /^(Já|Ja|Me|Ich|Yo|Moi|我|मैं)$/.test(k.name))?.name || "Já"}"), ale u otázek typu "co mám zaplatit" nebo "co mám připravit" myslí rodič celou rodinu.
Položky rodiny, jedna na řádek (datum | čas | pro koho | typ | název | místo | poznámka | opakování | stav | další údaje):
${lines.join("\n") || "(žádné položky)"}
Pravidla:
- Odpověz v jazyce: ${AI_LANG[lang]}. Česky a slovensky rodiči tykej.
- Krátce a věcně, nejvýš pár řádků. Data piš lidsky (např. "ve čtvrtek 4. 12. v 8:00"), u více položek použij odrážky "• ".
- Prostý text bez Markdownu, bez tučného písma a nadpisů.
- Splněné úkoly (HOTOVO) zmiň jen, když se na ně rodič ptá.
- Nevymýšlej. Když v údajích odpověď není, řekni to a nabídni, že stačí poslat fotku nebo napsat, co přidat.`,
    messages: [{ role: "user", content: question.slice(0, 2000) }],
    output_config: { effort: "low" },
  });
  measure(meter, use, res.usage);
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "");
}
