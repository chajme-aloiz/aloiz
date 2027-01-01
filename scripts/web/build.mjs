// Prezentační web aloiz.eu ve všech jazycích: node scripts/web/build.mjs
// Měň sablona.html a texty/<jazyk>.txt, soubory public/web/*.html jsou výsledek (hlídá to scripts/web.test.mjs).
// texty/*.txt: řádek „klíč: text“. Názvy modulů, tarifů a popisy modulů se berou ze slovníků aplikace (lib/i18n).
// V šabloně {{klíč}}, {{#csk}}…{{/csk}} jen česky a slovensky, {{^csk}}…{{/csk}} jen ostatní jazyky.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url)), root = path.join(dir, "../..");
export const LANGS = { cs: "Čeština", en: "English", sk: "Slovenčina", pl: "Polski", de: "Deutsch", es: "Español", fr: "Français", it: "Italiano", pt: "Português", tr: "Türkçe", ar: "العربية", hi: "हिन्दी", id: "Bahasa Indonesia", vi: "Tiếng Việt", uk: "Українська" };
const OG = { cs: "cs_CZ", en: "en_GB", sk: "sk_SK", pl: "pl_PL", de: "de_DE", es: "es_ES", fr: "fr_FR", it: "it_IT", pt: "pt_BR", tr: "tr_TR", ar: "ar_AR", hi: "hi_IN", id: "id_ID", vi: "vi_VN", uk: "uk_UA" };
// modul, počet snímků, klíč názvu ve slovníku, od kterého tarifu
const MODS = [["calendar", 1, "cal.title", 0], ["tasks", 1, "tasks.title", 0], ["shop", 1, "shop.title", 0], ["lunch", 1, "lunch.title", 0], ["cards", 2, "kt.title", 0], ["days", 1, "an.title", 0], ["habits", 2, "hb.title", 1], ["rc", 1, "rc.title", 1], ["exp", 2, "ex.title", 2], ["subs", 1, "sb.title", 2], ["tt", 2, "tt.title", 2], ["pocket", 2, "pm.title", 2], ["docs", 1, "hl.title", 2], ["car", 2, "car.title", 2], ["chron", 1, "kr.title", 2]];
const PRICES = [[49, 490], [89, 890], [199, 1990]];
// písma, která stojí za to načíst hned (ostatní si řekne css)
const FONTS = { vi: ["plus-jakarta-sans-latin", "plus-jakarta-sans-vietnamese"], uk: ["manrope-cyrillic"], ar: ["noto-sans-arabic-arabic"], hi: ["noto-sans-devanagari-devanagari"], en: ["urbanist-latin"], id: ["urbanist-latin"] };
const DOT = '<i class="dot"></i>';
const LOGO = {
  a: '<b class="lg"><em>a</em><svg viewBox="106 316 188 184" aria-hidden="true"><circle cx="200" cy="410" r="84"/><path d="M286 320V500"/></svg></b>',
  z: '<b class="lg"><em>z</em><svg viewBox="582 316 140 184" aria-hidden="true"><path d="M585.5 326H709L588.5 494H718"/></svg></b>',
};
const plain = s => s.replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/[ \n]+/g, " ").trim();
const attr = s => plain(s).replace(/"/g, "&quot;");

const read = l => Object.fromEntries(fs.readFileSync(path.join(dir, "texty", l + ".txt"), "utf8").split("\n").filter(Boolean).map(r => { const i = r.indexOf(": "); return [r.slice(0, i), r.slice(i + 2)]; }));

export async function page(l) {
  const d = (await import(`../../lib/i18n/${l}.js`)).default, X = read(l), csk = l === "cs" || l === "sk";
  const mods = MODS.filter(m => csk || m[0] !== "lunch"), name = k => X[`m.${k}.t`] || d[MODS.find(m => m[0] === k)[2]];
  const list = (...k) => k.map(name).join(l === "ar" ? "، " : ", ");
  const s = X.sep || ":", at = (h, m) => h + s + m, time = X.time || "8:00";
  const full = a => `${a}. `;
  const T = {
    "og.t": plain(X.h1).replace(/\.?$/, l === "hi" ? "।" : "."), "og.d": X.desc, "r.t": `<small>${time}, ${X.k1}</small>`,
    "m.from1": d["feat.m.from1"], "m.from2": d["feat.m.from"],
    set: d["set.title"], "set.mail": `<span>${d["mail.title"]}</span>`, "set.sch": d["sch.title"], "set.cal": d["feed.title"],
    "c.m": d["plan.monthly"], "c.y": d["plan.yearly"],
    "c0.t": d["plan.free"], c0: d["plan.pFree"], "c0.i": list("calendar", "tasks", "shop", ...(csk ? ["lunch"] : []), "cards", "days"),
    "c1.t": d["plan.t1"], c1: d["plan.d1"], "c1.i": full(d["plan.pAsT0"]) + list("habits", "rc"),
    "c2.t": d["plan.t2"], c2: d["plan.d2"], "c2.i": full(d["plan.pAsT1"]) + list("exp", "subs", "tt", "pocket", "docs", "car", "chron"),
    "c3.t": d["plan.t3"], c3: d["plan.d3"], "c3.i": full(d["plan.pAsT2"]) + d["plan.pKronMore"],
    ...X,
    "r.e": `<em>${X["r.e"]}</em>`, "r.u": `<em>${X["r.u"]}</em>`, "r.b": `<small>${X["r.bl"]}${l === "ar" ? "،" : ","} ${X.k1}</small>`,
    h1: X.h1.replace(/<\/span>$/, DOT + "</span>"), "c.h": X["c.h"].replace(/<\/span>$/, DOT + "</span>"),
    "md.h": X["md.h"].replace("{a}", LOGO.a).replace("{z}", LOGO.z),
    sm: X.sm.split(" | ").map((x, i) => `<span${i === 2 ? ' class="ringed"' : ""}>${x}</span>`).join(""),
    sp: X.sp.split(" | ").map(x => `<span>${x}</span>`).join(""),
    letter: X.letter.replace(/\[(\w+):(.*?)\](?=[\s.,،)]|$)/g, '<mark data-k="$1">$2</mark>'),
    "t.list": X["t.list"].split("|").map((x, i) => { const [a, b] = x.trim().split("="); return `<li${[' class="kid"', "", ' class="me"'][i]}><i></i>${a}${b ? `<small>${b}</small>` : ""}</li>`; }).join(""),
    "f.k2": `<b>${X.k2}</b><span>${at(9, "00")} ${X["f.photo"]}</span>`, "f.me": `<b>${X["f.meL"]}</b><span>${at(15, "30")} ${X["f.drive"]}</span>`,
    "f.k1": `<b>${X.k1}</b><span>${at(16, "00")} ${l === "de" ? X["sp.b"] : X["sp.b"].toLocaleLowerCase(l)}</span>`, "f.pa": `<b>${X.pa}</b><span>${X["f.free"]}</span>`,
  };
  const img = (k, n) => l === "cs" ? `/web/img/moduly/${k}${n}.webp` : `/moduly/${l}/${k}${n}.webp`;
  T.moduly = mods.map(([k, n, , from], i) => {
    const pics = Array.from({ length: n }, (_, j) => `<figure class="shot"><img src="${img(k, j + 1)}" width="736" height="1306" loading="lazy" alt="${attr(X[`m.${k}.a${j + 1}`] || `${name(k)}: ${X["m.alt"]}`)}"></figure>`).join("");
    return `      <details name="modul"${i ? "" : " open"}><summary><span>${name(k)}${from ? `${l === "ar" ? " " : ""}<small>${T["m.from" + from]}</small>` : ""}</span></summary>\n        <p>${X["m." + k] || d["feat.m." + k]}</p><div class="vi${n > 1 ? " duo" : ""}">${pics}</div></details>`;
  }).join("\n");
  const kc = l === "cs" || l === "sk" ? "Kč" : "CZK", num = n => n < 1000 ? n : String(n).replace(/^1/, "1 ");
  const cost = i => { const [m, y] = PRICES[i].map((n, j) => `${num(n)} ${kc} ${d[j ? "plan.perYear" : "plan.perMonth"]}`); return `<p class="cost" data-m="${m}" data-y="${y}">${m}</p>`; };
  T.plany = [0, 1, 2, 3].map(i => `      <li${i === 3 ? ' class="big"' : ""}><div><h3>${T[`c${i}.t`]}</h3>${i ? cost(i - 1) : `<p class="cost">0 ${kc}</p>`}<p>${T["c" + i]}</p><p class="incl">${T[`c${i}.i`]}</p></div>${i === 3 ? `<div class="field" aria-hidden="true"><i class="dots d500"></i><span>${X["c.day"]}</span></div>` : `<i class="dots d${[4, 25, 50][i]}" aria-hidden="true"></i>`}</li>`).join("\n");
  T.otazky = ["g1", 1, 2, 3, 4, 5, "g2", 6, 7, 8, 9, "g3", 10, 11, 12, "g4", 13, 14].map(k => typeof k === "string" ? `      <h3>${X["o." + k]}</h3>` : `      <details${k === 1 ? " open" : ""}><summary>${X[`o${k}.h`]}</summary><p>${X["o" + k].replace("{mail}", '<a href="mailto:support@aloiz.eu">support@aloiz.eu</a>')}</p></details>`).join("\n");
  const url = c => "https://aloiz.eu/" + (c === "cs" ? "" : c);
  Object.assign(T, {
    l, dir: l === "ar" ? ' dir="rtl"' : "", og: OG[l], url: url(l), app: `https://aloiz.vercel.app/?lang=${l}`, code: l.toUpperCase(), jmeno: LANGS[l], cas: time,
    kontrola: l === "cs" ? "/web/img/kontrola.webp" : `/web/img/${l}/kontrola.webp`, dnes: l === "cs" ? "/web/img/dnes.webp" : `/web/img/${l}/dnes.webp`,
    hreflang: Object.keys(LANGS).map(c => `<link rel="alternate" hreflang="${c}" href="${url(c)}">`).join("\n") + '\n<link rel="alternate" hreflang="x-default" href="https://aloiz.eu/en">',
    jazyky: Object.entries(LANGS).map(([c, n]) => `<li><a href="/${c}" lang="${c}" hreflang="${c}" data-lang="${c}"${c === l ? ' aria-current="true"' : ""}>${n}</a></li>`).join(""),
    nahled: l === "cs" ? "/web/img/nahled.png" : `/web/img/${l}/nahled.png`,
    pisma: (FONTS[l] || ["urbanist-latin", "urbanist-latin-ext"]).map(f => `<link rel="preload" href="/web/fonts/${f}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`).join("\n"),
    steps: "<i></i>".repeat(csk ? 8 : 5),
  });
  const miss = new Set();
  const out = fs.readFileSync(path.join(dir, "sablona.html"), "utf8")
    .replace(/\{\{([#^])csk\}\}([\s\S]*?)\{\{\/csk\}\}/g, (_, t, x) => (t === "#") === csk ? x : "")
    .replace(/(=")?\{\{([\w.]+)\}\}/g, (_, q, k) => { if (T[k] == null || T[k] === "undefined") miss.add(k); return q ? q + attr(String(T[k])) : T[k]; });
  if (miss.size || /undefined|\{\w+\}/.test(out.replace(/<script>[\s\S]*?<\/script>/g, ""))) throw new Error(`${l}: chybí ${[...miss].join(", ") || "text"}`);
  return out;
}
export const target = l => path.join(root, "public/web", l + ".html");

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const l of Object.keys(LANGS)) fs.writeFileSync(target(l), await page(l));
