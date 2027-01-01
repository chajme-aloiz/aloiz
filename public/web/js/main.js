// Aloiz, prezentační web. Bez skriptu je celý obsah čitelný; skript přidává kresbu měsíce, ceník a proměnu dopisu.
{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion:reduce)");

  // Měsíc v úvodu: prosinec 2026 začíná v úterý, každý den je tečka
  const month = $(".month");
  month.innerHTML = Array.from({length: 31}, (_, n) => {
    const slot = n + 1, x = 14.5 + (slot % 7) * 11.8, y = 24 + Math.floor(slot / 7) * 11.8;
    return n === 7 ? `<b style="left:${x}%;top:${y}%">8</b>` : `<i style="left:${x}%;top:${y}%"></i>`;
  }).join("") + `<p><strong>${month.dataset.ev}</strong><br>${month.dataset.when}</p>`;

  $(".wave").innerHTML = [8,16,28,14,36,44,22,30,12,26,40,18,34,24,10,20,38,28,14,8,18,30,12,6].map(h => `<i style="height:${h}px"></i>`).join("");

  // Jazyk: zvolený si zapamatuje cookie (čte ji next.config.ts a stránky otázek, soukromí a podmínek).
  // Ty se otevřou v jazyce, ve kterém kdo čte web. Nabídku zavře klepnutí vedle a Escape.
  const langs = $(".langs");
  const keep = l => { document.cookie = `aloiz-lang=${l}; path=/; max-age=31536000; SameSite=Lax; Secure`; };
  for (const a of $$("a", langs)) a.addEventListener("click", () => keep(a.dataset.lang));
  for (const a of $$('a[href^="https://aloiz.eu/"]')) a.addEventListener("click", () => keep(document.documentElement.lang));
  document.addEventListener("click", e => { if (!langs.contains(e.target)) langs.open = false; });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && langs.open) { langs.open = false; $("summary", langs).focus(); } });

  // Lísteček se po klepnutí zhoupne na magnetu
  for (const b of $$(".slips li>div")) {
    b.addEventListener("click", () => { b.classList.remove("swing"); void b.offsetWidth; b.classList.add("swing"); });
  }

  // Měsíčně / ročně
  for (const r of $$("[name=per]")) r.addEventListener("change", () => {
    for (const c of $$(".cost[data-m]")) c.textContent = r.value === "y" ? c.dataset.y : c.dataset.m;
  });

  // Karty: šipky a tečky podle toho, kde zrovna jsi
  const cards = $(".cards"), steps = $$(".steps i"), arrows = $$(".arrows button");
  const rtl = document.dir === "rtl" ? -1 : 1; // zprava doleva jde posun do záporných čísel
  const mark = () => {
    const first = cards.firstElementChild, step = Math.abs(first.nextElementSibling.offsetLeft - first.offsetLeft), left = cards.scrollLeft * rtl;
    const end = left + cards.clientWidth >= cards.scrollWidth - 4;
    const at = end ? steps.length - 1 : Math.round(left / step);
    steps.forEach((d, i) => d.classList.toggle("on", i === at));
    arrows[0].disabled = left < 4; arrows[1].disabled = end;
    return step;
  };
  arrows.forEach(b => b.addEventListener("click", () => cards.scrollBy({left: b.dataset.d * mark() * rtl, behavior: calm.matches ? "auto" : "smooth"})));
  cards.addEventListener("scroll", mark, {passive: true}); addEventListener("resize", mark); mark();

  // Moduly: na počítači je vždycky jeden otevřený a snímky stojí vedle něj
  const list = $(".mlist"), place = () => {
    const d = $(".mods details[open]"), v = d && d.querySelector(".vi"); if (!v || innerWidth <= 900) return;
    const mid = d.offsetTop + d.offsetHeight / 2 - v.offsetHeight / 2;
    v.style.setProperty("--t", Math.round(Math.max(0, Math.min(mid, list.offsetHeight - v.offsetHeight))) + "px");
  };
  for (const d of $$(".mods details")) d.addEventListener("toggle", place);
  addEventListener("resize", place); document.fonts.ready.then(place);
  for (const s of $$(".mods summary")) s.addEventListener("click", e => { if (s.parentNode.open && innerWidth > 900) e.preventDefault(); });
  if (new Date() < new Date(2027, 0, 6)) $(".test").hidden = false;

  // Proměna: slova zakroužkovaná v dopise doletí na své místo v záznamu
  const story = $(".story"), stage = $(".stage"), letter = $(".letter"), result = $(".result");
  const clamp = v => Math.min(1, Math.max(0, v)), part = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, mix = (a, b, t) => a + (b - a) * t;
  const original = letter.innerHTML;
  let fly = [], on = false, queued = false;

  function setup() {
    fly.forEach(f => f.el.remove()); fly = [];
    letter.innerHTML = original; letter.style.cssText = result.style.cssText = "";
    on = !calm.matches && innerHeight >= 540;
    story.classList.toggle("run", on);
    if (!on) return;
    // text mimo kroužky obalit, aby mohl zblednout
    for (const n of [...letter.childNodes]) if (n.nodeType === 3 && n.data.trim()) { const s = document.createElement("span"); n.replaceWith(s); s.append(n); }
    const o = stage.getBoundingClientRect(), box = (el, px, py) => { const r = el.getBoundingClientRect(); return {x: r.left - o.left - px, y: r.top - o.top - py, w: r.width + 2 * px, h: r.height + 2 * py}; };
    fly = $$("mark", letter).map(src => {
      const dst = $(`[data-t=${src.dataset.k}]`, result), fs = parseFloat(getComputedStyle(src).fontSize);
      const time = src.dataset.k === "time", day = src.dataset.k === "day", to = time ? $(".r-row small", result) : dst;
      const el = document.createElement("div"); el.className = "fly"; el.setAttribute("aria-hidden", "true");
      const a = document.createElement("span"), b = document.createElement("span");
      a.textContent = src.textContent; b.textContent = time ? letter.dataset.time : dst.textContent; el.append(a, b); stage.append(el);
      a.style.fontSize = fs + "px"; const ds = parseFloat(getComputedStyle(to).fontSize); b.style.fontSize = ds + "px";
      if (time) b.style.fontWeight = 500; if (day) b.style.fontWeight = 300;
      const to2 = box(to, 0, 0); if (time) to2.w = b.offsetWidth;
      return {el, a, b, src, day, order: ["bring", "what", "time", "day"].indexOf(src.dataset.k), // osmička dosedne poslední
         to, fs, ds, A: box(src, fs * .25, 0), B: to2};
    });
    draw();
  }

  function draw() {
    queued = false;
    if (!on) return;
    const r = story.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
    letter.style.setProperty("--f", 1 - .62 * part(p, .05, .3) - .38 * part(p, .36, .5));
    result.style.opacity = part(p, .74, .84);
    fly.forEach((f, i) => {
      const o = f.order;
      f.src.style.setProperty("--d", part(p, .04 + i * .06, .12 + i * .06));
      const raw = part(p, .36 + o * .06, .58 + o * .06), t = ease(raw), moving = raw > 0;
      f.src.style.visibility = moving ? "hidden" : "";
      f.el.style.visibility = moving && p < .86 ? "visible" : "hidden";
      if (!moving) return;
      const w = mix(f.A.w, f.B.w, f.day ? ease(part(raw, .28, 1)) : t), h = mix(f.A.h, f.B.h, t), s = mix(1, f.ds / f.fs, t);
      f.el.style.width = w + "px"; f.el.style.height = h + "px";
      f.el.style.transform = `translate(${mix(f.A.x, f.B.x, t)}px,${mix(f.A.y, f.B.y, t) - Math.sin(t * Math.PI) * 40}px)`;
      const ring = f.day ? 1 : 1 - part(t, .55, .95);
      f.el.style.borderColor = `rgba(230,33,92,${ring})`;
      if (f.day) f.el.style.backgroundColor = `rgba(212,26,82,${part(raw, .25, .5)})`;
      f.a.style.transform = `translate(-50%,-50%) scale(${s})`; f.a.style.opacity = 1 - (f.day ? part(raw, .2, .42) : part(t, .4, .62));
      f.b.style.transform = `translate(-50%,-50%) scale(${s * f.fs / f.ds})`; f.b.style.opacity = f.day ? part(raw, .4, .55) : part(t, .5, .72);
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", queue, {passive: true});
  let w = innerWidth, h = innerHeight;
  addEventListener("resize", () => { if (innerWidth !== w || Math.abs(innerHeight - h) > 120) { w = innerWidth; h = innerHeight; setup(); } });
  calm.addEventListener("change", setup);
  setup();
  document.fonts?.ready.then(setup);
}
