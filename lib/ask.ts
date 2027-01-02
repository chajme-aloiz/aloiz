// Dotazy rodiče nad vlastním kalendářem („Kdy má Ema příště tělocvik?“, „Co mám tento týden zaplatit?“).
// Stejná cesta pro aplikaci (/api/ask) i WhatsApp. Běží jen na serveru.
import { fuelStats } from "@/lib/fuel.js";
import { safeTz } from "./tz.js";
import { measure, type Meter } from "@/lib/lojzik";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AI_LANG, type Lang } from "./i18n-server";
import { accessFor, kidsAsSeenBy, inScope, privateToOtherUser, scopeOf, seesItem, seesMember } from "./family";
import { allRows } from "./rows";
import { addDays, expand, localNow, type Item } from "./notify";
import { ruleCs } from "./repeat.js";
import { timetableLines } from "./timetable-server";
import { advPlan } from "./subs.js";
import { FREE_TOOL, runFreeTool } from "./free-server";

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
- "question": ptá se na něco, co už v kalendáři, úkolech, účtenkách, autě, předplatném nebo školním rozvrhu je (kdy, kde, co, kolik, co zaplatit, co zabalit, kdy jsem co kupoval, kdy byl servis, jestli něco má...), nebo chce najít volný termín (např. "najdi nám volný víkend v březnu", "kdy máme všichni čas").
- "add": sděluje nebo vkládá novou informaci k uložení (akce, termín, úkol, věc k donesení, přeposlaná zpráva ze školy), chce něco zapsat či připomenout, zapsat vzpomínku do kroniky nebo deníku, vypráví, co s rodinou zažil (např. "dnes Kubík poprvé jel sám na kole"), píše, co utratil či dostal (např. "dnes výdaj 128 Kč kafe", "kafe 65"), chce založit nový návyk (např. "návyk cvičit třikrát týdně", "nastavit jako návyk měsíční návštěvu babičky") nebo předsevzetí, že něco nějakou dobu nebude dělat ("měsíc nebudu kupovat sladké"), nebo hlásí, jak plní svůj návyk (např. "dnes jsem cvičil", "vypil jsem 3 sklenice vody", "včera jsem nečetl").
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
const HIDDEN = new Set(["id", "user_id", "family_id", "child_id", "also_ids", "source_id", "parent_id", "is_private", "created_ms", "created_at", "updated_at",
  "edited_by", "edited_at", "done_by", "done_at", "remind_user_id",
  "skip_dates", "remind", "pay", "kind", "handler_id", "type", "title", "due_date", "due_time", "place", "note", "done", "repeat_rule", "repeat_until", "source", "occ"]);

function payText(p: unknown) {
  if (!p || typeof p !== "object") return "";
  const x = p as { amount?: number; currency?: string; account?: string; vs?: string; carrier?: string; code?: string; pin?: string; leave?: string; back?: string };
  if (x.leave || x.back) return [x.leave ? "odchod ze školy " + x.leave : "", x.back ? "návrat do školy " + x.back : ""].filter(Boolean).join(", ");
  if (x.carrier || x.code || x.pin) return [x.carrier ? "přepravce " + x.carrier : "", x.code ? "číslo zásilky " + x.code : "", x.pin ? "kód k vyzvednutí " + x.pin : ""].filter(Boolean).join(", ");
  return [x.amount ? "částka " + x.amount + " " + (x.currency || "CZK") : "", x.account ? "účet " + x.account : "", x.vs ? "VS " + x.vs : ""].filter(Boolean).join(", ");
}

/** Načte rodinu a její položky (opakované rozbalené na jednotlivé termíny) jako krátké řádky pro AI. */
async function familyContext(db: SupabaseClient, userId: string, lang: Lang, tz: string) {
  const scope = await scopeOf(db, userId);
  const [access, { data: kidRows }, { data: itemRows }] = await Promise.all([
    accessFor(db, userId),
    inScope(db.from("children").select("id,name,nicks"), scope, "id"),
    allRows<Record<string, unknown>>((a, b) => inScope(db.from("items").select("*"), scope, "child_id").order("id").range(a, b)).then((data) => ({ data })),
  ]);
  const kids = await kidsAsSeenBy(db, userId, ((kidRows || []) as { id: string; name: string; nicks?: string }[]).filter((k) => seesMember(access, k.id)), lang);
  const nameOf = new Map(kids.map((k) => [k.id, k.name]));
  const today = localNow(new Date(), tz).date;
  const from = addDays(today, -60), to = addDays(today, 180);
  const rows = ((itemRows || []) as (Item & Record<string, unknown>)[]).filter((i) => !privateToOtherUser(i, userId) && seesItem(access, i));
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
      i.type === "udalost" ? (i.kind === "hold" ? "předběžně podržený termín (ještě není jistý)" : "událost") : "úkol",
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
  return { kids, today, lines, scope, full: access.full };
}

const cut = (v: unknown, n = 80) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const money = (v: unknown, cur?: unknown) => (v === null || v === undefined || v === "" ? "" : String(v) + " " + (cur || "CZK"));
const SEASON: Record<string, string> = { summer: "letní", winter: "zimní" };

/** Moduly mimo kalendář (účtenky, auto, předplatné) jako krátké řádky pro AI. Bez tabulky nebo bez dat prázdné. */
async function modulesContext(db: SupabaseClient, scope: { col: string; val: string }) {
  const own = <Q>(q: Q) => (q as unknown as { eq(c: string, v: string): Q }).eq(scope.col, scope.val);
  const [rc, cars, log, subs] = await Promise.all([
    own(db.from("receipts").select("*")).order("bought", { ascending: false, nullsFirst: false }).limit(300),
    own(db.from("cars").select("*")).limit(20),
    own(db.from("car_log").select("*")).order("day", { ascending: false, nullsFirst: false }).limit(300),
    own(db.from("subs").select("*")).limit(100),
  ]);
  type Row = Record<string, unknown>;
  const rows = (r: { data: unknown; error: unknown }) => (r.error ? [] : ((r.data || []) as Row[]));
  const receipts = rows(rc).map((r) => {
    const items = (Array.isArray(r.lines) ? (r.lines as Row[]) : []).filter((l) => l && !l.hide && l.name)
      .slice(0, 8).map((l) => (l.qty && Number(l.qty) !== 1 ? l.qty + "× " : "") + cut(l.name, 60) + (l.price ? " (" + l.price + ")" : ""));
    return [
      r.bought ? "koupeno " + r.bought : "bez data",
      cut(r.product, 100) || "nákup",
      r.shop ? "obchod: " + cut(r.shop) : "",
      r.total != null ? "cena " + money(r.total, r.currency) : "",
      r.warranty && r.warranty_until ? "záruka do " + r.warranty_until : "",
      r.online ? "přes internet" : "",
      items.length ? "položky: " + items.join("; ") : "",
      r.note ? "pozn.: " + cut(r.note, 150) : "",
    ].filter(Boolean).join(" | ");
  });
  const carRows = rows(cars);
  const carName = new Map(carRows.map((c) => [String(c.id), cut(c.name) || cut(c.model) || cut(c.plate) || "auto"]));
  const fuelText = (id: string) => Object.entries(fuelStats(rows(log), id).units as Record<string, { avg: number }>).filter(([, x]) => x.avg).map(([u, x]) => "průměrná spotřeba " + x.avg.toFixed(1) + " " + u + "/100 km");
  const carLines = carRows.map((c) => {
    const tires = (c.tires && typeof c.tires === "object" ? c.tires : {}) as Record<string, Row>;
    const tireText = Object.entries(tires).filter(([, t]) => t && typeof t === "object")
      .map(([k, t]) => (SEASON[k] || k) + " pneu " + [t.size, t.dot ? "DOT " + t.dot : "", t.depth ? "dezén " + t.depth + " mm" : "", t.bought ? "koupeny " + t.bought : "", t.shop ? "v " + cut(t.shop, 40) : ""].filter(Boolean).join(" "));
    return [
      "auto " + carName.get(String(c.id)),
      c.model ? "model: " + cut(c.model) : "", c.plate ? "SPZ " + cut(c.plate, 20) : "", c.vin ? "VIN " + cut(c.vin, 20) : "",
      c.made ? "rok výroby " + c.made : "", c.bought ? "koupeno " + c.bought : "",
      c.stk_until ? "STK do " + c.stk_until : "", c.ins_until ? "povinné ručení do " + c.ins_until : "", c.vig_until ? "dálniční známka do " + c.vig_until : "",
      c.mounted ? "teď na autě " + (SEASON[String(c.mounted)] || c.mounted) + " pneu" : "",
      ...tireText, ...fuelText(String(c.id)),
    ].filter(Boolean).join(" | ");
  });
  const logLines = rows(log).map((l) => {
    const info = (l.info && typeof l.info === "object" ? l.info : {}) as Row;
    const extra = Object.entries(info).filter(([, v]) => v !== null && v !== "" && typeof v !== "object").map(([k, v]) => k + "=" + cut(v, 60));
    return [
      l.day || "bez data",
      l.car_id ? carName.get(String(l.car_id)) || "auto" : "auto neurčeno",
      cut(l.kind, 20), cut(l.title, 100),
      l.season ? (SEASON[String(l.season)] || l.season) + " pneu" : "",
      l.oil ? "výměna oleje" : "", l.km ? l.km + " km" : "",
      l.price != null ? "cena " + money(l.price, l.currency) : "",
      l.shop ? "kde: " + cut(l.shop) : "", l.address ? "adresa: " + cut(l.address) : "", l.phone ? "tel. " + cut(l.phone, 20) : "",
      ...extra, l.note ? "pozn.: " + cut(l.note, 150) : "",
    ].filter(Boolean).join(" | ");
  });
  const subLines = rows(subs).map((s) => [
    cut(s.name) || "služba", s.category ? "druh " + s.category : "",
    s.amount != null ? money(s.amount, s.currency) + (s.period ? " za " + s.period : "") : "",
    advPlan(s).length ? "zálohy: " + advPlan(s).map((a: { day: string; amount: number }) => a.day + " " + money(a.amount, s.currency)).join(", ") : s.next_pay ? "příští platba " + s.next_pay : "", s.contract_until ? "smlouva do " + s.contract_until : "",
    s.notice_days ? "výpovědní lhůta " + s.notice_days + " dní" : "", s.auto_renew === false ? "neprodlužuje se samo" : "",
    s.note ? "pozn.: " + cut(s.note, 150) : "",
  ].filter(Boolean).join(" | "));
  const parts: string[] = [];
  if (receipts.length) parts.push("Účtenky (nákupy a záruky), jedna na řádek:\n" + receipts.join("\n"));
  if (carLines.length) parts.push("Auta rodiny:\n" + carLines.join("\n"));
  if (logLines.length) parts.push("Záznamy k autu (servis, opravy, STK, přezutí, pneumatiky, díly, tachometr…), nejnovější první:\n" + logLines.join("\n"));
  if (subLines.length) parts.push("Předplatné a pravidelné platby (období: month = měsíc, quarter = čtvrtletí, half = půl roku, year = rok, week = týden):\n" + subLines.join("\n"));
  return parts.join("\n\n");
}

/** Odpoví na dotaz rodiče podle jeho kalendáře a úkolů. Vrací prostý text (hodí se i do WhatsAppu). */
export async function answerQuestion(db: SupabaseClient, profile: { id: string; tz?: string }, question: string, lang: Lang, model?: string, meter?: Meter, history: { question: string; answer: string }[] = []): Promise<string> {
  const tz = safeTz(profile.tz);
  const { kids, today, lines, scope, full } = await familyContext(db, profile.id, lang, tz);
  // Účtenky, auto a předplatné vidí jen plný přístup (chůva a babička ne)
  const modules = !full ? "" : await modulesContext(db, scope).catch((e) => { console.error("ask modules failed", e instanceof Error ? e.message : e); return ""; });
  const { data: prof } = await db.from("profiles").select("district").eq("id", profile.id).maybeSingle();
  const school = await timetableLines(db, profile.id, new Map(kids.map((k) => [k.id, k.name])), today, lang, prof?.district || "").catch((e) => { console.error("ask timetable failed", e instanceof Error ? e.message : e); return []; });
  const weekday = new Date(today + "T12:00:00Z").toLocaleDateString("cs-CZ", { weekday: "long", timeZone: "UTC" });
  const use = model || process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
  const messages: Anthropic.MessageParam[] = [
    ...history.flatMap((turn) => [
      { role: "user" as const, content: turn.question.slice(0, 2000) },
      { role: "assistant" as const, content: turn.answer.slice(0, 10000) },
    ]),
    { role: "user", content: question.slice(0, 2000) },
  ];
  const params: Anthropic.MessageCreateParamsNonStreaming = {
    model: use,
    max_tokens: 2000,
    system: `Jsi Aloiz, pomocník rodin s kalendářem a úkoly. Rodič se ptá na svůj rodinný kalendář, úkoly, účtenky, auto, předplatné nebo rozvrh dětí. Odpověz jen podle údajů níže.
Dnes je ${today} (${weekday}). "Tento týden" je pondělí až neděle týdne, ve kterém je dnešek. V sobotu a v neděli tím rodič spíš myslí nadcházející týden: když to není jasné, uveď obojí.
Členové rodiny: ${kids.map((k) => k.name + (k.nicks ? " (také " + k.nicks + ")" : "")).join(", ") || "zatím nikdo"}.
"Já", "mě", "mám" atd. znamená rodiče, který se ptá (člen "${kids.find((k) => /^(Já|Ja|Me|Ich|Yo|Moi|Io|Eu|Ben|أنا|मैं|Aku|Tôi)$/.test(k.name))?.name || "Já"}"), ale u otázek typu "co mám zaplatit" nebo "co mám připravit" myslí rodič celou rodinu.
Položky rodiny, jedna na řádek (datum | čas | pro koho | typ | název | místo | poznámka | opakování | stav | další údaje):
${lines.join("\n") || "(žádné položky)"}
${modules ? "\n" + modules + "\n" : ""}${school.length ? "\nŠkolní rozvrh dětí na dva týdny, jeden den na řádek (co odpadá, se neučí):\n" + school.join("\n") + "\n" : ""}Pravidla:
- Odpověz v jazyce: ${AI_LANG[lang]}. Česky a slovensky rodiči tykej.
- Krátce a věcně, nejvýš pár řádků. Data piš lidsky (např. "ve čtvrtek 4. 12. v 8:00"), u více položek použij odrážky "• ".
- Prostý text bez Markdownu, bez tučného písma a nadpisů.
- Splněné úkoly (HOTOVO) zmiň jen, když se na ně rodič ptá.
- Hledej ve všech údajích výše: kalendáři, úkolech, účtenkách, autě i předplatném. Na nákupy ("kdy jsem kupoval…", "kolik stálo…", "kde jsem koupil…") se dívej hlavně do účtenek a záznamů k autu, a řekni, odkud to víš (např. "podle účtenky").
- Na volný čas ("kdy máme volný víkend", "kdy mám příští týden volné odpoledne") VŽDY použij nástroj find_free, volno neodhaduj ze seznamu. "Máme", "všichni" = celá rodina, "mám" = jen rodič, který se ptá. Napiš nejvýš 4 termíny a u nich, kolik dní dovolené stojí nebo co jim vadí. Když má termín uvedené školní prázdniny nebo svátek, VŽDY je u něj napiš. Když se nic volného nenajde, nabídni "skoro volno". Na konci můžeš připomenout, že termín jde podržet nebo dát hlasovat v Kalendáři přes Najít volno.
- Nevymýšlej. Když v údajích odpověď není, řekni to a nabídni, že stačí poslat fotku nebo napsat, co přidat.`,
    messages,
    tools: [FREE_TOOL],
    output_config: { effort: "low" },
  };
  let res = await anthropic().messages.create(params);
  measure(meter, use, res.usage);
  // Volné termíny počítá apka sama (lib/free.js), AI jen řekne, co hledat, a výsledek napíše větou
  for (let n = 0; n < 3 && res.stop_reason === "tool_use"; n++) {
    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const b of res.content) if (b.type === "tool_use")
      results.push({ type: "tool_result", tool_use_id: b.id, ...(await runFreeTool(db, profile.id, kids, localNow(new Date(), tz), lang, b.input)) });
    messages.push({ role: "user", content: results });
    // Po posledním kole už jen odpověď
    res = await anthropic().messages.create({ ...params, tool_choice: { type: n < 2 ? "auto" : "none" } });
    measure(meter, use, res.usage);
  }
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "");
}
