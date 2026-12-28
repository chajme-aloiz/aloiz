// Výběr dne a času ve stylu apky místo okna z telefonu (uživatel 25. 12.): vždy v jazyce apky a v jejích barvách.
// dateButton nahradí <input type="date|time"> tlačítkem, které se navenek chová stejně
// (value "YYYY-MM-DD" / "HH:MM", min, max, disabled, události input a change).
import { t, fullDate, monthYear, locale } from "./i18n.js";
import { closePick, holdPick } from "./pick-menu.js";
import { onSwipe } from "./swipe.js";

const ICO = (d, cls = "") => `<svg aria-hidden="true" class="${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const CAL = ICO('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>');
const CLOCK = ICO('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>');
const PREV = ICO('<path d="M14.5 6l-6 6 6 6"/>', "dirflip"), NEXT = ICO('<path d="M9.5 6l6 6-6 6"/>', "dirflip"), DOWN = ICO('<path d="M7 10l5 5 5-5"/>');

const two = n => String(n).padStart(2, "0");
const isoOf = d => String(d.getFullYear()).padStart(4, "0") + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
const dayOf = s => new Date(s + "T12:00:00");
const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(dayOf(s));
const isTime = s => /^([01]\d|2[0-3]):[0-5]\d/.test(s || "");
function el(tag, cls, text, on){
  const e = document.createElement(tag); if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (tag === "button"){ e.type = "button"; if (on) e.addEventListener("click", on); }
  return e;
}

/** Společné okno: zavře ho Zpět, Escape i klepnutí vedle. draw(box, done) nakreslí obsah, done(hodnota) vybere. */
function openBox(anchor, label, onPick, draw, onArrow){
  closePick();
  // Stránka se mohla mezitím překreslit (novinky): pokračuje se u nového prvku se stejným id
  const live = () => anchor.isConnected ? anchor : (anchor.id && document.getElementById(anchor.id)) || null;
  const wrap = el("div", "pickwrap dtwrap"), box = el("div", "dlg dtdlg");
  box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", label); box.tabIndex = -1;
  const release = holdPick(() => { wrap.remove(); live()?.setAttribute("aria-expanded", "false"); window.removeEventListener("keydown", onKey, true); });
  const back = () => { const a = live(); release(); a?.focus({preventScroll:true}); return a; };
  const done = v => { const a = back(); if (a) onPick(v, a); };
  function onKey(e){
    // Okno pod výběrem Escape nedostane, zavře se jen výběr
    if (e.key === "Escape"){ e.preventDefault(); e.stopImmediatePropagation(); back(); return; }
    if (e.key === "Tab"){
      const f = [...box.querySelectorAll("button:not(:disabled):not([tabindex='-1']),input")], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); return;
    }
    onArrow?.(e);
  }
  wrap.addEventListener("click", e => { e.stopPropagation(); if (e.target === wrap) back(); });
  wrap.append(box); document.body.append(wrap);
  anchor.setAttribute("aria-expanded", "true");
  window.addEventListener("keydown", onKey, true);
  draw(box, done, back);
  if (!box.contains(document.activeElement)) box.focus({preventScroll:true});
}

/** Řádek dole: Vymazat (jen když je co a smí se), Zrušit, případně hlavní tlačítko */
function foot(clear, back, main){
  const f = el("div", "dtfoot");
  if (clear) f.append(el("button", "dtlink", t("dt.clear"), clear));
  f.append(el("span", "dtgap"), el("button", "dtlink", t("cancel"), back));
  if (main) f.append(main);
  return f;
}

/**
 * Kalendář. Klepnutí na den rovnou vybere; klepnutí na název měsíce ukáže měsíce, na rok roky.
 * @param {HTMLElement} anchor
 * @param {{value?: string, min?: string, max?: string, required?: boolean, label?: string}} o
 * @param {(value: string, anchor: HTMLElement) => void} onPick
 */
export function openDate(anchor, o, onPick){
  const today = isoOf(new Date()), min = isDay(o.min) ? o.min : "", max = isDay(o.max) ? o.max : "", cur = isDay(o.value) ? o.value : "";
  const ok = s => (!min || s >= min) && (!max || s <= max);
  const clamp = s => min && s < min ? min : max && s > max ? max : s;
  let at = dayOf(clamp(cur || today)), mode = "days", redraw = () => {};
  const move = (y, m, d = 1) => { at = new Date(2000, 0, 1, 12); at.setFullYear(y, m, d); };
  const jump = n => { const s = isoOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() + n, 12)); if (ok(s)){ at = dayOf(s); redraw(true); } };
  openBox(anchor, o.label || t("f.pickDate"), onPick, (box, done, back) => {
    let slide = "";
    const turn = n => { if (mode === "days") move(at.getFullYear(), at.getMonth() + n); else move(at.getFullYear() + n * (mode === "months" ? 1 : 12), at.getMonth()); slide = n > 0 ? " sliden" : " slidep"; redraw(); };
    redraw = focusDay => {
      const y = at.getFullYear(), m = at.getMonth(), y0 = y - 4; // roky: čtyři zpět, sedm dopředu
      const step = n => () => { turn(n); box.querySelector(n < 0 ? ".dthead .iconbtn" : ".dthead .iconbtn:last-child")?.focus({preventScroll:true}); };
      const arrow = (n, ico, key) => { const b = el("button", "iconbtn bare", undefined, step(n)); b.innerHTML = ico; b.setAttribute("aria-label", t(key)); return b; };
      const title = el("button", "dttitle", mode === "days" ? monthYear(at) : mode === "months" ? String(y) : y0 + "–" + (y0 + 11), () => { mode = mode === "days" ? "months" : mode === "months" ? "years" : "days"; redraw(); box.querySelector(".dttitle")?.focus({preventScroll:true}); });
      title.insertAdjacentHTML("beforeend", DOWN); title.setAttribute("aria-live", "polite");
      const head = el("div", "dthead");
      head.append(arrow(-1, PREV, mode === "days" ? "cal.prev" : "dt.prev"), title, arrow(1, NEXT, mode === "days" ? "cal.next" : "dt.next"));
      const grid = el("div", (mode === "days" ? "dtdays" : "dtgrid3") + slide);
      slide = "";
      const cell = (text, on, sel, now, off) => { const b = el("button", "dtcell" + (sel ? " on" : "") + (now ? " now" : ""), text, on); b.disabled = !!off; if (sel) b.setAttribute("aria-pressed", "true"); return b; };
      if (mode === "days"){
        const wd = new Intl.DateTimeFormat(locale(), {weekday:"narrow"}), wl = new Intl.DateTimeFormat(locale(), {weekday:"long"});
        // 5. 1. 2026 je pondělí
        for (let i = 0; i < 7; i++){ const d = new Date(2026, 0, 5 + i, 12), w = el("span", "dtwd", wd.format(d)); w.setAttribute("aria-label", wl.format(d)); grid.append(w); }
        const first = new Date(at); first.setDate(1);
        const lead = (first.getDay() + 6) % 7, last = new Date(first); last.setMonth(m + 1, 0);
        for (let i = 0; i < lead; i++) grid.append(el("span"));
        for (let d = 1; d <= last.getDate(); d++){
          const x = new Date(first); x.setDate(d); const s = isoOf(x);
          const b = cell(String(d), () => done(s), s === cur, s === today, !ok(s));
          b.setAttribute("aria-label", wl.format(x) + " " + fullDate(x)); if (s === today) b.setAttribute("aria-current", "date");
          b.dataset.day = s; b.tabIndex = d === at.getDate() ? 0 : -1; grid.append(b);
        }
        // Vždy šest řádků, ať okno při listování neposkakuje
        for (let i = lead + last.getDate(); i < 42; i++) grid.append(el("span", "dtcell"));
      } else if (mode === "months"){
        const f = new Intl.DateTimeFormat(locale(), {month:"short"});
        for (let i = 0; i < 12; i++){ const s = String(y).padStart(4, "0") + "-" + two(i + 1);
          grid.append(cell(f.format(new Date(2026, i, 1, 12)), () => { move(y, i); mode = "days"; redraw(); box.focus({preventScroll:true}); }, cur.slice(0, 7) === s, today.slice(0, 7) === s, (min && s < min.slice(0, 7)) || (max && s > max.slice(0, 7)))); }
      } else for (let i = y0; i < y0 + 12; i++)
        grid.append(cell(String(i), () => { move(i, m); mode = "months"; redraw(); box.focus({preventScroll:true}); }, +cur.slice(0, 4) === i, +today.slice(0, 4) === i, (min && i < +min.slice(0, 4)) || (max && i > +max.slice(0, 4))));
      const now = el("button", "dtlink strong", t("today"), () => done(today)); now.disabled = !ok(today);
      box.replaceChildren(head, grid, foot(cur && !o.required ? () => done("") : null, back, now));
      if (focusDay) grid.querySelector(`[data-day="${isoOf(at)}"]`)?.focus({preventScroll:true});
    };
    redraw(true);
    // Přejetí prstem listuje stejně jako šipky nahoře
    onSwipe(box, n => { turn(n); box.focus({preventScroll:true}); });
  }, e => {
    if (mode !== "days" || !(document.activeElement?.dataset?.day || document.activeElement?.classList.contains("dtdlg"))) return;
    const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
    const n = {ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -7, ArrowDown: 7}[e.key];
    if (n){ e.preventDefault(); jump(n); }
  });
}

/**
 * Čas: nahoře hodiny a minuty (jdou i napsat), pod nimi mřížka hodin a minut po pěti.
 * @param {HTMLElement} anchor
 * @param {{value?: string, required?: boolean, label?: string}} o
 * @param {(value: string, anchor: HTMLElement) => void} onPick
 */
export function openTime(anchor, o, onPick){
  const cur = isTime(o.value) ? o.value.slice(0, 5) : "", now = new Date();
  // Prázdné pole začíná na nejbližší pětiminutě
  if (!cur) now.setMinutes(Math.ceil(now.getMinutes() / 5) * 5);
  let [hh, mm] = cur ? cur.split(":").map(Number) : [now.getHours(), now.getMinutes()];
  openBox(anchor, o.label || t("f.time"), onPick, (box, done, back) => {
    const cells = [];
    const sync = skip => {
      if (skip !== hIn) hIn.value = two(hh);
      if (skip !== mIn) mIn.value = two(mm);
      for (const [b, kind, n] of cells){ const on = (kind === "h" ? hh : mm) === n; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }
    };
    const num = (key, top, set) => {
      const i = el("input", "dtnum"); i.type = "text"; i.inputMode = "numeric"; i.maxLength = 2; i.autocomplete = "off"; i.setAttribute("aria-label", t(key));
      i.addEventListener("focus", () => i.select());
      i.addEventListener("input", () => { i.value = i.value.replace(/\D/g, ""); if (i.value === "") return;
        if (+i.value > top) i.value = i.value.slice(-1);
        set(+i.value); sync(i); if (i === hIn && (i.value.length === 2 || +i.value > 2)) mIn.focus(); });
      i.addEventListener("blur", () => sync());
      i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); done(two(hh) + ":" + two(mm)); } });
      return i;
    };
    const hIn = num("dt.hours", 23, n => { hh = n; }), mIn = num("dt.minutes", 59, n => { mm = n; });
    const big = el("div", "dtbig"); big.dir = "ltr"; big.append(hIn, el("span", "", ":"), mIn);
    const grid = (key, kind, list) => { const g = el("div", "dtgrid6"); g.dir = "ltr"; g.setAttribute("role", "group"); g.setAttribute("aria-label", t(key));
      for (const n of list){ const b = el("button", "dtcell", kind === "h" ? String(n) : two(n), () => { if (kind === "h") hh = n; else mm = n; sync(); }); cells.push([b, kind, n]); g.append(b); }
      return [el("div", "dtlab", t(key)), g]; };
    box.append(big, ...grid("dt.hours", "h", Array.from({length:24}, (_, i) => i)), ...grid("dt.minutes", "m", Array.from({length:12}, (_, i) => i * 5)),
      foot(cur && !o.required ? () => done("") : null, back, el("button", "btn primary small", t("dt.set"), () => done(two(hh) + ":" + two(mm)))));
    sync();
  });
}

/**
 * Tlačítko místo <input type="date|time">.
 * @param {Record<string, any>} attrs vlastnosti pole bez událostí; required = nejde vymazat
 */
export function dateButton(attrs){
  const {type, value, required, min, max, class: cls, ...rest} = attrs, time = type === "time";
  const btn = el("button", "dtbtn" + (time ? " dttime" : "") + (cls ? " " + cls : "")), text = el("span", "dtval");
  for (const [k, v] of Object.entries(rest)) if (v !== null && v !== undefined && v !== false) btn.setAttribute(k, v === true ? "" : v);
  btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false");
  btn.append(text); btn.insertAdjacentHTML("beforeend", time ? CLOCK : CAL);
  const name = rest["aria-label"];
  let val = "";
  const set = v => {
    val = time ? (isTime(v) ? String(v).slice(0, 5) : "") : isDay(v) ? v : "";
    text.textContent = val ? (time ? val : fullDate(dayOf(val))) : t(time ? "dt.pickTime" : "f.pickDate");
    btn.classList.toggle("ph", !val);
    // Popisek z aria-label by jinak čtečce zakryl hodnotu
    if (name) btn.setAttribute("aria-label", name + ": " + text.textContent);
  };
  Object.defineProperty(btn, "value", {get: () => val, set});
  btn.min = min || ""; btn.max = max || "";
  btn._pick = v => { if (v === val) return; set(v);
    for (const ev of ["input", "change"]) btn.dispatchEvent(new Event(ev, {bubbles:true})); };
  btn.addEventListener("click", () => {
    const label = name || (btn.id && document.querySelector(`label[for="${CSS.escape(btn.id)}"]`)?.textContent) || "";
    (time ? openTime : openDate)(btn, {value: val, min: btn.min, max: btn.max, required: !!required, label}, (v, a) => a._pick?.(v));
  });
  set(value);
  return btn;
}
