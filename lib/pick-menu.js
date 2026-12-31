// Výběr ve stylu apky místo systémové roletky (uživatel 23. 12.).
// pickButton obalí <select> tlačítkem: navenek se chová stejně (value, disabled, událost change), jen nabídku kreslíme sami.
// Nabídka visí na <body>, takže ji neuřízne okno ani karta a stránka se kvůli ní nepřekresluje.

const CHEV = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const TICK = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const div = (cls, text) => { const d = document.createElement("div"); d.className = cls; if (text) d.textContent = text; return d; };

let shut = null;
export const pickOpen = () => !!shut;
/** Zavře otevřenou nabídku (systémové Zpět, odchod z apky). */
export const closePick = () => shut?.();
/** Jiné okno výběru (lib/pick-date.js) se zavírá stejně jako nabídka. Vrací funkci, která ho zavře. */
export function holdPick(onClose){
  const close = () => { if (shut !== close) return; shut = null; onClose(); };
  return shut = close;
}

/**
 * Otevře nabídku u prvku.
 * @param {HTMLElement} anchor
 * @param {({value: string, label: string, lang?: string} | {head: string})[]} rows
 * @param {string} cur
 * @param {(value: string, anchor: HTMLElement) => void} onPick
 * @param {string} [find] popisek pole pro hledání nad dlouhým seznamem
 */
export function openPick(anchor, rows, cur, onPick, find = ""){
  closePick();
  // Stránka se mohla mezitím překreslit (novinky): pokračuje se u nového prvku se stejným id
  const live = () => anchor.isConnected ? anchor : (anchor.id && document.getElementById(anchor.id)) || null;
  const wrap = div("pickwrap"), box = div("whomenu selmenu pickmenu");
  box.setAttribute("role", "listbox");
  const label = anchor.getAttribute("aria-label") || (anchor.id && document.querySelector(`label[for="${CSS.escape(anchor.id)}"]`)?.textContent);
  if (label) box.setAttribute("aria-label", label);
  const items = [];
  if (find){
    const inp = document.createElement("input"), flat = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    inp.type = "search"; inp.className = "pickfind"; inp.placeholder = find; inp.autocomplete = "off"; inp.setAttribute("aria-label", find);
    inp.addEventListener("input", () => { const q = flat(inp.value).trim(); items.forEach(b => { b.hidden = !!q && !flat(b.textContent).includes(q); }); box.scrollTop = 0; });
    box.append(inp);
  }
  for (const r of rows){
    if ("head" in r){ box.append(div("pickhead", r.head)); continue; }
    const b = document.createElement("button"), name = document.createElement("span");
    b.type = "button"; b.className = "whoitem"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(r.value === cur));
    if (r.lang) b.lang = r.lang;
    name.className = "whoname"; name.textContent = r.label; b.append(name);
    if (r.value === cur) b.insertAdjacentHTML("beforeend", TICK);
    b.addEventListener("click", () => { const a = live(); close(); if (a){ a.focus({preventScroll:true}); onPick(r.value, a); } });
    items.push(b); box.append(b);
  }
  const place = () => {
    const a = live(); if (!a) return close();
    const r = a.getBoundingClientRect(), vv = window.visualViewport;
    const w = document.documentElement.clientWidth, top = vv?.offsetTop || 0, bottom = top + (vv?.height || window.innerHeight), gap = 6, edge = 12;
    const under = bottom - r.bottom - gap - edge, over = r.top - top - gap - edge;
    const cap = Math.min((bottom - top) * .56, 420), need = Math.min(box.scrollHeight + 2, cap), down = under >= need || under >= over;
    box.style.minWidth = Math.min(Math.max(r.width, 200), w - 2 * edge) + "px";
    box.style.maxHeight = Math.max(Math.min(cap, down ? under : over), 120) + "px";
    const rtl = getComputedStyle(a).direction === "rtl", bw = box.offsetWidth;
    // Nabídka začíná u kraje pole, u tlačítka u protějšího kraje obrazovky se zarovná na jeho konec
    let left = rtl ? r.right - bw : r.left;
    if (left + bw > w - edge) left = r.right - bw; else if (left < edge) left = r.left;
    box.style.left = Math.max(edge, Math.min(left, w - edge - bw)) + "px";
    box.style.top = (down ? r.bottom + gap : r.top - gap - box.offsetHeight) + "px";
    box.classList.toggle("up", !down);
  };
  let typed = "", typedAt = 0;
  const onKey = e => {
    // Okno pod nabídkou Escape nedostane, zavře se jen nabídka
    if (e.key === "Escape"){ e.preventDefault(); e.stopImmediatePropagation(); const a = live(); close(); a?.focus({preventScroll:true}); return; }
    if (e.key === "Tab"){ close(); live()?.focus({preventScroll:true}); return; }
    const typing = document.activeElement?.classList.contains("pickfind"), seen = items.filter(b => !b.hidden);
    // V hledání: Enter vybere první nalezené, šipka dolů přejde do seznamu, ostatní klávesy píšou
    if (typing && e.key === "Enter"){ e.preventDefault(); seen[0]?.click(); return; }
    if (typing && e.key !== "ArrowDown") return;
    const at = seen.indexOf(document.activeElement);
    const to = {ArrowDown: at + 1, ArrowUp: Math.max(at - 1, 0), Home: 0, End: seen.length - 1}[e.key];
    if (to !== undefined){ e.preventDefault(); seen[Math.min(to, seen.length - 1)]?.focus(); return; }
    if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey){
      typed = Date.now() - typedAt < 700 ? typed + e.key : e.key; typedAt = Date.now();
      items.find(b => b.textContent.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase()))?.focus();
    }
  };
  function close(){
    if (shut !== close) return;
    shut = null; wrap.remove(); live()?.setAttribute("aria-expanded", "false");
    window.removeEventListener("keydown", onKey, true); window.removeEventListener("scroll", place, true);
    window.removeEventListener("resize", place); window.visualViewport?.removeEventListener("resize", place);
  }
  shut = close;
  // Klepnutí mimo nabídku ji jen zavře
  wrap.addEventListener("click", e => { e.stopPropagation(); if (e.target === wrap) close(); });
  wrap.append(box); document.body.append(wrap);
  anchor.setAttribute("aria-expanded", "true");
  window.addEventListener("keydown", onKey, true); window.addEventListener("scroll", place, true);
  window.addEventListener("resize", place); window.visualViewport?.addEventListener("resize", place);
  place();
  const on = items.find(b => b.getAttribute("aria-selected") === "true");
  if (on) box.scrollTop = on.offsetTop - (box.clientHeight - on.offsetHeight) / 2;
  (on || items[0])?.focus({preventScroll:true});
}

/**
 * Tlačítko místo <select>. Třída langsel = malá pilulka se šipkou na pozadí.
 * @param {HTMLSelectElement} sel volby; do stránky se nevkládá
 */
export function pickButton(sel){
  const btn = document.createElement("button"), text = document.createElement("span");
  btn.type = "button"; text.className = "selval";
  for (const a of sel.attributes) if (a.name !== "class") btn.setAttribute(a.name, a.value);
  btn.className = "selbtn pickbtn" + (sel.className ? " " + sel.className : "");
  btn.setAttribute("role", "combobox"); btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
  btn.append(text);
  if (!sel.classList.contains("langsel")) btn.insertAdjacentHTML("beforeend", CHEV);
  const sync = () => { const o = sel.selectedOptions[0]; text.textContent = o?.textContent || ""; btn.classList.toggle("ph", !o || o.disabled || !!o.dataset.ph); };
  Object.defineProperty(btn, "value", {get: () => sel.value, set: v => { sel.value = v; sync(); }});
  Object.defineProperty(btn, "options", {get: () => sel.options});
  btn._sync = sync;
  btn._pick = v => { if (v === sel.value) return; btn.value = v;
    for (const type of ["input", "change"]) btn.dispatchEvent(new Event(type, {bubbles:true})); };
  btn.addEventListener("click", () => {
    const rows = [], add = o => { if (!o.disabled) rows.push({value:o.value, label:o.textContent || "", lang:o.lang}); };
    for (const el of sel.children) if (el instanceof HTMLOptGroupElement){ rows.push({head:el.label}); [...el.children].forEach(add); } else add(el);
    openPick(btn, rows, sel.value, (v, a) => a._pick?.(v), sel.dataset.find);
  });
  btn.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); btn.click(); } });
  sync();
  return btn;
}
