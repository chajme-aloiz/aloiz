// Aloiz: celé uživatelské rozhraní (jedna stránka, bez frameworku).
// Vzniklo z testovací verze. Data se ukládají do Supabase, čtení zpráv běží přes /api/extract.

import qrcode from "qrcode-generator";
import { pickButton, pickOpen, closePick, openPick } from "./pick-menu.js";
import { dateButton } from "./pick-date.js";
import { onSwipe } from "./swipe.js";
import { findDup } from "./dup.js";
import { toIban, spd, money } from "./pay.js";
import { EX_ALL, EX_CATS, EX_INS, EX_KEEP, OWN_NAME, liveCat, isIncome, EX_BYTES, advTask, ahead, askGroups, shopKey as exKey, sortMove, sums } from "./expenses.js";
import { decodeCsv, readStatement, csvAmount } from "./bank-csv.js";
import { pdfPages } from "./bank-pdf.js";
import { makePlan, outline, readKnown, readWithPlan } from "./bank-plan.js";
import { planChange, brief } from "./change.js";
import { findClashes, clashesOf } from "./clash.js";
import { FREE_KINDS, FREE_MAX, findFree, freeDefaults, slotHolidays, takesTime } from "./free.js";
import { cleanEnd, spanDays, isBy, daysBetween } from "./span.js";
import { SCHOOL_YEARS, holidaysBetween, holidayName, holidayText, districtOptions, isDistrict, memberDistrict, familyHolidays, isOfficialHoliday } from "./holidays.js";
import { REPEATS, isRepeat, occurrences, nextOccurrence, upcoming, nthWeekday } from "./repeat.js";
import { dayKey, firstDay, isContacts, readContacts, validDay, yearsOn } from "./contacts.js";
import { GIFT_DEF, GIFT_LEADS, giftDate, giftDay, giftRemind, giftShown, isGift } from "./gift.js";
import { SHOPS, byShop, dealsFor, perShop, shopLabel } from "./deals.js";
import { isShopTitle, shopName, isShopList, parseShop, buildShop, splitItems, boughtSet, isBought, boughtPay, addToShop, shortShop } from "./shop.js";
import { TIERS, SUBS, ONCE, manageUrl } from "./plans.js";
import { DOC_KINDS, DOC_REMIND, DOC_REMIND_DEF, HEALTH_KINDS, HEALTH_REMIND_DEF, docApplyBy, docNamed, docOwner, docState, docTask, docTaskId, docTaskKey, docTaskMade, healthNext, healthNextAge, healthPlan, isHealth } from "./hlidac.js";
import { PERIODS, SUB_PLAIN, SUB_BILLS, SUB_ADV, isBill, isAdv, advPlan, payDays, payRemind, guessSub, SUB_SOURCE, perMonth, nextPay as subNextPay, subTask, defaultRemind } from "./subs.js";
import { DEF_HOURS, bringOn, busyRows, gridGaps, mondayOf, nextSchoolDay, subjectAbbr, subjectKey, subjectsOf, ttDay, ttParts, ttPick, ttGaps, ttHit, ttNow, ttStrip, weekDay, weekKind, withGaps } from "./timetable.js";
import { isCarDoc, CAR_KINDS, carReminders, oilDue, mountedOf, tireKm, tireState, dateState, lastKm, carCosts, addMonthsIso } from "./car.js";
import { playBuy, playDetails, playOwned, playService, priceText } from "./billing.js";
import { readExport, rowsOf, zipWriter, md5, writeEntry, plainId } from "./chron-io.js";
import { chroniclePdf } from "./chron-pdf.js";
import { photoDay } from "./photo-day.js";
import { openImage } from "./image-open.js";
import { setupLock, sealText, openSource, migrateSources, forgetDeviceKey } from "./source-lock.js";
import { isNoDateCs } from "./unsure.js";
import { CODE_KINDS, cardColor, cardLike, cardName, cardSure, cardWeb, cleanCode, cleanWeb, guessKind, is2d, nameInText, printedCode, shopInFile, shopInText, shopNames, showCode } from "./cards.js";
import { curGuess, curList, curUnit } from "./currencies.js";
import { RATE_MAX, VAULT_MONTHS, addMonths, afterYear, balance, bankPosts, canDelete, dueDays, forecast, goalDay, goalPath, interestSum, newPayFrom, nextInterestDay, nextOpenPay, openVaults, openDays, payKey, payParts, r2, readAmount, roundCur, settle, stashSum, toStash, vaultKey, vaultRate } from "./pocket.js";
import { t, hasText, allTexts, LANGS, getLang, setLang, detectLang, isLang, isRtl, langName, dayLabel, weekdayLong, weekdayShort, untilDay, monthYear, monthShort, fullDate, speechLang, locale } from "./i18n.js";

// Barvy členů (uživatel 15. 12.): 12 pastelových, staré podobné odebrány; 15. 12. lehce výraznější
const COLORS = ["#FB5555","#FB966F","#FC9A94","#FBDB59","#CEE472","#6ACBBD","#96E2C8","#7CAEFC","#7ECEFC","#A797FC","#D785FC","#FDB1E4"];
// Barva člena se ukládá vždy jako barva ze základní sady; schéma si ji jen jinak vykreslí (--m1..--m12 v globals.css)
const rgbOf = x => [1,3,5].map(i => parseInt(x.slice(i, i+2), 16));
const mcMemo = {};
const mc = x => { if (!/^#[0-9a-f]{6}$/i.test(x || "")) return x;
  if (!mcMemo[x]){ const a = rgbOf(x); let b = 0, bd = 1e9;
    COLORS.forEach((k, i) => { const d = rgbOf(k).reduce((s, v, j) => s + (v - a[j]) ** 2, 0); if (d < bd){ bd = d; b = i; } });
    mcMemo[x] = `var(--m${b + 1},${x})`; }
  return mcMemo[x]; };
// Barevná schémata: klíč (data-scheme), název v i18n, ukázka v Nastavení (podklad a hlavní barva)
const SCHEMES = [["", "malina", "#F6F5F1", "#D41A52"], ["salvej", "salvej", "#DDEBDD", "#23643A"], ["laguna", "laguna", "#D5EBEC", "#066166"], ["fjord", "fjord", "#DAE9F4", "#0C5891"], ["svestka", "svestka", "#EDE2EE", "#773376"], ["terakota", "terakota", "#F4E2D7", "#9C471F"], ["oliva", "oliva", "#E8E8CF", "#575A16"], ["grafit", "grafit", "#E1E3E6", "#282B30"]];
// Výběr typu ve formuláři: úkol má ještě druh (podepsat a vrátit). Platbu ručně zadat nejde,
// tu pozná AI ze zdroje a sama k ní ukáže QR kód; v nabídce je jen u položky, která už platbou je.
const typeName = k => t("type." + k);
const MAX_IMAGES = 3; // stejně jako MSG_IMAGES, jinak by čtvrtou fotku přijala a pak odmítla
const MAX_PDF_BYTES = 3_000_000; // server přijme kolem 4 MB, base64 přidá třetinu
// Zkouška bez registrace: menší zprávy (server: lib/trial.ts)
const TRIAL_CHARS = 4000, TRIAL_PDF = 1_500_000;
// Limit velikosti zprávy pro všechny (výchozí hodnoty z lib/msg-limits.ts; strany PDF hlídá jen server)
const MSG_CHARS = 8000, MSG_IMAGES = 3;

const ICON = {
  // Kapesné: prasátko
  pig:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h4.2c.9-1.2 2.2-1.8 3.8-1.8l-.6 3c1 .8 1.8 1.8 2.2 3H21.2v4.3h-2c-.5 1-1.2 1.8-2.2 2.5V20h-3v-1.7a11 11 0 0 1-4 0V20H7v-2.8A6.8 6.8 0 0 1 4 11.8C4 8.5 6.7 6 10 6Z"/><path d="M4.2 10.5C3 10.3 2.4 9.5 2.4 8.4M10 9.2h3.5"/><circle cx="16" cy="10.8" r=".6" fill="currentColor"/></svg>',
  // Zákaznické karty: karta s čárovým kódem
  card:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 9.5v5M9.7 9.5v5M13 9.5v5M15 9.5v5M17.3 9.5v5"/></svg>',
  // Rozvrh: tabulka dnů a hodin
  tt:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 9v11M15 9v11M3 14.5h18"/></svg>',
  // Hlídač termínů: průkaz s fotkou
  doc:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10.5" r="1.8"/><path d="M5.8 15.8c.4-1.5 1.4-2.2 2.7-2.2s2.3.7 2.7 2.2M14.5 10H18M14.5 13.5H18"/></svg>',
  // Předplatné: kruhové šipky kolem mince (pravidelná platba)
  subs:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-14.3 4.9"/><path d="M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18.5 3.5v3.8h-3.8M5.5 20.5v-3.8h3.8"/><path d="M13.6 9.6c-.4-.5-1-.8-1.7-.8-1 0-1.8.6-1.8 1.4 0 1.9 3.8 1 3.8 2.9 0 .8-.8 1.5-1.9 1.5-.8 0-1.5-.3-1.9-.9M12 7.6v1.2M12 14.6v1.2"/></svg>',
  // Výdaje: peněženka
  wallet:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 7.5V5.5a1.5 1.5 0 0 0-1.5-1.5H6a2 2 0 0 0 0 4h12.5A1.5 1.5 0 0 1 20 9.5v9a1.5 1.5 0 0 1-1.5 1.5H6a2 2 0 0 1-2-2V6"/><path d="M20 12h-4a2 2 0 0 0 0 4h4"/></svg>',
  meal:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3"/><path d="M17 21V3c-2 1-3.5 3.5-3.5 7v3H17"/></svg>',
  mealOff:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3"/><path d="M17 21V3c-2 1-3.5 3.5-3.5 7v3H17"/><path d="M3 3l18 18"/></svg>',
  globe:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
  dots:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
  grid:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>',
  chev:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  therm:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 10v6"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/></svg>',
  info:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
  lock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>',
  swap:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4v15M4.5 7.5 8 4l3.5 3.5M16 20V5M12.5 16.5 16 20l3.5-3.5"/></svg>',
  image:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 17 4.5-4.5 3.5 3.5 3-3 5 5"/></svg>',
  cam:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  file:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>',
  back:'<svg aria-hidden="true" class="dirflip" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  play:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  menu:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4.5 7h15M4.5 12h15M4.5 17h15"/></svg>',
  close:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  user:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 4-5.2 7-5.2s5.8 1.6 7 5.2"/></svg>',
  cake:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 20v-7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7M3 20h18M4.5 15.5c1.3 1.2 2.4 1.2 3.7 0 1.3 1.2 2.5 1.2 3.8 0 1.3 1.2 2.5 1.2 3.8 0 1.3 1.2 2.4 1.2 3.7 0M12 11V7.500M12 4.200v.6"/></svg>',
  gift:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.500h16v4H4zM5.500 12.500V20h13v-7.500M12 8.500V20M12 8.500c-1.200-3-2.700-4.500-4.200-4.500a2.200 2.200 0 0 0 0 4.500zM12 8.500c1.200-3 2.700-4.500 4.200-4.500a2.200 2.200 0 0 1 0 4.500z"/></svg>',
  heart:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19.500 5.300 12.800a4.200 4.200 0 0 1 6-6l.7.8.7-.8a4.200 4.200 0 0 1 6 6z"/></svg>',
  people:'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.9-3.2 3.3-4.9 6-4.9s5.1 1.7 6 4.9"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.6 14.7c2.2.2 3.8 1.7 4.4 4.3"/></svg>',
  gear:'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  chart:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/></svg>',
  list:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r=".9" fill="currentColor"/><circle cx="4.5" cy="12" r=".9" fill="currentColor"/><circle cx="4.5" cy="17.5" r=".9" fill="currentColor"/></svg>',
  trash:'<svg aria-hidden="true" class="ico-trash" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l.9 12.2c.1.9.8 1.6 1.7 1.6h5.8c.9 0 1.6-.7 1.7-1.6L17.5 7M10 11v6M14 11v6"/></svg>',
  plus:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  tick:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--on-rasp)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  tasks:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/></svg>',
  eye:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12s1.3-2.4 3.8-4.3M9.5 6c.8-.3 1.6-.5 2.5-.5 6 0 9.5 6.5 9.5 6.5s-1 1.9-3 3.7M14.1 14.2A3 3 0 0 1 9.8 9.9M17.5 17.3c-1.6.8-3.4 1.2-5.5 1.2-6 0-9.5-6.5-9.5-6.5M4 4l16 16"/></svg>',
  nodate:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4M10 15h4"/></svg>',
  cal:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  pen:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  grip:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  next:'<svg aria-hidden="true" class="dirflip" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  stop:'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg>',
  mic:'<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  ask:'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 18.5V7a2.5 2.5 0 0 1 2.5-2.5h10A2.5 2.5 0 0 1 19.5 7v7a2.5 2.5 0 0 1-2.5 2.5H8.2z"/><path d="M10.2 9.2a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.3"/><circle cx="12" cy="14.3" r=".4" fill="currentColor"/></svg>',
  mail:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg>',
  hand:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13M8 12l-1.6-1.9a1.6 1.6 0 0 0-2.5 2l3.4 4.8A6 6 0 0 0 12.2 20H13a5 5 0 0 0 5-5v-3.5a1.5 1.5 0 0 0-3 0"/></svg>',
  share:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  copy:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>',
  wa:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 19.5l1.2-3.9A8 8 0 1 1 8.6 18.4z"/><path d="M9.2 9.3c.3 2.3 2 4.3 4.6 5.2l1.2-1.2 1.8.9"/></svg>',
  link:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>',
  search:'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>',
  cloudOff:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M8.5 6.4A6 6 0 0 1 17.6 10 4 4 0 0 1 20 17.2M16 18H7a4.5 4.5 0 0 1-1.4-8.8"/></svg>',
  archive:'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/></svg>',
  sun:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/></svg>',
  moon:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/></svg>',
  spark:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 4l1.9 6.1L20 12l-6.1 1.9L12 20l-1.9-6.1L4 12l6.1-1.9z"/></svg>',
  book:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5H18a1 1 0 0 1 1 1v16H7a2 2 0 0 1-2-2V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M5 18.5a2 2 0 0 1 2-2h12M13 3.5v7l2-1.6 2 1.6v-7"/></svg>',
  car:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16.5V12l1.8-4.6A2 2 0 0 1 7.7 6h8.6a2 2 0 0 1 1.9 1.4L20 12v4.5a1 1 0 0 1-1 1h-1.5M6.5 17.5H5a1 1 0 0 1-1-1M9.5 17.5h5"/><path d="M4 12h16"/><circle cx="8" cy="17.5" r="1.8"/><circle cx="16" cy="17.5" r="1.8"/></svg>',
  receipt:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/></svg>',
  home:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/></svg>',
  bag:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
  pin:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  repeat:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19"/><path d="M16 3l3 3-3 3"/><path d="M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5"/><path d="M8 21l-3-3 3-3"/></svg>',
  bell:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
  google:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>',
};
const LOGO = '<svg class="logo" role="img" aria-label="aloiz" width="74" height="32" viewBox="98 236 636 278" fill="none"><circle cx="200" cy="410" r="86.25" stroke="var(--brand)" stroke-width="1.8"/><line x1="286.25" y1="320" x2="286.25" y2="500" stroke="var(--brand)" stroke-width="1.8"/><line x1="321.75" y1="250" x2="321.75" y2="500" stroke="var(--logo-dark)" stroke-width="1.2"/><circle cx="437.5" cy="410" r="87.5" stroke="var(--logo-dark)" stroke-width="1.2"/><line x1="554.25" y1="320" x2="554.25" y2="500" stroke="var(--brand)" stroke-width="1.8"/><path d="M587 326.5 H709 L589.5 496.5 H713" stroke="var(--logo-dark)" stroke-width="1.2"/><circle cx="554.25" cy="290" r="13" fill="var(--brand)"/></svg>';

export function mount({ supabase, inboundAddress, whatsappNumber, messengerPage = "", telegramBot = "", operatorName, turnstileKey = "", supabaseUrl = "", supabaseKey = "", appEl, fabEl, toastEl, todayStickyEl }) {
  setLang(detectLang(), false);
  // Zobrazení: volba platí pro toto zařízení.
  let density = "airy"; try{ const saved = localStorage.getItem("aloiz-density"); if (saved === "compact" || saved === "economy") density = saved; }catch{}
  document.documentElement.classList.toggle("compact", density === "compact" || density === "economy");
  document.documentElement.classList.toggle("economy", density === "economy");
  // Den / noc: bez volby podle telefonu, jinak pevně (data-theme na <html>, aloiz-theme v tomto zařízení; uživatel 3. 12.)
  const darkMq = matchMedia("(prefers-color-scheme: dark)");
  let theme = ""; try{ theme = localStorage.getItem("aloiz-theme") || ""; }catch{}
  // Barevné schéma: aloiz-scheme v tomto zařízení → data-scheme na <html>, barvy v globals.css (uživatel 23. 12.)
  let scheme = ""; try{ scheme = localStorage.getItem("aloiz-scheme") || ""; }catch{}
  if (!SCHEMES.some(s => s[0] === scheme)) scheme = "";
  // Pozadí u schématu: barevné, nebo stejné jako u malinového (aloiz-scheme-bg → data-bg="plain"; uživatel 29. 12.)
  let schemeBg = ""; try{ schemeBg = localStorage.getItem("aloiz-scheme-bg") === "plain" ? "plain" : ""; }catch{}
  function setSchemeBg(v){ schemeBg = v; try{ localStorage.setItem("aloiz-scheme-bg", v); }catch{} applyTheme(); render(); }
  function setScheme(v){ scheme = v; try{ localStorage.setItem("aloiz-scheme", v); }catch{} applyTheme(); render(); }
  function applyTheme(){
    const root = document.documentElement;
    if (theme) root.dataset.theme = theme; else delete root.dataset.theme;
    if (scheme) root.dataset.scheme = scheme; else delete root.dataset.scheme;
    if (scheme && schemeBg) root.dataset.bg = schemeBg; else delete root.dataset.bg;
    const dark = theme ? theme === "dark" : darkMq.matches;
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", getComputedStyle(root).getPropertyValue("--paper").trim()));
  }
  applyTheme();
  darkMq.addEventListener?.("change", () => { if (!theme){ applyTheme(); render(); } });
  const isDark = () => theme ? theme === "dark" : darkMq.matches;
  function setTheme(v){ theme = v; try{ localStorage.setItem("aloiz-theme", v); }catch{} applyTheme(); render(); }
  let feedPart = "all"; try{ feedPart = localStorage.getItem("aloiz-feed-part") || "all"; }catch{}
  // Spodní lišta: Dnes a Přidat jsou vždy, mezi nimi až 3 tlačítka podle volby v Nastavení > Zobrazení
  // (aloiz-bar v tomto zařízení; uživatel 15. 12.). Co v liště není, je v menu ≡.
  const BAR_ALL = ["calendar","tasks","shop","lunch","exp","car","chron","docs","tt","cards","pocket"], BAR_DEF = ["calendar","tasks","shop"], BAR_MAX = 3;
  // Pořadí v liště si určuje člověk sám (přesunutím ikony), proto se jen vyřadí neznámé a zdvojené položky
  const barList = v => v.filter((x, i) => BAR_ALL.includes(x) && v.indexOf(x) === i).slice(0, BAR_MAX);
  let barSel = BAR_DEF; try{ const v = JSON.parse(localStorage.getItem("aloiz-bar") || "null"); if (Array.isArray(v)){ if (v.includes("receipts") || v.includes("subs")) v.push("exp"); barSel = barList(v); } }catch{} // Účtenky a Předplatné jsou od 22. 12. ve Výdajích
  function setBar(v){ barSel = barList(v); try{ localStorage.setItem("aloiz-bar", JSON.stringify(barSel)); }catch{} render(); }
  function setDensity(v){ density = v; try{ localStorage.setItem("aloiz-density", v); }catch{} document.documentElement.classList.toggle("compact", v === "compact" || v === "economy"); document.documentElement.classList.toggle("economy", v === "economy"); render(); }
  let state = {children:[], items:[]};
  let synced = {children:new Map(), items:new Map()}; // co je uložené na serveru (JSON podle id)
  let session = null, profile = null, inbox = [];
  let newsCh = null, newsUid = "", newsWait = null; // nové záznamy přes Realtime (listenNews)
  let loading = true;
  let view = {name:"today"};
  let prevView = {name:"today"};
  let filter = "all";
  let pending = [], pendingSource = "", pendingInboxId = null, pendingSourceId = null; // pendingInboxId: id várky, nebo pole id (víc várek ze školy najednou)
  let staged = [], stagedNote = ""; // soubory připravené ke čtení + poznámka rodiče
  // Sdílení z jiné aplikace (Sdílet > Aloiz): po Vložit se soubor čte na serveru a ukáže se horní stav čtení.
  let shareFlow = false;
  const sourceCache = new Map();
  let lockUid = ""; // pro koho je připravený klíč zdrojů (setupLock)
  let busy = false, busyText = "";
  let loginSent = "";
  let rec = null, recording = false, draftText = "";
  let addTarget = ""; // kam zapsat zprávu z Přidat: "" = Aloiz pozná sám, jinak chron | expenses | car | tt (jen se souborem)
  // Hlasovka přes server (přepis Whisperem), když je zapnutý; jinak diktování prohlížeče
  let voiceAi = false, recTimer = null, recStart = 0;
  let askLog = [], askDraft = "", askThreadId = "";
  let askChats = [], askHistoryReady = false, askHistoryLoading = false, askHistoryFailed = false;
  let askHistoryRequest = 0;
  // Lojzíci: kolik použití AI zbývá ({unlimited, limit, used, left, period, resetAt, on}) a přehled použití
  let lojzik = null, lojHist = null;
  // Nákup tarifů v Google Play: ceny z Play (undefined = ještě nenačteno, null = tady koupit nejde), probíhající nákup
  let playItems, playBusy = "", playSynced = false, playYear = false, playForeign = "";
  let pushState = "unknown", pushServer = false, pushTest = null;
  // Sloupce kind, pay, done_dates (platby-podpisy.sql). Dokud nejsou, ukládá se po staru.
  let extraOn = false;
  // Sloupce end_date, end_time (do-kdy.sql): konec akce, vícedenní akce
  let endOn = false;
  // Sloupec items.review (kontrola-pozdeji.sql): co Aloiz vyčte, uloží hned a označí ke kontrole
  let checkOn = false;
  // Sloupec children.district (prazdniny-deti.sql): okres školy u každého dítěte
  let kidDistOn = false;
  // Dospělý / Dítě a úkoly pro rodiče (dospeli.sql: children.adult, items.for_parents)
  let adultOn = false, parentsOn = false;
  // Úkol / událost pro všechny děti (deti-spolecne.sql: items.for_kids)
  let kidsOn = false;
  // Víc lidí u jednoho záznamu (vic-lidi.sql: items.also_ids): child_id je první člen (dítě má přednost), also_ids další
  let alsoOn = false;
  // Společná rodina: dospělí s účtem (family_members) a vlastní pojmenování členů (member_names)
  let members = [], myNames = new Map(), familyOn = false;
  // Spolupráce (spoluprace.sql): kdo co vyřeší, přístup jen ke čtení, sdílení akce odkazem
  let hasHandler = false, privateOn = false, sharesOn = false, shares = new Map(); // id položky → kód odkazu
  let invite = null; // {token, info} pozvánka do rodiny z odkazu
  // Střídavá péče (stridava-pece.sql): společné děti s druhou domácností {child_id, family_id, home, names}
  let coOn = false, coKids = [];
  try{
    const q = new URLSearchParams(location.search).get("pozvanka");
    if (q && /^[a-f0-9]{16,64}$/.test(q)){ localStorage.setItem("aloiz-invite", q); history.replaceState(null, "", location.pathname); }
  }catch{}

  // Dočasný záznam pro hledání chyby sdílení (stránka /sdileni-test)
  const shareDbg = msg => { try{ const a = JSON.parse(localStorage.getItem("aloiz-share-dbg") || "[]"); a.push(new Date().toISOString().slice(11,19) + " " + msg); localStorage.setItem("aloiz-share-dbg", JSON.stringify(a.slice(-40))); }catch{} };
  try{ shareDbg("start " + location.pathname + location.search + " ref=" + document.referrer + " nav=" + (performance.getEntriesByType("navigation")[0]?.type || "?") + " sw=" + !!navigator.serviceWorker?.controller); }catch{}

  // ---------- helpers ----------
  // Pojistka: append/prepend/replaceChildren(null) by vypsaly text „null“ – prázdné hodnoty vynecháme všude
  if (typeof Element !== "undefined" && !Element.prototype.__aloizNoNull){
    for (const m of ["append", "prepend", "replaceChildren"]){
      const orig = Element.prototype[m];
      Element.prototype[m] = function(...a){ return orig.apply(this, a.filter(x => x !== null && x !== undefined && x !== false)); };
    }
    Element.prototype.__aloizNoNull = true;
  }
  function h(tag, attrs, ...kids){
    // Výběr má všude nabídku apky, ne systémovou roletku (uživatel 23. 12.); navenek se chová jako select
    if (tag === "select"){
      const on = Object.entries(attrs||{}).filter(([k]) => k.startsWith("on"));
      const btn = pickButton(el0("select", Object.fromEntries(Object.entries(attrs||{}).filter(([k]) => !k.startsWith("on"))), kids));
      on.forEach(([k, v]) => { if (v) btn.addEventListener(k.slice(2), v); });
      return btn;
    }
    // Den a čas: vlastní kalendář a hodiny, ne okno z telefonu (uživatel 25. 12.); required = nejde vymazat
    if (tag === "input" && (attrs?.type === "date" || attrs?.type === "time")){
      const btn = dateButton(Object.fromEntries(Object.entries(attrs).filter(([k]) => !k.startsWith("on"))));
      for (const [k, v] of Object.entries(attrs)) if (k.startsWith("on") && v) btn.addEventListener(k.slice(2), v);
      return btn;
    }
    return el0(tag, attrs, kids);
  }
  function el0(tag, attrs, kids){
    const el = document.createElement(tag);
    for (const [k,v] of Object.entries(attrs||{})){
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style") el.style.cssText = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()){ if (c === null || c === undefined || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c))); }
    return el;
  }
  const svg = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const waNumber = String(whatsappNumber || "").replace(/\D/g, "");
  const fbPage = String(messengerPage || "").trim().replace(/^https?:\/\/(m\.me|(www\.)?facebook\.com)\//, "").replace(/[/?#].*$/, "");
  const tgBot = String(telegramBot || "").trim().replace(/^@/, "").replace(/^https?:\/\/t\.me\//, "").replace(/[/?#].*$/, "");
  let fbCode = ""; // kód pro připojení Messengeru, vyrobí se na klepnutí a platí hodinu
  const uid = () => Math.random().toString(36).slice(2,10) + Date.now().toString(36).slice(-4);
  const pad = n => String(n).padStart(2,"0");
  const iso = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const todayIso = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s+"T12:00:00"); d.setDate(d.getDate()+n); return iso(d); };
  // Zdroj položky malým písmenem a bez „Z …“ („hlasová zpráva“, „fotka“, „e-mail: …“).
  // Starší položky mají uložený dřívější text, ten se tady převede na nový.
  const OLD_SRC = {
    photo: ["Z fotky","From a photo","Ze zdjęcia","Aus einem Foto","De una foto","Depuis une photo","来自照片","फ़ोटो से"],
    voice: ["Z hlasové zprávy","Z hlasovej správy","From a voice message","Z wiadomości głosowej","Aus einer Sprachnachricht","De un mensaje de voz","Depuis un message vocal","来自语音消息","वॉइस संदेश से"],
    text: ["Z textu","From text","Z tekstu","Aus Text","De un texto","Depuis un texte","来自文字","टेक्स्ट से"],
    manual: ["Ručně","Ručne","Manual","Ręcznie","Manuell","Saisie manuelle"],
  };
  const srcTitle = s => { const v = srcLabel(s); return v ? v.charAt(0).toLocaleUpperCase() + v.slice(1) : v; };
  function srcLabel(s){
    if (!s) return s;
    for (const k in OLD_SRC) if (OLD_SRC[k].includes(s)) return t("src." + k);
    let m = s.match(/^(?:Z PDF|From PDF|Aus PDF|De PDF|Depuis un PDF|来自 PDF|PDF से) · (.*)$/s);
    if (m) return t("src.pdf", m[1]);
    m = s.match(/^(?:Z|From|Aus|De|Depuis|来自) (\d+) ?(?:souborů|súborov|files|plików|Dateien|archivos|fichiers|个文件)$/);
    if (m) return t("src.files", Number(m[1]));
    if (s === "WhatsApp, hlasovka") return "WhatsApp, " + t("src.voice");
    // Úkoly z modulů mají zdroj uložený česky (lib/receipts.ts, lib/subs.js)
    if (s === "Účtenka") return t("check.rc").toLocaleLowerCase(locale());
    if (s === SUB_SOURCE) return t("check.sb").toLocaleLowerCase(locale());
    return s.replace(/^(E-mail|Email|Correo)( ?: )/, (_, w, sep) => (w === "Email" ? "email" : w.toLowerCase()) + sep);
  }
  function prettyDate(s){
    if (!s) return t("noDate");
    const td = todayIso();
    if (s === td) return t("today");
    if (s === addDays(td,1)) return t("tomorrow");
    return dayLabel(new Date(s+"T12:00:00"));
  }
  const child = id => state.children.find(c => c.id === id);
  function toast(msg, action){
    toastEl.replaceChildren(msg);
    if (action) toastEl.append(h("button",{class:"toastbtn",onclick:()=>{ hideToast(); action.fn(); }}, action.label));
    // Plynule se objeví a zase plynule zmizí
    clearTimeout(toast._t); clearTimeout(toast._h);
    toastEl.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => toastEl.classList.add("on")));
    toast._t = setTimeout(hideToast, String(msg).length > 70 ? 7000 : action ? 5000 : 2800);
  }
  function hideToast(){
    clearTimeout(toast._t); toastEl.classList.remove("on");
    clearTimeout(toast._h); toast._h = setTimeout(() => { if (!toastEl.classList.contains("on")) toastEl.hidden = true; }, 600);
  }
  // ---------- čtení na pozadí ----------
  // Fotka, text nebo hlasovka z Přidat se čte na serveru (/api/share), takže doběhne i po přepnutí do jiné aplikace.
  // Apka se vrátí na Dnes, nahoře je malý řádek „Čtu fotku…“, po dočtení „Přidal jsem N položek · Zkontrolovat“.
  let bgJobs = [], bgDone = null;
  const bgEl = h("div",{class:"bgbar",role:"status","aria-live":"polite"});
  function bgStart(label){ const j = {label, at: Date.now()}; bgJobs.push(j); bgDone = null; popTop = j.at; bgPaint(); return j; }
  function bgLabel(j, label){ j.label = label; bgPaint(); }
  function bgSent(j, args){
    j.args = args; j.sent = Date.now();
    j.timer = setTimeout(() => bgCheckLate(j), 100000);
  }
  function bgEnd(j, msg, action, stay){ // stay = výsledek počká na klepnutí
    if (!bgJobs.includes(j)) return;
    clearTimeout(j.timer);
    bgJobs = bgJobs.filter(x => x !== j);
    if (msg){
      // Když ještě něco jiného běží, výsledek tohohle ukáže krátká hláška dole
      if (bgJobs.length) toast(msg, action);
      else { bgDone = {msg, action}; clearTimeout(bgEnd._t); if (!stay) bgEnd._t = setTimeout(() => { bgDone = null; bgPaint(); }, action ? 10000 : 5000); }
    }
    bgPaint();
  }
  function bgPaint(){
    const j = bgJobs[bgJobs.length - 1];
    bgEl.onclick = null;
    if (j){
      bgEl.className = "bgbar run";
      bgEl.replaceChildren(h("i",{class:"bgdot"}), h("span",{}, bgJobs.length > 1 ? t("bg.many", bgJobs.length) : j.label));
    } else if (bgDone){
      const {msg, action} = bgDone;
      bgEl.className = "bgbar done" + (action ? " act" : "");
      bgEl.replaceChildren(h("span",{}, msg), action ? h("b",{class:"bgbtn"}, action.label) : null);
      bgEl.onclick = () => { clearTimeout(bgEnd._t); bgDone = null; bgPaint(); action?.fn(); };
    }
    bgPlace();
  }
  function bgPlace(){
    const root = appEl.firstElementChild;
    if (!root || !session || loading || (!bgJobs.length && !bgDone)){ bgEl.remove(); return; }
    if (root.firstChild !== bgEl) root.prepend(bgEl);
  }
  // U dlouhého PDF řekneme rovnou, kolik má stran a kolik jich jde přečíst
  const errText = e => e.code === "too_long" && e.pages ? t("aiErr.too_pages", e.pages, e.max) : t("aiErr." + e.code);
  const bgFail = (j, retry) => bgEnd(j, t("bg.fail"), {label:t("bg.retry"), fn:retry});
  // Pošle zprávu ke čtení na server. Odpoví hned, výsledek přijde signálem (onNews, p.bg).
  async function sendBg(args, job){
    const {text, note, files, source, voice, target, again} = args;
    try{
      const {images, pdfs} = await prepFiles(files);
      const kind = pdfs.length ? "pdf" : images.length ? "foto" : voice ? "hlas" : "text";
      const res = await apiFetch("/api/share", {method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({bg: true, kind, text: text || "", note: note || "", label: source || "", images, pdfs, lang: getLang(), target, again})});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error("api"), {code: out.error || (res.status === 413 ? "too_big" : "failed"), pages: out.pages, max: out.max});
    }catch(e){
      const known = ["image_rejected","pdf_big","too_big","not_allowed","login","too_long"];
      if (known.includes(e?.code)) bgEnd(job, errText(e), null, true);
      else bgFail(job, () => sendBg(args, bgStart(job.label)));
      return;
    }
    // Pojistka, kdyby signál nedošel (telefon byl dlouho v jiné aplikaci): po 100 s se podívám sám
    bgSent(job, args);
  }
  // Server čte nejdéle 60 s. Když signál nepřišel, načtu data a spočítám nové záznamy ke kontrole od odeslání.
  async function bgCheckLate(job){
    if (!bgJobs.includes(job) || !job.sent) return;
    await saving; await load();
    const n = state.items.filter(i => i.review && (i.createdAt || 0) >= job.sent - 5000).length;
    if (!newsHold(view)) render();
    const shown = await checkNewRecords();
    if (n) markSeen();
    bgEnd(job, n && !shown ? t("bg.saved", n) : "", n && !shown ? bgOpen() : undefined);
  }
  // Tlačítko u výsledku čtení: Ke kontrole, jen když tam něco čeká, jinak rovnou to, co přibylo
  const bgOpen = url => waitingInCheck()
    ? {label:t("bg.check"), fn:()=>go({name:"check"})}
    : {label:t("bg.show"), fn:()=>openFromPush(url || "/?dnes=1")};
  // Uložené záznamy ukáže okno Nové záznamy; řádek nahoře jen když se okno teď neukázalo (třeba při rozdělané úpravě)
  async function bgAdded(job, msg, p){
    const shown = await checkNewRecords();
    // Jen Kronika nebo Výdaje: tlačítko vede rovnou tam, i když něco jiného čeká na kontrolu
    const open = (p.kr || p.ex) && !p.n && !p.rc && !p.sb && !p.car ? {label:t("bg.show"), fn:()=>openFromPush(p.url || "/")} : bgOpen(p.url);
    if (!shown) bgEnd(job, msg, open);
    else bgEnd(job, [...newsOwn(p), p.duplicate ? t("sharein.same") : ""].filter(Boolean).join(" · "));
  }
  // Moduly, kam server něco uložil, se načtou znovu
  function newsModules(p){
    if (p.rc) invalidateReceipts();
    if (p.sb) subs = null;
    if (p.car) cars = null;
    if (p.ex) exData = null;
    if (p.kr && chron && view.name !== "chronedit") loadChron(); // Kronika se při otevření načítá vždy znovu
  }
  // Kronika a Výdaje v okně Nové záznamy nejsou (zapsal je člověk sám): řekne to řádek, i proč se tam něco nezapsalo
  const newsOwn = p => [p.kr ? t("kr.saved") : "", p.ex ? t("ex.savedTo") : "", ...(Array.isArray(p.blocked) ? p.blocked : []).filter(hasText).map(k => t(k))].filter(Boolean);
  const newsFix = p => (p.blocked || []).includes("ex.needOk") ? {label:t("bg.show"), fn:()=>go({name:"exp"})}
    : (p.blocked || []).some(k => k.endsWith(".plan") || k === "tt.needPlan") ? {label:t("bg.show"), fn:()=>go({name:"plans"})} : undefined;
  // ---------- kam zpráva patří (řada ikon v Přidat, okno „Kam s tím?“) ----------
  const targets = files => anon() || ro() ? [] : [chronOn() && krAdd() ? ["chron", t("kr.title"), ICON.book] : null,
    exAdd() ? ["expenses", t("ex.typeOut"), ICON.wallet] : null, carOn() ? ["car", t("car.title"), ICON.car] : null,
    files && ttAdd() ? ["tt", t("tt.title"), ICON.tt] : null].filter(Boolean);
  const iconRow = (list, cur, pick) => {
    const row = h("div",{class:"kam",role:"group","aria-label":t("kam.label")}, list.map(([v, label, icon]) =>
      h("button",{type:"button",class:"kamb","aria-pressed":cur === undefined ? null : String(v === cur),disabled:busy,onclick:e=>{
        if (cur !== undefined) row.querySelectorAll(".kamb").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget)));
        pick(v);
      }}, h("i",{}, svg(icon)), h("span",{}, label))));
    return row;
  };
  function targetRow(){
    const list = targets(staged.length > 0), gift = !staged.length && giftsOn(); if (!list.length && !gift) return null;
    if (!list.some(x => x[0] === addTarget)) addTarget = "";
    const row = iconRow([["", t("kam.auto"), ICON.spark], ...list], addTarget, v => { addTarget = v; });
    // Nápad na dárek (uživatel 30. 12.): není to cíl pro Aloize, rovnou otevře okno; napsaný text se přenese
    if (gift) row.append(h("button",{type:"button",class:"kamb",id:"add-gift",disabled:busy,onclick:()=>{ const back = view;
      giftNew({idea:draftText.trim(), done:() => { draftText = ""; go(addHome(back)); }}); }}, h("i",{}, svg(ICON.gift)), h("span",{}, t("gf.tile"))));
    return row;
  }
  // Zpráva, která se nikam nezapsala, zpátky do Přidat, ať ji člověk nemusí psát znovu
  function backToAdd(args){
    if (args.files?.length){
      args.files.forEach(file => staged.push({file, url: isPdf(file) ? "" : URL.createObjectURL(file)}));
      stagedNote = [args.note, args.text, stagedNote.trim()].filter(Boolean).join("\n");
    } else draftText = [args.text || args.note, draftText.trim()].filter(Boolean).join("\n");
    addTarget = args.target && args.target !== "task" ? args.target : "";
  }
  // Aloiz nic nepoznal: text i soubory zůstanou, dokud člověk nevybere, kam patří, nebo je nezahodí
  function askWhere(args, again){
    kamDialog(args, t("kam.title"), t("kam.sub"), done => iconRow([...targets(!!args.files?.length), ["task", t("type.ukol"), ICON.tasks]], undefined, target => {
      if (netDown()){ toast(t("off.ai")); return; }
      done();
      if (target === "tt"){ ttFrom(args, again); return; }
      sendBg({...args, target, again}, bgStart(args.files?.length ? (args.files.some(isPdf) ? t("busy.pdf") : t("busy.photo")) : t("busy.msg")));
    }));
  }
  // Okno s tím, co člověk poslal, a s výběrem: choice(done) vrátí tlačítka
  function kamDialog(args, title, sub, choice){
    const urls = (args.files || []).filter(f => !isPdf(f)).slice(0, 4).map(f => URL.createObjectURL(f));
    const pdf = (args.files || []).find(isPdf), said = [args.note, args.text].filter(Boolean).join(" ");
    const close = () => { ov.classList.add("out"); setTimeout(() => { ov.remove(); urls.forEach(u => URL.revokeObjectURL(u)); }, 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const done = () => { close(); clearTimeout(bgEnd._t); bgDone = null; bgPaint(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg kamdlg",role:"dialog","aria-modal":"true","aria-labelledby":"kam-h"},
        h("div",{class:"dlgq",id:"kam-h"}, title),
        sub ? h("div",{class:"dlgttl"}, sub) : null,
        urls.length || pdf ? h("div",{class:"thumbs"}, urls.map(u => h("div",{class:"thumb"}, h("img",{src:u,alt:""}))),
          pdf ? h("div",{class:"thumb"}, h("div",{class:"pdf"}, svg(ICON.file), h("small",{}, pdf.name || "PDF"))) : null) : null,
        said ? h("div",{class:"kamsaid",dir:"auto"}, said) : null,
        choice(done),
        h("button",{class:"btn small",style:"background:transparent;margin-top:14px",onclick:done}, t("kam.drop"))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".kamb, .kamkid").focus({preventScroll:true});
  }
  function bgNothing(job, p){
    const args = job.args, own = newsOwn(p).join(" · ");
    if (own){ if (args?.target) backToAdd(args); bgEnd(job, own, newsFix(p)); return; }
    if (!args){ bgEnd(job, t("nothingFound")); return; }
    if (ttSeen(p, args)){ ttFrom(args, p.u, job); return; }
    if (args.target) bgEnd(job, t(args.target === "expenses" ? "kam.noAmount" : "kam.miss"), {label:t("review.edit"), fn:()=>{ backToAdd(args); go({name:"add"}); }}, true);
    else {
      const open = () => askWhere(args, p.u);
      bgEnd(job, t("nothingFound"), {label:t("kam.pick"), fn:open}, true);
      // Do rozdělané úpravy ani do jiného okna neskáčeme, výběr počká na řádku nahoře
      if (!busy && !newsHold(view) && !document.querySelector(".dlgwrap")) open();
    }
  }
  // Výsledek ze serveru patří nejstarší odeslané zprávě
  function bgResult(p){
    const job = bgJobs.find(j => j.sent && !j.st); if (!job) return false;
    const n = Number(p.n) || 0, rc = Number(p.rc) || 0, sb = Number(p.sb) || 0, car = Number(p.car) || 0;
    // Kromě rozvrhu ve zprávě něco bylo: nejdřív výsledek, pak rozvrh
    const thenTt = () => { if (ttSeen(p, job.args)) ttFrom(job.args, p.u); };
    newsModules(p);
    if (p.share === "added"){
      markSeen();
      const parts = [n ? t("bg.saved", n) : "", rc ? t(n || car || sb ? "rc.savedShort" : "rc.saved", rc) : "",
        sb ? t(n || rc || car ? "sb.savedShort" : "sb.saved", sb) : "", car ? t("car.saved", car) : "", ...newsOwn(p), p.duplicate ? t("sharein.same") : ""];
      bgAdded(job, parts.filter(Boolean).join(" · "), p).then(thenTt);
    }
    else if (p.share === "same"){ bgEnd(job, t("sharein.same")); thenTt(); }
    else if (p.share === "none") bgNothing(job, p);
    else if (p.share === "noLojzik"){ loadLojzik(); bgEnd(job, t("aiErr.no_lojzik")); }
    else { const args = job.args; bgFail(job, () => sendBg(args, bgStart(job.label))); }
    if (p.share !== "noLojzik") loadLojzik();
    return true;
  }
  const isTask = it => it.type !== "udalost";
  // Narozeniny a výročí (uživatel 29. 12.): celodenní událost každý rok, v pay je {name, year}; year 0 = rok neznáme
  const isAnn = it => it?.type === "udalost" && (it.kind === "bday" || it.kind === "anniv");
  // Platba: „350 Kč“ u položky
  const amountText = it => isTask(it) && it.kind === "pay" && it.pay ? money(it.pay.amount, it.pay.currency, locale()) : "";
  // Úkol | Událost jako přepínač bez nadpisu (uživatel 1. 12.); platba zůstává úkolem s platbou
  const typeSeg = (id, it) => h("div",{class:"seg typeseg",role:"group",id,"aria-label":t("f.type")},
    ...[["ukol", t("type.ukol")], ["udalost", t("type.udalost")]].map(([v, label]) => h("button",{type:"button","aria-pressed":String(isTask(it) ? v === "ukol" : v === "udalost"),
      onclick:()=>{ if ((v === "ukol") === isTask(it)) return; it.type = v; if (v === "udalost" || it.kind === "hold") it.kind = ""; render(); }}, label)));
  const typeRow = (it, idp, who) => h("div",{class:"full typerow"}, typeSeg(idp+"-type", it), who);
  // „Já“: člen rodiny, který je sám přihlášený uživatel. Značka je v údajích účtu (nemění databázi).
  const selfId = () => session?.user?.user_metadata?.aloiz_self || "";
  const isSelf = c => !!c && c.id === selfId();
  // Prázdný den: u mě (nebo u všech) hovorová hláška, u jiného člena věcné „Pro dnešek nic“
  const emptyText = memberId => (!memberId || memberId === "all" || memberId === selfId()) ? t("empty.me") : t("empty.other");
  // Přihlášený uživatel se ukazuje jako „Já“, ostatní jeho vlastním pojmenováním, jinak společným jménem
  // Seznam členů rodiny, „Já“ vždy první
  const meFirst = () => [...state.children].sort((a,b) => (isSelf(b)?1:0) - (isSelf(a)?1:0));
  const nm = c => isSelf(c) ? t("me") : (myNames.get(c.id) || c.name);
  const me = () => members.find(m => m.user_id === session?.user?.id);
  const partners = () => members.filter(m => m.user_id !== session?.user?.id);
  // Člen rodiny, který je jiný dospělý s vlastním účtem
  const partnerOf = c => !!c && partners().find(m => m.self_child_id === c.id);
  // Dospělý: jak je nastavené v Rodině, jinak Já a připojení rodiče s plným přístupem (chůva s přístupem jen ke čtení ne)
  const isAdult = c => !!c && (typeof c.adult === "boolean" ? c.adult : isSelf(c) || (!!partnerOf(c) && partnerOf(c).role !== "read"));
  // Úkol pro rodiče patří všem dospělým, ne dítěti, kterého se týká (to je u něj jen zmíněné, uživatel 1. 12.)
  // Položka „Děti“ patří všem dětem
  // Rodiče i Děti zároveň = Celá rodina
  // Všichni členové záznamu (víc lidí u jednoho záznamu, uživatel 15. 12.): hlavní child_id + další (also)
  const whoIds = i => [i.childId, ...(i.also || [])].filter((x, k, a) => x && a.indexOf(x) === k);
  // Pořadí jako všude jinde: Já, dospělí, děti
  const byMeFirst = ids => { const o = meFirst().map(c => c.id); return [...ids].sort((a,b) => o.indexOf(a) - o.indexOf(b)); };
  const whoKids = i => byMeFirst(whoIds(i)).map(child).filter(Boolean);
  // Záznam pro víc konkrétních lidí (ne skupina Rodiče / Děti / Celá rodina)
  const isMulti = i => !i.forParents && !i.forKids && whoKids(i).length > 1;
  // Jména všech členů záznamu („Já, Kubík“)
  const whoNames = i => whoKids(i).map(nm).join(", ");
  const forMemberBase = (i, id) => i.forParents || i.forKids ? (!!i.forParents && isAdult(child(id))) || (!!i.forKids && !!child(id) && !isAdult(child(id))) : whoIds(i).includes(id);
  // Záznamy dětí i u rodičů (Nastavení, uživatel 12. 12.): záznam dítěte (nebo všech dětí) se ukáže i u dospělých,
  // u každého dítěte zvlášť pro úkoly a události; jen zobrazení na tomto účtu, data se nemění
  // (user_metadata.aloiz_kids_parents = {kids: {<id dítěte>: {tasks, events}}})
  const kidsToParents = () => session?.user?.user_metadata?.aloiz_kids_parents?.kids || {};
  const kpOn = (id, k) => !!kidsToParents()[id]?.[k];
  const alsoParents = i => {
    if (i.kind === "sick" || i.forParents) return false;
    const k = isTask(i) ? "tasks" : "events";
    // Položka „Děti“: stačí, když je to zapnuté aspoň u jednoho dítěte
    if (i.forKids) return schoolKids().some(c => kpOn(c.id, k));
    return whoKids(i).some(c => !isAdult(c) && kpOn(c.id, k));
  };
  const forMember = (i, id) => forMemberBase(i, id) || (alsoParents(i) && isAdult(child(id)));
  const hasWho = i => !!i.childId || !!i.forParents || !!i.forKids;
  const parentsLabel = it => { const c = child(it.childId); return t("parents") + (c && !isAdult(c) ? " · " + nm(c) : ""); };
  // Popisek skupiny (Rodiče · Honzík / Děti), u položky pro jednoho člena null
  const groupLabel = it => it.forParents && it.forKids ? t("family") : it.forParents ? parentsLabel(it) : it.forKids ? t("kids") : null;
  const PARENTS = "__parents", KIDS = "__kids", FAMILY = "__family";
  // Výběr „Pro koho“: Rodiče, Děti | Já, druhý rodič, další dospělí | jednotlivé děti
  // Výběr „Pro koho“: Celá rodina, Rodiče, Děti | Já, druhý rodič, další dospělí | jednotlivé děti.
  // Vlastní kompaktní nabídka místo systémové roletky (na Androidu byla obří, oddělovače jako prázdné řádky, uživatel 1. 12.)
  let whoSelOpen = "", whoSelRight = false;
  function whoSelect(id, it, after){
    const grown = meFirst().filter(isAdult).sort((a,b) => (isSelf(b)?2:partnerOf(b)?1:0) - (isSelf(a)?2:partnerOf(a)?1:0));
    const kids = meFirst().filter(c => !isAdult(c));
    const withParents = parentsOn && (grown.length > 1 || it.forParents);
    const withKids = kidsOn && (kids.length > 1 || it.forKids);
    const fam = !!it.forParents && !!it.forKids;
    const cur = fam ? FAMILY : it.forParents ? PARENTS : it.forKids ? KIDS : it.childId || "";
    // Víc lidí najednou (uživatel 15. 12.): jednotlivé členy jde zaškrtnout několik, skupiny zůstávají samostatně; ne u Nemoci
    const multiOn = alsoOn && it.kind !== "sick";
    const groups = [parentsOn && kidsOn && state.children.length > 1 ? [FAMILY, t("family")] : null,
      withParents ? [PARENTS, t("parents")] : null, withKids ? [KIDS, t("kids")] : null].filter(Boolean);
    const picked = [FAMILY, PARENTS, KIDS].includes(cur) ? [] : byMeFirst(whoIds(it).filter(x => child(x)));
    const open = whoSelOpen === id;
    const pick = v => {
      if (v === FAMILY){ it.forParents = true; it.forKids = true; it.childId = ""; }
      else if (v === PARENTS){ it.forParents = true; it.forKids = false; if (isAdult(child(it.childId))) it.childId = ""; }
      else if (v === KIDS){ it.forKids = true; it.forParents = false; it.childId = ""; }
      else if (multiOn && !it.forParents && !it.forKids){
        // Zaškrtnout / odškrtnout člena, nabídka zůstane otevřená; aspoň jeden člen zůstane
        const ids = whoIds(it).filter(x => child(x));
        const next = ids.includes(v) ? (ids.length > 1 ? ids.filter(x => x !== v) : ids) : [...ids, v];
        // Hlavní člen (child_id) je první dítě, ať funguje sdílení s chůvou i střídavá péče
        const first = next.find(x => !isAdult(child(x))) || next[0];
        it.childId = first; it.also = next.filter(x => x !== first);
        if (after) after(); render(); return;
      }
      else { it.forParents = false; it.forKids = false; it.childId = v; it.also = []; }
      if (v === FAMILY || v === PARENTS || v === KIDS) it.also = [];
      whoSelOpen = ""; if (after) after(); render();
      setTimeout(() => document.getElementById(id)?.focus({preventScroll:true}), 0);
    };
    const on = v => multiOn && color0(v) ? picked.includes(v) : cur === v;
    const color0 = v => !!child(v);
    const row = (v, text, color) => h("button",{type:"button",class:"whoitem",role:"option","aria-selected":String(on(v)),onclick:()=>pick(v)},
      color ? h("span",{class:"dot",style:"background:"+color}) : h("span",{class:"dot all"}), h("span",{class:"whoname"}, text),
      on(v) ? svg(ICON.tick) : null);
    const line = () => h("div",{class:"selline",role:"separator"});
    const curC = !groups.some(g => g[0] === cur) ? child(cur) : null;
    const many = multiOn && picked.length > 1;
    const curText = groups.find(g => g[0] === cur)?.[1] || (many ? picked.map(x => nm(child(x))).join(", ") : curC ? nm(curC) : t("f.choose"));
    return h("div",{class:"whosel","data-for":id},
      h("button",{type:"button",id,class:"selbtn"+(cur ? "" : " ph"),"aria-haspopup":"listbox","aria-expanded":String(open),
        onclick:()=>{ whoSelOpen = open ? "" : id; render();
          if (!open) requestAnimationFrame(() => {
            // Nabídka nesmí přetéct přes pravý okraj (pole Pro koho bývá v pravém sloupci)
            const m = document.querySelector(".whosel .selmenu"); if (!m) return;
            const w = m.parentElement.getBoundingClientRect();
            // (pamatuje se, ať nabídka po zaškrtnutí dalšího člena neposkočí)
            whoSelRight = w.left + w.width / 2 > document.documentElement.clientWidth / 2;
            m.style.left = whoSelRight ? "auto" : ""; m.style.right = whoSelRight ? "0" : "";
            m.scrollIntoView({block:"nearest",behavior:"smooth"}); }); }},
        many ? picked.slice(0, 3).map(x => h("span",{class:"dot",style:"background:"+mc(child(x).color)})) : curC ? h("span",{class:"dot",style:"background:"+mc(curC.color)}) : null,
        h("span",{class:"selval"}, curText), svg(ICON.chev)),
      open ? h("div",{class:"whomenu selmenu",role:"listbox","aria-multiselectable":multiOn ? "true" : null,style: whoSelRight ? "left:auto;right:0" : null},
        groups.map(g => row(g[0], g[1])), groups.length && (grown.length || kids.length) ? line() : null,
        grown.map(c => row(c.id, nm(c), mc(c.color))), grown.length && kids.length ? line() : null, kids.map(c => row(c.id, nm(c), mc(c.color)))) : null);
  }
  // Obecná nabídka ve stylu apky místo systémové roletky (uživatel 23. 12.): btn = obsah tlačítka, opts = [hodnota, text], null je oddělovač
  function appMenu(id, label, btn, cls, opts, cur, onPick, side){
    const open = whoSelOpen === id;
    const pick = v => { whoSelOpen = ""; onPick(v); render();
      setTimeout(() => { if (document.activeElement === document.body) document.getElementById(id)?.focus({preventScroll:true}); }, 0); };
    const main = h("button",{type:"button",id,class:cls,"aria-label":label,"aria-haspopup":"listbox","aria-expanded":String(open),
      onclick:()=>{ whoSelOpen = open ? "" : id; render();
        if (!open) requestAnimationFrame(() => document.querySelector(".whosel .selmenu")?.scrollIntoView({block:"nearest",behavior:"smooth"})); }}, btn);
    return h("div",{class:"whosel","data-for":id}, side ? h("div",{class:"optbtn split"}, main, side) : main,
      open ? h("div",{class:"whomenu selmenu",role:"listbox","aria-label":label}, opts.map(o => !o ? h("div",{class:"selline",role:"separator"})
        : h("button",{type:"button",class:"whoitem",role:"option","aria-selected":String(o[0] === cur),onclick:()=>pick(o[0])},
          h("span",{class:"whoname"}, o[1]), o[0] === cur ? svg(ICON.tick) : null))) : null);
  }
  // Výběr hodnoty v poli formuláře (kategorie ve Výdajích)
  const menuField = (id, label, opts, cur, ph, onPick) => { const o = opts.find(x => x && x[0] === cur);
    return appMenu(id, label, [h("span",{class:"selval"}, o ? o[1] : ph), svg(ICON.chev)], "selbtn" + (o ? "" : " ph"), opts, cur, onPick); };
  document.addEventListener("click", e => { if (whoSelOpen && !e.target.closest(".whosel")){ whoSelOpen = ""; render(); } });
  document.addEventListener("keydown", e => { if (whoSelOpen && e.key === "Escape"){ const id = whoSelOpen; whoSelOpen = ""; render(); document.getElementById(id)?.focus(); } });
  // Společné dítě s druhou domácností: s kým (home = je doma u nás), nasdílené od druhého rodiče
  const coOf = c => !!c ? coKids.filter(x => x.child_id === c.id) : [];
  const sharedIn = c => coOf(c).some(x => !x.home);
  const coNames = c => [...new Set(coOf(c).map(x => x.names || t("co.other")))].join(", ");
  // Chůva, babička…: v rodině jen ke čtení (nic nemění, jen si může vzít úkol na starost)
  const ro = () => me()?.role === "read";
  // Prázdniny a svátky (prazdniny.sql: profiles.district = okres školy, "none", "off" nebo "" = nevybráno)
  const distOn = () => !!profile && "district" in profile;
  const district = () => distOn() ? (profile.district || "") : "";
  // Školní systémy a prázdniny jsou zatím jen pro Česko a Slovensko. V jiném jazyce se schovají,
  // dokud je uživatel neodkryje (Zobrazit / Ponechat); volba je v user_metadata.aloiz_school (bez SQL).
  const czsk = code => code === "cs" || code === "sk";
  const schoolPref = () => session?.user?.user_metadata?.aloiz_school;
  // Kdo už školu nebo prázdniny nastavené má (a nic nevolil), o ně nepřijde.
  const schoolLinked = () => { try{ return school?.links?.length > 0; }catch{ return false; } }; // school je deklarovaná níž
  const schoolUsed = () => schoolLinked() || (district() !== "" && district() !== "off") || state.children.some(c => c.district);
  const schoolOn = () => czsk(getLang()) || schoolPref() === true || (schoolPref() === undefined && schoolUsed());
  const holT = k => holidayText(k, getLang());
  const holName = x => holidayName(x.key, getLang());
  // Děti = členové kromě mě a partnerů; okres vlastní, jinak výchozí z Nastavení
  const schoolKids = () => state.children.filter(c => !isAdult(c));
  const kidDistrict = c => memberDistrict(district(), kidDistOn ? c?.district || "" : "");
  const holsFor = (from, to, who = "all") => !schoolOn() ? [] : familyHolidays(from, to, district(),
    schoolKids().filter(c => who === "all" || (Array.isArray(who) ? who.includes(c.id) : c.id === who)).map(c => ({name: nm(c), district: kidDistrict(c)})));
  const holLabel = x => holName(x) + (x.who ? " · " + x.who : "");
  const isHelper = m => m?.role === "read";
  function myName(){
    const m = session?.user?.user_metadata || {};
    const full = String(m.full_name || m.name || "").trim();
    return full ? full.split(/\s+/)[0] : t("me");
  }
  async function markSelf(id){
    const r = await supabase.auth.updateUser({data:{aloiz_self:id}});
    if (!r.error && r.data?.user) session = {...session, user: r.data.user};
    await syncMember();
  }
  // Do společné rodiny zapíšeme, který člen je tento účet a jak se jmenuje (pro upozornění a pozvánky)
  async function syncMember(){
    const m = me(); if (!familyOn || !m) return;
    const sid = selfId() && selfId() !== "none" ? selfId() : null;
    const name = myName() !== t("me") ? myName() : (sid && state.children.find(c => c.id === sid)?.name) || "";
    if (m.self_child_id === sid && (m.display_name || "") === name) return;
    const r = await supabase.from("family_members").update({self_child_id:sid, display_name:name}).eq("user_id", m.user_id);
    if (!r.error){ m.self_child_id = sid; m.display_name = name; }
  }
  // Po prvním přihlášení založí člena „já“, aby si uživatel jen vybral barvu
  async function ensureSelf(){
    if (ro()) return false;
    if (selfId() && (selfId() === "none" || child(selfId()))) return false;
    if (!selfId() && state.children.length) return false;
    const me = {id:uid(), name:myName(), cls:"", school:"", color:COLORS[0]};
    state.children.push(me); await save(); await markSelf(me.id);
    return true;
  }
  // Opakovaný úkol s odškrtnutým dneškem zůstane do půlnoci v Dnes přeškrtnutý, ať jde omyl vrátit (uživatel 23. 12.)
  const tickedToday = i => isTask(i) && !!i.done && !!i._occ && !i._base?.done && i.date === todayIso();
  const doneTask = it => isTask(it) && it.done; // hotové úkoly se přesouvají do „Hotovo“

  // ---------- data (Supabase) ----------
  const childToRow = c => ({id:c.id, name:c.name, cls:c.cls||"", school:c.school||"", nicks:c.nicks||"", color:c.color, ...(kidDistOn ? {district:c.district||""} : {}),
    ...(adultOn ? {adult: typeof c.adult === "boolean" ? c.adult : null} : {})});
  // Odchod ze školy a návrat u události dítěte (uživatel 28. 12.); ukládá se do sloupce pay, u úkolů v něm je platba nebo zásilka
  const tripPay = i => i.type === "udalost" && i.time && !i.endDate ? Object.fromEntries(["leave","back"].filter(k => i.pay?.[k]).map(k => [k, i.pay[k]])) : {};
  /** Kdy je dítě pryč: od odchodu do návratu, bez nich od začátku do konce události */
  const tripOf = i => { const p = tripPay(i); return {from: p.leave && p.leave < i.time ? p.leave : i.time, to: p.back && p.back > (i.endTime || i.time) ? p.back : i.endTime || ""}; };
  const tripParts = i => { const p = tripPay(i); return [["leave","tt.leave"],["back","tt.return"]].filter(([k]) => p[k]).map(([k, l]) => t(l) + " " + p[k].replace(/^0/, "")); };
  const itemToRow = i => ({id:i.id, child_id:i.childId||null, type:i.type, title:i.title, due_date:i.date||"", due_time:i.time||"",
    place:i.place||"", note:i.note||"", done:!!i.done, source:i.source||"", repeat_rule:i.repeat||"", repeat_until:i.until||"",
    skip_dates:i.skip||[], created_ms:i.createdAt||Date.now(), parent_id:i.parentId||"", source_id:i.sourceId||null, remind:i.remind||"",
    ...(hasHandler ? {handler_id:i.handler||""} : {}),
    ...(checkOn ? {review:i.review||""} : {}),
    ...(parentsOn ? {for_parents:!!i.forParents} : {}),
    ...(kidsOn ? {for_kids:!!i.forKids} : {}),
    ...(alsoOn ? {also_ids: i.forParents || i.forKids || i.kind === "sick" ? [] : whoIds(i).filter(x => x !== i.childId)} : {}),
    ...(privateOn ? {is_private:!!i.isPrivate} : {}),
    ...(endOn ? {end_date: i.type === "udalost" ? i.endDate||"" : isBy(i) ? i.date : "", end_time: i.type === "udalost" ? i.endTime||"" : ""} : {}),
    ...(extraOn ? {kind: isTask(i) || i.kind === "sick" || isAnn(i) || isHold(i) ? i.kind||"" : "", pay: isAnn(i) ? i.pay||{} : isTask(i) && (i.kind === "pay" || i.kind === "parcel" || i.kind === "gift" || (!i.kind && i.pay?.bought)) && i.pay ? i.pay : tripPay(i), done_dates: i.doneDates||[]} : {})});
  const rowToChild = r => ({id:r.id, name:r.name, cls:r.cls, school:r.school, nicks:r.nicks||"", color:r.color, district:r.district||"",
    ...(typeof r.adult === "boolean" ? {adult:r.adult} : {})});
  const rowToItem = r => ({id:r.id, childId:r.child_id||"", type:r.type==="donest" ? "ukol" : r.type, title:r.title, date:r.due_date, time:r.due_time, place:r.place,
    note:r.note, done:r.done, source:r.source, repeat:r.repeat_rule, until:r.repeat_until, skip:r.skip_dates||[], createdAt:Number(r.created_ms),
    parentId:r.parent_id||"", sourceId:r.source_id||"", remind:r.remind||"", handler:r.handler_id||"",
    kind:r.kind === "sign" ? "" : r.kind||"", pay:r.pay && Object.keys(r.pay).length ? r.pay : null, doneDates:r.done_dates||[],
    endDate:r.end_date||"", endTime:r.end_time||"", review:r.review||"", forParents:!!r.for_parents, forKids:!!r.for_kids, also:r.also_ids||[], isPrivate:!!r.is_private, userId:r.user_id||""});

  // Lojzíci z minula (jen stejného účtu), než dorazí čerství ze serveru
  function lojCache(){
    try{ const x = JSON.parse(localStorage.getItem("aloiz-loj") || "null"); return x && x.uid === session?.user?.id ? x.q : null; }catch{ return null; }
  }
  async function load(){
    loadsRunning++;
    try{ await loadNow(); }finally{ loadsRunning--; }
  }
  async function loadNow(){
    if (!lojzik) lojzik = lojCache();
    // Supabase vydá na jeden dotaz nejvýš 1000 řádků: záznamy po stránkách, jinak by velké rodině chyběly ty nejnovější
    const allItems = async () => {
      for (let data = [];;){
        const r = await supabase.from("items").select("*").order("created_ms").order("id").range(data.length, data.length + 999);
        if (r.error) return r;
        data = data.concat(r.data);
        if (r.data.length < 1000) return {...r, data};
      }
    };
    const fetchAll = () => Promise.all([
      supabase.from("children").select("*").order("created_at"),
      allItems(),
      supabase.from("profiles").select("*").maybeSingle(),
      supabase.from("inbox").select("*").order("created_at"),
    ]);
    let [c, i, p, b] = await fetchAll();
    if ((c.error || i.error) && !noSignal()){
      // Jeden nepovedený dotaz ještě není offline (telefon se probouzí, přepíná Wi-Fi a data, vypršel token): zkusit znovu
      console.warn("load", c.error || i.error);
      if ([c.status, i.status].includes(401)) await freshToken(true);
      else await new Promise(done => setTimeout(done, 1200));
      [c, i, p, b] = await fetchAll();
    }
    if (c.error || i.error){
      // Bez signálu: ukážeme poslední stav uložený v telefonu (další pokusy viz retrySoon)
      if (restoreSnapshot(session?.user?.id)){ if (!offline) netGone = noSignal(); offline = true; return; }
      toast(t("err.load")); return;
    }
    offline = false; netOk = true; netGone = false; offTries = 0; archive = null; offlineAt = Date.now();
    const prev = stateUid === session?.user?.id ? {state, synced} : null;
    hasHandler = i.data.length ? "handler_id" in i.data[0] : !(await supabase.from("items").select("handler_id").limit(1)).error;
    extraOn = i.data.length ? "kind" in i.data[0] : !(await supabase.from("items").select("kind,pay,done_dates").limit(1)).error;
    kidDistOn = c.data.length ? "district" in c.data[0] : !(await supabase.from("children").select("district").limit(1)).error;
    endOn = i.data.length ? "end_date" in i.data[0] : !(await supabase.from("items").select("end_date,end_time").limit(1)).error;
    checkOn = i.data.length ? "review" in i.data[0] : !(await supabase.from("items").select("review").limit(1)).error;
    adultOn = c.data.length ? "adult" in c.data[0] : !(await supabase.from("children").select("adult").limit(1)).error;
    parentsOn = i.data.length ? "for_parents" in i.data[0] : !(await supabase.from("items").select("for_parents").limit(1)).error;
    kidsOn = i.data.length ? "for_kids" in i.data[0] : !(await supabase.from("items").select("for_kids").limit(1)).error;
    alsoOn = i.data.length ? "also_ids" in i.data[0] : !(await supabase.from("items").select("also_ids").limit(1)).error;
    privateOn = i.data.length ? "is_private" in i.data[0] : !(await supabase.from("items").select("is_private").limit(1)).error;
    state = {children: c.data.map(rowToChild), items: i.data.map(rowToItem)};
    synced = {children: new Map(c.data.map(r => [r.id, JSON.stringify(childToRow(rowToChild(r)))])),
              items: new Map(i.data.map(r => [r.id, JSON.stringify(itemToRow(rowToItem(r)))]))};
    // Co se v telefonu změnilo a ještě neodeslalo (třeba bez signálu), se položí přes čerstvá data
    let localChanges = false;
    if (prev){
      const merge = (srv, old, local, toRow) => {
        const out = new Map(srv.map(x => [x.id, x])), ids = new Set(local.map(x => x.id));
        for (const x of local) if (old.get(x.id) !== JSON.stringify(toRow(x))){ out.set(x.id, x); localChanges = true; }
        for (const id of old.keys()) if (!ids.has(id) && out.has(id)){ out.delete(id); localChanges = true; }
        return [...out.values()];
      };
      state = {children: merge(state.children, prev.synced.children, prev.state.children, childToRow),
               items: merge(state.items, prev.synced.items, prev.state.items, itemToRow)};
    }
    stateUid = session?.user?.id || "";
    profile = p.data || null;
    inbox = b.data || [];
    await loadFamily();
    loadPolls().then(() => { if (!loading && ["today","calendar","poll"].includes(view.name)) render(); });
    syncLang();
    loadLojzik();
    storeSnapshot(Date.now());
    if (localChanges) save();
    if (giftTidy()) save();
    await absorbInbox();
    updateBadge();
  }
  // Starší várky „Našel jsem N věcí“ (inbox) převede na uložené záznamy s tečkou Ke kontrole: jedna cesta pro všechny zdroje.
  // U školních systémů (EduPage, Bakaláři) dostanou záznamy člena z propojení.
  let absorbing = false;
  async function absorbInbox(){
    if (absorbing) return; absorbing = true;
    try{ await absorbNow(); }finally{ absorbing = false; }
  }
  async function absorbNow(){
    if (!checkOn || ro() || offline || !inbox.length || !state.children.length) return;
    for (const b of [...inbox]){
      // Ze školních systémů přijde hodně věcí a ne všechny chci: ty čekají na schválení (karta „Našel jsem N věcí“)
      if (b.approval || /^(Bakaláři|EduPage|Škola OnLine|Twigsee)[:：]/.test(b.source || "")) continue;
      const list = (b.items || []).map(settle).filter(Boolean);
      const had = new Set(state.items.map(i => i.id));
      storeFound(list, b.source, b.source_id, Date.now());
      await save();
      // Várku smažeme, jen když se nové záznamy opravdu uložily
      if (state.items.some(i => !had.has(i.id) && !synced.items.has(i.id))) return;
      await dropInbox(b.id);
    }
  }

  // ---------- offline ----------
  // Poslední načtený stav (a změny, které se ještě neodeslaly) leží i v telefonu,
  // takže dnešek jde zobrazit bez signálu. Po připojení se rozdíl odešle.
  const SNAP = "aloiz-offline";
  let offline = false, offlineAt = 0, offlineOnly = false; // offlineOnly: přihlášení se bez sítě nedalo ověřit
  // offline = pracuje se s uloženým stavem; že za to může signál, se ukáže až po ověření (netGone).
  // navigator.onLine umí hlásit výpadek, i když síť jde: netOk = od poslední události offline se data načetla.
  let netGone = false, netOk = false, offTries = 0, loadsRunning = 0;
  const noSignal = () => !navigator.onLine && !netOk;
  const netDown = () => noSignal() || (offline && (netGone || offlineOnly));
  let stateUid = ""; // čí data jsou právě v paměti
  function storeSnapshot(at){
    if (!session?.user?.id) return;
    try{
      let prevAt = 0; try{ prevAt = JSON.parse(localStorage.getItem(SNAP) || "{}").at || 0; }catch{}
      localStorage.setItem(SNAP, JSON.stringify({v:1, uid:session.user.id, meta:session.user.user_metadata || {}, at: at || prevAt || Date.now(),
        trialAt: session.user.is_anonymous ? session.user.created_at || "" : "",
        state, synced:{children:[...synced.children], items:[...synced.items]}, profile, inbox,
        members, myNames:[...myNames], familyOn, cols:{extraOn, hasHandler, endOn, checkOn, privateOn}}));
    }catch(e){ console.warn("snapshot", e); }
  }
  function restoreSnapshot(uid){
    try{
      const x = JSON.parse(localStorage.getItem(SNAP) || "null");
      if (!x || x.v !== 1 || (uid && x.uid !== uid)) return null;
      // Zkouška bez registrace po uplynutí lhůty (nebo starý záznam bez data založení): nic neukazovat a smazat
      if (x.meta?.aloiz_trial && (!x.trialAt || trialExpired({is_anonymous:true, created_at:x.trialAt}))){ dropSnapshot(); return null; }
      state = x.state; (state.items||[]).forEach(i => { if (i.kind === "sign") i.kind = ""; }); synced = {children:new Map(x.synced.children), items:new Map(x.synced.items)};
      profile = x.profile; inbox = x.inbox || []; members = x.members || []; myNames = new Map(x.myNames || []); familyOn = !!x.familyOn;
      offlineAt = x.at; stateUid = x.uid;
      if (x.cols){ extraOn = !!x.cols.extraOn; hasHandler = !!x.cols.hasHandler; endOn = !!x.cols.endOn; checkOn = !!x.cols.checkOn; privateOn = !!x.cols.privateOn; }
      return x;
    }catch{ return null; }
  }
  function dropSnapshot(){ try{ localStorage.removeItem(SNAP); localStorage.removeItem("aloiz-tts"); localStorage.removeItem("aloiz-tt-read"); localStorage.removeItem("aloiz-cards"); localStorage.removeItem("aloiz-cards-used"); }catch{} cards = null; cardsUid = ""; pm = null; tts = null; ttReads = {}; }
  const unsynced = () => state.items.some(i => synced.items.get(i.id) !== JSON.stringify(itemToRow(i))) || synced.items.size !== state.items.length;
  // ---------- volání serveru ----------
  // Token se bere čerstvý těsně před odesláním (po návratu z pozadí nebo po sdílení může být ten v paměti starý).
  // Když server řekne 401, token se jednou obnoví a požadavek se zopakuje. Jen když ani obnovení nepomůže,
  // je přihlášení opravdu pryč.
  async function freshToken(force){
    try{
      const {data} = force ? await supabase.auth.refreshSession() : await supabase.auth.getSession();
      if (data?.session && data.session.user?.id === session?.user?.id){ session = data.session; return data.session.access_token; }
    }catch(e){ console.warn("token", e); }
    return force ? "" : session?.access_token || "";
  }
  async function apiFetch(url, opts = {}){
    const send = tok => fetch(url, {...opts, headers:{...(opts.headers || {}), Authorization:"Bearer " + tok}});
    let r = await send(await freshToken());
    if (r.status === 401){ const tok = await freshToken(true); if (tok) r = await send(tok); }
    // Funkce jen pro registrované (zkouška bez registrace): okno s registrací
    if (r.status === 403 && anon() && !opts.quiet){ const out = await r.clone().json().catch(() => ({})); if (out.error === "register") openReg(); }
    return r;
  }
  // ---------- Lojzíci ----------
  async function loadLojzik(history){
    if (!session?.access_token) return;
    try{
      const r = await apiFetch("/api/lojzik" + (history ? "?history=1" : ""));
      if (!r.ok) return;
      const out = await r.json();
      const was = lojOut(), wasRc = receiptsOn(), wasSb = subsOn(), wasCar = carOn(), wasEx = [exOn(), exAdd()].join(), wasKr = JSON.stringify([chronOn(), krAdd(), krMore(), krPhotoMax()]), wasTt = [ttOn(), ttAdd()].join(), wasHl = [docsOn(), docsAdd()].join(), wasPm = [pmOn(), pmAdd()].join();
      lojzik = out;
      // Poslední stav Lojzíků v telefonu: sekce v Nastavení se ukáže hned po otevření i bez signálu (uživatel 16. 12.)
      try{ const {history: _h, ...q} = out; localStorage.setItem("aloiz-loj", JSON.stringify({uid: session.user.id, q})); }catch{}
      // Zapamatovat, že má Účtenky, ať spodní lišta hned po otevření neposkočí (uživatel 15. 12.)
      try{ if (receiptsOn()) localStorage.setItem("aloiz-rc", session.user.id); else localStorage.removeItem("aloiz-rc"); }catch{}
      try{ if (subsOn()) localStorage.setItem("aloiz-sb", session.user.id); else localStorage.removeItem("aloiz-sb"); }catch{}
      try{ if (carOn()) localStorage.setItem("aloiz-car", session.user.id); else localStorage.removeItem("aloiz-car"); }catch{}
      lsSet("aloiz-ex", exOn() ? session.user.id : "");
      lsSet("aloiz-kr", chronOn() ? session.user.id : "");
      lsSet("aloiz-tt", ttOn() ? session.user.id : "");
      lsSet("aloiz-hl", lojzik.docs ? session.user.id : "");
      lsSet("aloiz-pm", lojzik.pocket ? session.user.id : "");
      // Kapesné: úroky připsat a tečku ukázat i bez otevření modulu, jednou za spuštění
      if (pmOn() && pmAsked !== session.user.id && state.children.length){ pmAsked = session.user.id; loadPocket(); }
      // Připomínky auta (STK, olej, přezutí…) se srovnají i bez otevření obrazovky Auto, jednou za spuštění
      if (carOn() && !cars && !carAsked && state.children.length){ carAsked = true; loadCars(); }
      // Karty jednou za spuštění, ať jsou v telefonu čerstvé i pro obchod bez signálu
      if (cardsAsked !== session.user.id && state.children.length){ cardsAsked = session.user.id; loadCards(); }
      if (history) lojHist = out.history || [];
      if (out.dayCap) dayCapDlg();
      if (out.shop && !playSynced){ playSynced = true; syncPlay(); }
      if (history || was !== lojOut() || wasRc !== receiptsOn() || wasSb !== subsOn() || wasCar !== carOn() || wasEx !== [exOn(), exAdd()].join() || wasKr !== JSON.stringify([chronOn(), krAdd(), krMore(), krPhotoMax()]) || wasTt !== [ttOn(), ttAdd()].join() || wasHl !== [docsOn(), docsAdd()].join() || wasPm !== [pmOn(), pmAdd()].join() || testPending() || view.name === "settings" || view.name === "plans") render();
    }catch(e){ console.warn("lojzik", e); }
  }
  // ---------- placené tarify (Google Play) ----------
  // Po otevření: nákupy z Google Play, o kterých server ještě neví (výpadek signálu, nový telefon), poslat k ověření
  async function syncPlay(){
    let any = false;
    const owned = await playOwned();
    // Předplatné, které server ještě má za platné, ale Google Play v telefonu ho už nezná (vypršelo, zrušené):
    // ověřit znovu, ať server stav hned opraví a nečeká na noční kontrolu
    const cur = lojzik?.plan;
    if (cur?.own && cur.token && cur.product in SUBS && await playService() && !owned.some(p => p?.purchaseToken === cur.token)){
      try{ const r = await apiFetch("/api/plan", {method:"POST", quiet:true, headers:{"Content-Type":"application/json"}, body: JSON.stringify({sku: cur.product, token: cur.token})}); if (r.ok) any = true; }
      catch(e){ console.warn("play recheck", e); }
    }
    for (const p of owned){
      if (!p?.purchaseToken || p.purchaseToken === lojzik?.plan?.token) continue;
      try{
        const r = await apiFetch("/api/plan", {method:"POST", quiet:true, headers:{"Content-Type":"application/json"}, body: JSON.stringify({sku: p.itemId, token: p.purchaseToken})});
        if (r.ok) any = true;
        // Předplatné v tomhle Google Play patří jinému účtu Aloize: Google by nový nákup odmítl („už ho máš“), tak to říct předem
        else if (r.status === 409 && p.itemId in SUBS && (await r.json().catch(() => ({}))).renewing) playForeign = p.itemId;
      }catch(e){ console.warn("play sync", e); }
    }
    playItems = await playDetails();
    if (any) loadLojzik(); else if (view.name === "settings" || view.name === "plans") render();
  }
  async function buyPlay(sku){
    if (playBusy) return;
    // Změna tarifu: Google Play nahradí dosavadní předplatné (zbytek zaplaceného času se započítá)
    const cur = lojzik?.plan;
    playBusy = sku; render();
    // Nahradit jen předplatné, které Google Play v tomhle telefonu opravdu zná: vypršelé (testovací končí po pár
    // obnoveních) nebo koupené jiným účtem Google by Google odmítl chybou „Něco se u nás pokazilo“ (uživatel 16. 12.)
    const owned = cur?.own && cur.token && sku in SUBS && cur.product !== sku ? await playOwned() : [];
    const old = owned.some(p => p?.purchaseToken === cur.token) ? { sku: cur.product, token: cur.token } : null;
    let res;
    try{ res = await playBuy(sku, lojzik?.tag, old); }
    catch(e){ playBusy = ""; render(); if (e?.name !== "AbortError") toast(t("plan.err")); return; }
    let msg = t("plan.err");
    try{
      const r = await apiFetch("/api/plan", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({sku, token: res.details?.purchaseToken})});
      const out = await r.json().catch(() => ({}));
      if (r.ok){
        if (out.quota) lojzik = {...lojzik, ...out.quota};
        msg = out.pending ? t("plan.pending") : out.kind === "once" ? t("plan.okOnce") : t("plan.ok");
      }
      await res.complete(r.ok ? "success" : "fail").catch(() => {});
    }catch(e){ console.warn("plan", e); res.complete("fail").catch(() => {}); }
    playBusy = "";
    toast(msg);
    loadLojzik();
    render();
  }
  // Obrazovka Tarify (uživatel 17. 12.): přehled tarifů se všemi výhodami, z Nastavení > Tarify a Lojzíci.
  // Koupit jde jen v Android apce z Google Play; jinde se tarify ukážou jen pro přehled.
  // Testovací období: do kdy (včetně) jsou všechny moduly zdarma, „5. ledna“; po něm prázdné
  const openUntilText = () => {
    if (!lojzik?.openUntil || lojzik.openUntil < todayIso()) return "";
    const [y, m, d] = lojzik.openUntil.split("-").map(Number);
    return new Intl.DateTimeFormat(locale(), {day:"numeric", month:"long"}).format(new Date(y, m - 1, d)).replace(/ /g, "\u00a0");
  };
  function viewPlans(){
    const q = lojzik;
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>{ openOnly("loj"); go({name:"settings"}); }}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("plan.title")),
      openUntilText() ? h("p",{class:"note",style:"margin:8px 0 0;font-weight:600"}, t("plan.openNow", openUntilText())) : null,
      h("p",{class:"note",style:"margin:8px 0 0"}, t("loj.what")));
    if (!q){ root.append(h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading"))); return root; }
    const cur = q.plan;
    if (cur){
      const when = cur.expiresAt ? fullDate(new Date(cur.expiresAt)).replace(/ /g, "\u00a0") : "";
      const box = h("div",{class:"plancur"}, h("b",{}, t("plan.have", t("plan.t" + cur.tier))),
        h("small",{}, !cur.own ? t("plan.fromFamily") : when ? (cur.autoRenew === false ? t("plan.ends", when) : t("plan.renews", when)) : ""));
      if (cur.own) box.append(h("a",{class:"faqlink",href:manageUrl(cur.product),target:"_blank",rel:"noopener"}, t("plan.manage")));
      root.append(box);
    } else {
      // Bez tarifu stejný růžový rámeček jako s tarifem (uživatel 17. 12.)
      const box = h("div",{class:"plancur"}, h("b",{}, t("plan.have", t("plan.free"))));
      const note = q.unlimited ? t("loj.unlNote") : lojReset() ? t("loj.reset", lojReset()) : "";
      if (note) box.append(h("small",{}, note));
      root.append(box);
    }
    // Koupit: jen když server nákupy nabízí a Google Play v tomhle zařízení odpověděl
    const shop = q.shop && playItems;
    if (q.shop && playItems === undefined) root.append(h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading")));
    if (shop && playForeign && !cur?.own) root.append(h("p",{class:"note",style:"margin:14px 0 0;font-weight:600"}, t("plan.foreign")),
      h("a",{class:"faqlink",href:manageUrl(playForeign),target:"_blank",rel:"noopener"}, t("plan.manage")));
    const hasYear = shop ? Object.keys(SUBS).some(id => SUBS[id].yearly && playItems[id]) : true;
    // Úvodní akce: výrazný pruh nad tarify, jen když Google tomuto účtu úvodní cenu nabízí (uživatel 16. 12.)
    if (shop && !cur && Object.keys(SUBS).some(id => !SUBS[id].yearly && Number(playItems[id]?.introductoryPrice?.value) > 0))
      root.append(h("div",{class:"planpromo"}, h("b",{}, t("plan.promo")), h("span",{}, t("plan.promoNote"))));
    if (hasYear) root.append(h("div",{class:"seg planseg",style:"margin-top:16px"},
      h("button",{"aria-pressed":String(!playYear),onclick:()=>{ playYear = false; render(); }}, t("plan.monthly")),
      h("button",{"aria-pressed":String(playYear),onclick:()=>{ playYear = true; render(); }}, t("plan.yearly"))));
    const list = h("div",{class:"plancards"});
    const perks = arr => h("ul",{class:"planperks"}, ...arr.filter(Boolean).map(x => h("li",{}, svg(ICON.tick), h("span",{}, x))));
    // Každý modul zvlášť: co dělá a k čemu je dobrý, ne jen výčet názvů (uživatel 30. 12.); nový modul doplnit sem a plan.d.*
    const mod = (icon, title, k) => h("li",{}, svg(icon), h("div",{}, h("b",{}, t(title)), h("small",{}, t("plan.d." + k))));
    const mods = (...rows) => h("ul",{class:"planmods"}, ...rows);
    // Zdarma: co má každý bez placení
    list.append(h("div",{class:"plancard" + (!cur ? " mine" : "")},
      h("div",{class:"planhead"}, h("b",{}, t("plan.free")), h("span",{class:"planprice"}, t("plan.freePrice"))),
      perks([t("plan.pFree"), t("plan.pSelf"), t("plan.pAll")]),
      mods(mod(ICON.bag, "shop.title", "shop"), czsk(getLang()) ? mod(ICON.meal, "lunch.title", "lunch") : null, mod(ICON.card, "kt.title", "cards"), mod(ICON.cake, "an.title", "days"))));
    for (const tier of [1, 2, 3]){
      const T = TIERS[tier], yearly = hasYear && playYear;
      const sku = Object.keys(SUBS).find(id => SUBS[id].tier === tier && SUBS[id].yearly === yearly);
      const d = shop ? playItems[sku] : null;
      if (shop && !d) continue;
      const mine = cur && cur.product === sku;
      const price = d?.price ? priceText({price: d.price}, locale()) : (yearly ? T.year : T.price) + " Kč";
      // Úvodní cena: Google Play ji vrací vždy, bez úvodní nabídky s hodnotou 0
      const hasIntro = !cur && Number(d?.introductoryPrice?.value) > 0;
      const intro = yearly ? t("plan.yearFree") : hasIntro ? t("plan.intro", priceText({price: d.introductoryPrice}, locale())) : "";
      const card = h("div",{class:"plancard" + (mine || cur?.tier === tier && !cur.own ? " mine" : "")},
        h("div",{class:"planhead"}, h("b",{}, t("plan.t" + tier)),
          h("span",{class:"planprice"}, price, h("small",{}, " " + t(yearly ? "plan.perYear" : "plan.perMonth")))),
        intro ? h("small",{class:"planintro"}, intro) : "",
        perks([t("plan.pAsT" + (tier - 1)), t("plan.pMonth", T.limit), T.family ? t("plan.pFamily") : t("plan.pSelf"),
          tier >= 3 ? t("plan.pKronMore") : null, tier >= 2 ? t("plan.pBank", nf(T.statement.moves), nf(T.statement.pages)) : null]),
        tier < 3 ? mods(mod(ICON.receipt, "rc.title", "rc"), ...(tier === 2 ? [mod(ICON.wallet, "ex.title", "ex"), mod(ICON.subs, "sb.title", "sb"), mod(ICON.tt, "tt.title", "tt"), mod(ICON.pig, "pm.title", "pm"),
          mod(ICON.doc, "hl.title", "hl"), mod(ICON.car, "car.title", "car"), mod(ICON.book, "kr.title", "kr")] : [])) : null);
      if (shop) card.append(h("button",{class:"btn " + (mine ? "ghost" : "primary"), disabled: mine || !!playBusy, onclick:()=>buyPlay(sku)},
        playBusy === sku ? h("span",{class:"spin"}) : "", mine ? t("plan.mine") : cur?.own ? t("plan.change") : t("plan.buy")));
      list.append(card);
    }
    const once = shop ? Object.keys(ONCE).find(id => playItems[id]) : "lojzici_10";
    if (once){
      const card = h("div",{class:"plancard"},
        h("div",{class:"planhead"}, h("b",{}, t("plan.extra", ONCE[once].lojzici)),
          h("span",{class:"planprice"}, shop && playItems[once].price ? priceText({price: playItems[once].price}, locale()) : ONCE[once].price + " Kč")),
        perks([t("plan.extraNote"), t("plan.pExtra")]));
      if (shop) card.append(h("button",{class:"btn ghost", disabled: !!playBusy, onclick:()=>buyPlay(once)}, playBusy === once ? h("span",{class:"spin"}) : "", t("plan.buy")));
      list.append(card);
    }
    root.append(list);
    if (!q.shop || playItems === null) root.append(h("p",{class:"note",style:"margin-top:14px"}, t("plan.onlyAndroid")));
    root.append(h("p",{class:"note",style:"margin-top:14px"}, t("plan.legal")), faqLink("lojzici"));
    return root;
  }
  const lojOut = () => !!lojzik && lojzik.on && !lojzik.unlimited && lojzik.left <= 0;
  const lojReset = () => lojzik?.resetAt ? fullDate(new Date(lojzik.resetAt)).replace(/ /g, "\u00a0") : "";
  function lojzikBar(){
    return h("button",{class:"lojbar",role:"status",onclick:()=>{ openOnly("loj"); go({name:"settings"}); }},
      h("span",{}, t(lojzik?.dayCap ? "loj.dayBar" : "loj.bar")));
  }
  // ---------- zkouška bez registrace ----------
  // Kdo Aloize jen zkouší, má anonymní účet (Supabase anonymous sign-in): vidí všechno, smí si přidávat záznamy
  // a jednou nechat AI přečíst rozumně velkou zprávu (lib/trial.ts). Ostatní funkce ukážou okno s registrací.
  // Registrace (Google nebo e-mail) účet povýší a všechno vyzkoušené zůstane. Neregistrované účty se do 24 hodin smažou.
  const anon = () => !!session?.user?.is_anonymous;
  // Zkouška trvá nejvýš 24 hodin od založení. Server ji smaže 15 minut předem (lib/trial.ts), aplikace to hlídá
  // sama při každém otevření a návratu do ní, i bez signálu (podle data založení účtu uloženého v telefonu).
  const TRIAL_MS = 24 * 3600 * 1000 - 15 * 60 * 1000;
  const trialExpired = u => !!u?.is_anonymous && !!u.created_at && Date.now() - Date.parse(u.created_at) >= TRIAL_MS;
  // Smazat z telefonu všechno, co patří ke zkoušce: offline kopii, klíč zdrojů, rozpracovanou obrazovku, číslo na ikoně
  function wipeTrialLocal(uid){
    dropSnapshot();
    for (const k of ["aloiz-check-seen", "aloiz-clash-ok", "aloiz-lunch", "aloiz-loj", "aloiz-school"]) lsSet(k, "");
    try{ sessionStorage.removeItem("aloiz-keep"); }catch{}
    forgetDeviceKey(uid).catch(() => {});
    updateBadge(0);
    lsSet("aloiz-trial-ended", "1");
  }
  // Lhůta zkoušky vypršela: smazat na serveru (když to jde; jinak to udělá úklid na serveru), v telefonu a vrátit na úvod
  let trialExpiring = false;
  async function expireTrial(s){
    if (trialExpiring) return;
    trialExpiring = true;
    const uid = s.user.id;
    state = {children:[], items:[]}; inbox = []; profile = null; view = {name:"today"}; loading = true; render();
    try{
      if (navigator.onLine){
        let tok = s.access_token || "";
        let r = await fetch("/api/account", {method:"DELETE", headers:{Authorization:"Bearer " + tok}}).catch(() => null);
        if (r?.status === 401){
          const {data} = await supabase.auth.refreshSession().catch(() => ({data:{}}));
          tok = data?.session?.access_token || "";
          if (tok) await fetch("/api/account", {method:"DELETE", headers:{Authorization:"Bearer " + tok}}).catch(() => null);
        }
      }
    }catch(e){ console.warn("trial expire", e); }
    wipeTrialLocal(uid);
    try{ await supabase.auth.signOut({scope:"local"}); }catch{}
    trialExpiring = false;
    session = null; stateUid = ""; loading = false; offline = false; offlineOnly = false; render();
  }
  const lsGet = k => { try{ return localStorage.getItem(k) || ""; }catch{ return ""; } };
  const lsSet = (k, v) => { try{ v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }catch{} };
  // Návrat z propojení s Googlem: chyba v adrese (např. tenhle Google účet už v Aloizovi je)
  const linkErr = (() => { const m = /[#&?]error_code=([^&]+)/.exec(location.hash + "&" + location.search); return m ? decodeURIComponent(m[1]) : ""; })();
  if (linkErr && lsGet("aloiz-link")){ try{ history.replaceState(null, "", location.pathname); }catch{} }
  let trialStarting = false, regSent = "", regBusy = false, trialFailed = false;
  // Je v Supabase zapnuté anonymní přihlášení? Dokud ne, zkouška se nenabízí a vše je jako dřív.
  // Tlačítko se ukazuje vždy; schová se jen tehdy, když Supabase výslovně hlásí, že je anonymní přihlášení vypnuté.
  // Automatický start v nainstalované aplikaci čeká, až je odpověď ze Supabase známá.
  let trialOn = true, trialKnown = !(supabaseUrl && supabaseKey);
  if (!trialKnown) fetch(supabaseUrl.replace(/\/+$/, "") + "/auth/v1/settings", {headers:{apikey: supabaseKey}})
    .then(r => r.ok ? r.json() : null)
    .then(x => { if (x?.external && x.external.anonymous_users === false) trialOn = false; })
    .catch(e => console.warn("auth settings", e))
    .finally(() => { trialKnown = true; if (!session && !loading) render(); });
  async function startTrial(){
    if (trialStarting || session) return;
    trialStarting = true; render();
    try{
      const { error } = await supabase.auth.signInAnonymously({options:{data:{aloiz_trial:"1", aloiz_lang:getLang()}}});
      if (error){ console.warn("trial", error); trialFailed = true; toast(t(error.status === 429 ? "trial.startBusy" : "trial.startFail")); }
      else lsSet("aloiz-trial-ended", "");
    }catch(e){ console.warn(e); trialFailed = true; toast(t("trial.startFail")); }
    finally{ trialStarting = false; render(); }
  }
  // Nainstalovaná aplikace (Google Play, plocha) se při prvním spuštění rovnou otevře na zkoušku, bez přihlašovací stránky.
  // Kdo už tu někdy měl účet, zkoušku ukončil, nebo přišel s pozvánkou, uvidí přihlášení jako dřív.
  // Nově příchozí (web i aplikace) se rovnou ocitne v aplikaci na zkoušku; registrace vyskočí až po uložení záznamu (uživatel 8. 12.)
  const wantTrial = () => !session && !trialFailed && trialOn && navigator.onLine
    && !lsGet("aloiz-had-account") && !lsGet("aloiz-trial-ended") && !lsGet("aloiz-invite") && !lsGet(SNAP);
  function autoTrial(){
    if (!wantTrial() || !trialKnown || trialStarting) return;
    startTrial();
  }
  function trialBar(){
    return h("button",{class:"lojbar trialbar",role:"status",onclick:()=>go({name:"register"})},
      h("span",{}, t("trial.bar")), h("b",{}, t("trial.barBtn")));
  }
  // Okno: tohle je jen pro registrované (kind = co chtěl spustit), nebo „uloženo jen na zkoušku“ (kind = "saved")
  function openReg(kind){
    if (document.querySelector(".dlgwrap.regdlg")) return;
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const saved = kind === "saved";
    const ov = h("div",{class:"dlgwrap regdlg",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"reg-h"},
        h("div",{class:"dlgico"}, svg(ICON.user)),
        h("div",{class:"dlgq",id:"reg-h"}, t(saved ? "trial.savedQ" : kind === "ai" ? "trial.aiQ" : "trial.regQ")),
        h("p",{class:"note",style:"margin:8px 0 0;line-height:1.45"}, t(saved ? "trial.savedText" : kind === "ai" ? "trial.aiText" : "trial.regText")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); go({name:"register"}); }}, t("trial.regBtn")),
          h("button",{class:"btn ghost",onclick:close}, t(saved ? "trial.keepTrying" : "notNow")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  // Část obrazovky jen pro registrované: zůstane vidět, ale klepnutí na cokoli v ní (tlačítko, pole, odkaz) ukáže okno s registrací
  function regLock(el, kind){
    if (!el || !anon()) return el;
    el.classList.add("reglock");
    const stop = e => {
      const hit = e.target.closest?.("button,a,input,select,textarea,label,[role=button]");
      if (!hit || !el.contains(hit) || hit.closest("summary")) return;
      e.preventDefault(); e.stopPropagation();
      if (e.type === "focusin") hit.blur?.();
      if (e.type !== "focusin" || hit.matches("input,select,textarea")) openReg(kind);
    };
    el.addEventListener("click", stop, true);
    el.addEventListener("focusin", stop, true);
    return el;
  }
  const lockFold = d => { if (d && anon()) regLock(d.querySelector(".foldbody") || d); return d; };
  // Cloudflare Turnstile: ověření, že čte člověk a ne robot (jen u čtení na zkoušku, když je nastavený klíč)
  async function humanToken(){
    if (!turnstileKey) return "";
    try{
      if (!window.turnstile) await new Promise((ok, fail) => { const s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.onload = ok; s.onerror = fail; document.head.append(s); });
      return await new Promise(ok => {
        const box = h("div",{class:"tsbox"}); document.body.append(box);
        let id = null, over = false;
        const done = tok => { if (over) return; over = true; clearTimeout(tm); try{ if (id !== null) window.turnstile.remove(id); }catch{} box.remove(); ok(tok || ""); };
        const tm = setTimeout(() => done(""), 60000);
        id = window.turnstile.render(box, {sitekey: turnstileKey, appearance:"interaction-only", language: getLang(),
          callback: done, "error-callback": () => done(""), "expired-callback": () => done(""), "timeout-callback": () => done("")});
      });
    }catch(e){ console.warn("turnstile", e); return ""; }
  }
  // Recenzent (Google Play): adresa z REVIEW_EMAILS se přihlásí hned, bez odkazu v e-mailu. Vrací true, když se přihlásil.
  async function reviewLogin(v){
    try{
      const r = await fetch("/api/review-login", {method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify({email:v})});
      const j = await r.json().catch(() => ({}));
      if (!j.review) return false;
      if (!j.token_hash){ toast(t("login.fail")); return true; }
      const { error } = await supabase.auth.verifyOtp({token_hash: j.token_hash, type:"magiclink"});
      if (error){ console.warn("review", error); toast(t("login.fail")); return true; }
      lsSet("aloiz-had-account", "1");
      return true;
    }catch(e){ console.warn("review", e); return false; }
  }
  // Registrace: povýšit anonymní účet, ať všechno vyzkoušené zůstane
  const regBack = () => location.origin + "/";
  async function regGoogle(){
    if (regBusy) return;
    regBusy = true; lsSet("aloiz-link", "google");
    const { error } = await supabase.auth.linkIdentity({provider:"google", options:{redirectTo: regBack()}}).catch(e => ({error:e}));
    regBusy = false;
    if (error){
      // Propojení není v Supabase zapnuté: aspoň normální přihlášení (vyzkoušené se pak nepřenese)
      console.warn("link", error); lsSet("aloiz-link", "");
      toast(t("trial.linkFail"));
      setTimeout(() => supabase.auth.signInWithOAuth({provider:"google", options:{redirectTo: regBack()}}), 1500);
    }
  }
  async function regEmail(v){
    if (regBusy) return;
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v)){ toast(t(v ? "login.badEmail" : "login.needEmail")); return; }
    regBusy = true; render();
    try{
      if (await reviewLogin(v)) return;
      const r = await supabase.auth.updateUser({email:v, data:{aloiz_lang:getLang()}}, {emailRedirectTo: regBack()});
      if (r.error){
        // Na tenhle e-mail už účet je: pošleme normální přihlašovací odkaz (vyzkoušené se do něj nepřenese)
        if (r.error.code === "email_exists" || /already|exists|registered/i.test(r.error.message || "")){
          const s = await supabase.auth.signInWithOtp({email:v, options:{emailRedirectTo: regBack(), data:{aloiz_lang:getLang()}}});
          if (s.error){ toast(s.error.status === 429 ? t("login.rate") : t("login.fail")); return; }
          regSent = v; lsSet("aloiz-had-account", "1"); toast(t("trial.hadAccount")); return;
        }
        toast(r.error.status === 429 ? t("login.rate") : t("login.fail")); return;
      }
      regSent = v;
    }catch(e){ console.warn(e); toast(t("login.fail")); }
    finally{ regBusy = false; render(); }
  }
  function viewRegister(){
    if (!anon()) return viewToday();
    const root = h("div",{}, header(backBtn(), h("span")),
      h("h1",{class:"h",style:"margin-top:16px"}, t("trial.regTitle")),
      h("p",{class:"lead muted"}, t("trial.regLead")));
    if (regSent){
      root.append(h("div",{class:"card",style:"margin-top:24px"}, h("div",{class:"eyebrow"},t("login.check")),
        h("p",{style:"margin:8px 0 0;line-height:1.45"}, t("trial.sentA"), h("b",{}, regSent), t("trial.sentB")),
        h("button",{class:"btn small",style:"background:transparent;padding:0;margin-top:10px",onclick:()=>{ regSent = ""; render(); }},t("login.other"))));
      return root;
    }
    const em = h("input",{type:"email",id:"reg-email",style:"width:100%",autocomplete:"email",placeholder:t("login.ph"),"aria-label":t("login.email")});
    em.addEventListener("keydown", e => { if (e.key === "Enter") regEmail(em.value.trim()); });
    root.append(
      h("button",{class:"btn ghost",style:"width:100%;margin-top:24px",onclick:regGoogle}, svg(ICON.google), t("login.google")),
      h("div",{class:"or"},t("or")),
      h("div",{class:"card"}, h("label",{class:"eyebrow",for:"reg-email"},t("trial.emailLabel")), em,
        h("button",{class:"btn primary small",style:"margin-top:14px",disabled:regBusy,onclick:()=>regEmail(em.value.trim())}, regBusy ? t("working") + "…" : t("login.send"))),
      h("p",{class:"note",style:"margin-top:18px"}, t("trial.regNote")),
      // Kdo už účet má: přihlásit se do něj (zkouška skončí)
      h("button",{class:"btn ghost small",style:"margin-top:14px",onclick:async()=>{ lsSet("aloiz-trial-ended", "1"); dropSnapshot(); try{ await supabase.auth.signOut(); }catch{} }}, t("trial.haveAcc")),
      h("p",{class:"note",style:"margin-top:24px;text-align:center"}, legalLinks()));
    return root;
  }
  // Účet na zkoušku v Nastavení: registrace, nebo ukončit zkoušku a vše smazat (dvě stejná tlačítka vedle sebe)
  function trialAccount(){
    const body = h("div",{}, h("p",{class:"note",style:"margin:0 0 12px"}, t("trial.accNote")));
    let ask = false;
    const end = h("div",{});
    const draw = () => end.replaceChildren(ask
      ? h("div",{style:"margin-top:4px"}, h("p",{class:"note",style:"margin:0 0 10px"}, t("trial.endQ")),
          h("div",{class:"trialbtns ask"},
            h("button",{class:"btn ghost small",onclick:endTrial}, t("trial.endYes")),
            h("button",{class:"btn ghost small",onclick:()=>{ ask = false; draw(); }}, t("cancel"))))
      : h("div",{class:"trialbtns"},
          h("button",{class:"btn primary small",onclick:()=>go({name:"register"})}, t("trial.accReg")),
          h("button",{class:"btn ghost small",onclick:()=>{ ask = true; draw(); }}, t("trial.end"))));
    draw(); body.append(end, h("p",{class:"note",style:"margin-top:16px"}, legalLinks()));
    return fold("acc", t("acc.title"), t("trial.accSum"), body);
  }
  // Ukončit zkoušku: smazat na serveru a teprve po potvrzení i v telefonu. Když server mazání nepotvrdí, nic nepředstíráme.
  async function endTrial(){
    busy = true; busyText = t("acc.deleting"); render();
    let ok = false;
    try{ const r = await apiFetch("/api/account", {method:"DELETE", quiet:true}); ok = r.ok; }catch(e){ console.warn(e); }
    busy = false;
    if (!ok){ render(); toast(t("trial.endFail")); return; }
    const uid = session?.user?.id || "";
    wipeTrialLocal(uid);
    try{ await supabase.auth.signOut({scope:"local"}); }catch{}
    render();
  }
  // Po registraci: e-mail do profilu (přeposílání e-mailů, WhatsApp) a obnova nabídky Lojzíků
  async function afterUpgrade(){
    lsSet("aloiz-had-account", "1"); lsSet("aloiz-link", ""); regSent = "";
    try{ await apiFetch("/api/account", {method:"POST"}); }catch(e){ console.warn(e); }
    await load(); loadLojzik(); render();
    toast(t("trial.welcome"));
  }
  function offlineBar(){
    const when = offlineAt ? new Date(offlineAt) : null;
    const at = when ? (iso(when) === todayIso() ? "" : fullDate(when) + " ") + String(when.getHours()) + ":" + String(when.getMinutes()).padStart(2,"0") : "";
    return h("div",{class:"offbar",role:"status"}, svg(ICON.cloudOff),
      h("span",{}, !netGone ? t("err.load") : at ? t("off.bar", at) : t("off.barNow"), unsynced() ? " " + t("off.pending") : ""),
      // Při rozdělané úpravě ne: překreslení by smazalo rozepsané
      newsHold(view) ? null : h("button",{class:"btn ghost small",disabled:retryBusy,onclick:retryNow}, t("ex.retry")));
  }
  // Tlačítko Zkusit znovu v liště Bez signálu
  let retryBusy = false;
  async function retryNow(){
    if (retryBusy) return;
    retryBusy = true; render();
    try{
      const reached = await canReachApp();
      if (reached){ netOk = true; await reconnect(); }
      if (offline) netGone = !reached;
    }catch(e){ console.warn("retry", e); }
    finally{ retryBusy = false; }
    if (!newsHold(view)) render();
    if (offline) toast(t(netGone ? "off.barNow" : "err.load"));
  }
  // Signál je zpět: odeslat změny z telefonu a načíst novinky
  let reconnecting = false;
  let offlineCheckTimer = 0, offlineCheckId = 0;
  async function canReachApp(){
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try{
      await fetch("/", {method:"HEAD", cache:"no-store", signal:controller.signal});
      return true;
    }catch{ return false; }
    finally{ clearTimeout(timeout); }
  }
  async function reconnect(){
    if (reconnecting) return;
    reconnecting = true;
    try{
      if (offlineOnly){
        const {data} = await supabase.auth.getSession();
        if (!data.session){ reconnecting = false; return; }
        session = data.session; offlineOnly = false;
      }
      if (!session) return;
      await saving; await load(); render();
      if (!offline) await checkNewRecords();
    }finally{ reconnecting = false; }
  }
  // Dokud se pracuje s uloženým stavem, zkoušet to znovu samo (událost online nepřijde, když telefon o výpadku neví)
  let retryTimer = 0;
  function retrySoon(){
    if (retryTimer) return;
    retryTimer = setTimeout(async () => {
      retryTimer = 0;
      if (!offline || !session) return;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
      if (document.hidden || busy || typing || newsHold(view)){ retrySoon(); return; }
      offTries++;
      if (!loadsRunning) await reconnect();
      if (!offline || !session) return;
      const gone = noSignal() || !(await canReachApp());
      if (!offline || !session) return;
      netGone = gone;
      if (!busy && !newsHold(view)) render(); else retrySoon();
    }, Math.min(60000, 4000 * 2 ** offTries));
  }
  const onOnline = () => { offlineCheckId++; clearTimeout(offlineCheckTimer); offlineCheckTimer = 0; reconnect(); };
  window.addEventListener("online", onOnline);
  const onOffline = () => {
    netOk = false;
    if (!session) return;
    clearTimeout(offlineCheckTimer);
    const checkId = ++offlineCheckId;
    offlineCheckTimer = setTimeout(async () => {
      offlineCheckTimer = 0;
      if (!session || checkId !== offlineCheckId) return;
      const reachable = await canReachApp();
      if (!session || checkId !== offlineCheckId) return;
      if (reachable){ netOk = true; reconnect(); return; }
      if (!offline || !netGone){ offline = true; netGone = true; offlineAt = offlineAt || Date.now(); render(); }
    }, 3000);
  };
  window.addEventListener("offline", onOffline);

  async function loadFamily(){
    let [m, n, sh] = await Promise.all([
      supabase.from("family_members").select("user_id,family_id,self_child_id,display_name,role,kids").order("joined_at"),
      supabase.from("member_names").select("child_id,name"),
      supabase.from("item_shares").select("item_id,token"),
    ]);
    const co = await supabase.rpc("coparent_kids");
    coOn = !co.error; coKids = co.error ? [] : (co.data || []);
    // Bez spuštěného spoluprace.sql chybí sloupce role a kids: načíst po staru
    if (m.error) m = await supabase.from("family_members").select("user_id,family_id,self_child_id,display_name").order("joined_at");
    familyOn = !m.error; // bez spuštěného rodina.sql funguje aplikace po staru
    members = m.error ? [] : (m.data || []);
    sharesOn = !sh.error;
    shares = new Map((sh.error ? [] : sh.data || []).map(r => [r.item_id, r.token]));
    myNames = new Map((n.error ? [] : n.data || []).filter(r => r.name).map(r => [r.child_id, r.name]));
  }
  async function setMyName(c, name){
    const v = name.trim();
    const r = v && v !== c.name
      ? await supabase.from("member_names").upsert({child_id:c.id, name:v}, {onConflict:"user_id,child_id"})
      : await supabase.from("member_names").delete().eq("child_id", c.id);
    if (r.error){ toast(t("err.saveSql")); return; }
    if (v && v !== c.name) myNames.set(c.id, v); else myNames.delete(c.id);
    toast(t("saved")); render();
  }

  // ---------- jazyk ----------
  // Volba na zařízení má přednost. Na novém zařízení bez volby se převezme jazyk z profilu.
  let langChosen = false; try{ langChosen = !!localStorage.getItem("aloiz-lang"); }catch{}
  function syncLang(){
    if (!profile || !("lang" in profile)) return; // sloupec lang v databázi zatím chybí
    if (!langChosen && profile.lang && isLang(profile.lang) && profile.lang !== getLang()){ setLang(profile.lang, true); langChosen = true; return; }
    if (profile.lang !== getLang()) storeLang();
    mailLang();
  }
  // Jazyk i k účtu (user_metadata.aloiz_lang): podle něj Supabase vybere jazyk přihlašovacího e-mailu (docs/prihlasovaci-email)
  async function mailLang(){
    if (!session || offline || offlineOnly || session.user?.user_metadata?.aloiz_lang === getLang()) return;
    try{
      const r = await supabase.auth.updateUser({data:{aloiz_lang:getLang()}});
      if (!r.error && r.data?.user && session) session = {...session, user: r.data.user};
    }catch(e){ console.warn("mail lang", e); }
  }
  async function storeLang(){
    if (!profile || !("lang" in profile)) return;
    const r = await supabase.from("profiles").update({lang: getLang()}).eq("id", profile.id);
    if (!r.error) profile.lang = getLang();
  }
  function changeLang(code){
    const was = getLang();
    setLang(code, true); langChosen = true;
    storeLang(); mailLang(); render();
    if (session && czsk(was) && !czsk(code)) askKeepSchool();
  }
  // Přepnutí z češtiny/slovenštiny jinam: ponechat školní funkce, nebo je schovat?
  function askKeepSchool(){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
    const pick = on => { close(); saveSchoolPref(on); };
    const esc = e => { if (e.key === "Escape") pick(schoolPref() === true); };
    const ov = h("div",{class:"dlgwrap"},
      h("div",{class:"dlg",role:"dialog","aria-modal":"true","aria-labelledby":"czsk-h"},
        h("div",{class:"dlgq",id:"czsk-h"}, t("czsk.askQ")),
        h("p",{class:"dlgnote"}, t("czsk.askNote")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>pick(true)}, t("czsk.keep")),
          h("button",{class:"btn ghost",onclick:()=>pick(false)}, t("czsk.hide")))));
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    document.body.append(ov);
  }
  function langPicker(id, compact){
    return h("select",{id, class: compact ? "langsel" : null, "aria-label": t("lang.label"), onchange:e=>changeLang(e.target.value)},
      LANGS.map(l => h("option",{value:l.code,selected:l.code===getLang(),lang:l.code}, l.name)));
  }

  // Uloží jen to, co se od posledního uložení změnilo
  let saving = Promise.resolve();
  function save(){ saving = saving.then(saveNow, saveNow); return saving; }
  async function saveNow(again){
    const diff = (list, toRow, map) => {
      const rows = list.map(toRow); const now = new Map(rows.map(r => [r.id, JSON.stringify(r)]));
      return { up: rows.filter(r => map.get(r.id) !== now.get(r.id)), del: [...map.keys()].filter(id => !now.has(id)), now };
    };
    const c = diff(state.children, childToRow, synced.children);
    const i = diff(state.items, itemToRow, synced.items);
    const createdIds = new Set(i.up.filter(x => !synced.items.has(x.id)).map(x => x.id));
    const nothing = !c.up.length && !c.del.length && !i.up.length && !i.del.length;
    if (offline || offlineOnly || noSignal()){
      // Bez signálu: změna zůstane v telefonu a odešle se po připojení
      storeSnapshot();
      if (!nothing && !saveNow._warned){ saveNow._warned = true; toast(t("off.savedLocal")); }
      updateBadge(); return;
    }
    try{
      if (c.up.length){ const r = await supabase.from("children").upsert(c.up); if (r.error) throw r.error; }
      if (i.up.length){
        let r = await supabase.from("items").upsert(i.up);
        // Zdroj mezitím uklidil server (den po skončení akce): odkaz na něj zahodíme a uložíme znovu
        if (r.error?.code === "23503"){
          const ids = [...new Set(i.up.map(x => x.source_id).filter(Boolean))];
          const ok = ids.length ? new Set(((await supabase.from("sources").select("id").in("id", ids)).data || []).map(x => x.id)) : new Set();
          i.up.forEach(x => { if (x.source_id && !ok.has(x.source_id)){ x.source_id = null; const it = state.items.find(y => y.id === x.id); if (it) it.sourceId = ""; } });
          r = await supabase.from("items").upsert(i.up);
        }
        if (r.error) throw r.error;
        createdIds.forEach(id => {
          const item = state.items.find(x => x.id === id);
          if (item && !item.userId) item.userId = session?.user?.id||"";
        });
      }
      if (i.del.length){
        // Smazané záznamy do Koše (30 dní). Bez spuštěného kos.sql se smažou jako dřív.
        if (trashOn !== false){
          const rows = i.del.map(id => synced.items.get(id)).filter(Boolean).map(j => { const it = JSON.parse(j); return {id: it.id, item: it}; });
          if (rows.length){ const r = await supabase.from("trash").upsert(rows); if (r.error) trashOn = false; else { trashOn = true; trash = null; } }
        }
        const r = await supabase.from("items").delete().in("id", i.del); if (r.error) throw r.error;
      }
      if (c.del.length){ const r = await supabase.from("children").delete().in("id", c.del); if (r.error) throw r.error; }
      synced = {children: c.now, items: i.now};
      saveNow._warned = false;
    }catch(e){
      console.error(e);
      const net = /fetch|network|load failed/i.test(String(e?.message || e));
      // Jeden nepovedený pokus ještě není offline
      if (net && !noSignal() && again !== true){ await new Promise(done => setTimeout(done, 1200)); return saveNow(true); }
      if (noSignal() || net){ offline = true; netGone = noSignal(); offlineAt = offlineAt || Date.now(); if (!saveNow._warned){ saveNow._warned = true; toast(t("off.savedLocal")); } render(); }
      else toast(t("err.save"));
    }
    storeSnapshot(); updateBadge();
  }

  // ---------- koš ----------
  let trashOn = null, trash = null; // trash: {list, error}
  const TRASH_DAYS = 30;
  async function loadTrash(){
    const since = new Date(Date.now() - TRASH_DAYS * 86400000).toISOString();
    const r = await supabase.from("trash").select("id,item,deleted_at").gte("deleted_at", since).order("deleted_at", {ascending:false}).limit(300);
    if (r.error){ trashOn = false; trash = {list:[], error:true}; render(); return; }
    trashOn = true; trash = {list: r.data || []};
    supabase.from("trash").delete().lt("deleted_at", since).then(() => {}, () => {}); // starší než 30 dní pryč
    render();
  }
  async function restore(row){
    const it = rowToItem(row.item);
    if (it.sourceId){ const r = await supabase.from("sources").select("id").eq("id", it.sourceId).maybeSingle(); if (!r.error && !r.data) it.sourceId = ""; }
    if (!state.items.some(x => x.id === it.id)) state.items.push(it);
    await save();
    if (!synced.items.has(it.id)) return; // uložení se nepovedlo, hlášku už ukázal save
    await supabase.from("trash").delete().eq("id", row.id);
    trash.list = trash.list.filter(x => x.id !== row.id);
    toast(t("trash.restored"), {label:t("show"), fn:()=>openEdit(it)}); render();
  }
  async function trashDrop(row){
    const r = await supabase.from("trash").delete().eq("id", row.id);
    if (r.error){ toast(t("err.saveShort")); return; }
    if (trash) trash.list = trash.list.filter(x => x.id !== row.id);
    toast(t("deleted")); render();
  }
  function viewTrash(){
    if (!trash) loadTrash();
    const root = h("div",{}, header(view.from ? h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(view.from)}, svg(ICON.back)) : backBtn(), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("trash.title")),
      h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:8px 0 0"}, t("trash.note", TRASH_DAYS)));
    if (!trash){ root.append(h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("src.loading"))); return root; }
    if (trash.error){ root.append(h("p",{class:"empty"}, t("trash.off"))); return root; }
    if (!trash.list.length){ root.append(h("p",{class:"empty"}, t("trash.empty"))); return root; }
    const sec = h("section",{class:"sec"});
    trash.list.forEach(row => {
      const it = rowToItem(row.item), c = child(it.childId);
      const row1 = h("div",{class:"trashrow"},
        h("div",{style:"flex:1;min-width:0"},
          h("div",{class:"ttl"}, it.title),
          h("div",{class:"sub"}, [brief({...it, title:""}, prettyDate), groupLabel(it) || whoNames(it), t("trash.when", prettyDate(row.deleted_at.slice(0,10)))].filter(Boolean).join(" · "))),
        ro() ? null : h("button",{class:"btn ghost small",onclick:()=>restore(row)}, t("trash.restore")));
      if (!ro()) moduleRowActions(row1, it.title, t("trash.restore"), ICON.back, () => restore(row), () => trashDrop(row), [], t("trash.delQ"));
      sec.append(row1);
    });
    root.append(sec);
    return root;
  }
  // Z Archivu se zpět vrací do Archivu (uživatel 24. 12.), z menu ≡ na Dnes; focused = klávesnice sama nevyskočí
  const trashLink = () => trashOn === false ? null : h("button",{class:"navcard",onclick:()=>{ trash = null; go({name:"trash", from:{...view, focused:true}}); }}, svg(ICON.trash), h("span",{}, t("trash.title")), svg(ICON.next));

  // ---------- upozornění (Web Push) ----------
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  function keyBytes(b64){ const s = atob((b64 + "=".repeat((4 - b64.length % 4) % 4)).replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from(s, c => c.charCodeAt(0)); }
  function deviceName(){ const u = navigator.userAgent; return /iPhone/.test(u)?"iPhone":/iPad/.test(u)?"iPad":/Android/.test(u)?"Android":/Mac/.test(u)?"Mac":/Windows/.test(u)?"Windows":t("device"); }
  async function currentSub(){ const reg = await navigator.serviceWorker.getRegistration("/"); return reg ? reg.pushManager.getSubscription() : null; }
  // Přes server: zařízení tak připadne účtu, který je tu přihlášený teď (i když ho dřív zapnul jiný účet)
  async function storeSub(sub){
    const j = sub.toJSON();
    const r = await apiFetch("/api/push/sub", {method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({endpoint:j.endpoint, p256dh:j.keys.p256dh, auth:j.keys.auth, device:deviceName()})});
    if (!r.ok) throw new Error("push sub " + r.status);
  }
  async function refreshPush(){
    try{
      const k = await fetch("/api/push/key").then(r => r.json()); pushServer = !!k.key;
    }catch{ pushServer = false; }
    if (!pushSupported()){ pushState = isIos && !standalone() ? "ios-install" : "unsupported"; return; }
    if (Notification.permission === "denied"){ pushState = "denied"; return; }
    try{
      const sub = await currentSub();
      if (sub && Notification.permission === "granted"){ pushState = "on"; await storeSub(sub); }
      else pushState = "off";
    }catch(e){ console.error(e); pushState = "off"; }
  }
  async function enablePush(){
    if (anon()){ openReg(); return; }
    if (!pushSupported()){ go({name:"settings"}); return; }
    busy = true; render();
    try{
      const perm = await Notification.requestPermission();
      if (perm !== "granted"){ pushState = perm === "denied" ? "denied" : "off"; toast(t("push.needPerm")); return; }
      const { key } = await fetch("/api/push/key").then(r => r.json());
      if (!key){ toast(t("push.notReady")); return; }
      const reg = await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready;
      const old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe();
      const sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:keyBytes(key)});
      await storeSub(sub); pushState = "on"; pushTest = null; toast(t("push.on"));
      // Kdo už upozornění jednou zapnul, nepotřebuje nabídku na Dnes ani na dalších zařízeních
      supabase.auth.updateUser({data:{aloiz_push_hint:"1"}}).then(r => { if (!r.error && r.data?.user) session = {...session, user: r.data.user}; }).catch(()=>{});
    }catch(e){ console.error(e); toast(t("push.onFail")); }
    finally{ busy = false; render(); }
  }
  async function disablePush(silent){
    try{
      const sub = await currentSub();
      if (sub){ await supabase.from("push_subs").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
    }catch(e){ console.error(e); }
    pushState = pushSupported() && Notification.permission !== "denied" ? "off" : pushState;
    if (!silent){ toast(t("push.offHere")); render(); }
  }
  // Zkouška: pošle upozornění a řekne, jak to dopadlo právě na tomto zařízení
  async function testPush(){
    pushTest = null;
    try{
      const sub = await currentSub().catch(() => null);
      if (!sub || Notification.permission !== "granted"){
        pushState = Notification.permission === "denied" ? "denied" : "off";
        toast(t("push.notHere")); render(); return;
      }
      await storeSub(sub).catch(e => console.error(e));
      const r = await apiFetch("/api/push/test", {method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({endpoint: sub.endpoint})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok){ toast(j.error === "not_configured" ? t("push.notReady") : t("push.testFail")); return; }
      if (j.here === "ok"){ pushTest = {kind:"ok", others: j.others || 0}; toast(t("push.testSent")); }
      else if (j.here === "gone"){
        try{ await sub.unsubscribe(); }catch{}
        pushState = "off"; pushTest = {kind:"gone"}; toast(t("push.hereGone"));
      }
      else { pushTest = {kind:"fail", code: j.code}; toast(t("push.hereFail")); }
      render();
    }catch{ toast(t("push.testFail")); }
  }
  // Ukáže upozornění rovnou z prohlížeče, bez serveru: pozná se tak, jestli ho neblokuje systém
  async function localTestPush(){
    try{
      const reg = await navigator.serviceWorker.getRegistration("/");
      if (!reg) throw new Error("no sw");
      await reg.showNotification(t("push.localTitle"), {body: t("push.localBody"), tag: "local-test", renotify: true, ...(/Android/i.test(navigator.userAgent) ? {} : {icon: "/icon-512.png"}), badge: "/badge.png"});
      toast(t("push.localDone"));
    }catch(e){ console.error(e); toast(t("push.testFail")); }
  }
  function platform(){
    const u = navigator.userAgent;
    return isIos ? "Ios" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : "Win";
  }
  // Výsledek zkoušky a návod, co zkontrolovat, když nic nevyskočilo
  function pushTestBox(){
    if (!pushTest) return null;
    const box = h("div",{class:"pushhelp",role:"status"});
    const closeRow = () => h("div",{class:"links pushclose"}, h("button",{onclick:()=>{ pushTest = null; render(); }}, t("close")));
    if (pushTest.kind === "ok") box.append(h("p",{class:"note"}, t("push.hereOk", pushTest.others)));
    else if (pushTest.kind === "gone"){ box.append(h("p",{class:"note"}, t("push.hereGoneLong")), closeRow()); return box; }
    else box.append(h("p",{class:"note"}, t("push.hereFailLong") + (pushTest.code ? " (" + pushTest.code + ")" : "")));
    box.append(h("b",{}, t("push.missTitle")),
      h("p",{class:"note"}, t("push.missIntro")),
      h("div",{class:"links",style:"margin:0 0 10px"}, h("button",{onclick:localTestPush}, t("push.localBtn"))),
      h("ol",{}, ...String(t("push.steps" + platform())).split("|").map(x => h("li",{}, x))),
      closeRow());
    return box;
  }
  // Místo nastavení jen upozornění a tlačítko Zobrazit (v jiném jazyce než cs/sk)
  function schoolHidden(key, title){
    return fold(key, title, t("czsk.sum"), h("div",{},
      h("p",{class:"note",style:"margin:0"}, t("czsk.note")),
      h("button",{class:"btn ghost small",style:"margin-top:12px",onclick:()=>{ openOnly(key); saveSchoolPref(true); }}, t("czsk.show"))));
  }
  async function saveSchoolPref(on){
    const r = await supabase.auth.updateUser({data:{aloiz_school: on}}).catch(e => ({error:e}));
    if (r.error){ console.error(r.error); toast(t("err.saveShort")); render(); return; }
    if (r.data?.user) session = {...session, user: r.data.user};
    render();
  }
  function holidaySection(){
    if (!schoolOn()) return schoolHidden("hol", holT("title"));
    const cur = district();
    const opts = (val, none) => [h("option",{value:"",selected:!val,disabled:true}, holT("pick")),
      ...districtOptions().map(d => h("option",{value:d,selected:val===d}, d)),
      h("option",{value:"none",selected:val==="none"}, none)];
    // Starší databáze bez okresu u dětí: jeden okres pro celou rodinu
    if (!kidDistOn){
      const sel = h("select",{id:"set-district",onchange:e=>{ saveNotify({district:e.target.value}); render(); }},
        opts(cur, holT("none")), h("option",{value:"off",selected:cur==="off"}, holT("off")));
      const sum = cur === "off" ? holT("sumOff") : cur === "none" ? holT("sumNone") : cur || holT("sumPick");
      return fold("hol", holT("title"), sum, h("div",{},
        h("label",{class:"f",for:"set-district",style:"margin:0 0 10px"}, holT("district")), sel,
        h("p",{class:"note"}, holT("note"))));
    }
    const on = cur !== "off";
    const kids = schoolKids();
    // U dítěte bez vlastního okresu se ukáže okres z dřívějšího nastavení pro celou rodinu
    const own = c => c.district || (isDistrict(cur) ? cur : "");
    const body = h("div",{},
      h("div",{class:"nopt",style:"margin-top:0"},
        h("input",{type:"checkbox",class:"switch",id:"hol-on",checked:on,onchange:e=>{ saveNotify({district: e.target.checked ? (isDistrict(cur) ? cur : "none") : "off"}); render(); }}),
        h("label",{for:"hol-on"}, holT("show"))));
    if (on && kids.length){
      // Vždy kompaktně: jméno a okres na jednom řádku (uživatel 3. 12.)
      const list = h("div",{class:"holkids"});
      kids.forEach(c => list.append(h("div",{class:"holkid"},
        h("label",{for:"dist-"+c.id}, h("span",{class:"dot",style:"background:"+mc(c.color)}), h("span",{class:"holname"}, nm(c))),
        h("select",{id:"dist-"+c.id,class:"langsel",disabled:ro(),onchange:e=>{ c.district = e.target.value; save(); render(); }}, opts(own(c), holT("none"))))));
      body.append(list);
      body.append(h("p",{class:"note"}, holT("kidsNote")));
    }
    const sum = !on ? holT("sumOff") : kids.map(c => nm(c) + ": " + (own(c) === "none" ? holT("sumNone").toLowerCase() : own(c) || "–")).join(", ") || holT("title");
    return fold("hol", holT("title"), sum, body);
  }
  // Záznamy dětí i u rodičů: u každého dítěte přepínače Úkoly a Události, uloží se k účtu
  function kidsParentsSection(){
    const kids = schoolKids();
    if (!kids.length) return null;
    const label = c => kpOn(c.id,"tasks") && kpOn(c.id,"events") ? t("kp.both") : kpOn(c.id,"tasks") ? t("kp.tasks") : kpOn(c.id,"events") ? t("kp.events") : "";
    const on = kids.filter(c => label(c));
    const sum = on.length ? on.map(c => nm(c) + ": " + label(c).toLowerCase()).join(", ") : t("kp.off");
    const toggle = (c, k) => {
      const all = {...kidsToParents()};
      all[c.id] = {...(all[c.id] || {}), [k]: !kpOn(c.id, k)};
      saveKidsParents({kids: all});
    };
    const list = h("div",{class:"holkids"});
    kids.forEach(c => list.append(h("div",{class:"holkid"},
      h("label",{}, h("span",{class:"dot",style:"background:"+mc(c.color)}), h("span",{class:"holname"}, nm(c))),
      h("div",{class:"seg small kpseg",role:"group","aria-label":nm(c)},
        ["tasks","events"].map(k => h("button",{type:"button","aria-pressed":String(kpOn(c.id, k)),onclick:()=>toggle(c, k)}, t(k === "tasks" ? "kp.swTasks" : "kp.swEvents")))))));
    return fold("kp", t("kp.title"), sum, h("div",{},
      h("p",{class:"note",style:"margin:0"}, t("kp.note")), list));
  }
  async function saveKidsParents(v){
    const r = await supabase.auth.updateUser({data:{aloiz_kids_parents: v}}).catch(e => ({error:e}));
    if (r.error){ console.error(r.error); toast(t("err.saveShort")); render(); return; }
    if (r.data?.user) session = {...session, user: r.data.user};
    toast(t("saved")); render();
  }
  async function saveNotify(patch){
    Object.assign(profile, patch);
    const r = await supabase.from("profiles").update(patch).eq("id", profile.id);
    if (r.error){ console.error(r.error); toast(t("err.saveShort")); } else toast(t("saved"));
  }

  // ---------- AI ----------
  async function blobToBase64(blob){
    const buf = new Uint8Array(await blob.arrayBuffer()); let s = "";
    for (let k = 0; k < buf.length; k += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(k, k + 0x8000));
    return btoa(s);
  }
  // Zmenší fotku na rozumnou velikost (rychlejší a levnější čtení)
  async function shrinkImage(file){
    try{
      const bmp = await openImage(file);
      const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width*scale); c.height = Math.round(bmp.height*scale);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.85));
      return {media_type:"image/jpeg", data: await blobToBase64(blob)};
    }catch(e){
      if (/^image\/(jpeg|png|webp|gif)$/.test(file.type) && file.size < 3_000_000) return {media_type:file.type, data: await blobToBase64(file)};
      throw Object.assign(new Error("image"), {code:"image_rejected"});
    }
  }
  function kidsForAi(){ return state.children.map(c => ({id:c.id, name:c.name, cls:c.cls||"", school:c.school||"",
    nicks:[c.nicks, myNames.get(c.id)].filter(Boolean).join(", "), self:isSelf(c), adult:isAdult(c)})); }
  // Uložené položky, které může zpráva zopakovat, změnit nebo zrušit. K událostem může patřit nový úkol (kytka na besídku).
  function eventsForAi(){
    const from = addDays(todayIso(), -1);
    const live = i => isRepeat(i.repeat) ? (!i.until || i.until >= from) : (!i.date ? isTask(i) : (i.endDate || i.date) >= from);
    return state.items.filter(i => live(i) && !doneTask(i) && !isAnn(i) && !isGift(i)) // narozeniny by vytlačily skutečné akce
      .sort((a,b) => (a.date||"9999").localeCompare(b.date||"9999")).slice(0, 100)
      .map(i => ({id:i.id, title:i.title, date:i.date||"", childId:i.childId||"", type:i.type, time:i.time||"", place:i.place||"", repeat:i.repeat||"", until:i.until||"",
        endDate:i.endDate||"", endTime:i.endTime||""}));
  }

  // Fotky zmenšené, PDF jak jsou (pro AI) + co se uloží ke zdroji
  async function prepFiles(files){
    const images = [], pdfs = [], keep = [];
    for (const f of files || []){
      if (isPdf(f)){
        if (f.size > MAX_PDF_BYTES) throw Object.assign(new Error("pdf"), {code:"pdf_big"});
        pdfs.push({data: await blobToBase64(f), name: f.name || ""}); keep.push({blob:f, type:"application/pdf", name:f.name||"dokument.pdf"});
      } else { const [im, day] = await Promise.all([shrinkImage(f), photoDay(f)]); images.push({...im, ...(day && day <= todayIso() ? {day} : {})}); // den fotky pro zápis do Kroniky, zmenšením by se ztratil
        keep.push({blob: base64ToBlob(im.data, im.media_type), type:im.media_type, name:f.name||"fotka"}); }
    }
    return {images, pdfs, keep};
  }
  async function extract(args){
    let {text, note, files, source, voice, sourceId: reuse, review, bg, job, target} = args;
    const stop = msg => { if (job) bgEnd(job, msg); else toast(msg); };
    if (netDown()){ stop(t("off.ai")); return; }
    // Zkouška bez registrace: jediný Lojzík a jen rozumně velká zpráva (server to hlídá znovu, lib/trial.ts)
    let human = "";
    if (anon()){
      if (lojzik?.trial && lojzik.left <= 0){ openReg("ai"); return; }
      if ((files?.length || 0) > 1 || String(text || "").length > TRIAL_CHARS || String(note || "").length > 500
        || (files || []).some(f => isPdf(f) && f.size > TRIAL_PDF)){ toast(t("aiErr.trial_big")); return; }
      busy = true; busyText = t("busy.msg"); render();
      human = await humanToken();
    }
    // Limit velikosti pro všechny (server to hlídá znovu i se stranami PDF, lib/msg-limits.ts)
    if (tooLong(text, note, files)){ stop(t("aiErr.too_long")); return; }
    // Na pozadí (z Přidat, ne ve zkoušce bez registrace): čte server, apka se hned vrátí na Dnes
    if (bg && !anon()){
      const label = files?.length ? (files.some(f => isPdf(f)) ? t("busy.pdf") : t("busy.photo")) : t("bg.text");
      if (job) bgLabel(job, label); else job = bgStart(label);
      if (files?.length && staged.some(x => files.includes(x.file))) clearStaged();
      if (view.name === "add") go({name:"today"});
      if (target === "tt" && files?.length){ ttFrom({text, note, files, source}, "", job); return; }
      sendBg({text, note, files, source, voice, target}, job);
      return;
    }
    // Přečíst znovu: stejně jako přidávání – apka je na Dnes, nahoře řádek „Hledám události…“, pak výsledek
    const rr = !!reuse && !anon();
    if (rr){ if (job) bgLabel(job, t("bg.text")); else job = bgStart(t("bg.text")); if (view.name !== "today") go({name:"today"}); }
    else { busy = true; busyText = files?.length ? (files.some(f => isPdf(f)) ? t("busy.pdf") : t("busy.photo")) : t("busy.msg"); render(); }
    try{
      const {images, pdfs, keep} = await prepFiles(files);
      const res = await apiFetch("/api/extract", {method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({text: text||"", note: note||"", images, pdfs, kids: kidsForAi(), events: eventsForAi(), lang: getLang(),
          kind: pdfs.length ? "pdf" : images.length ? "foto" : voice ? "hlas" : "text", label: source||"", ...(anon() ? {human} : {})})});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error("api"), {code: out.error || (res.status === 413 ? "too_big" : "failed"), pages: out.pages, max: out.max});
      const found = out.items || [];
      let sourceId = null;
      if (reuse) sourceId = reuse;
      else if (out.sourceId) sourceId = out.sourceId; // zkouška: zdroj už uložil server k účtence, předplatnému nebo autu
      else if (found.length){
        busyText = t("busy.source"); render();
        const kind = pdfs.length ? "pdf" : images.length ? "foto" : voice ? "hlas" : "text";
        sourceId = await createSource({kind, label: source, note: note||"", body: text||"", files: keep});
        // Přehled Lojzíků: z použití AI odkaz na to, co se četlo
        if (sourceId && out.usage) supabase.from("ai_usage").update({source_id: sourceId}).eq("id", out.usage).then(() => {}, () => {});
      }
      loadLojzik();
      busy = false; if (!reuse) clearStaged();
      // Zkouška v testovacím období: server rovnou uložil účtenku, předplatné nebo záznam auta
      if (out.rc || out.sb || out.car){
        if (out.rc) invalidateReceipts();
        if (out.sb) subs = null;
        if (out.car) cars = null;
        await saving; await load();
        toast([out.rc ? t("rc.saved", out.rc) : "", out.sb ? t(out.rc ? "sb.savedShort" : "sb.saved", out.sb) : "", out.car ? t("car.saved", out.car) : ""].filter(Boolean).join(" · "));
        if (!found.length){ go({name:"today"}); openReg("saved"); return; }
      }
      if (rr && review){ bgEnd(job, found.length ? "" : t("nothingFound")); if (found.length) startReview(found, source, null, sourceId); return; }
      if (rr){ await afterExtract(found, source, sourceId, job); return; }
      if (review){ if (!found.length){ toast(t("nothingFound")); render(); } else startReview(found, source, null, sourceId); }
      else afterExtract(found, source, sourceId);
    }catch(e){
      busy = false;
      const known = ["rate_limited","image_rejected","refused","pdf_big","too_big","not_allowed","login","no_lojzik","trial_big","trial_busy","trial_bot","trial_off","too_long"];
      if (e?.code === "no_lojzik") loadLojzik();
      if (e?.code === "no_lojzik" && anon()){ render(); openReg("ai"); return; }
      if (rr){
        if (known.includes(e?.code)) bgEnd(job, errText(e), null, true);
        else bgFail(job, () => extract({...args, job: bgStart(t("bg.text"))}));
        return;
      }
      toast(known.includes(e?.code) ? errText(e) : t("aiErr.failed")); render();
    }
  }
  // Jen položka, u které si AI ničím nejistá není, se smí uložit bez kontroly
  const certain = i => (!!child(i.childId) || (!!i.forParents && parentsOn) || (!!i.forKids && kidsOn)) && !i.uncertain && (i.type !== "udalost" || !!i.date);
  const autoTypes = () => Array.isArray(profile?.auto_types) ? profile.auto_types : [];
  const approvalTypes = () => Array.isArray(profile?.approval_types) ? profile.approval_types : [];
  const captureMode = k => autoTypes().includes(k) ? "direct" : approvalTypes().includes(k) ? "approval" : "dot";
  function toItem(i, source, sourceId, now){
    return {id:i.id || uid(), userId:session?.user?.id||"", childId:i.childId, forParents: parentsOn && !!i.forParents, forKids: kidsOn && !!i.forKids, type:i.type, title:(i.title||"").trim()||t("untitled"), date:i.date||"", time:i.time||"",
      ...cleanEnd({type:i.type, date:i.date||"", time:i.time||"", endDate:i.endDate||"", endTime:i.endTime||""}),
      place:i.place||"", note:i.note||"", done:false, createdAt:now, source, repeat:i.repeat||"", until:i.until||"", skip:[],
      parentId:i.parentId||"", sourceId:sourceId||"", remind:i.remind||"", kind: i.type === "ukol" ? i.kind||"" : "", pay: i.kind === "pay" || i.kind === "parcel" ? i.pay||null : null, doneDates:[]};
  }
  // Položka od AI: když míří na uloženou položku, která už neexistuje, je to nová položka (zrušení se zahodí)
  const byIdItem = id => state.items.find(i => i.id === id);
  function settle(x){
    const i = {...x, type: x.type === "donest" ? "ukol" : x.type, id: x.id || uid(), parentId: x.parentId || "",
      childId: child(x.childId) ? x.childId : (state.children.length === 1 ? state.children[0].id : ""),
      action: x.action || "new", matchId: x.matchId || "", change: x.change || "", occurrence: x.occurrence || ""};
    if (i.action !== "new" && !byIdItem(i.matchId)){ if (i.action === "cancel") return null; i.action = "new"; i.matchId = ""; }
    return i;
  }
  // Provede změnu nebo zrušení uložené položky. Vrací true, když se něco změnilo.
  function applyChange(i, source, sourceId, now){
    const old = byIdItem(i.matchId); if (!old) return false;
    const plan = planChange(i, old);
    if (plan.remove){
      // Se zrušenou akcí zmizí i nehotové úkoly k ní (svačina na výlet). Hotové zůstanou bez vazby.
      state.items = state.items.filter(x => x.id !== old.id && !(x.parentId === old.id && !x.done));
      state.items.forEach(x => { if (x.parentId === old.id) x.parentId = ""; });
      return true;
    }
    if (plan.skip) old.skip = [...new Set([...(old.skip||[]), plan.skip])];
    if (plan.patch) Object.assign(old, {...plan.patch, until: plan.patch.until || old.until}, sourceId ? {sourceId} : {});
    if (plan.add) state.items.push(toItem({...i, ...plan.add, id: i.id || uid(), type: old.type}, source, sourceId, now));
    return true;
  }
  const linkedTasks = id => state.items.filter(x => x.parentId === id && !x.done).length;
  // ---------- kontrola později ----------
  // Značka v items.review: "" = zkontrolováno, jinak druh[@datum][:text]
  // druh: new (nové), who (nevěděl jsem pro koho), dup (možná dvakrát), change (upravil jsem), cancel (podle zprávy zrušeno)
  function parseReview(s){
    const m = /^(\w+)(?:@(\d{4}-\d\d-\d\d))?(?::([\s\S]*))?$/.exec(s || "");
    const text = (m?.[3] || "").trim();
    return m ? {k:m[1], occ:m[2] || "", text: isNoDateCs(text) ? t("review.noDate") : text} : {k:"", occ:"", text:""};
  }
  const mark = (k, text, occ) => k + (occ ? "@" + occ : "") + (text ? ":" + String(text).replace(/\s+/g, " ").trim().slice(0, 300) : "");
  const fallbackWho = () => (child(selfId()) ? selfId() : "") || state.children[0]?.id || "";
  const unchecked = () => checkOn && !ro()
    ? state.items.filter(inCheck)
    : [];
  // Běžný nový záznam s tečkou se nekontroluje; nejistý (AI k němu napsala, co neví) ano
  function inCheck(i){
    const r = parseReview(i.review);
    return !!r.k && (r.k !== "new" || !!r.text || captureMode(i.type) === "approval");
  }
  // Co Aloiz vyčetl, uloží rovnou se značkou do prvního otevření. Zrušení nic nemaže, jen označí záznam.
  function storeFound(list, source, sourceId, now){
    let n = 0;
    for (const i of list){
      if (i.action === "same") continue;
      const old = i.action !== "new" ? byIdItem(i.matchId) : null;
      if (i.action === "cancel" && old){
        old.review = mark("cancel", i.change, isRepeat(old.repeat) && i.occurrence ? i.occurrence : ""); n++; continue;
      }
      if (i.action === "update" && old && applyChange(i, source, sourceId, now)){
        const added = i.id !== old.id ? byIdItem(i.id) : null;
        (added || old).review = mark("change", i.change); n++; continue;
      }
      if (i.action === "cancel") continue;
      // Kde není poznat, pro koho to je, patří záznam tomu, kdo ho zadal („Já“), bez upozornění
      const it = toItem({...i, childId: i.childId || (i.forParents || i.forKids ? "" : fallbackWho())}, source, sourceId, now);
      const duplicate = findDup(it, state.items);
      it.review = duplicate ? mark("dup") : captureMode(i.type) === "direct" && certain(i) ? "" : mark("new", i.uncertain);
      state.items.push(it); n++;
    }
    return n;
  }
  // Po členech: komu jsem to nově přidal a kdo to už měl z dřívějška (např. „Nově přidáno: Anička. Už z dřívějška: Já, Kubík.“)
  function whoSummary(added, same){
    const who = i => groupLabel(i) || whoNames(i);
    const names = l => [...new Set(l.map(who).filter(Boolean))].join(", ");
    const a = names(added), had = names(same.map(i => byIdItem(i.matchId) || i));
    return [a ? t("sum.added", a) : "", had ? t("sum.had", had) : ""].filter(Boolean).join(" ");
  }
  function okItem(it){ it.review = ""; }
  // Zrušení potvrzené rodičem: smaže akci i nehotové úkoly k ní, u opakované jen vynechá termín
  function doCancel(it, occ){
    if (occ){ it.skip = [...new Set([...(it.skip||[]), occ])]; it.review = ""; toast(t("del.skipped")); }
    else {
      state.items = state.items.filter(x => x.id !== it.id && !(x.parentId === it.id && !x.done));
      state.items.forEach(x => { if (x.parentId === it.id) x.parentId = ""; });
      toast(t("deleted"));
    }
    save(); render();
  }
  // Záznamy modulů ke kontrole (účtenky, předplatné, auto), které AI uložila sama
  function modsLoad(){
    if (ro()) return;
    if (receiptsOn() && !receipts) loadReceipts();
    if (subsOn() && !subs) loadSubs();
    if (carOn() && !cars) loadCars();
  }
  const modsUnchecked = () => ro() ? [] : [...rcUnchecked().map(x => ({mod:"rc", x})), ...sbUnchecked().map(x => ({mod:"sb", x})), ...carUnchecked().map(x => ({mod:"car", x}))];
  let checkFinishPending = false, checkRefreshing = false;
  function finishCheckIfEmpty(afterAction=false){
    if (view.name !== "check") return;
    if (afterAction) checkFinishPending = true;
    if (!checkFinishPending || unchecked().length) return;
    if ((receiptsOn() && !receipts) || (subsOn() && !subs) || (carOn() && !cars)) return;
    if (modsUnchecked().length || inboxCount()) { checkFinishPending = false; return; }
    checkFinishPending = false;
    go({name:"today"});
  }
  // Události a úkoly ke schválení (a školní zprávy) čekají v inboxu, dokud je rodič nepotvrdí
  const inboxCount = () => ro() ? 0 : inbox.flatMap(b => b.items || []).filter(x => x && notHoliday(x)).length;
  const waitingInCheck = () => unchecked().length + modsUnchecked().length + inboxCount() > 0;
  function checkNav(){
    modsLoad();
    const n = unchecked().length + modsUnchecked().length; if (!n) return null;
    return h("button",{class:"navcard checknav",onclick:()=>go({name:"check"})},
      h("i",{class:"revdot"}), h("span",{}, t("check.title")), h("span",{class:"muted cnt"}, String(n)), svg(ICON.next));
  }
  const modName = ({mod, x}) => mod === "rc" ? t("check.rc") : mod === "sb" ? t(isAdv(x) ? "check.adv" : "check.sb") : t("check.car");
  // Karta záznamu modulu v Ke kontrole: co AI zapsala do účtenek, předplatného nebo auta (uživatel 17. 12.)
  function modCheckCard(m){
    const x = m.x, btn = (cls, label, fn) => h("button",{class:"btn small " + cls,onclick:fn}, label);
    const from = {name:"check"};
    let title = "", sub = [], open, ok, del, warn = null, extra = null;
    if (m.mod === "rc"){
      title = x.product || x.shop || t("check.rc");
      sub = [x.shop && x.product ? x.shop : "", rcDate(x.bought), rcMoney(x)];
      ok = () => x.approval_required ? rcApprove(x) : rcSeen(x); open = () => { rcSeen(x); if (view.name === "check") checkFinishPending = true; go({name:"receipt", id:x.id, from}); };
      del = () => delReceipt({del:true, from}, x);
    } else if (m.mod === "sb"){
      title = x.name || modName(m);
      sub = [x.amount ? money(Number(x.amount), x.currency || "CZK", locale()) : "", isAdv(x) ? rcDate(sbNext(x)) : ""];
      ok = () => x.approval_required ? sbApprove(x) : sbSeen(x); open = () => { sbSeen(x); if (view.name === "check") checkFinishPending = true; go({name:"sub", id:x.id, from}); };
      del = () => delSub({del:true, from}, x);
    } else {
      const car = cars.list.find(c => c.id === x.car_id);
      title = x.title || t("car.k." + x.kind);
      sub = [car ? (car.name || car.plate || t("car.defName")) : "", carDate(x.day), x.km ? ltr(carNum(x.km) + " km") : "", x.price ? carMoney(x.price, x.currency) : ""];
      ok = () => x.approval_required ? carApprove(x) : carSeen(x); open = () => { carSeen(x); if (view.name === "check") checkFinishPending = true; go({name:"car", id:x.car_id || "", mode:"log", logId:x.id, from:"check"}); };
      del = () => carLogDrop(x, from);
      if (!x.car_id && cars.list.length > 1){
        warn = h("div",{class:"warntext top"}, t("car.which"));
        extra = h("div",{class:"chips",style:"margin-top:10px;display:flex;flex-wrap:wrap;gap:8px"},
          cars.list.map(c => h("button",{class:"btn ghost small",onclick:()=>{ carSeen(x); carAssign(x, c); }}, c.name || c.plate || t("car.defName"))));
      }
    }
    const card = h("article",{class:"card tapcard" + (warn ? " warncard" : ""),onclick:e=>{ if (!e.target.closest("button,a,input,select,textarea")) open(); }},
      h("div",{style:"display:flex;justify-content:space-between;align-items:center;gap:8px"}, h("span",{class:"pill"}, modName(m))),
      warn,
      h("div",{class:"ttl",style:"margin-top:10px"}, title),
      sub.filter(Boolean).length ? h("div",{class:"sub"}, sub.filter(Boolean).join(" · ")) : null,
      extra,
      h("div",{class:"checkbtns"},
        btn("primary", t("check.ok"), () => { ok(); render(); finishCheckIfEmpty(true); }),
        btn("ghost", t("review.edit"), open),
        btn("ghost", t("check.del"), () => askModDelete(title, del))));
    swipeDeleteAction(card, () => askModDelete(title, del));
    return card;
  }
  function askModDelete(title, fn, q){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true"},
        h("div",{class:"dlgico"}, svg(ICON.trash)),
        h("div",{class:"dlgq"}, q || t("del.confirm")),
        h("div",{class:"dlgttl"}, title),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); fn(); }}, t("yes")),
          h("button",{class:"btn ghost",onclick:close}, t("no")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  function viewCheck(){
    const root = h("div",{}, header(backBtn(), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("check.title")),
      checkRefreshing ? h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:8px 0 0"}, t("loading")) : null);
    if (checkRefreshing) return root;
    modsLoad();
    const list = unchecked().sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
    const mods = modsUnchecked(), waiting = ro() ? [] : inboxCards();
    if (list.length) root.append(h("p",{style:"font-size:17px;line-height:1.4;margin:8px 0 0"}, foundCounts(list)));
    root.append(h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:8px 0 0"}, list.length || mods.length ? t("check.sub") : waiting.length ? t("check.waiting") : t("check.empty")));
    root.append(...waiting);
    if (!list.length && !mods.length) return root;
    // Po zdrojích (fotka, e-mail, hlasová zpráva…), nejnovější nahoře; záznamy modulů u téhož dokladu
    const groups = new Map();
    const group = k => { if (!groups.has(k)) groups.set(k, {items:[], mods:[], at:0}); return groups.get(k); };
    list.forEach(i => { const g = group(i.sourceId || "s:" + (i.source || "")); g.items.push(i); g.at = Math.max(g.at, i.createdAt || 0); });
    mods.forEach(m => { const g = group(m.x.source_id || "m:" + m.x.id); g.mods.push(m); g.at = Math.max(g.at, Date.parse(m.x.created_at || "") || 0); });
    const who = c => c ? [h("span",{class:"dot",style:"background:"+mc(c.color)}), nm(c)] : null;
    for (const g of [...groups.values()].sort((a,b) => b.at - a.at)){
      const items = g.items, f = items[0];
      const srcId = f ? f.sourceId : (g.mods[0].x.source_id || "");
      const label = f ? (srcLabel(f.source) || t("src.manual")) : modName(g.mods[0]);
      const sec = h("section",{class:"sec"},
        h("div",{class:"checksrc"}, h("span",{class:"eyebrow"}, label),
          srcId ? h("button",{class:"linkbtn chiplink",onclick:()=>go({name:"source", id:srcId, from:{name:"check"}})}, t("src.show")) : null));
      const stack = h("div",{class:"stack",style:"margin-top:10px"});
      items.forEach(it => {
        const r = parseReview(it.review), c = child(it.childId);
        const cancel = r.k === "cancel";
        const noDate = it.type === "udalost" && !it.date;
        const warn = cancel || r.k === "dup" || r.k === "who" || noDate || (r.k === "new" && r.text);
        const n = cancel && !r.occ ? linkedTasks(it.id) : 0;
        const btn = (cls, label, fn) => h("button",{class:"btn small " + cls,onclick:fn}, label);
        // Klepnutí kamkoli do záznamu (mimo tlačítka) otevře úpravu
        const card = h("article",{class:"card tapcard"+(warn?" warncard":""),onclick:e=>{ if (!cancel && !e.target.closest("button,a,input,select,textarea")) openEdit(it); }},
          h("div",{style:"display:flex;justify-content:space-between;align-items:center;gap:8px"},
            h("span",{class:"pill"}, cancel ? t("review.cancelPill") : r.k === "change" ? t("review.changePill") : typeName(it.type)),
            h("div",{style:"display:flex;align-items:center;gap:8px;font-size:13px"}, groupLabel(it) ? [h("span",{class:"dot",style:"background:var(--muted)"}), groupLabel(it)] : who(c))),
          // Zlatý rámeček = něco tu chce tvou pozornost; proč, je napsané hned nahoře
          cancel ? h("div",{class:"warntext top"}, r.occ ? t("check.cancelOcc", prettyDate(r.occ)) : t("check.cancelDel") + (n ? " " + t("review.cancelTasks", n) : "")) : null,
          r.k === "dup" ? h("div",{class:"warntext top"}, t("check.dup")) : null,
          r.k === "who" ? h("div",{class:"warntext top"}, t("check.who", c ? nm(c) : "")) : null,
          noDate ? h("div",{class:"warntext top"}, t("review.noDate")) : null,
          r.k === "new" && r.text && !(noDate && r.text === t("review.noDate")) ? h("div",{class:"warntext top"}, r.text) : null,
          h("div",{class:"ttl",style:"margin-top:10px"}, it.title),
          h("div",{class:"sub"}, brief({...it, title:"", date: r.occ || it.date}, prettyDate)),
          r.k === "change" && r.text ? h("p",{class:"note",style:"margin:10px 0 0"}, t("check.changed", r.text)) : null,
          cancel && r.text ? h("p",{class:"note",style:"margin:10px 0 0"}, r.text) : null,
          it.note && !cancel ? h("p",{class:"note",style:"margin:10px 0 0"}, it.note) : null,
          cancel ? null : ttImpact(it, {id:"h"+it.id, occ:r.occ, onEnd:ro() ? null : () => { save(); render(); }}),
          h("div",{class:"checkbtns"},
            cancel ? [btn("primary", r.occ ? t("check.cancelOccYes") : t("check.cancelYes"), () => { doCancel(it, r.occ); finishCheckIfEmpty(true); }),
                      btn("ghost", t("check.keep"), () => { okItem(it); save(); render(); finishCheckIfEmpty(true); })]
                   : [btn("primary", t("check.ok"), () => { okItem(it); save(); render(); finishCheckIfEmpty(true); }),
                      btn("ghost", t("review.edit"), () => { checkFinishPending = true; openEdit(it, true); }),
                      btn("ghost", t("check.del"), () => askDelete(it))]));
        if (!cancel && !ro()) swipeDeleteAction(card, () => askDelete(it));
        stack.append(card);
      });
      g.mods.forEach(m => stack.append(modCheckCard(m)));
      sec.append(stack); root.append(sec);
    }
    return root;
  }

  // job: Přečíst znovu – výsledek ukáže řádek nahoře na Dnes místo okna
  async function afterExtract(found, source, sourceId, job){
    const none = () => { if (job) bgEnd(job, t("nothingFound")); else toast(t("nothingFound")); render(); };
    if (!found.length){ none(); return; }
    const list = found.map(settle).filter(Boolean).filter(notHoliday);
    if (!list.length){ none(); return; }
    // Sdílení nebo nahrání hned po spuštění (data ještě z telefonu): ověřit podporu značky do prvního otevření
    if (!checkOn){ const r = await supabase.from("items").select("review").limit(1); if (!r.error) checkOn = true; }
    if (checkOn && state.children.length){
      const same = list.filter(i => i.action === "same");
      same.forEach(i => { const o = byIdItem(i.matchId); if (o && !o.sourceId && sourceId) o.sourceId = sourceId; });
      const approval = list.filter(i => i.action === "new" && captureMode(i.type) === "approval");
      const toSave = list.filter(i => !approval.includes(i));
      const n = storeFound(toSave, source, sourceId, Date.now());
      if (n || same.length) await save();
      if (!n && !approval.length){
        if (!same.length){ none(); return; }
        if (job){ bgEnd(job, t("allKnown")); render(); return; }
        const o = byIdItem(same[0].matchId);
        toast(t("allKnown") + " " + whoSummary([], same), o ? {label:t("show"), fn:()=>openEdit(o)} : undefined);
        dropSourceIfUnused(sourceId); render(); return;
      }
      if (approval.length){
        const r = await apiFetch("/api/inbox", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({source, source_id:sourceId, items:approval})});
        const out = await r.json().catch(() => ({}));
        if (!r.ok || !out.id){ toast(t("err.saveSql")); render(); return; }
        inbox.push({id:out.id, source, source_id:sourceId, items:approval, approval:true});
        startReview(approval, source, out.id, sourceId); return;
      }
      if (anon()){ markSeen(); go({name:"today"}); openReg("saved"); return; }
      if (job){ markSeen(); render(); await bgAdded(job, t("bg.saved", n), {}); return; }
      go({name:"today"}); checkNewRecords(); return;
    }
    if (job) bgEnd(job);
    // Stejná věc, která už v kalendáři je (např. přišla e-mailem a teď i na fotce), se neuloží znovu
    const same = list.filter(i => i.action === "same");
    same.forEach(i => { const o = byIdItem(i.matchId); if (o && !o.sourceId && sourceId) o.sourceId = sourceId; });
    const now = Date.now();
    // Co už v kalendáři je, se nikdy neuloží samo: musí to potvrdit rodič. Zrušení potvrdí rodič vždy.
    const ok = i => captureMode(i.type) === "direct" && certain(i);
    const direct = list.filter(i => i.action === "new" && ok(i) && !findDup(i, state.items));
    const changed = list.filter(i => i.action === "update" && ok(i));
    const rest = list.filter(i => !direct.includes(i) && !changed.includes(i) && i.action !== "same");
    direct.forEach(i => state.items.push(toItem(i, source, sourceId, now)));
    changed.forEach(i => applyChange(i, source, sourceId, now));
    if (direct.length || changed.length || same.length) await save();
    if (!rest.length && !direct.length && !changed.length){
      if (!same.length){ toast(t("nothingFound")); render(); return; }
      const o = byIdItem(same[0].matchId);
      toast(t("allKnown") + " " + whoSummary([], same), o ? {label:t("show"), fn:()=>openEdit(o)} : undefined);
      dropSourceIfUnused(sourceId); render(); return;
    }
    if (rest.length){
      startReview([...rest, ...same], source, null, sourceId);
      if (direct.length + changed.length) toast(t("savedDirectRest", direct.length + changed.length));
      return;
    }
    const kid = (direct[0] || changed[0]).childId;
    toast((changed.length && !direct.length ? t("changedDirect", changed.length) : t("savedDirect", direct.length + changed.length)) + (same.length ? " " + whoSummary(direct, same) : ""),
      {label:t("show"), fn:()=>go({name:"source", id:sourceId, from:{name:"today"}})});
    go([...direct, ...changed].every(i => i.childId === kid) ? {name:"child", id:kid} : {name:"today"});
  }
  // Várky ze školních systémů z doby před 1. 12. 14:00 měly vlivem chyby vše u „Rodiče“ (co poznala AI, se ztratilo):
  // dáme je členovi propojení. Nové várky přiřazuje AI na serveru (poznáme podle „linked“).
  async function legacyWho(b){
    const items = b.items || [];
    const sys = /^(Bakaláři|EduPage|Škola OnLine|Twigsee)[:：]/.exec(b.source || "");
    if (!sys || items.some(x => x.linked)) return items;
    let links = school?.links;
    if (!links){ try{ links = (await schoolApi("")).links || []; }catch{ links = []; } }
    const mine = links.filter(l => l.system === ({"EduPage":"edupage", "Škola OnLine":"skolaonline", "Twigsee":"twigsee"}[sys[1]] || "bakalari") && child(l.child_id));
    const link = mine.length === 1 ? child(mine[0].child_id) : null;
    if (!link || !isAdult(link)) return items;
    return items.map(x => ({...x, childId: link.id, forParents: false, forKids: false}));
  }
  // Zprávy ze školních systémů zůstanou v Archivu i po Zahodit: jdou pak přečíst znovu (stáhnout znovu je nejde)
  const isSchoolSrc = label => /^(Bakaláři|EduPage|Škola OnLine|Twigsee)[:：]/.test(label || "");
  function startReview(list, source, inboxId, sourceId){
    pending = list.map(settle).filter(Boolean).filter(notHoliday);
    pending.forEach(i => { i.dup = i.action === "new" && !!findDup(i, state.items); });
    pendingSource = source; pendingInboxId = inboxId; pendingSourceId = sourceId || null;
    pending.forEach(i => { i._src = source; i._srcId = sourceId || null; i._inbox = inboxId || null; });
    if (inboxId) syncInbox();
    if (!pending.length){ toast(t("nothingFound")); render(); return; }
    go({name:"review"});
  }

  // Všechny várky z jednoho školního systému (EduPage / Bakaláři) se kontrolují najednou;
  // každý záznam si pamatuje svou zprávu (zdroj), ze které vznikl.
  async function startReviewGroup(batches, sys){
    const all = [];
    for (const b of batches){
      const list = (await legacyWho(b)).map(settle).filter(Boolean).filter(notHoliday);
      list.forEach(i => { i._src = b.source; i._srcId = b.source_id || null; i._inbox = b.id; });
      all.push(...list);
    }
    pending = all;
    pending.forEach(i => { i.dup = i.action === "new" && !!findDup(i, state.items); });
    pendingSource = batches.length === 1 ? batches[0].source : sys + ":";
    pendingInboxId = batches.map(b => b.id);
    pendingSourceId = batches.length === 1 ? batches[0].source_id || null : null;
    syncInbox();
    if (!pending.length){ for (const b of batches) await dropInbox(b.id); toast(t("nothingFound")); render(); return; }
    go({name:"review"});
  }
  const inboxIds = () => pendingInboxId == null ? [] : [].concat(pendingInboxId);
  async function dropPendingInbox(){ for (const id of inboxIds()) await dropInbox(id); pendingInboxId = null; }
  // Celostátní prázdniny a státní svátky ukazuje Aloiz sám (Prázdniny a svátky), ke schválení je nedáváme
  const notHoliday = i => (i.action && i.action !== "new") || !isOfficialHoliday({...i, type: i.type === "donest" ? "ukol" : i.type});
  // Položky se schvalují po jedné: várka v inboxu si nechá jen to, co ještě čeká (kdyby rodič odešel a vrátil se později)
  function syncInbox(){
    const clean = i => Object.fromEntries(Object.entries(i).filter(([k]) => !k.startsWith("_") && k !== "dup"));
    for (const id of inboxIds()){
      const rest = pending.filter(i => i._inbox === id).map(clean);
      const b = inbox.find(x => x.id === id);
      if (!rest.length){ inbox = inbox.filter(x => x.id !== id); supabase.from("inbox").delete().eq("id", id).then(() => {}, () => {}); continue; }
      if (b) b.items = rest;
      apiFetch("/api/inbox", {method:"PATCH", headers:{"Content-Type":"application/json"}, body: JSON.stringify({id, items: rest})}).catch(e => console.warn("inbox", e));
    }
  }

  // ---------- zdroje (původní fotky, PDF, text, e-mail) ----------
  function base64ToBlob(b64, type){
    const bin = atob(b64); const buf = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) buf[k] = bin.charCodeAt(k);
    return new Blob([buf], {type});
  }
  // Uloží původní zprávu, aby se k ní šlo vrátit. Když to nejde (např. chybí tabulka), pokračuje se bez zdroje.
  // Text, poznámka i soubory se uloží jen zašifrované klíčem zařízení uživatele (lib/source-lock.js), když to jde.
  async function createSource({kind, label, note, body, files}){
    try{
      const text = {body: (body||"").slice(0, 60000), note: note || "", names: files.map(f => String(f.name || "").slice(0,120))};
      const seal = await sealText(text).catch(() => null);
      const r = await supabase.from("sources").insert({kind, label, note: seal ? "" : text.note, body: seal ? "" : text.body, ...(seal ? {enc: seal.enc} : {})}).select("id").single();
      if (r.error || !r.data) { console.warn("source", r.error); return null; }
      const id = r.data.id; const stored = []; archive = null;
      for (const [k, f] of files.entries()){
        const ext = seal ? "enc" : f.type === "application/pdf" ? "pdf" : (f.type.split("/")[1] || "jpg");
        const path = session.user.id + "/" + id + "/" + (k+1) + "." + ext;
        const up = seal
          ? await supabase.storage.from("sources").upload(path, await seal.file(f.blob), {contentType: "application/octet-stream"})
          : await supabase.storage.from("sources").upload(path, f.blob, {contentType: f.type});
        if (!up.error) stored.push(seal ? {path, type:f.type, name:"", enc:1} : {path, type:f.type, name:text.names[k]});
        else console.warn("upload", up.error);
      }
      if (stored.length) await supabase.from("sources").update({files: stored}).eq("id", id);
      return id;
    }catch(e){ console.warn(e); return null; }
  }
  // Zdroj, ze kterého se nakonec nic neuložilo, smažeme i se soubory
  async function dropSourceIfUnused(id, keep){
    if (!id || keep || state.items.some(i => i.sourceId === id)) return;
    try{
      // Zdroj účtenky zůstává (supabase/uctenky.sql), i když z něj není žádný záznam
      const rc = await supabase.from("receipts").select("id").eq("source_id", id).limit(1);
      if (!rc.error && rc.data?.length) return;
      const sb = await supabase.from("subs").select("id").eq("source_id", id).limit(1);
      if (!sb.error && sb.data?.length) return;
      // Stejně tak doklad v servisní knize auta (supabase/auto.sql)
      const cl = await supabase.from("car_log").select("id").eq("source_id", id).limit(1);
      if (!cl.error && cl.data?.length) return;
      const r = await supabase.from("sources").select("files").eq("id", id).maybeSingle();
      const paths = (r.data?.files || []).map(f => f.path);
      if (paths.length) await supabase.storage.from("sources").remove(paths);
      await supabase.from("sources").delete().eq("id", id);
      sourceCache.delete(id); archive = null;
    }catch(e){ console.warn(e); }
  }
  async function loadSource(id){
    if (sourceCache.has(id)) return sourceCache.get(id);
    const r = await supabase.from("sources").select("*").eq("id", id).maybeSingle();
    if (r.error || !r.data) return null;
    const src = {...r.data, urls: {}};
    // Zašifrovaný zdroj otevře jen klíč tohoto zařízení; jinak zůstane zamčený (viewSource ukáže hlášku)
    const open = await openSource(src);
    if (open?.locked){ src.locked = true; src.files = []; }
    else if (open){
      src.body = open.body; src.note = open.note;
      src.files = (src.files || []).map((f, k) => ({...f, name: open.names[k] || f.name || ""}));
      for (const f of src.files){
        const d = await supabase.storage.from("sources").download(f.path);
        if (!d.error && d.data){ try{ src.urls[f.path] = URL.createObjectURL(await open.file(d.data, f.type)); }catch(e){ console.warn(e); } }
      }
    }
    const paths = open ? [] : (src.files || []).map(f => f.path);
    if (paths.length){
      const u = await supabase.storage.from("sources").createSignedUrls(paths, 3600);
      (u.data || []).forEach(x => { if (x.signedUrl) src.urls[x.path] = x.signedUrl; });
    }
    sourceCache.set(id, src);
    setTimeout(() => sourceCache.delete(id), 50 * 60 * 1000); // odkazy platí hodinu
    return src;
  }
  async function dropInbox(id){
    inbox = inbox.filter(b => b.id !== id);
    await supabase.from("inbox").delete().eq("id", id);
  }

  // ---------- soubory ----------
  const isPdf = f => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
  const tooLong = (text, note, files) => String(text || "").trim().length + String(note || "").trim().length > MSG_CHARS
    || (files || []).filter(f => !isPdf(f)).length > MSG_IMAGES
    || (files || []).filter(isPdf).reduce((n, f) => n + f.size, 0) > MAX_PDF_BYTES;
  function handleFiles(files){
    if (!files.length || busy) return;
    // Tentýž soubor vybraný dvakrát se počítá jen jednou (jinak se sečtou strany a zpráva je „moc dlouhá“)
    const had = staged.map(x => x.file), dup = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
    files = files.filter((f, i) => !had.some(g => dup(f, g)) && !files.slice(0, i).some(g => dup(f, g)));
    if (!files.length) return;
    const usable = files.filter(f => isPdf(f) || /^image\//.test(f.type));
    if (!usable.length){ toast(t("files.badType")); return; }
    const pdfCount = staged.filter(x => isPdf(x.file)).length, imgCount = staged.length - pdfCount;
    const pdfs = usable.filter(isPdf).slice(0, Math.max(0, 2 - pdfCount));
    const allImgs = usable.filter(f => !isPdf(f));
    const imgs = allImgs.slice(0, Math.max(0, MAX_IMAGES - imgCount));
    if (allImgs.length > imgs.length) toast(t("files.max", MAX_IMAGES));
    [...pdfs, ...imgs].forEach(file => staged.push({file, url: isPdf(file) ? "" : URL.createObjectURL(file)}));
    // Text rozepsaný v Přidat se přesune k souboru jako poznámka (dřív zůstal schovaný v poli pod ním, uživatel 23. 12.)
    if (!shareFlow && staged.length && draftText.trim()){ stagedNote = [stagedNote.trim(), draftText.trim()].filter(Boolean).join("\n"); draftText = ""; }
    lookForCard();
    if (view.name !== "add") go({name:"add"}); else render();
    setTimeout(focusNote, 0);
    // Po nasdílení se ještě dokončuje start aplikace: pole s kurzorem zkusíme chytit ještě jednou
    if (shareFlow) setTimeout(focusNote, 400);
  }
  function focusNote(){
    const el = document.getElementById("stagednote"); if (!el) return;
    if (document.activeElement !== el){ el.focus({preventScroll:true}); el.setSelectionRange?.(el.value.length, el.value.length); }
    el.scrollIntoView?.({block:"center"});
    // Kde to Android dovolí, rovnou otevřít klávesnici
    try{ navigator.virtualKeyboard?.show?.(); }catch{}
  }
  // Soubor pryč bez odeslání: napsaný text zůstane v poli Vlastní text
  function dropStaged(){ const note = shareFlow ? "" : stagedNote.trim(); clearStaged(); if (note) draftText = [note, draftText.trim()].filter(Boolean).join("\n"); render(); }
  function clearStaged(){ staged.forEach(x => x.url && URL.revokeObjectURL(x.url)); staged = []; stagedNote = ""; shareFlow = false; }
  function closeSharedApp(){
    shareDbg("zavirani sdileni history " + history.length);
    try{ window.close(); }catch{}
    setTimeout(()=>{
      if (window.closed) return;
      try{
        if (history.length > 1){
          ignorePop = true;
          history.back();
          setTimeout(()=>{ ignorePop = false; }, 1500);
        } else window.close();
      }catch{ ignorePop = false; }
    }, 250);
  }
  // Nasdílený soubor se přečte na pozadí; aplikace se vrátí na Dnes s horním stavem čtení.
  async function sendShared(){
    const files = staged.map(x => x.file); if (!files.length || busy) return;
    if (netDown()){ shareDbg("sdileni chyba offline"); toast(t("off.ai")); return; }
    const pdfs0 = files.filter(isPdf), imgs0 = files.filter(f => !isPdf(f));
    if (tooLong("", stagedNote, files)){ shareDbg("sdileni chyba limit velikosti " + files.length + " souboru"); toast(t("aiErr.too_long")); return; }
    const label = pdfs0.length && !imgs0.length && pdfs0.length === 1 ? t("src.pdf", pdfs0[0].name) : files.length > 1 ? t("src.files", files.length) : t("src.photo");
    const note = stagedNote.trim(), target = addTarget;
    // Rozvrh čte modul Rozvrh a ptá se, čí je: aplikace se po sdílení nezavře
    if (target === "tt"){ clearStaged(); go({name:"today"}); ttFrom({text:"", note, files, source:label}, ""); return; }
    busy = true; busyText = t("sharein.sending"); render();
    let job;
    try{
      const {images, pdfs} = await prepFiles(files);
      job = bgStart(pdfs0.length ? t("busy.pdf") : t("busy.photo"));
      bgSent(job, {text:"", note, files, source:label, target});
      const res = await apiFetch("/api/share", {method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({bg:true, shared:shareFlow, kind:pdfs.length ? "pdf" : "foto", note, label, images, pdfs, target})});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error("api"), {code: out.error || (res.status === 413 ? "too_big" : "failed"), pages: out.pages, max: out.max});
      shareDbg("sdileni prijato " + res.status + " pdf " + pdfs.length);
    }catch(e){
      if (job) bgEnd(job);
      busy = false;
      const known = ["rate_limited","image_rejected","pdf_big","too_big","not_allowed","login","too_long"];
      shareDbg("sdileni chyba " + (e?.code || e?.message || e));
      toast(known.includes(e?.code) ? errText(e) : t("aiErr.failed")); render(); return;
    }
    const closeAfterShare = shareFlow;
    busy = false; clearStaged();
    if (closeAfterShare){
      closeSharedApp();
    } else go({name:"today"});
  }
  function readStaged(){
    const files = staged.map(x => x.file); if (!files.length || busy) return;
    const pdfs = files.filter(isPdf), imgs = files.filter(f => !isPdf(f));
    const src = pdfs.length && !imgs.length && pdfs.length === 1 ? t("src.pdf", pdfs[0].name) : files.length > 1 ? t("src.files", files.length) : t("src.photo");
    extract({files, note: stagedNote.trim(), source: src, bg: true, target: addTarget});
  }
  document.addEventListener("paste", e => {
    if (view.name !== "add" || busy || !session) return;
    const files = [...(e.clipboardData?.files || [])].filter(f => /^image\//.test(f.type));
    if (files.length){ e.preventDefault(); handleFiles(files); }
  });

  // Na počítači stačí soubor přetáhnout kamkoli na obrazovku Přidat
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes("Files");
  document.addEventListener("dragover", e => {
    if (view.name !== "add" || !hasFiles(e)) return;
    e.preventDefault(); document.body.classList.add("dropping");
  });
  document.addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("dropping"); });
  document.addEventListener("drop", e => {
    document.body.classList.remove("dropping");
    if (view.name !== "add" || !hasFiles(e)) return;
    e.preventDefault();
    if (busy || !session) return;
    const files = [...e.dataTransfer.files].filter(f => /^image\//.test(f.type) || isPdf(f));
    if (files.length) handleFiles(files);
  });

  // ---------- hlas ----------
  const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const canRecord = () => typeof window !== "undefined" && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;
  const voiceOn = () => (voiceAi && canRecord()) || !!SR;
  const MAX_REC_MS = 120000;
  const msgEl = () => document.getElementById(view.name === "ask" ? "askmsg" : "msg");
  function setDraft(v){ if (view.name === "ask") askDraft = v; else draftText = v; const el = msgEl(); if (el) el.value = v; }
  async function checkVoice(){
    try{ const r = await fetch("/api/transcribe"); voiceAi = !!(await r.json()).on; }catch{ voiceAi = false; }
    if (["add","ask"].includes(view.name)) render();
  }
  // Co rodič namluvil: na obrazovce Dotaz rovnou odpovědět, jinak poznat, jestli je to dotaz, nebo věc k uložení
  function afterSpeech(said){
    if (!said) return;
    if (view.name === "ask"){ askDraft = ""; ask(said, false); }
    else { draftText = ""; route(said, {source: t("src.voice"), voice: true, target: view.name === "add" ? addTarget : ""}); }
  }
  // Krátké pípnutí na začátku (stoupající) a na konci (klesající) nahrávání. AudioContext se musí vytvořit při klepnutí.
  let beepCtx = null;
  function beepPrep(){
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      beepCtx = beepCtx || new AC();
      if (beepCtx.state === "suspended") beepCtx.resume();
      return beepCtx;
    }catch{ return null; }
  }
  function beep(up){
    const c = beepCtx || beepPrep();
    if (!c) return;
    try{
      const t0 = c.currentTime + 0.02;
      (up ? [660, 990] : [880, 590]).forEach((f, k) => {
        const o = c.createOscillator(), g = c.createGain(), st = t0 + k * 0.11;
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.22, st + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.1);
        o.connect(g); g.connect(c.destination); o.start(st); o.stop(st + 0.12);
      });
    }catch{}
  }
  function toggleVoice(){
    beepPrep();
    if (voiceAi && canRecord()) return toggleRecord();
    if (!SR) return;
    if (recording){ rec?.stop(); return; }
    rec = new SR(); rec.lang = speechLang(); rec.interimResults = true; rec.continuous = true;
    const cur = view.name === "ask" ? askDraft : draftText;
    const startText = cur.trim() ? cur.trim() + " " : "";
    let finalText = "";
    rec.onresult = ev => {
      let interim = "";
      for (let k = ev.resultIndex; k < ev.results.length; k++){
        const r = ev.results[k]; if (r.isFinal) finalText += r[0].transcript + " "; else interim += r[0].transcript;
      }
      setDraft(startText + finalText + interim);
    };
    rec.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") toast(t("mic.allow")); };
    rec.onend = () => {
      recording = false; beep(false);
      const said = (startText + finalText).trim();
      setDraft(said);
      if (finalText.trim()) afterSpeech(said); else render();
    };
    try{ rec.start(); recording = true; beep(true); render(); }catch(e){ toast(t("mic.fail")); }
  }
  // Nahrávka mikrofonem, přepis na serveru. Funguje i v iPhonu, kde diktování prohlížeče v aplikaci na ploše nejde.
  async function toggleRecord(){
    if (recording){ rec?.stop(); return; }
    if (anon()){ openReg(); return; } // přepis hlasovky přes server jen pro registrované
    let stream;
    try{ stream = await navigator.mediaDevices.getUserMedia({audio: true}); }
    catch(e){ toast(t(e?.name === "NotAllowedError" ? "mic.allow" : "mic.fail")); return; }
    const type = ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"].find(x => MediaRecorder.isTypeSupported?.(x)) || "";
    const chunks = [];
    try{ rec = new MediaRecorder(stream, type ? {mimeType: type, audioBitsPerSecond: 32000} : undefined); }
    catch{ stream.getTracks().forEach(x => x.stop()); toast(t("mic.fail")); return; }
    rec.ondataavailable = ev => { if (ev.data?.size) chunks.push(ev.data); };
    rec.onstop = async () => {
      clearTimeout(recTimer); stream.getTracks().forEach(x => x.stop());
      recording = false; beep(false);
      const blob = new Blob(chunks, {type: rec.mimeType || type || "audio/webm"});
      if (Date.now() - recStart < 700 || blob.size < 1200){ render(); return; }
      // Hlasovka z Přidat: přepis i čtení na pozadí, apka se vrátí na Dnes
      if (view.name !== "ask" && !anon()){ const job = bgStart(t("busy.voice")), target = view.name === "add" ? addTarget : ""; go({name:"today"}); transcribeBg(blob, job, target); return; }
      busy = true; busyText = t("busy.voice"); render();
      try{
        const res = await apiFetch("/api/transcribe?lang=" + getLang(), {method:"POST",
          headers:{"Content-Type": blob.type.split(";")[0] || "audio/webm"}, body: blob});
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error("voice"), {code: out.error || "failed"});
        busy = false;
        const said = String(out.text || "").trim();
        if (!said){ toast(t("voice.empty")); render(); return; }
        afterSpeech(said);
      }catch(e){
        busy = false;
        if (e?.code === "not_configured"){ voiceAi = false; toast(t("voice.off")); }
        else toast(t("aiErr." + (["rate_limited","too_big","not_allowed","login"].includes(e?.code) ? e.code : "failed")));
        render();
      }
    };
    rec.start(); recStart = Date.now(); recording = true; beep(true); render();
    recTimer = setTimeout(() => { if (recording) rec?.stop(); }, MAX_REC_MS);
  }

  async function transcribeBg(blob, job, target){
    try{
      const res = await apiFetch("/api/transcribe?lang=" + getLang(), {method:"POST",
        headers:{"Content-Type": blob.type.split(";")[0] || "audio/webm"}, body: blob});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error("voice"), {code: out.error || "failed"});
      const said = String(out.text || "").trim();
      if (!said){ bgEnd(job, t("voice.empty")); return; }
      route(said, {source: t("src.voice"), voice: true, job, target});
    }catch(e){
      if (e?.code === "not_configured"){ voiceAi = false; bgEnd(job, t("voice.off")); if (!newsHold(view)) render(); return; }
      if (["too_big","not_allowed","login"].includes(e?.code)){ bgEnd(job, t("aiErr." + e.code)); return; }
      bgFail(job, () => transcribeBg(blob, bgStart(t("busy.voice")), target));
    }
  }

  // ---------- dotazy ----------
  async function loadAskHistory(){
    if (askHistoryReady || askHistoryLoading || anon()) return;
    const request = ++askHistoryRequest, uid = session?.user?.id;
    askHistoryLoading = true; askHistoryFailed = false;
    try{
      const conversations = new Map();
      for (let offset = 0; ; offset += 1000){
        const res = await apiFetch("/api/ask?offset=" + offset);
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error("ask history"), {code: out.error || "failed"});
        if (request !== askHistoryRequest || session?.user?.id !== uid) return;
        for (const chat of Array.isArray(out.conversations) ? out.conversations : []){
          const newer = conversations.get(chat.id);
          if (!newer) conversations.set(chat.id, chat);
          else {
            const messages = [...chat.messages, ...newer.messages];
            conversations.set(chat.id, {...newer, title:messages[0]?.question || newer.title,
              created_at:messages[0]?.created_at || newer.created_at, messages});
          }
        }
        if (!out.has_more) break;
      }
      askChats = [...conversations.values()].sort((a,b) => b.updated_at.localeCompare(a.updated_at));
      const selected = askChats.find(c => c.id === askThreadId);
      if (selected){
        askThreadId = selected.id;
        askLog = selected.messages.map(x => ({q:x.question, a:x.answer}));
      } else if (askThreadId){
        askThreadId = ""; askLog = [];
      }
      askHistoryReady = true;
    }catch(e){
      if (request === askHistoryRequest && session?.user?.id === uid){
        console.error("ask history load failed", e);
        askHistoryFailed = true;
      }
    }finally{
      if (request === askHistoryRequest){
        askHistoryLoading = false;
        if (["ask","ask-history"].includes(view.name)) render();
      }
    }
  }
  function newAskChat(){
    askThreadId = ""; askLog = []; askDraft = "";
    render();
  }
  function recordAskTurn(q, a, threadId){
    if (threadId) askThreadId = threadId;
    askLog.push({q, a});
    const now = new Date().toISOString();
    const messages = askLog.map((x, i) => ({question:x.q, answer:x.a, created_at:i === askLog.length - 1 ? now : ""}));
    const next = {id:askThreadId, title:askLog[0]?.q || q, created_at:askChats.find(c => c.id === askThreadId)?.created_at || now, updated_at:now, messages};
    askChats = [next, ...askChats.filter(c => c.id !== askThreadId)];
    if (!askHistoryFailed) askHistoryReady = true; // po chybě se starší dotazy ještě musí načíst
  }
  function askDeleteChat(){
    if (askThreadId) askModDelete(askLog[0]?.q || "", () => deleteAskChat(askThreadId));
  }
  async function deleteAskChat(id){
    try{
      const res = await apiFetch("/api/ask?thread_id=" + encodeURIComponent(id), {method:"DELETE"});
      if (!res.ok) throw new Error("http " + res.status);
      askChats = askChats.filter(c => c.id !== id);
      if (askThreadId === id){ askThreadId = ""; askLog = []; }
      go({name:"ask-history"});
    }catch(e){ console.error("ask history delete failed", e); toast(t("ask.historyFail")); }
  }
  // Text nebo hlas z obrazovky Přidat: dotaz („Kdy má Ema tělocvik?“) dostane odpověď, zbytek se čte jako dřív
  async function route(text, opts){
    if (anon()){ extract({...opts, text}); return; } // zkouška: text se rovnou čte (jediný Lojzík), dotazy jen po registraci
    // Kam to patří, vybral člověk sám: není co rozhodovat, zapíše se to rovnou tam
    if (opts.target){ extract({...opts, text, bg: true}); return; }
    const askerId = session?.user?.id;
    // Na pozadí: apka se hned vrátí na Dnes, nahoře běží „Hledám události…“
    const job = opts.job || bgStart(t("bg.text"));
    if (opts.job) bgLabel(job, t("bg.text"));
    if (view.name === "add") go({name:"today"});
    try{
      const res = await apiFetch("/api/ask", {method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({text, mode:"auto", lang: getLang(), thread_id:askThreadId || undefined})});
      const out = await res.json().catch(() => ({}));
      if (session?.user?.id !== askerId){ bgEnd(job, ""); return; }
      if (res.ok && out.kind === "answer"){
        recordAskTurn(text, out.answer, out.thread_id);
        askHistoryReady = false;
        loadLojzik(); bgEnd(job, t("bg.answer"), {label:t("bg.show"), fn:()=>go({name:"ask"})}); return;
      }
      if (out.error === "no_lojzik"){ draftText = text; bgEnd(job, t("aiErr.no_lojzik")); loadLojzik(); return; }
    }catch(e){ console.warn(e); }
    extract({...opts, text, bg: true, job});
  }
  async function ask(text, keepDraft){
    const q = text.trim(); if (!q || busy) return;
    if (askHistoryLoading) return;
    if (anon()){ openReg("ai"); return; } // dotazy na AI jen pro registrované
    const askerId = session?.user?.id;
    busy = true; busyText = t("busy.ask"); render();
    try{
      const res = await apiFetch("/api/ask", {method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({text: q, mode:"ask", lang: getLang(), thread_id:askThreadId || undefined})});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error("ask"), {code: out.error || "failed"});
      if (session?.user?.id === askerId){
        recordAskTurn(q, out.answer || t("ask.none"), out.thread_id);
        if (!keepDraft) askDraft = "";
        loadLojzik();
      }
    }catch(e){
      if (session?.user?.id === askerId){
        toast(t("aiErr." + (["rate_limited","not_allowed","login","no_lojzik"].includes(e?.code) ? e.code : "failed")));
        if (e?.code === "no_lojzik") loadLojzik();
      }
    }
    busy = false; render();
    setTimeout(() => document.querySelector(".asklog .qa:last-child")?.scrollIntoView({block:"nearest", behavior:"smooth"}), 0);
  }
  // Jméno do příkladu dotazu: první dítě rodiny, bez dětí vymyšlené jméno ze slovníku
  const askName = () => { const c = state.children.find(c => !isAdult(c)); return c ? nm(c) : undefined; };
  function micBlock(example, disabled=false){
    if (!voiceOn()) return h("p",{class:"note",style:"margin:10px 0 0;display:flex;gap:8px;align-items:flex-start"}, svg(ICON.mic), t("voice.keyboard"));
    return h("div",{class:"voice"},
      h("button",{class:"mic","aria-label":recording?t("voice.stop"):t("voice.start"),"aria-pressed":String(recording),disabled:disabled||busy&&!recording,onclick:toggleVoice}, svg(recording ? ICON.stop : ICON.mic)),
      h("div",{style:"font-size:16px;font-weight:500"}, recording ? t("voice.listening") : t("voice.tap")),
      example ? h("div",{class:"muted",style:"font-size:14px;max-width:260px;line-height:1.4"}, example) : null);
  }
  // Došli Lojzíci: místo čtení přes AI jen ruční zápis
  function lojzikOff(){
    return h("div",{class:"card",style:"margin-top:24px"},
      h("b",{style:"display:block;font-size:17px"}, t("loj.addTitle")),
      h("p",{class:"note",style:"margin:6px 0 0"}, lojzik?.dayCap ? t("loj.dayNote") : t("loj.addNote") + (lojReset() ? " " + t("loj.reset", lojReset()) : "")),
      h("button",{class:"btn primary",style:"width:100%;margin-top:16px",onclick:newManual}, svg(ICON.pen), t("add.manual")));
  }
  function viewAsk(){
    if (!askHistoryReady && !askHistoryLoading && !askHistoryFailed && !anon()) loadAskHistory();
    const root = h("div",{}, header(logoHome(), backBtn(true)),
      h("section",{style:"margin-top:28px"}, h("h1",{class:"h"},t("ask.title")),
        h("p",{class:"note",style:"margin-top:8px"}, t("ask.hint"))));
    if (lojOut() && !askLog.length && !askChats.length) return root.append(lojzikOff()), root;
    root.append(h("div",{style:"display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:16px"},
      h("button",{class:"btn ghost small",disabled:busy||askHistoryLoading,onclick:newAskChat},t("ask.new")),
      h("button",{class:"btn ghost small",
        onclick:()=>go({name:"ask-history"})},
        t("ask.history") + (askChats.length ? " (" + askChats.length + ")" : ""))));
    if (askLog.length){
      root.append(h("div",{class:"asklog"}, askLog.map(x => h("div",{class:"qa"},
        h("div",{class:"q"}, x.q), h("div",{class:"a"}, x.a)))));
      if (askThreadId) root.append(h("button",{class:"btn ghost small",style:"margin-top:10px",onclick:askDeleteChat},t("ask.delete")));
    }
    const ta = h("textarea",{id:"askmsg",style:"min-height:64px",placeholder:t("ask.ph", askName()),disabled:busy||askHistoryLoading,oninput:e=>askDraft=e.target.value,
      onkeydown:e=>{ if (e.key === "Enter" && !e.shiftKey){ e.preventDefault(); ask(ta.value, false); } }}, askDraft);
    root.append(h("div",{class:"card",style:"margin-top:14px"},
      h("label",{for:"askmsg",class:"eyebrow"},t("ask.label")), ta,
      h("button",{class:"btn primary small",style:"margin-top:14px",disabled:busy||askHistoryLoading,onclick:()=>{ if(!ta.value.trim()){ ta.focus(); return; } ask(ta.value, false); }},t("ask.go"))));
    root.append(micBlock("", askHistoryLoading));
    if (busy) root.append(aiWait(busyText));
    return root;
  }
  function viewAskHistory(){
    if (!askHistoryReady && !askHistoryLoading && !askHistoryFailed && !anon()) loadAskHistory();
    const root = h("div",{}, header(
      h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go({name:"ask"})}, svg(ICON.back)),
      h("span")),
      h("h1",{class:"h",style:"margin-top:16px"},t("ask.history")));
    const list = h("section",{class:"sec",style:"margin-top:14px"});
    if (askHistoryLoading) list.append(h("div",{class:"status",role:"status"},h("span",{class:"spin"}),t("loading")));
    else if (askHistoryFailed) list.append(h("button",{class:"btn ghost small",onclick:()=>{ askHistoryReady = false; loadAskHistory(); render(); }},t("bg.retry")));
    else if (!askChats.length) list.append(h("p",{class:"empty"},t("ask.historyEmpty")));
    else for (const c of askChats){
      const updated = c.updated_at ? new Date(c.updated_at) : null;
      const title = String(c.title || "").replace(/\s+/g," ").slice(0,100);
      const open = () => { askThreadId = c.id; askLog = c.messages.map(x => ({q:x.question, a:x.answer})); askDraft = ""; go({name:"ask"}); };
      list.append(moduleRowActions(h("button",{class:"card",style:"display:block;width:100%;text-align:start;margin-top:10px",onclick:open},
        h("b",{style:"display:block"},title),
        updated ? h("small",{class:"muted",style:"display:block;margin-top:6px"},fullDate(updated)) : null), title, t("rc.show"), ICON.ask, open, () => deleteAskChat(c.id)));
    }
    root.append(list);
    return root;
  }

  // ---------- opakování ----------
  function expand(from, to){
    const out = [];
    // Vícedenní akce (škola v přírodě) se ukáže v každém dni rozsahu: _start a _end jsou první a poslední den
    const spread = (occ, n) => {
      if (!n){ out.push(occ); return; }
      const start = occ.date, end = addDays(start, n);
      for (let k = 0; k <= n; k++){ const d = addDays(start, k); if (d >= from && d <= to) out.push({...occ, date:d, _base:occ._base || occ, _start:start, _end:end}); }
    };
    for (const it of state.items){
      // Dárek: vypnutá připomínka (bez data) se neukazuje nikde, zapnutá až pár dní před oslavou
      if (isGift(it)){
        if (it.date) for (const d of occurrences("yearly", it.date, from, to, "", [])) if (giftShown(d, it.pay?.lead, todayIso()))
          out.push({...it, date:d, endDate:d, _base:it, _occ:d, done:(it.doneDates||[]).includes(d)});
        continue;
      }
      const n = it.type === "udalost" ? spanDays(it.date, it.endDate) : 0;
      if (isRepeat(it.repeat) && it.date){
        // Opakovaný úkol (např. plavky každé úterý) se odškrtává zvlášť pro každý termín
        for (const d of occurrences(it.repeat, it.date, addDays(from, -n), to, it.until, it.skip||[]))
          spread({...it, date:d, _base:it, _occ:d, done: !!it.done || (it.doneDates||[]).includes(d)}, n);
      } else spread(it, n);
    }
    return out;
  }
  // První a poslední den vícedenní akce (u položky z expand i u uložené), jinak null
  const spanOf = it => it._start ? {start: it._start, end: it._end} : spanDays(it.date, it.endDate) && it.type === "udalost" ? {start: it.date, end: it.endDate} : null;
  const spanKey = it => it._start ? base(it).id + "@" + it._start : "";
  // Na kartě člena a v přehledu ukážeme vícedenní akci jen jednou (v Kalendáři a na Dnes je v každém dni)
  const oncePerSpan = (list, seen = new Set()) => list.filter(i => { const k = spanKey(i); if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; });
  /** Čas v řádku: začátek, u akce s koncem i konec; prostřední dny vícedenní akce bez času */
  function timeCell(it){
    const sp = spanOf(it);
    if (sp && it._start){
      if (it.date === sp.start) return it.time || "";
      return it.date === sp.end && it.endTime ? h("small",{}, "–" + it.endTime) : "";
    }
    return it.time && it.endTime && !sp ? [it.time, h("small",{}, "–" + it.endTime)] : it.time || "";
  }
  /** „do pátek 5. 12. 14:00“ u vícedenní akce */
  // „do pátku 4. 12.“ (ve správném pádě podle jazyka)
  const untilText = (s, extra = "") => { const td = todayIso(); return t("ro.until", untilDay(new Date(s+"T12:00:00"), s === td ? 0 : s === addDays(td,1) ? 1 : -1) + extra); };
  // „do soboty 5. 12.“ – den po předložce ve správném pádě (dříve „do sobota“)
  const dueText = s => { const td = todayIso(); return t("dueBy", untilDay(new Date(s+"T12:00:00"), s === td ? 0 : s === addDays(td,1) ? 1 : -1)); };
  // Lhůta úkolu: „do zítřka“ (zvýrazněno), „do středy 9. 12. · ještě 2 dny“; s časem „do středy 9. 12. 14:00“
  // Vrací {date, left}: „do středy 9. 12.“ a zvlášť „ještě 2 dny“ (tučně; 3 a méně dní tučně růžově)
  function byParts(it){
    const n = daysBetween(todayIso(), it.date), s = dueText(it.date) + (it.time ? " " + it.time : "");
    if (n >= 0 && n <= 1) return {date: h("b",{class:"urg"}, s), left: null};
    return {date: s, left: n > 1 ? h("b",{class: n <= 3 ? "urg" : "left"}, t("by.left", n)) : null};
  }
  const spanText = it => { const sp = spanOf(it); return sp ? untilText(sp.end, it.endTime ? " " + it.endTime : "") : ""; };
  const base = it => it._base || it;
  /** Odškrtne položku. U opakovaného úkolu jen jeden termín. Vrací nový stav. */
  function toggleDone(it){
    const b = base(it);
    if (isRepeat(b.repeat) && it._occ && extraOn && !b.done){
      const set = new Set(b.doneDates || []);
      const on = !set.has(it._occ); on ? set.add(it._occ) : set.delete(it._occ);
      const old = addDays(todayIso(), -120);
      b.doneDates = [...set].filter(d => d >= old).sort();
      return on;
    }
    b.done = !b.done; if (b.done) askHealthNext(b); return b.done;
  }

  // ---------- přihlášení ----------
  function viewLogin(){
    // Pozvánka do rodiny přežije i přihlášení odkazem otevřeným v jiném prohlížeči
    let tok = ""; try{ tok = localStorage.getItem("aloiz-invite") || ""; }catch{}
    const back = location.origin + (tok ? "/?pozvanka=" + tok : "");
    const em = h("input",{type:"email",id:"login-email",autocomplete:"email",placeholder:t("login.ph"),"aria-label":t("login.email")});
    const send = async () => {
      const v = em.value.trim(); if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v)){ em.focus(); toast(t(v ? "login.badEmail" : "login.needEmail")); return; }
      if (await reviewLogin(v)) return;
      const { error } = await supabase.auth.signInWithOtp({email:v, options:{emailRedirectTo: back, data:{aloiz_lang:getLang()}}});
      if (error){ toast(error.status === 429 ? t("login.rate") : t("login.fail")); return; }
      loginSent = v; render();
    };
    const google = () => supabase.auth.signInWithOAuth({provider:"google", options:{redirectTo: back}});
    const root = h("div",{class:"login"}, h("div",{class:"logintop"}, svg(LOGO), langPicker("login-lang", true)),
      h("h1",{}, t("login.h1a"), h("br"), t("login.h1b")),
      h("p",{class:"lead muted"}, t("login.lead")));
    if (tok) root.append(h("div",{class:"card inboxcard",style:"margin-top:24px"}, h("p",{style:"margin:0;line-height:1.45"}, t("join.login"))));
    if (loginSent){
      root.append(h("div",{class:"card",style:"margin-top:32px"}, h("div",{class:"eyebrow"},t("login.check")),
        h("p",{style:"margin:8px 0 0;line-height:1.45"}, t("login.sentA"), h("b",{}, loginSent), t("login.sentB")),
        h("button",{class:"btn small",style:"background:transparent;padding:0;margin-top:10px",onclick:()=>{loginSent=""; render();}},t("login.other"))));
      return root;
    }
    // Ukázkové video (zatím jen česky): nahoře, ať ho nepřihlášený uvidí hned
    if (["cs","sk"].includes(getLang())) root.append(h("button",{class:"teaser",onclick:()=>openIntro(() => { const g = document.querySelector(".login .btn.ghost"); g?.scrollIntoView({block:"center", behavior:"smooth"}); g?.focus({preventScroll:true}); })},
      h("span",{class:"teaser-thumb"}, h("img",{src:"/video/aloiz-ukazka-nahled.jpg",alt:""}), h("span",{class:"teaser-play"}, svg(ICON.play))),
      h("span",{class:"teaser-txt"}, h("b",{}, t("intro.title")))));
    // Zkouška bez registrace: hned si to osahat, registrace až potom (uživatel 4. 12.)
    if (trialOn && !tok) root.append(h("div",{class:"trialcta"},
      h("button",{class:"btn primary",style:"width:100%",disabled:trialStarting,onclick:startTrial}, trialStarting ? t("working") + "…" : t("trial.try")),
      h("p",{class:"note",style:"margin:10px 0 0;text-align:center"}, t("trial.tryNote"))));
    root.append(
      h("button",{class:"btn ghost",style:"width:100%;margin-top:28px",onclick:google}, svg(ICON.google), t("login.google")),
      h("div",{class:"or"},t("or")),
      h("div",{class:"card"}, h("label",{class:"eyebrow",for:"login-email"},t("login.linkLabel")), em,
        h("button",{class:"btn primary small",style:"margin-top:14px",onclick:send},t("login.send"))),
      h("p",{class:"note",style:"margin-top:24px;text-align:center"}, legalLinks()));
    em.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
    return loginFeatures(root);
  }

  // Lišta „Co umím“ (telefon: proužek nahoře, počítač: sloupec vlevo) a funkce pod přihlášením
  const FEATS = ["read","school","cal","remind","family","sick","pay","mods"]; // nový modul doplnit do MODS níže
  function loginFeatures(login){
    const bar = h("nav",{class:"fbar","aria-label":t("feat.label")}, h("span",{class:"fbar-lbl"}, t("feat.label")),
      ...FEATS.map(k => h("a",{href:"#f-" + k,onclick:e=>{ e.preventDefault(); document.getElementById("f-" + k)?.scrollIntoView({behavior:"smooth"}); }}, h("span",{class:"fbar-dot"}), t("feat.n." + k))));
    // Šedé doznění vpravo jen tehdy, když jsou za okrajem další tlačítka
    const edge = () => bar.classList.toggle("atend", Math.abs(bar.scrollLeft) + bar.clientWidth >= bar.scrollWidth - 4);
    bar.addEventListener("scroll", edge, {passive:true}); requestAnimationFrame(edge);
    const kid = (name, color) => h("span",{class:"fv-kid"}, h("i",{style:"background:" + color}), name);
    const green = "#6E9E87", blue = "#7C93C9";
    const wk = () => { const base = new Date(2026, 10, 30); return [0,1,2,3,4,5,6].map(i => { const d = new Date(base); d.setDate(d.getDate() + i);
      return d.toLocaleDateString(getLang() === "hi" ? "hi-IN" : getLang(), {weekday:"short"}).replace(/\.$/, ""); }); };
    const notif = (title, text, time) => h("div",{class:"fv-notif"}, h("img",{src:"/icon-512.png",alt:""}),
      h("div",{}, h("b",{}, title), h("br"), text), h("span",{class:"fv-time"}, time));
    // Moduly: vysvětlení a 1 až 2 snímky z apky s vymyšlenou rodinou (public/moduly/<jazyk>/<k>.webp, uživatel 30. 12.). Nový modul doplnit sem.
    const MODS = [[ICON.bag, "shop.title", "shop", 1, 0], czsk(getLang()) ? [ICON.meal, "lunch.title", "lunch", 1, 0] : null, [ICON.card, "kt.title", "cards", 2, 0], [ICON.cake, "an.title", "days", 1, 0],
      [ICON.receipt, "rc.title", "rc", 1, 1], [ICON.wallet, "ex.title", "exp", 2, 2], [ICON.subs, "sb.title", "subs", 1, 2], [ICON.tt, "tt.title", "tt", 2, 2], [ICON.pig, "pm.title", "pocket", 2, 2],
      [ICON.doc, "hl.title", "docs", 1, 2], [ICON.car, "car.title", "car", 2, 2], [ICON.book, "kr.title", "chron", 1, 2]].filter(Boolean);
    const mod = ([icon, title, k, shots, tier]) => h("article",{class:"fm"},
      h("div",{class:"fm-h"}, h("span",{class:"fv-av"}, svg(icon)), h("div",{}, h("h3",{}, t(title)), h("small",{}, t(["plan.free", "feat.m.from1", "feat.m.from"][tier])))),
      h("p",{}, t("feat.m." + k)),
      h("div",{class:"fm-shots" + (shots > 1 ? " two" : "")}, ...Array.from({length:shots}, (_, i) =>
        h("img",{src:"/moduly/" + getLang() + "/" + k + (i + 1) + ".webp", width:"640", height:"1136", loading:"lazy", decoding:"async", alt:t(title)}))));
    const vig = {
      mods: h("div",{class:"fms"}, ...MODS.map(mod)),
      read: h("div",{class:"fv"}, h("div",{class:"fv-src"}, ...["photo","shot","mail","voice"].map(k => h("span",{}, t("feat.v.src." + k)))),
        h("div",{class:"fv-it"}, h("div",{class:"fv-r"}, h("span",{class:"fv-tag"}, t("type.udalost")), kid("Ema", green)), h("b",{}, t("feat.v.ev")), h("small",{}, t("feat.v.evWhen"))),
        h("div",{class:"fv-it"}, h("div",{class:"fv-r"}, h("span",{class:"fv-tag"}, t("type.ukol")), kid("Ema", green)), h("b",{}, t("feat.v.task")), h("small",{}, t("feat.v.taskWhen")))),
      school: h("div",{class:"fv"}, h("div",{class:"fv-r"}, h("b",{class:"fv-title"}, t("feat.v.school.name")), kid("Ema", green)),
        h("div",{class:"fv-status"}, h("i"), t("feat.v.school.status")),
        h("div",{class:"fv-it"}, h("span",{class:"fv-tag"}, t("feat.v.school.msgTag")), h("b",{}, t("feat.v.school.msg")), h("small",{}, t("feat.v.school.msgWhen"))),
        h("div",{class:"fv-it"}, h("span",{class:"fv-tag"}, t("feat.v.school.hwTag")), h("b",{}, t("feat.v.school.hw")), h("small",{}, t("feat.v.school.hwWhen")))),
      remind: h("div",{class:"fv"}, notif(t("feat.v.morning"), t("feat.v.morningTxt"), "7:00"), notif(t("feat.v.evening"), t("feat.v.eveningTxt"), "19:00")),
      family: h("div",{class:"fv fv-ppl"}, ...[["Jana","feat.v.parent"],["Tomáš","feat.v.parent"],[t("feat.v.granny"),"feat.v.readOnly"],["Petr","feat.v.shared"]].map(([n, r]) =>
        h("div",{class:"fv-p"}, h("span",{class:"fv-av"}, n[0]), n, h("span",{class:"fv-role"}, t(r))))),
      sick: h("div",{class:"fv"}, h("div",{class:"fv-r"}, h("b",{class:"fv-title"}, t("feat.v.sick")), kid("Kubík", blue)),
        h("div",{class:"fv-week"}, ...wk().map(d => h("span",{class:"fv-wd"}, d)), ...[30,1,2,3,4,5,6].map((d, i) => h("span",{class: i < 3 ? "fv-sick" : ""}, String(d)))),
        h("div",{class:"fv-chk"}, h("i"), t("feat.v.lunch")), h("div",{class:"fv-chk"}, h("i"), t("feat.v.excuse"))),
      pay: h("div",{class:"fv fv-pay"}, h("span",{class:"fv-qr","aria-hidden":"true"}),
        h("div",{}, h("div",{class:"fv-amt"}, t("feat.v.amt")), h("small",{class:"muted"}, t("feat.v.payFor")), h("br"), h("span",{class:"fv-tag",style:"margin-top:10px"}, t("feat.v.qr")))),
      cal: h("div",{class:"fv"}, h("div",{class:"fv-cal"}, ...wk().map(d => h("span",{class:"fv-wd"}, d)),
        ...Array.from({length:28}, (_, i) => { const d = i === 0 ? 30 : i; return h("span",{class: i === 0 ? "fv-today" : [1,3,8,11,15].includes(i) ? "fv-ev" : i >= 23 ? "fv-hol" : ""}, String(d)); })),
        h("div",{class:"fv-pills"}, ...["google","iphone","outlook","tasks","shop"].map(k => h("span",{}, t("feat.v.pill." + k))))),
    };
    const sections = FEATS.map((k, i) => h("section",{class:"feat",id:"f-" + k},
      h("div",{class:"feat-num"}, String(i + 1).padStart(2, "0")), h("h2",{}, t("feat.h." + k, MODS.length)), h("p",{}, t("feat.p." + k)), vig[k]));
    const more = h("button",{class:"feat-more",onclick:()=>document.getElementById("f-read")?.scrollIntoView({behavior:"smooth"})}, t("feat.more"), h("span",{"aria-hidden":"true"}, "↓"));
    const top = () => { window.scrollTo({top:0, behavior:"smooth"}); const g = document.querySelector(".login .btn.ghost"); g?.focus({preventScroll:true}); };
    return h("div",{class:"loginpage"}, bar, login, more, ...sections,
      h("div",{class:"feat-trust"}, ...["data","offline","langs"].map(k => h("div",{}, t("feat.trust." + k)))),
      h("button",{class:"btn primary feat-cta",onclick:top}, t("intro.start")));
  }
  // Zvýrazní v liště funkci, kterou má člověk právě na obrazovce
  const onFeatScroll = () => {
    const bar = document.querySelector(".fbar"); if (!bar) return;
    bar.classList.toggle("scrolled", window.scrollY > 4);
    let cur = null;
    for (const a of bar.querySelectorAll("a")){ const s = document.querySelector(a.getAttribute("href")); if (s && s.getBoundingClientRect().top < window.innerHeight * .45) cur = a; }
    for (const a of bar.querySelectorAll("a")) a.classList.toggle("on", a === cur);
    if (cur && cur !== bar._cur && bar.scrollWidth > bar.clientWidth) { if (isRtl()) cur.scrollIntoView({inline:"center", block:"nearest", behavior:"smooth"}); else bar.scrollTo({left: cur.offsetLeft - bar.clientWidth / 2 + cur.offsetWidth / 2, behavior:"smooth"}); }
    bar._cur = cur;
  };
  window.addEventListener("scroll", onFeatScroll, {passive:true});
  const syncTodaySticky = () => {
    const brand = appEl.querySelector(".todayview .today-brand");
    const visible = view.name === "today" && !!session && !loading && !!brand && brand.getBoundingClientRect().bottom < 0;
    document.documentElement.classList.toggle("today-sticky-on", visible);
    todayStickyEl.setAttribute("aria-hidden", String(!visible));
  };
  let todayScrollFrame = 0;
  const onTodayScroll = () => {
    if (todayScrollFrame) return;
    todayScrollFrame = requestAnimationFrame(() => { todayScrollFrame = 0; syncTodaySticky(); });
  };
  window.addEventListener("scroll", onTodayScroll, {passive:true});

  // Ukázkové video přes celou obrazovku; na konci vrátí k tlačítkům přihlášení
  function openIntro(toLogin){
    const prev = document.activeElement;
    const vid = h("video",{src:"/video/aloiz-ukazka.mp4",poster:"/video/aloiz-ukazka.jpg",controls:true,playsinline:true,autoplay:true,muted:true,preload:"auto"});
    vid.muted = true;
    const end = h("div",{class:"intro-end",hidden:true},
      h("button",{class:"btn primary",onclick:()=>{ close(); toLogin(); }}, t("intro.start")),
      h("button",{class:"btn small",style:"background:transparent;color:#fff",onclick:()=>{ end.hidden = true; vid.controls = true; vid.currentTime = 0; vid.play(); }}, t("intro.again")));
    const box = h("div",{class:"intro",role:"dialog","aria-modal":"true","aria-label":t("intro.title")},
      h("div",{class:"intro-frame"}, vid, end),
      h("button",{class:"iconbtn intro-x","aria-label":t("close"),onclick:()=>close()}, svg(ICON.close)));
    const onKey = e => { if (e.key === "Escape") close(); };
    function close(){ vid.pause(); box.remove(); document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; if (document.activeElement === document.body) prev?.focus?.(); }
    // Na konci zůstane závěrečný obrázek s adresou (poslední vteřina videa je stmívačka) a tlačítko na přihlášení
    vid.addEventListener("ended", () => { vid.controls = false; vid.currentTime = Math.max(0, vid.duration - 1); end.hidden = false; });
    box.addEventListener("click", e => { if (e.target === box) close(); });
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.body.append(box);
    box.querySelector(".intro-x").focus();
    vid.play().catch(()=>{});
  }

  // ---------- ruční zadání / úprava ----------
  // Pro koho je nový záznam: vybraný člen, jediný člen, jinak Já (uživatel 23. 12.), ať ruční zápis nekončí na „vyber, koho se to týká“
  const newWho = () => filter !== "all" ? filter : state.children.length === 1 ? state.children[0].id : child(selfId())?.id || "";
  function newItem(){ return {id:uid(), userId:session?.user?.id||"", childId: newWho(), type:"udalost", title:"", date:addDay, time:"", place:"", note:"", repeat:"", until:"", done:false, parentId:"", sourceId:"", _new:true}; }
  // ---------- Nová položka: jakýkoli druh záznamu (uživatel 23. 12.) ----------
  // Zadat ručně otevře jedno okno s řadou ikon. Formulář je vždy ten, který má modul sám (viewEdit, viewChronEdit, viewExpOne,
  // subForm, carLogForm), jen bez vlastního nadpisu. Společný stav drží view.mk = {k: vybraný druh, back: kam zpět,
  // day: den z kalendáře, text: naposledy přenesený text, keep: rozepsané formuláře podle druhu}.
  const KINDS = {
    ev: {icon:ICON.cal, label:()=>t("type.udalost")},
    task: {icon:ICON.tasks, label:()=>t("type.ukol")},
    shop: {icon:ICON.bag, label:()=>t("shop.title")},
    kr: {icon:ICON.book, label:()=>t("kr.title"), on:()=>chronOn() && krAdd()},
    ex: {icon:ICON.wallet, label:()=>t("ex.typeOut"), on:()=>exAdd()},
    car: {icon:ICON.car, on:()=>carOn(), row:"nt.car", sub:"nt.carS"},
    sub: {icon:ICON.subs, on:()=>subsAdd(), row:"sb.title", sub:"nt.subS"},
    adv: {icon:ICON.receipt, on:()=>subsAdd(), row:"adv.title", sub:"nt.advS"},
    doc: {icon:ICON.doc, on:()=>docsAdd(), row:"hl.new", sub:"nt.docS"},
    gift: {icon:ICON.gift, on:()=>giftsOn(), row:"gf.newIdea", sub:"gf.kindS"},
    sick: {icon:ICON.therm, on:()=>state.children.some(canSick), row:"sick.title", sub:"nt.sickS"},
  };
  const kindOn = k => !KINDS[k].on || KINDS[k].on();
  const inEdit = k => ["ev","task","shop"].includes(k);
  function newManual(){
    prevView = view;
    // Z obrazovky Úkoly se rovnou nabídne Úkol
    const k = view.from?.name === "tasks" ? "task" : "ev";
    const mk = {k, back:view, day:addDay, text:"", keep:{}};
    const v = newKindView(mk, k);
    if (view.from?.name === "child" && child(view.from.id)) v.item.childId = view.from.id; // z karty člena rovnou pro něj
    if (k === "task") v.item.type = "ukol";
    go(v);
  }
  // Kam po uložení: obrazovka, ze které se otevřelo Přidat (Kalendář, Úkoly…), jinak Dnes
  const addHome = v => v?.from || {name:"today"};
  const mkHome = v => addHome(v.mk.back);
  function newKindView(mk, k){
    const key = inEdit(k) ? "edit" : k;
    if (mk.keep[key]) return mk.keep[key];
    const past = [mk.day, mk.keep.edit?.draft?.date].find(d => d && d <= todayIso()) || todayIso(), from = mk.back;
    if (k === "car" && cars?.list[0]) clearCarLogDraft(cars.list[0], null);
    return mk.keep[key] = key === "edit" ? (it => ({name:"edit", id:it.id, item:it, mk}))(newItem())
      : k === "kr" ? {name:"chronedit", d:krDraft(past === todayIso() ? {} : {day:past, dayBy:"hand"}), from, mk}
      : k === "ex" ? {name:"expone", id:"", day:past, from, mk}
      : k === "car" ? {name:"car", from, mk}
      : k === "doc" ? {name:"doc", id:"", from, mk}
      : {name:"sub", id:"", edit:true, adv:k === "adv", from, mk};
  }
  // Hlavní text formuláře; než se formulář poprvé ukáže, čeká ve v.carry
  function kindText(v, set){
    const [o, key] = v.name === "edit" ? [v.draft ||= {...v.item}, "title"] : v.name === "chronedit" ? [v.d, "body"]
      : v.name === "expone" ? (v.d ? [v.d, "name"] : [v, "carry"]) : v.name === "sub" ? [v.vals ||= {}, "sb-name"]
      : v.name === "doc" && v.d && docNamed(v.d) ? [v.d, "title"] : [v, "carry"];
    if (set !== undefined){
      // Do jednořádkového pole se delší zápis zkrátí, celý zůstává v Kronice
      o[key] = v.name === "chronedit" ? set : set.replace(/\s+/g, " ").trim().slice(0, v.name === "expone" ? 80 : 140);
      if (v.name === "chronedit") o.dirty = !!set;
    }
    return o[key] || "";
  }
  function newKind(v, k){
    const mk = v.mk; whoSelOpen = "";
    if (k === "sick"){ render(); openSick("", () => go(mkHome(v))); return; }
    if (k === "gift"){ render(); giftNew({idea:kindText(v).trim(), done:() => go(mkHome(v))}); return; }
    if (k === mk.k){ render(); return; }
    formKeep(v);
    if (v.name === "car") v.carry = document.getElementById("cl-title")?.value ?? v.carry;
    const was = mk.text; mk.text = kindText(v);
    const next = newKindView(mk, k);
    mk.k = k;
    if (next.name === "edit"){ const it = next.draft ||= {...next.item}; it.type = k === "ev" ? "udalost" : "ukol"; if (k === "ev") it.kind = ""; }
    // Napsaný text jde s sebou, ale nepřepíše jiný, který už člověk do toho druhu napsal
    const has = kindText(next);
    if (mk.text && next !== v && (!has || has === was)) kindText(next, mk.text);
    go(next);
    setTimeout(() => document.getElementById("new-" + (KINDS[k].row ? "more" : k))?.focus({preventScroll:true}), 0);
  }
  // Předplatné a zálohy čtou hodnoty až z polí: po překreslení se vrátí, co už je napsané
  function formKeep(v){
    if (v.name !== "sub" || v.mk.shown !== v) return;
    v.vals = {};
    appEl.querySelectorAll('[id^="sb-"]').forEach(el => { if ("value" in el) v.vals[el.id] = el.type === "checkbox" ? el.checked : el.value; });
  }
  function formFill(v, node){
    if (v.name === "sub") for (const [id, x] of Object.entries(v.vals || {})){ const el = node.querySelector("#" + id); if (el) el[el.type === "checkbox" ? "checked" : "value"] = x; }
    v.mk.shown = v;
  }
  function kindStrip(v){
    const cur = v.mk.k, main = ["ev","task","shop","kr","ex"].filter(kindOn), more = ["car","sub","adv","doc","gift","sick"].filter(kindOn), inMore = more.includes(cur);
    const tile = (id, icon, label, on, props) => h("button",{type:"button",id:"new-" + id,class:"kindtile","aria-pressed":String(on),...props}, h("span",{class:"kindic"}, svg(icon)), h("span",{class:"kindlab" + (label.length > 8 ? " long" : "")}, label));
    const open = whoSelOpen === "new-more";
    return h("div",{class:"kindstrip",role:"group","aria-label":t("f.type"),style:"--n:" + (main.length + (more.length ? 1 : 0))},
      main.map(k => tile(k, KINDS[k].icon, KINDS[k].label(), k === cur, {onclick:()=>newKind(v, k)})),
      more.length ? h("div",{class:"whosel kindmore"},
        tile("more", inMore ? KINDS[cur].icon : ICON.dots, t("nt.more"), inMore,
          {"aria-haspopup":"menu","aria-expanded":String(open),onclick:()=>{ whoSelOpen = open ? "" : "new-more"; render(); }}),
        open ? h("div",{class:"whomenu selmenu",role:"menu","aria-label":t("nt.more")}, more.map(k =>
          h("button",{type:"button",class:"whoitem",role:"menuitemradio","aria-checked":String(k === cur),onclick:()=>newKind(v, k)}, svg(KINDS[k].icon),
            h("span",{class:"whoname"}, t(KINDS[k].row), h("small",{}, t(KINDS[k].sub))), k === cur ? svg(ICON.tick) : null))) : null) : null);
  }
  const newHead = (v, action) => [header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>leaveEdit(() => go(v.mk.back))}, svg(ICON.back)), h("span")),
    h("div",{class:"edithead"}, h("h1",{class:"h"}, t("edit.new")), action ? h("div",{class:"edithead-actions"}, action) : null), kindStrip(v)];
  const newWrap = (v, node) => h("div",{}, ...newHead(v), h("div",{class:"card newcard"}, KINDS[v.mk.k].row ? h("h2",{class:"kindttl"}, t(KINDS[v.mk.k].row)) : null, node));
  // Uložit u druhů, jejichž formulář má jinak tlačítko v sobě
  async function saveNewForm(){
    const v = view;
    if (v.busy) return;
    v.busy = "on";
    try{
      if (v.name === "sub") await saveSub(v, subBlank(v));
      else if (v.name === "doc") await saveDoc();
      else await saveCarLog(v, cars.list.find(c => c.id === carVal("cl-car")) || cars.list[0], null);
    }catch(e){ console.error("new record failed", e); toast(t("err.saveShort")); }
    v.busy = "";
  }
  // Výběr události, ke které úkol patří (např. donést kytku na besídku)
  function parentField(it, idp, extra=[]){
    const from = addDays(todayIso(), -30), to = addDays(todayIso(), 180);
    const saved = state.items.filter(e => e.type === "udalost" && e.id !== it.id && (e.id === it.parentId ||
      ((!it.childId || whoIds(e).some(id => whoIds(it).includes(id))) && e.date && (isRepeat(e.repeat) ? (!e.until || e.until >= from) : (e.date >= from && e.date <= to))))).sort(byDate);
    const opts = [...extra.filter(e => e.type === "udalost" && e.id !== it.id).map(e => ({id:e.id, label:(e.title||t("newEvent")) + (e.date ? " · " + prettyDate(e.date) : "") + t("newSuffix")})),
      ...saved.map(e => ({id:e.id, label:e.title + " · " + (isRepeat(e.repeat) ? repText(e) : prettyDate(e.date))}))];
    if (!opts.length && !it.parentId) return null;
    return field(t("f.parent"), h("select",{id:idp,onchange:e=>{it.parentId=e.target.value;}}, h("option",{value:""},t("f.parentNone")),
      opts.map(o => h("option",{value:o.id,selected:o.id===it.parentId}, o.label))), true);
  }
  // Popisek v poli (uživatel 15. 12.): v prázdném poli je velký uprostřed, při psaní se zmenší do horního rohu a zůstane.
  // Příklad (placeholder) se ukáže až po klepnutí. Výběry a data mají popisek dál nad polem.
  const floatable = el => el?.tagName === "TEXTAREA" || (el?.tagName === "INPUT" && !/^(date|time|checkbox|radio|range|file|color|hidden)$/.test(el.type));
  function fl(lab, el, labEl){
    if (!el.getAttribute("placeholder")) el.setAttribute("placeholder", " ");
    return h("div",{class:"fl"}, el, labEl || h("label",{class:"f",for:el.id}, lab));
  }
  const field = (lab, el, full) => h("div",{class: full?"full":""}, ...(floatable(el) ? [fl(lab, el)] : [h("label",{class:"f",for:el.getAttribute?.("data-for") || el.id}, lab), el]));
  const dayText = s => s ? weekdayShort(new Date(s+"T12:00:00")) + " " + fullDate(new Date(s+"T12:00:00")) : t("f.pickDate");
  // Text vypadá jako v kalendáři; klepnutí otevře výběr dne nebo času (průhledné tlačítko přes text)
  const pick = (type, id, val, text, label, on, extra = {}) => h("label",{class:"wpick" + (type === "time" ? " wtime" : "") + (val ? "" : " unset")},
    h("span",{"aria-hidden":"true"}, text),
    h("input",{type, id, value:val||"", "aria-label":label, ...extra, onchange:e=>on(e.target.value)}));
  /**
   * Úkol: volba V den | Nejpozději do, pod ní den a čas (obojí nepovinné; bez dne = Bez termínu).
   * Nejpozději do = lhůta: ukazuje se každý den na Dnes v bloku Do termínu, dokud není hotový. Uloženo jako endDate = date.
   */
  function taskWhen(it, idp, onDate, onTime){
    if (it._by === undefined) it._by = isBy(it);
    const by = it._by && !isRepeat(it.repeat);
    const setBy = v => { it._by = v; it.endDate = v && it.date ? it.date : ""; render(); };
    const seg = isRepeat(it.repeat) ? null : h("div",{class:"wrow wseg"}, h("div",{class:"seg",role:"group","aria-label":t("f.due")},
      h("button",{type:"button","aria-pressed":String(!by),onclick:()=>setBy(false)}, t("f.on")),
      h("button",{type:"button","aria-pressed":String(by),onclick:()=>setBy(true)}, t("f.by"))));
    const row = h("div",{class:"wrow dt mid"},
      pick("date", idp+"-date", it.date, dayText(it.date), by ? t("f.by") : t("f.date"), v => { it.date = v; it.endDate = it._by && v ? v : ""; onDate(); render(); }),
      pick("time", idp+"-time", it.time, it.time || t("f.time"), t("f.time"), v => { it.time = v; onTime(); render(); }));
    return h("div",{class:"full when"}, seg, row);
  }
  /**
   * Datum a čas položky. U akce jako v kalendáři v telefonu: přepínač Celý den, pod ním řádek začátku
   * (den … čas) a řádek konce (den … čas), bez popisků. Konec se sám nastaví o hodinu později,
   * jiný den na druhém řádku = vícedenní akce, Celý den schová časy.
   * onDate a onTime doplní, co se má po změně stát navíc (hlídání duplicit, upozornění).
   */
  function whenFields(it, idp, onDate = () => {}, onTime = () => {}){
    if (!endOn){
      const date = field(it.type==="udalost"?t("f.date"):t("f.due"), h("input",{type:"date",id:idp+"-date",value:it.date,onchange:e=>{ setStart(it, e.target.value); onDate(); render(); }}));
      const time = field(t("f.time"), h("input",{type:"time",id:idp+"-time",value:it.time,onchange:e=>{ it.time=e.target.value; onTime(); render(); }}));
      return [date, time];
    }
    if (it.type !== "udalost") return [taskWhen(it, idp, onDate, onTime)];
    // Akce bez času je celodenní; nová akce začíná s časem
    if (it._allDay === undefined) it._allDay = !!it.date && !it.time && !it.endTime && !it._new;
    // Začátek bez konce: konec o hodinu později (jako v kalendáři)
    if (!it._allDay && it.time && !it.endTime && !spanDays(it.date, it.endDate)){ setEndAfter(it, 60); it._endGuess = true; }
    const allDay = h("label",{class:"wrow wall"}, h("span",{}, t("f.allDay")),
      h("input",{type:"checkbox",class:"switch",role:"switch",id:idp+"-allday",checked:!!it._allDay,onchange:e=>{
        it._allDay = e.target.checked;
        // Časy si pamatujeme, ať se po vypnutí vrátí
        if (it._allDay){ it._times = [it.time, it.endTime]; it.time = ""; it.endTime = ""; onTime(); }
        else if (it._times){ [it.time, it.endTime] = it._times; it._times = null; onTime(); }
        render(); }}));
    const endDay = it.endDate || it.date;
    const start = h("div",{class:"wrow dt"},
      pick("date", idp+"-date", it.date, dayText(it.date), t("f.date"), v => { setStart(it, v); onDate(); render(); }),
      it._allDay ? null : pick("time", idp+"-time", it.time, it.time || t("f.time"), t("f.time"), v => { setStartTime(it, v); onTime(); render(); }));
    const end = h("div",{class:"wrow dt"},
      pick("date", idp+"-end", endDay, dayText(endDay), t("f.end"), v => { setEndDay(it, v); render(); }, {min: it.date || ""}),
      it._allDay ? null : pick("time", idp+"-endt", it.endTime, it.endTime || t("f.endTime"), t("f.endTime"), v => { setEndTime(it, v); render(); }));
    return [h("div",{class:"full when"}, allDay, start, end)];
  }
  const hmMin = s => { const [a, b] = (s||"").split(":").map(Number); return a * 60 + (b || 0); };
  const minHm = m => String(Math.floor(m / 60)).padStart(2,"0") + ":" + String(m % 60).padStart(2,"0");
  // Konec = začátek + min minut; přes půlnoc skočí na další den
  function setEndAfter(it, min){
    if (!it.time) return;
    const m = hmMin(it.time) + min;
    it.endTime = minHm(m % 1440);
    if (it.date) it.endDate = m >= 1440 ? addDays(it.date, 1) : (spanDays(it.date, it.endDate) ? it.endDate : "");
  }
  // Nový čas začátku posune konec, ať akce trvá stejně dlouho (bez konce = hodina)
  function setStartTime(it, v){
    const n = spanDays(it.date, it.endDate);
    const dur = it.time && it.endTime && !n ? hmMin(it.endTime) - hmMin(it.time) : 60;
    // S událostí se posune i odchod ze školy a návrat
    if (v && it.time && it.pay) for (const k of ["leave","back"]) if (it.pay[k]) it.pay = {...it.pay, [k]: minHm(Math.max(0, Math.min(1439, hmMin(it.pay[k]) + hmMin(v) - hmMin(it.time))))};
    it.time = v;
    if (!v) return;
    if (n) { if (!it.endTime) it.endTime = v; return; }
    if (!it.endTime) it._endGuess = true;
    setEndAfter(it, dur > 0 ? dur : 60);
  }
  function setEndDay(it, v){
    it.endDate = v && it.date && v > it.date ? v : "";
    // Jednodenní akce musí končit po začátku
    if (!it.endDate && it.time && it.endTime && it.endTime <= it.time) setEndAfter(it, 60);
  }
  function setEndTime(it, v){
    it.endTime = v; it._endGuess = false;
    // Konec dřív než začátek ve stejný den = přes půlnoc
    if (v && it.time && it.date && !it.endDate && v <= it.time) it.endDate = addDays(it.date, 1);
  }
  // Posun začátku posune i konec, ať akce trvá stejně dlouho
  function setStart(it, v){ const n = spanDays(it.date, it.endDate); it.date = v; if (n && v) it.endDate = addDays(v, n); }
  // Jak často se akce opakuje. Popisky berou den z data (každý měsíc 15., 2. úterý v měsíci)
  // a pod výběrem jsou nejbližší termíny, ať je hned vidět, co volba znamená.
  function repLabel(rule, date){
    const d = date || todayIso();
    if (rule === "monthly") return t("rep.monthly", Number(d.slice(8)));
    if (rule === "monthwd"){ const {n, last} = nthWeekday(d); const wd = weekdayLong(new Date(d + "T12:00:00")); return last ? t("rep.monthLast", wd) : t("rep.monthwd", n, wd); }
    return t("rep." + rule);
  }
  /** Krátce do řádku: „každé 2 týdny“ */
  const repText = it => it.repeat === "weekly" ? t("weekly") : t("rs." + (it.repeat === "monthwd" ? "monthly" : it.repeat));
  // Tlačítko bez nadpisu (Místo, Opakování, Upozornění; uživatel 15. 12.): ikonka a hodnota, nebo název, když je prázdné.
  // Výběr otevře průhledné tlačítko (pickButton) přes celou plochu.
  const optBtn = (icon, text, empty, ctl, cls) => h("label",{class:"optbtn" + (empty ? " empty" : "") + (cls ? " " + cls : "")},
    svg(ICON[icon]), h("span",{"aria-hidden":"true"}, text), ctl);
  function placeField(it, id){
    return h("div",{class:"full optwrap"}, h("label",{class:"optin"}, svg(ICON.pin),
      h("input",{type:"text",id,value:it.place||"",placeholder:t("f.place"),"aria-label":t("f.place"),autocomplete:"off",oninput:e=>it.place=e.target.value})));
  }
  function repeatField(it, id){
    // Starší neznámé pravidlo necháme ve výběru, ať se úpravou samo nezmění
    const rules = isRepeat(it.repeat) || !it.repeat ? REPEATS : [...REPEATS, it.repeat];
    const sel = h("select",{id,"aria-label":t("f.repeat"),onchange:e=>{ it.repeat = e.target.value; if (!it.repeat) it.until = ""; render(); }},
      h("option",{value:""}, t("f.noRepeat")),
      rules.map(r => h("option",{value:r,selected:it.repeat===r}, repLabel(r, it.date))));
    const next = isRepeat(it.repeat) && it.date ? upcoming(it.repeat, it.date, it.date < todayIso() ? todayIso() : it.date, 3, it.until, it.skip||[]) : [];
    return h("div",{class:"full optwrap"}, optBtn("repeat", it.repeat ? repLabel(it.repeat, it.date) : t("f.repeat"), !it.repeat, sel),
      next.length ? h("p",{class:"note",style:"margin:6px 0 0"}, t("rep.next", next.map(prettyDate).join(", "))) : null);
  }
  // QR platba: banka ji načte fotoaparátem, nebo z obrázku v galerii
  function payCard(it, fixable){
    const p = it.pay || {};
    const code = spd({account:p.account, amount:p.amount, currency:p.currency, vs:p.vs, msg:p.msg || it.title, date:it.date});
    const sum = money(p.amount, p.currency, locale());
    const head = h("div",{style:"display:flex;justify-content:space-between;align-items:baseline;gap:12px"},
      h("div",{class:"eyebrow"}, t("pay.title")), sum ? h("div",{class:"paysum"}, sum) : null);
    const card = h("div",{class:"card paycard",style:"margin-top:20px"}, head);
    if (!code){
      card.append(h("p",{class:"note",style:"margin:8px 0 0"}, t(p.account && !toIban(p.account) ? (fixable ? "pay.badFix" : "pay.badAccount") : p.amount ? "pay.noAccount" : "pay.qrNeed")));
      return card;
    }
    const qr = qrcode(0, "M"); qr.addData(code); qr.make();
    const box = h("div",{class:"qrbox",role:"img","aria-label":t("pay.qrAria")}); box.innerHTML = qr.createSvgTag({cellSize:6, margin:3, scalable:true});
    const file = qr.createDataURL(8, 4);
    const iban = toIban(p.account);
    card.append(box, h("p",{class:"note",style:"margin:10px 0 0;text-align:center"}, t("pay.qrHint")),
      h("div",{class:"links",style:"justify-content:center;margin-top:12px"},
        h("a",{href:file,download:"qr-platba.gif"}, t("pay.saveQr")),
        h("button",{onclick:()=>copyText(p.account, t("pay.copied"))}, t("pay.copyAcc")),
        p.vs ? h("button",{onclick:()=>copyText(p.vs, t("pay.copied"))}, t("pay.copyVs")) : null),
      h("p",{class:"note",style:"margin:12px 0 0;text-align:center"}, "IBAN " + iban.replace(/(.{4})/g, "$1 ").trim()));
    return card;
  }
  // Oprava čísla účtu: jen u platby, kde Aloiz účet ve zdroji našel. Při psaní se QR karta přepočítá.
  // Ruční zadání platby od nuly zůstává pryč (účet bez nalezeného se nenabízí).
  function accountField(it, id, found, onChange){
    if (!isTask(it) || it.kind !== "pay" || !it.pay || !found) return null;
    const hint = h("p",{class:"note",style:"margin:6px 0 0"});
    const upd = () => { const a = (it.pay.account || "").trim(); hint.textContent = !a ? t("pay.fixEmpty") : toIban(a) ? t("pay.fixOk") : t("pay.fixBad"); };
    upd();
    const inp = h("input",{type:"text",id,value:it.pay.account||"",inputmode:"text",autocomplete:"off",spellcheck:"false",
      oninput:e=>{ it.pay = {...it.pay, account: e.target.value}; upd(); onChange && onChange(); }});
    return h("div",{class:"full"}, fl(t("pay.account"), inp), hint);
  }
  // Vyzvednutí zásilky: Místo | Přepravce a Zásilka | Heslo místo opakování (údaje jsou ve sloupci pay)
  const isParcel = it => isTask(it) && it.kind === "parcel";
  const CARRIERS = ["Zásilkovna", "Z-BOX", "AlzaBox", "Balíkovna", "Česká pošta", "PPL", "DPD", "GLS", "InPost", "WE|DO", "DHL", "UPS", "FedEx"];
  // Celý text pole v malém okně uprostřed (nadpis = název pole). S onSave jde text i upravit; OK ho převezme.
  function showFull(lab, val, onSave){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const area = onSave ? h("textarea",{class:"fullarea",rows:"3",spellcheck:"false","aria-label":lab}, val) : null;
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg fulldlg",role:"dialog","aria-modal":"true","aria-label":lab},
        h("div",{class:"dlgq"}, lab),
        area || h("div",{class:"fulltext"}, val),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn ghost small",onclick:()=>copyText(area ? area.value : val, t("pay.copied"))}, t("parcel.copy")),
          // Jen OK (ne „Hotovo“, to by se pletlo s hotovým úkolem): převezme text a zavře
          h("button",{class:"btn primary small",onclick:()=>{ if (onSave) onSave(area.value); close(); }}, "OK"))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  // Pole na půl řádku: dlouhý text končí třemi tečkami, klepnutí na něj ukáže celý text v okně
  function clipField(lab, id, val, set, extra){
    const inp = h("input",{type:"text",id,value:val||"",autocomplete:"off",spellcheck:"false",...(extra||{}),
      oninput:e=>set(e.target.value),
      onfocus:()=>{ if (inp.scrollWidth <= inp.clientWidth + 1) return;
        inp.blur(); showFull(lab, inp.value, v => { inp.value = v; set(v); }); }});
    return h("div",{class:"clipf"}, fl(lab, inp));
  }
  function parcelFields(it, idp){
    const setP = k => v => { it.pay = {...(it.pay||{}), [k]: v}; };
    return [
      clipField(t("f.place"), idp+"-place", it.place, v => it.place = v),
      clipField(t("parcel.carrier"), idp+"-carrier", it.pay?.carrier, setP("carrier"), {list:"aloiz-carriers"}),
      h("datalist",{id:"aloiz-carriers"}, CARRIERS.map(c => h("option",{value:c}))),
      clipField(t("parcel.code"), idp+"-code", it.pay?.code, setP("code")),
      clipField(t("parcel.pin"), idp+"-pin", it.pay?.pin, setP("pin")),
    ];
  }
  // Jen ke čtení: dlouhý text se třemi tečkami, klepnutím se ukáže celý v okně
  const clipText = (lab, val) => {
    if (!val) return "";
    const open = e => { const el = e.currentTarget; if (el.scrollWidth > el.clientWidth + 1) showFull(lab, val); };
    return h("span",{class:"clipt",role:"button",tabindex:"0",onclick:open,
      onkeydown:e=>{ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); open(e); } }}, val);
  };
  // Úkol jde v úpravě označit jako vyřízený (uživatel 8. 12.); u opakovaného jen otevřený termín. Platí po Uložit.
  function doneSwitch(it, occ){
    const one = isRepeat(it.repeat) && occ && extraOn && !it.done;
    const on = one ? (it.doneDates||[]).includes(occ) : !!it.done;
    return h("label",{class:"wrow wall donerow"}, h("span",{}, t(one ? "f.doneOcc" : "f.done")),
      h("input",{type:"checkbox",class:"switch",role:"switch",id:"e-done",checked:on,onchange:e=>{
        if (one){ const set = new Set(it.doneDates||[]); e.target.checked ? set.add(occ) : set.delete(occ); it.doneDates = [...set].sort(); }
        else it.done = e.target.checked; }}));
  }
  let privateHintVisible = false, privateHintTimer = null;
  function privateSwitch(it){
    return h("div",{class:"private-action"},
      h("label",{class:"private-toggle"+(it.isPrivate?" active":"")},
        h("input",{type:"checkbox",role:"switch",id:"e-private","aria-label":t("item.private"),checked:!!it.isPrivate,
          onchange:e=>{
            it.isPrivate = e.target.checked;
            clearTimeout(privateHintTimer);
            privateHintVisible = e.target.checked;
            render();
            if (privateHintVisible) privateHintTimer = setTimeout(()=>{
              privateHintVisible = false;
              document.querySelector(".private-toggle-hint")?.classList.remove("visible");
            },3000);
          }}),
        svg(ICON.lock), h("span",{"aria-hidden":"true"}, t("item.private"))),
      h("span",{class:"private-toggle-hint"+(privateHintVisible?" visible":""),role:"status"},t("item.privateHint")));
  }
  // Jak vzniká nákupní seznam: u úkolu s nákupem pod názvem, mění se už při psaní (uživatel 24. 12.)
  function buyHint(it){
    const el = h("p",{class:"note full buyhint",role:"status"});
    el.sync = () => {
      const on = isShopList(it);
      el.hidden = !(extraOn && it.type !== "udalost" && !it.kind && isShopTitle(it.title));
      el.textContent = el.hidden ? "" : t(on ? "buy.linked" : "buy.how");
    };
    el.sync();
    return el;
  }
  function viewEdit(v){
    const src = v.item || state.items.find(i => i.id === v.id);
    if (!src) return viewToday();
    if (ro()) return viewDetail(src);
    if (!v.draft) v.draft = {...src, pay: src.pay ? {...src.pay} : src.pay};
    // Výchozí podoba až po vykreslení: formulář si při něm sám doplní třeba konec události
    if (v.snap === undefined) queueMicrotask(() => { v.snap ??= draftKey(v.draft); });
    const it = v.draft;
    const fix = !!src.pay?.account;
    let pay = isTask(it) && it.kind === "pay" ? payCard(it, fix) : null;
    const repay = () => { if (!pay) return; const n = payCard(it, fix); pay.replaceWith(n); pay = n; };
    const privateEl = privateOn && (src._new || src.userId === session?.user?.id) ? privateSwitch(it) : null;
    const doneEl = isTask(it) && !src._new ? doneSwitch(it, v.occ) : null;
    // Nákup: jen co koupit, patří rodičům stejně jako na obrazovce Nákup
    if (v.mk?.k === "shop") return newWrap(v, h("div",{class:"fields"}, field(t("f.what"), h("input",{type:"text",id:"e-title",value:it.title,placeholder:t("shop.addPh"),enterkeyhint:"done",
      oninput:e=>it.title=e.target.value,onkeydown:e=>{ if (e.key === "Enter") saveEdit(); }}), true),
      extraOn ? h("p",{class:"note full buyhint"}, t("buy.how")) : null));
    const hint = buyHint(it);
    const clash = clashLines(editClashes(it), it.id);
    const fields = h("div",{class:"fields"},
      v.mk ? h("div",{class:"full typerow"}, h("span",{}, t("f.who")), whoSelect("e-kid", it)) : typeRow(it, "e", whoSelect("e-kid", it)),
      field(t("f.what"), h("input",{type:"text",id:"e-title",value:it.title,placeholder:t("f.whatPh"),oninput:e=>{ it.title=e.target.value; hint.sync(); }}), true),
      hint,
      ...whenFields(it, "e", undefined, remindReset(it)),
      // Kryje se s…: hned pod dnem a časem (uživatel 28. 12.)
      clash.length ? h("div",{class:"full whenclash",role:"status"}, clash) : null,
      ttImpact(it, {id:"e", full:true, occ: isRepeat(src.repeat) && it.date === src.date ? v.occ : "", onEnd:render}),
      ...(isParcel(it) ? parcelFields(it, "e") : [
      placeField(it, "e-place"),
      repeatField(it, "e-rep"),
      it.repeat ? field(t("f.until"), h("input",{type:"date",id:"e-until",value:it.until||"",min:it.date||"",onchange:e=>{ it.until=e.target.value; render(); }})) : null]),
      it.date ? remindField(it, "e") : null,
      accountField(it, "e-acc", fix, repay),
      isTask(it) ? parentField(it, "e-parent") : null,
      field(t("f.note"), h("textarea",{id:"e-note",style:"min-height:64px",oninput:e=>it.note=e.target.value}, it.note||""), true),
      isHold(it) && !src._new ? h("div",{class:"full holdbox"}, h("span",{}, t("free.low")), h("button",{type:"button",class:"btn ghost small",onclick:()=>{ it.kind = ""; saveEdit(); }}, svg(ICON.pin), t("free.confirm"))) : null,
      doneEl ? h("div",{class:"full privatedonerow single"}, doneEl) : null);
    const del = h("div",{style:"margin-top:18px"});
    // Stejné okno jako u mazání ze seznamu, i s Vrátit zpět (uživatel 23. 12.)
    if (!src._new) del.append(h("button",{class:"btn ghost small danger",onclick:()=>askDelete({_base:src, _occ:v.occ}, back)}, svg(ICON.trash), t("del.item")));
    const rev = parseReview(src.review), unsure = rev.k === "new" ? rev.text : "";
    if (v.mk) return h("div",{}, ...newHead(v, privateEl), h("div",{class:"card newcard"}, fields));
    return h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>leaveEdit(back)}, svg(ICON.back)), h("span")),
      // Nadpis Upravit a vpravo tlačítko Zdroj na jednom řádku (uživatel 11. 12.)
      h("div",{class:"edithead"}, h("h1",{class:"h"}, src._new ? t("edit.new") : t("edit.title")),
        h("div",{class:"edithead-actions"},
          privateEl,
          it.sourceId ? h("button",{class:"btn ghost small",onclick:()=>go({name:"source", id:it.sourceId, from:view})}, svg(ICON.file), t("src.edit")) : null)),
      unsure ? h("div",{class:"warntext top",role:"note"}, unsure) : null,
      pay,
      h("div",{class:"card",style:"margin-top:20px"}, fields),
      !src._new && src.type === "udalost" ? evTasksBox(src, v) : null,
      !src._new && src.type === "udalost" && sharesOn ? shareEventBox(src) : null,
      del);
  }
  // ---------- úkoly připojené k události (uživatel 12. 12.) ----------
  // Úkol z úpravy události: po Uložit / Zpět se vracíme do rozpracované úpravy události
  function editFromEvent(v, item){
    const ret = {view: v, prev: prevView};
    prevView = v;
    go(item._new ? {name:"edit", id:item.id, item, ret} : {name:"edit", id:item.id, ret});
  }
  const taskWhenText = x => x.date ? (isBy(x) ? dueText(x.date) : prettyDate(x.date) + (x.time ? ", " + x.time : "")) : t("noDate");
  const taskWho = x => groupLabel(x) || whoNames(x);
  const taskDot = x => { const c = child(x.childId); return h("span",{class:"dot",style:"background:" + (c ? mc(c.color) : "var(--muted)")}); };
  function evTasksBox(ev, v){
    const tasks = state.items.filter(x => isTask(x) && x.parentId === ev.id)
      .sort((a,b) => (a.done?1:0) - (b.done?1:0) || (a.date ? 0 : 1) - (b.date ? 0 : 1) || byDate(a,b));
    const box = h("div",{class:"card evtasks",style:"margin-top:18px"}, h("div",{class:"eyebrow"}, t("evt.title")));
    if (!tasks.length) box.append(h("p",{class:"note",style:"margin:8px 0 0"}, t("evt.none")));
    tasks.forEach(x => { const row = h("button",{type:"button",class:"linkbtn evtask" + (x.done ? " done" : ""),onclick:()=>editFromEvent(v, x)},
      taskDot(x),
      h("span",{class:"evtx"}, h("span",{class:"evtt"}, ...ttlOf(x)),
        h("span",{class:"evtm"}, [taskWho(x), taskWhenText(x), x.done ? t("evt.done") : ""].filter(Boolean).join(" · "))));
      if (!ro()) swipeDeleteAction(row, () => askDelete(x)); box.append(row); });
    box.append(h("button",{type:"button",class:"btn ghost small",style:"margin-top:12px",onclick:()=>addTaskToEvent(ev, v)}, svg(ICON.plus), t("evt.add")));
    return box;
  }
  // Volba: nový úkol k události, nebo připojit některý z existujících
  function addTaskToEvent(ev, v){
    const free = state.items.filter(x => isTask(x) && !x.done && x.parentId !== ev.id && !isSick(x) && !isGift(x));
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"dialog","aria-modal":"true","aria-label":t("evt.add")},
        h("div",{class:"dlgico"}, svg(ICON.plus)),
        h("div",{class:"dlgq"}, t("evt.add")),
        h("div",{class:"dlgttl"}, ev.title),
        h("div",{class:"dlgbtns"},
          h("button",{class:"qtile",onclick:()=>{ close(); newTaskForEvent(ev, v); }}, svg(ICON.plus), t("evt.new")),
          free.length ? h("button",{class:"qtile",onclick:()=>{ close(); pickTaskForEvent(ev, free); }}, svg(ICON.list), t("evt.pick")) : null,
          h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".qtile").focus();
  }
  function newTaskForEvent(ev, v){
    // Pro stejného člena; u neopakované události rovnou na její den
    const it = {...newItem(), type:"ukol", childId: ev.childId || "", also: [...(ev.also || [])], forParents: ev.forParents || false, forKids: ev.forKids || false,
      parentId: ev.id, date: !isRepeat(ev.repeat) && ev.date ? ev.date : ""};
    if (v) editFromEvent(v, it);
    else { prevView = view; go({name:"edit", id:it.id, item:it}); } // z rychlého menu v seznamu: po Uložit zpět do seznamu
  }
  // Seznam nevyřízených úkolů (nejdřív u stejného člena), klepnutím se úkol připojí k události
  function pickTaskForEvent(ev, free){
    const same = x => (ev.childId && whoIds(x).some(id => whoIds(ev).includes(id))) || (!!ev.forParents && !!x.forParents) || (!!ev.forKids && !!x.forKids);
    const all = [...free].sort((a,b) => (same(a) ? 0 : 1) - (same(b) ? 0 : 1) || (a.date ? 0 : 1) - (b.date ? 0 : 1) || byDate(a,b));
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const list = h("div",{class:"picklist"});
    const fill = q => {
      q = (q || "").trim().toLocaleLowerCase();
      const hit = all.filter(x => !q || x.title.toLocaleLowerCase().includes(q));
      list.replaceChildren(...hit.map(x => {
        const par = x.parentId ? state.items.find(e => e.id === x.parentId) : null;
        return h("button",{type:"button",class:"linkbtn evtask",onclick:()=>{
            x.parentId = ev.id; save(); close(); toast(t("evt.linked")); render(); }},
          taskDot(x),
          h("span",{class:"evtx"}, h("span",{class:"evtt"}, ...ttlOf(x)),
            h("span",{class:"evtm"}, [taskWho(x), taskWhenText(x), par ? t("evt.other", par.title) : ""].filter(Boolean).join(" · "))));
      }));
      if (!hit.length) list.append(h("p",{class:"note",style:"margin:8px 0"}, t("evt.noHit")));
    };
    const search = all.length > 6 ? h("input",{type:"search",class:"picksearch",placeholder:t("evt.search"),"aria-label":t("evt.search"),oninput:e=>fill(e.target.value)}) : null;
    fill("");
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg pickdlg",role:"dialog","aria-modal":"true","aria-label":t("evt.pick")},
        h("div",{class:"dlgq"}, t("evt.pickTitle")),
        h("div",{class:"dlgttl"}, ev.title),
        search, list,
        h("div",{class:"dlgbtns"}, h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    (search || ov.querySelector(".btn")).focus();
  }
  // Sdílet jednu akci odkazem (např. ostatním rodičům kvůli spolujízdě). Odkaz ukazuje vždy aktuální podobu.
  function shareEventBox(src){
    if (src.isPrivate) return null;
    const tok = shares.get(src.id);
    const box = h("div",{class:"card",style:"margin-top:18px"},
      h("div",{class:"eyebrow",style:"display:flex;gap:8px;align-items:center"}, svg(ICON.link), t("evs.title")));
    if (!tok){
      box.append(h("p",{class:"note",style:"margin:8px 0 12px"}, t("evs.note")),
        h("button",{class:"btn ghost small",onclick:async()=>{
          if (anon()){ openReg(); return; }
          const r = await supabase.rpc("share_item", {item: src.id});
          if (r.error || !r.data){ toast(t("err.saveSql")); return; }
          shares.set(src.id, r.data); render(); }}, t("evs.make")));
      return box;
    }
    const link = location.origin + "/akce/" + tok;
    const text = t("evs.msg", src.title) + " " + link;
    box.append(h("p",{class:"note",style:"margin:8px 0 0"}, t("evs.live")),
      h("div",{class:"addr",style:"margin-top:12px"}, link),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
        navigator.share ? h("button",{class:"btn primary small",onclick:()=>navigator.share({title:src.title, text}).catch(()=>{})}, t("share.send")) : null,
        h("a",{class:"btn ghost small",href:"https://wa.me/?text=" + encodeURIComponent(text),target:"_blank",rel:"noopener"}, "WhatsApp"),
        h("button",{class:"btn ghost small",onclick:()=>copyText(link, t("linkCopied"))}, t("copyLink")),
        h("a",{class:"btn ghost small",href:link,target:"_blank",rel:"noopener"}, t("evs.open"))),
      h("button",{class:"btn small",style:"background:transparent;padding-inline-start:0;margin-top:10px",onclick:async()=>{
        const r = await supabase.rpc("unshare_item", {item: src.id});
        if (r.error){ toast(t("err.saveSql")); return; }
        shares.delete(src.id); toast(t("evs.stopped")); render(); }}, t("evs.stop")));
    return box;
  }
  // Jen ke čtení (chůva, babička): podrobnosti bez úprav
  function viewDetail(it){
    const c = child(it.childId);
    const line = (lab, val) => val ? h("div",{class:"detrow"}, h("span",{class:"f"}, lab), h("span",{}, val)) : null;
    const end = spanOf(it) ? " – " + prettyDate(it.endDate) + (it.endTime ? ", " + it.endTime : "") : it.endTime && it.time ? "–" + it.endTime : "";
    const when = [it.date ? prettyDate(it.date) : t("noDate"), it.time].filter(Boolean).join(", ") + end + (isRepeat(it.repeat) ? " · " + repText(it) + (it.until ? " " + untilText(it.until) : "") : "");
    const tasks = state.items.filter(x => x.parentId === it.id && !doneTask(x));
    return h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span")),
      h("div",{class:"eyebrow",style:"margin-top:12px"}, typeName(it.type)),
      h("h1",{class:"h",style:"margin-top:6px;overflow-wrap:anywhere"}, it.title),
      h("div",{class:"card",style:"margin-top:20px"},
        line(t("f.who"), groupLabel(it) ? groupLabel(it) : isMulti(it) ? whoKids(it).flatMap(k => [h("span",{class:"dot",style:"background:"+mc(k.color)+";margin-inline:6px"}), nm(k)]) : c ? [h("span",{class:"dot",style:"background:"+mc(c.color)+";margin-inline-end:6px"}), nm(c)] : ""),
        line(it.type === "udalost" ? t("f.date") : t("f.due"), when),
        line(t("tt.leave"), tripPay(it).leave), line(t("tt.return"), tripPay(it).back),
        isParcel(it) ? [line(t("f.place"), clipText(t("f.place"), it.place)), line(t("parcel.carrier"), clipText(t("parcel.carrier"), it.pay?.carrier)),
          line(t("parcel.code"), clipText(t("parcel.code"), it.pay?.code)), line(t("parcel.pin"), clipText(t("parcel.pin"), it.pay?.pin))] : line(t("f.place"), it.place),
        tasks.length ? line(t("ro.tasks"), tasks.map(x => x.title).join(", ")) : null,
        line(t("f.note"), it.note)),
      isTask(it) && it.kind === "pay" ? payCard(it) : null,
      h("p",{class:"note",style:"margin-top:18px"}, t("ro.note")));
  }
  const editDup = it => findDup(it, state.items.filter(i => i.id !== it.id));

  // ---------- kolize ----------
  // Dospělí, kteří mohou odvézt: já a další dospělí ze společné rodiny
  const adults = () => state.children.filter(isAdult).map(c => c.id);
  // Akce, která může s něčím kolidovat: má čas, nebo trvá víc dní
  const timed = i => i.type === "udalost" && i.date && (i.time || spanDays(i.date, i.endDate));
  function editClashes(it){
    if (!timed(it)) return [];
    const n = spanDays(it.date, it.endDate);
    const occ = expand(it.date, addDays(it.date, n)).filter(i => base(i).id !== it.id && !doneTask(i));
    return clashesOf({id: it.id, date: n ? "" : it.date}, findClashes([...occ, {...it}], adults()));
  }
  // Varování ke kolizím; u vícedenní akce se stejný text za každý den neopakuje
  const clashLines = (list, id) => [...new Set(list.map(k => clashText(k, id)))].map(x => h("div",{class:"warntext"}, x));
  function reviewClashes(){
    const evs = pending.filter(i => timed(i) && (i.action === "new" || i.action === "update"));
    if (!evs.length) return [];
    const dates = evs.flatMap(i => [i.date, spanDays(i.date, i.endDate) ? i.endDate : ""]).filter(Boolean).sort();
    const changed = new Set(pending.filter(i => i.action === "update" || i.action === "cancel").map(i => i.matchId));
    const occ = expand(dates[0], dates[dates.length-1]).filter(i => !changed.has(base(i).id) && !doneTask(i));
    return findClashes([...occ, ...evs], adults());
  }
  const clashWho = x => { const c = child(x.childId); return [x._start && x.date !== x._start ? "" : x.time, x.title].filter(Boolean).join(" ") + (c ? " · " + nm(c) : ""); };
  // Text k jedné položce: s čím se kryje, a když nikdo nemůže odvézt, tak i to
  function clashText(k, id){
    const others = k.items.filter(x => base(x).id !== id);
    return t("clash.with", others.map(clashWho).join(", ")) + (k.kind === "nobody" ? " " + t("clash.nobody") : "");
  }
  function clashHead(k){
    if (k.kind === "same"){ const c = child(k.childId); return isSelf(c) ? t("clash.sameMe") : t("clash.same", c ? nm(c) : ""); }
    return t(k.kind === "nobody" ? "clash.nobody" : "clash.overlap");
  }
  // Kolize, které rodič označil jako vyřešené, si pamatujeme v prohlížeči
  let clashOk = new Set(); try{ clashOk = new Set(JSON.parse(localStorage.getItem("aloiz-clash-ok") || "[]")); }catch{}
  function markClashOk(key){
    clashOk.add(key);
    try{ localStorage.setItem("aloiz-clash-ok", JSON.stringify([...clashOk].slice(-200))); }catch{}
    render();
  }
  function clashCard(from, to){
    const list = findClashes(expand(from, to).filter(i => !doneTask(i)), adults())
      .filter(k => !clashOk.has(k.key) && k.items.some(x => matchesMemberFilter(x)));
    if (!list.length) return null;
    const card = h("section",{class:"inboxcard clashcard"}, h("div",{class:"eyebrow"}, t("clash.title")));
    list.slice(0, 3).forEach(k => card.append(h("div",{class:"clash"},
      h("div",{class:"ttl"}, prettyDate(k.date)),
      h("div",{class:"sub"}, clashHead(k)),
      ...k.items.map(x => h("button",{class:"linkbtn clashrow",onclick:()=>openEdit(x)}, clashWho(x))),
      ro() ? null : h("button",{class:"btn ghost small",style:"margin-top:8px",onclick:()=>markClashOk(k.key)}, t("clash.ok")))));
    if (list.length > 3) card.append(h("p",{class:"note",style:"margin:8px 0 0"}, t("clash.more", list.length - 3)));
    return card;
  }
  function saveEdit(){
    const it = view.draft; if (!it) return;
    if (!it.title.trim()){ toast(t("edit.needTitle")); document.getElementById("e-title")?.focus(); return; }
    if (view.mk?.k === "shop"){ addShop(it.title.trim()); toast(t("saved")); go(mkHome(view)); if (anon()) openReg("saved"); return; }
    if (!hasWho(it)){ toast(t("edit.needWho")); return; }
    const clean = {...it, title: it.title.trim(), ...cleanEnd(it)}; if (!isTask(clean)) clean.parentId = ""; delete clean._new; delete clean._base; delete clean._occ; delete clean._allDay; delete clean._ttCmp; delete clean._endGuess; delete clean._times; delete clean._by;
    if (isShopList(clean)){ const p = parseShop(clean.title); clean.title = buildShop(p, p.items); } // věci v nákupu vždy oddělené čárkou
    if (checkOn) clean.review = ""; // upravený záznam je zkontrolovaný
    const commit = () => {
      const idx = state.items.findIndex(i => i.id === clean.id);
      if (idx >= 0) state.items[idx] = {...state.items[idx], ...clean};
      else state.items.push({...clean, userId:session?.user?.id||"", createdAt: Date.now(), source: t("src.manual")});
      save(); toast(t("saved"));
      if (view.ret){ const r = view.ret; prevView = r.prev; go(r.view); } // úkol otevřený z úpravy události
      else go(prevView.name === "add" ? addHome(prevView) : ["edit","review"].includes(prevView.name) ? {name:"today"} : prevView);
      if (idx < 0 && anon()) openReg("saved"); // zkouška: připomenout, že bez registrace se to smaže
    };
    // Stejná položka už u tohoto člena je: zeptat se v okně, jestli ji opravdu uložit
    if (editDup(clean)){ askDup(clean, commit); return; }
    commit();
  }
  // Neuložené změny v úpravě záznamu (uživatel 23. 12.): šipka i systémové Zpět se nejdřív zeptají.
  // Prázdné hodnoty a pomocná pole formuláře (_allDay…) se nepočítají.
  const draftKey = d => JSON.stringify(d, (k, x) => k[0] === "_" || x === "" || x === null || x === false || (Array.isArray(x) && !x.length) ? undefined : x);
  const editDirty = v => v.name === "ttedit" ? !!v.dirty : v.name === "cardedit" ? cardDirty(v) : v.name === "day" ? !!v.d && dayKeyOf(v.d) !== v.snap : v.name === "edit" && !!v.draft && v.snap !== undefined
    && (draftKey(v.draft) !== v.snap || (!!v.mk && !!v.draft.title.trim()));
  // Zavře okno a teprve pak přejde jinam: okno má v historii vlastní záznam a na další obrazovku se jde, až když je pryč
  function closeThen(close, fn){
    close(); syncLayer(); let n = 0;
    const wait = () => { if (history.state?.layer && n++ < 25) setTimeout(wait, 20); else fn(); };
    setTimeout(wait, 20);
  }
  function leaveEdit(leave){
    if (!editDirty(view)){ leave(); return; }
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const then = fn => closeThen(close, fn);
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"lv-h"},
        h("div",{class:"dlgico"}, svg(ICON.pen)),
        h("div",{class:"dlgq",id:"lv-h"}, t("edit.leaveQ")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>then(view.name === "ttedit" ? saveTt : view.name === "cardedit" ? saveCard : view.name === "day" ? saveDay : saveEdit)}, t("save")),
          h("button",{class:"btn ghost",onclick:()=>then(leave)}, t("edit.leaveNo")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  function askDup(it, ok){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true"},
        h("div",{class:"dlgico"}, svg(ICON.list)),
        h("div",{class:"dlgq"}, t(it.type === "udalost" ? "edit.dupEv" : "edit.dupTask")),
        h("div",{class:"dlgttl"}, it.title),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); ok(); }}, t("edit.saveAnyway")),
          h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  function back(){
    if (view.name === "ask-history"){ go({name:"ask"}); return; }
    if (view.name === "edit" && view.ret){ const r = view.ret; prevView = r.prev; go(r.view); return; } // zpět do úpravy události
    go(["edit","source"].includes(prevView.name) ? {name:"today"} : prevView);
  }
  // direct: rovnou klasická úprava (jinak se nákup s více než 3 věcmi otevře jako odškrtávací seznam)
  function openEdit(it, direct = false){
    const item = base(it);
    const rev = parseReview(item.review);
    // Nejistý záznam zůstane ke kontrole, dokud ho rodič neuloží nebo nepotvrdí; důvod ukáže úprava nahoře
    if (rev.k === "new" && !rev.text){
      item.review = "";
      save();
    }
    if (!direct && extraOn && !ro() && isShopList(item)){ openBuy(it); return; }
    prevView = view; go({name:"edit", id: item.id, occ: it._occ});
  }

  // ---------- nákupní seznam (uživatel 22. 12.) ----------
  // Nákup s více než 3 věcmi: klepnutím na úkol se otevře odškrtávací seznam. Věci jsou jen v názvu úkolu (lib/shop.js).
  const buyItem = v => state.items.find(i => i.id === v.id);
  const buyParts = it => { const p = it && isTask(it) && !it.kind ? parseShop(it.title) : null; return p && p.items.length > 1 ? p : null; };
  const buyDone = (it, occ) => !!it.done || (!!occ && (it.doneDates || []).includes(occ));
  const buyOcc = it => isRepeat(base(it).repeat) ? it._occ || "" : "";
  function openBuy(it){
    const from = ["add","edit","review","source"].includes(view.name) ? {name:"today"} : view;
    go({name:"buy", id: base(it).id, occ: buyOcc(it), from});
    buySync(base(it).id);
  }
  // Změny seznamu. Než se uloží, vezme se čerstvý stav ze serveru a změny se položí na něj,
  // ať si dva rodiče nakupující zároveň navzájem nepřepíšou, co už je koupené.
  let buyOps = [], buyRun = Promise.resolve();
  function buyApply(id, fn){
    const it = state.items.find(i => i.id === id); if (!it) return;
    buyOps.push({id, fn}); fn(it); render(); buySync(id);
  }
  function buySync(id){
    buyRun = buyRun.then(async () => {
      const ops = buyOps.filter(o => o.id === id);
      await saving;
      const cur = state.items.find(i => i.id === id);
      if (cur && !offline && !offlineOnly && navigator.onLine && synced.items.has(id)){
        const r = await supabase.from("items").select("*").eq("id", id).maybeSingle();
        const now = state.items.findIndex(i => i.id === id);
        if (r.data && now >= 0){
          const fresh = rowToItem(r.data), row = JSON.stringify(itemToRow(fresh));
          if (ops.length || synced.items.get(id) === JSON.stringify(itemToRow(state.items[now]))){
            buyOps.filter(o => o.id === id).forEach(o => o.fn(fresh));
            state.items[now] = {...state.items[now], title: fresh.title, pay: fresh.pay, done: fresh.done, doneDates: fresh.doneDates};
            synced.items.set(id, row);
          }
        }
      }
      if (ops.length) await save();
      buyOps = buyOps.filter(o => !ops.includes(o));
      if (view.name === "buy" && view.id === id) render();
    }).catch(e => { console.error("buy sync", e); buyOps = buyOps.filter(o => o.id !== id); save(); });
  }
  // Zapíše věci a koupené do úkolu. Všechno koupené = úkol vyřízený, jakmile něco zbývá, je zase otevřený.
  function buyWrite(it, occ, items, set){
    const p = buyParts(it); if (!p || !items.length) return;
    const wasAll = p.items.every(n => isBought(boughtSet(it, occ), n));
    it.title = buildShop(p, items); it.pay = boughtPay(items, set, occ);
    const all = items.every(n => isBought(set, n));
    if (all !== buyDone(it, occ) && (all || wasAll)) toggleDone(occ ? {...it, _base:it, _occ:occ} : it);
  }
  const buyTick = (occ, name, on) => it => { const p = buyParts(it); if (!p) return;
    const set = boughtSet(it, occ), k = name.trim().toLocaleLowerCase(); on ? set.add(k) : set.delete(k); buyWrite(it, occ, p.items, set); };
  const buyAdd = (occ, names) => it => { const p = buyParts(it); if (!p) return;
    const x = addToShop(p.items, boughtSet(it, occ), names); buyWrite(it, occ, x.items, x.set); };
  // Smaže jednu věc; když zbyde jediná, je z nákupu zase obyčejný úkol a seznam se zavře
  function buyDrop(v, name){
    const it = buyItem(v), p = buyParts(it); if (!p) return;
    const k = name.trim().toLocaleLowerCase(), was = {title:it.title, pay:it.pay}, last = p.items.length <= 2, on = isBought(boughtSet(it, v.occ), name);
    if (last) go(v.from || {name:"today"});
    buyApply(it.id, x => { const q = buyParts(x); if (q) buyWrite(x, v.occ, q.items.filter(n => n.trim().toLocaleLowerCase() !== k), boughtSet(x, v.occ)); });
    toast(t("deleted"), {label:t("undo"), fn:()=>buyApply(it.id, last ? x => { Object.assign(x, was); } : x => { buyAdd(v.occ, [name])(x); if (on) buyTick(v.occ, name, true)(x); })});
  }
  // Název v seznamech: velký nákup má ikonku tašky a jen první tři věci s třemi tečkami (uživatel 22. 12.)
  const ttlOf = (it, name = x => x) => isGift(it) ? [h("span",{class:"buyic"}, svg(ICON.gift)), name(it.title)] : isAnn(it) ? [h("span",{class:"buyic"}, svg(annIcon(it.kind))), name(it.title)] : isShopList(it) ? [h("span",{class:"buyic"}, svg(ICON.bag)), name(shortShop(it))] : [name(it.title)];
  // „koupeno 3 z 16“ do řádku pod názvem
  function buyCount(it){
    if (!isTask(it) || !it.pay?.bought || it.done) return "";
    const p = buyParts(base(it)); if (!p) return "";
    const set = boughtSet(it, buyOcc(it)), n = p.items.filter(x => isBought(set, x)).length;
    return n ? t("buy.count", n, p.items.length) : "";
  }
  function buyAddBox(v, onAdd){
    const inp = h("input",{type:"text",id:"buy-add",value:v.text||"",placeholder:t("buy.addPh"),"aria-label":t("buy.addPh"),enterkeyhint:"done",
      oninput:e=>{ v.text = e.target.value; }, onkeydown:e=>{ if (e.key === "Enter") add(); }});
    const add = () => { const names = splitItems(inp.value); if (!names.length) return;
      v.text = ""; onAdd(names); document.getElementById("buy-add")?.focus(); };
    return h("div",{class:"packadd"}, inp, h("button",{class:"iconbtn","aria-label":t("add"),onclick:add}, svg(ICON.plus)));
  }
  // ---------- akční ceny u věcí v Nákupu ----------
  // Zkouška jen pro správce (uživatel 28. 12.), proto jsou texty jen česky přímo tady. Akce čte z letáků /admin (app/api/deals).
  let deals = null, dealAsk = false;
  const dealsOn = () => !!lojzik?.admin;
  const dealShops = () => { try{ const a = JSON.parse(localStorage.getItem("aloiz-deal-shops")); return Array.isArray(a) ? a : []; }catch{ return []; } };
  const dealSort = () => { try{ return localStorage.getItem("aloiz-deal-sort") === "1"; }catch{ return false; } };
  async function loadDeals(){
    if (dealAsk) return; dealAsk = true;
    try{
      const r = await apiFetch("/api/deals", {quiet:true});
      if (r.ok){ deals = (await r.json()).items || []; if (["shop","buy"].includes(view.name)) render(); }
      else dealAsk = false;
    }catch(e){ console.warn("deals", e); dealAsk = false; }
  }
  const dealKc = n => Number(n).toLocaleString("cs-CZ", {minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2}) + " Kč";
  const dealDay = s => { const [, m, d] = s.split("-"); return +d + ". " + +m + "."; };
  const dealFind = name => dealsOn() && deals ? dealsFor(name, deals, dealShops(), todayIso()) : [];
  // Pod věcí všechny značky v akci po obchodech, úplně první je nejlevnější. Z obchodu hned 3, zbytek po klepnutí.
  const DEAL_TOP = 3, dealMore = new Set();
  const dealLine = (d, best) => h("small",{class:"deal"},
    h("b",{class: best && !d.soon ? "best" : ""}, shopLabel(d.shop) + " " + dealKc(d.price)),
    " " + [d.name, d.pack, d.card_price && d.card_price < d.price ? "s kartou " + dealKc(d.card_price) : "",
      d.soon ? "od " + dealDay(d.valid_from) : "do " + dealDay(d.valid_to)].filter(Boolean).join(" · "));
  // only = jen akce jednoho obchodu (řazení Podle obchodů); růžová zůstává jen té nejlevnější ze všech
  const dealLines = (name, only) => perShop(dealFind(name)).flatMap((g, i) => {
    if (only && g.shop !== only) return [];
    const key = g.shop + "|" + name, rest = g.deals.length - DEAL_TOP, open = dealMore.has(key);
    // Řádek je uvnitř tlačítka, které věc odškrtne, proto se klepnutí dál nepouští
    const flip = e => { e.stopPropagation(); e.preventDefault(); if (open) dealMore.delete(key); else dealMore.add(key); render(); };
    return [...(open ? g.deals : g.deals.slice(0, DEAL_TOP)).map((d, j) => dealLine(d, !i && !j)),
      rest > 0 ? h("small",{class:"deal more",role:"button",tabindex:"0","aria-expanded":String(open),onclick:flip,
        onkeydown:e=>{ if (e.key === "Enter" || e.key === " ") flip(e); }}, open ? "Zobrazit méně" : "Zobrazit další") : null];
  });
  function dealBar(sortable){
    if (!dealsOn()) return null;
    loadDeals();
    const on = dealShops(), id = "deal-shops", open = whoSelOpen === id;
    // Nabídka po zaškrtnutí zůstane otevřená, zavře ji klepnutí jinam nebo Zpět (uživatel 28. 12.: místo řady políček)
    const flip = s => { lsSet("aloiz-deal-shops", JSON.stringify(on.includes(s) ? on.filter(x => x !== s) : [...on, s])); render();
      document.getElementById("deal-" + s)?.focus({preventScroll:true}); };
    return h("div",{class:"dealbar"},
      h("div",{class:"whosel","data-for":id},
        h("button",{type:"button",id,class:"selbtn"+(on.length ? "" : " ph"),"aria-label":"Obchody v okolí","aria-haspopup":"listbox","aria-expanded":String(open),
          onclick:()=>{ whoSelOpen = open ? "" : id; render(); }},
          h("span",{class:"selval"}, on.length ? "Akce: " + SHOPS.filter(s => on.includes(s.id)).map(s => s.name).join(", ") : "Vyber obchody v okolí"), svg(ICON.chev)),
        open ? h("div",{class:"whomenu selmenu",role:"listbox","aria-label":"Obchody v okolí","aria-multiselectable":"true"}, SHOPS.map(s => { const yes = on.includes(s.id);
          return h("button",{type:"button",id:"deal-"+s.id,class:"whoitem",role:"option","aria-selected":String(yes),onclick:()=>flip(s.id)},
            h("span",{class:"box"}, yes ? svg(ICON.tick) : null), h("span",{class:"whoname"}, s.name)); })) : null),
      sortable && on.length ? h("button",{class:"chip","aria-pressed":String(dealSort()),onclick:()=>{ lsSet("aloiz-deal-sort", dealSort() ? "" : "1"); render(); }}, "Podle obchodů") : null);
  }
  const buyBack = v => h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"today"})}, svg(ICON.back));
  function viewBuy(v){
    const it = buyItem(v), p = buyParts(it);
    if (!p) return viewToday();
    const set = boughtSet(it, v.occ), left = p.items.filter(n => !isBought(set, n)), got = p.items.filter(n => isBought(set, n));
    const row = (n, on, shop) => { const el = h("button",{class:"packrow",role:"checkbox","aria-checked":String(on),onclick:()=>buyApply(it.id, buyTick(v.occ, n, !on))},
      h("span",{class:"box"}, on ? svg(ICON.tick) : null), h("span",{class:"pt"}, n.charAt(0).toLocaleUpperCase() + n.slice(1), ...(on ? [] : dealLines(n, shop))));
      if (!ro()) swipeDeleteAction(el, () => askModDelete(n, () => buyDrop(v, n)));
      return el; };
    const groups = dealsOn() && deals && dealSort() && dealShops().length ? byShop(left, deals, dealShops(), todayIso()) : null;
    return h("div",{}, header(buyBack(v), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("buy.title")),
      h("p",{class:"muted",style:"margin:6px 0 0;font-size:15px"}, buyDone(it, v.occ) ? t(left.length ? "buy.done" : "buy.allDone") : t("buy.left", left.length, p.items.length)),
      h("div",{class:"buybtns"},
        h("button",{class:"btn ghost small",onclick:()=>go({name:"buyedit", id:v.id, occ:v.occ, from:v, draft:p.items.map(n => ({n, on:isBought(set, n)}))})}, svg(ICON.list), t("buy.editItems")),
        h("button",{class:"btn ghost small",onclick:()=>openEdit(v.occ ? {...it, _base:it, _occ:v.occ} : it, true)}, svg(ICON.pen), t("buy.editRecord"))),
      dealBar(true),
      h("section",{class:"card buycard"}, buyAddBox(v, names => buyApply(it.id, buyAdd(v.occ, names))),
        ...(groups ? groups.flatMap(g => [h("div",{class:"dealshop"}, g.shop ? shopLabel(g.shop) : "Bez akce"), ...g.items.map(n => row(n, false, g.shop))]) : left.map(n => row(n, false))),
        ...got.map(n => row(n, true))));
  }
  function viewBuyEdit(v){
    if (!buyParts(buyItem(v))) return viewToday();
    return h("div",{}, header(buyBack(v), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("buy.editItems")),
      h("p",{class:"note",style:"margin:8px 0 0"}, t("buy.linked")),
      h("section",{class:"card buycard"},
        ...v.draft.map((x, i) => h("div",{class:"buyedit"},
          h("input",{type:"text",id:"buy-"+i,value:x.n,"aria-label":t("buy.item", i + 1),oninput:e=>{ x.n = e.target.value; }}),
          h("button",{class:"iconbtn bare","aria-label":t("buy.remove", x.n),onclick:()=>{ v.draft.splice(i, 1); render(); }}, svg(ICON.trash)))),
        buyAddBox(v, names => { v.draft.push(...names.map(n => ({n, on:false}))); render(); })));
  }
  function saveBuyEdit(){
    const v = view, it = buyItem(v); if (!it) return;
    // Rozepsaná věc v okénku Přidat se taky uloží; víc věcí v jednom poli se rozdělí
    const rows = [...v.draft, ...splitItems(v.text).map(n => ({n, on:false}))].flatMap(x => splitItems(x.n).map(n => ({n, on:x.on})));
    if (!rows.length){ toast(t("buy.needOne")); return; }
    const uniq = addToShop([], new Set(), rows.map(x => x.n)).items;
    const set = new Set(rows.filter(x => x.on).map(x => x.n.trim().toLocaleLowerCase()));
    buyApply(it.id, x => buyWrite(x, v.occ, uniq, set));
    toast(t("saved")); go(v.from);
  }

  // ---------- kalendář ----------
  let calSlide = "", calSel = "", addDay = "";
  function viewCalendar(v){
    const td = todayIso();
    if (chronOn()) krNeed();
    const krDays = new Set((chronOn() && chron?.list || []).map(e => e.day));
    const month = v.month || td.slice(0,7); const sel = v.sel || (td.startsWith(month) ? td : month + "-01");
    const first = month + "-01"; const fd = new Date(first+"T12:00:00");
    const start = addDays(first, -((fd.getDay()+6)%7));
    const occ = expand(start, addDays(start, 41)).filter(i => i.date && matchesMemberFilter(i) && !doneTask(i)); // hotové úkoly jsou dole v „Hotovo“ jako na Dnes
    const hols = holsFor(start, addDays(start, 41), activeMemberFilter());
    const holOn = ds => hols.filter(x => x.date <= ds && (x.endDate || x.date) >= ds);
    const grid = h("div",{class:"month"+(calSlide ? " slide"+calSlide : ""),role:"grid","aria-label":t("cal.month")});
    calSlide = "";
    for (let k=0;k<7;k++) grid.append(h("div",{class:"wd"}, weekdayShort(new Date(addDays(start,k)+"T12:00:00"))));
    for (let k=0;k<42;k++){
      const ds = addDays(start,k); const dd = new Date(ds+"T12:00:00");
      const here = occ.filter(i => i.date === ds);
      const dots = h("span",{class:"dots"}); [...new Set(here.flatMap(i=>groupLabel(i) ? ["#999"] : whoKids(i).length ? whoKids(i).map(k => mc(k.color)) : ["#999"]))].slice(0,4).forEach(col => dots.append(h("i",{style:"background:"+mc(col)})));
      const sk = sickOn(ds, activeMemberFilter());
      grid.append(h("button",{class:(ds.slice(0,7)!==month?"out ":"")+(ds===td?"today ":"")+(holOn(ds).length?"hol ":"")+(sk.length?"sick":""),style: sk.length ? sickStyle(sk) : null,"aria-pressed":String(ds===sel),"aria-label":t("cal.dayAria", prettyDate(ds), here.length) + (krDays.has(ds) ? ", " + t("kr.title") : ""),
        onclick:()=>go({name:"calendar", month, sel: ds})}, h("span",{}, dd.getDate()), dots, krDays.has(ds) ? h("i",{class:"krribbon"}) : null));
    }
    const shift = n => { const d = new Date(first+"T12:00:00"); d.setMonth(d.getMonth()+n); const m = iso(d).slice(0,7); calSlide = n > 0 ? "n" : "p"; return {name:"calendar", month:m, sel: m===td.slice(0,7)?td:m+"-01"}; };
    // Potažení prstem přes kalendář doleva/doprava přepne měsíc
    onSwipe(grid, n => go(shift(n)));
    // Nemoc první, stejně jako na Dnes (uživatel 23. 12.)
    const dayList = occ.filter(i => i.date === sel).sort((a,b) => isSick(b) - isSick(a) || byTime(a,b));
    // Nadpis dne je zároveň tlačítko: vrátí kalendář na aktuální měsíc a vybere dnešek
    const away = sel !== td;
    const sec = h("section",{class:"sec daylist"}, h("button",{type:"button",class:"eyebrow calday"+(away?" away":""),"aria-label":t("cal.toToday"),
      onclick:()=>{ if (away){ calSlide = month > td.slice(0,7) ? "p" : month < td.slice(0,7) ? "n" : ""; go({name:"calendar"}); } }},
      h("span",{}, prettyDate(sel)), away ? h("span",{class:"totoday"}, svg(ICON.cal), t("today")) : null));
    holOn(sel).forEach(x => sec.append(h("div",{class:"holrow day"}, h("span",{}, holLabel(x)), h("small",{}, holT(x.kind)))));
    if (krDays.has(sel)) sec.append(krCalCard(sel));
    if (!dayList.length) sec.append(h("p",{class:"empty",style:"padding:12px 0"},memberFilterEmptyText()));
    renderList(sec, dayList, {showChild: showsMemberNames()});
    calSel = sel; // Přidat dole pak předvyplní tento den u ručního zadání
    // Nadpis s nabídkou a výběr člena vpravo na jeho řádku, stejně jako Úkoly (uživatel 29. 12.)
    return h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")),
      titleRow(titleMenu(t("cal.title"), [], !freeOn() ? [] : [{icon:svg(ICON.search), label:t("free.title"), fn:()=>go({name:"free", from:view})}, ...(!extraOn ? [] : [
        {icon:svg(ICON.cake), label:t("an.edit"), fn:()=>go({name:"days", from:view})},
        {icon:svg(ICON.people), label:t("an.fromContacts"), fn:()=>go({name:"dayimport", from:view})},
        ...(giftsOn() ? [{icon:svg(ICON.gift), label:t("gf.allIdeas"), fn:()=>go({name:"gifts", from:view})}] : [])])]), state.children.length > 1),
      pollCard(polls.filter(pollLive), view),
      h("div",{class:"monthnav"},
        h("button",{class:"iconbtn bare","aria-label":t("cal.prev"),onclick:()=>go(shift(-1))}, svg(ICON.back)),
        h("h1",{style:"font-size:28px"}, monthYear(fd)),
        h("button",{class:"iconbtn bare","aria-label":t("cal.next"),onclick:()=>go(shift(1))}, svg(ICON.next))),
      grid, sec);
  }
  // ---------- Najít volno a hlasování o termínu (uživatel 30. 12. 2026) ----------
  // Hledá lib/free.js v tom, co apka zná. Soukromé akce ostatních pošle /api/free jen jako „má něco“, bez názvu.
  const freeIds = who => state.children.filter(c => forMemberBase(who, c.id)).map(c => c.id);
  const freeOn = () => !ro() && state.children.length > 0;
  let freePriv = {key:"", list:[]};
  function freePrivNeed(from, to){
    const key = [session?.user?.id, from, to].join("|");
    if (freePriv.key === key || !privateOn || members.length < 2 || offline) return;
    freePriv = {key, list: freePriv.key.split("|")[0] === session?.user?.id ? freePriv.list : []};
    apiFetch("/api/free?from=" + from + "&to=" + to).then(async r => { if (!r.ok) throw r.status; const x = await r.json();
      if (freePriv.key !== key) return; freePriv.list = x.busy || []; if (["free"].includes(view.name)) render(); })
      .catch(() => { if (freePriv.key === key) setTimeout(() => { if (freePriv.key === key) freePriv.key = ""; }, 15000); });
  }
  function freeBusy(ids, from, to){
    const out = [], mine = i => !hasWho(i) || ids.some(id => forMemberBase(i, id));
    for (const i of state.items){
      if (!i.date || !takesTime(i) || !mine(i)) continue;
      const n = i.type === "udalost" ? spanDays(i.date, i.endDate) : 0;
      const days = isRepeat(i.repeat) ? occurrences(i.repeat, i.date, addDays(from, -n), to, i.until, i.skip || []) : [i.date];
      for (const d of days){
        const endDate = n ? addDays(d, n) : "";
        if ((endDate || d) < from || d > to || (i.type !== "udalost" && (i.doneDates || []).includes(d))) continue;
        out.push({ids: hasWho(i) ? state.children.filter(c => forMemberBase(i, c.id)).map(c => c.id) : null, date:d, endDate, time:i.time || "", endTime:i.endTime || "", title:i.title, key:i.id + "@" + d});
      }
    }
    return [...out, ...freePriv.list.filter(b => !b.ids || b.ids.some(id => ids.includes(id)))];
  }
  function freeFind(q){
    const ids = freeIds(q.who), kids = state.children.filter(c => ids.includes(c.id) && !isAdult(c)), last = addDays(todayIso(), FREE_MAX), to = q.to > last ? last : q.to;
    if (!ids.length) return {free:[], near:[]};
    freePrivNeed(todayIso(), last);
    if (q.kind === "hours" && kids.length) ttNeed();
    const state0 = new Set((schoolOn() ? holidaysBetween(q.from, addDays(to, 7), "none") : []).filter(x => x.kind === "state").map(x => x.date));
    // Kdo má prázdniny v Nastavení vypnuté, nechce je vidět, ale volno ve škole dítě má i tak
    const own = new Map(kids.map(c => { const d = kidDistrict(c); return [c.id, schoolOn() ? holidaysBetween(q.from, addDays(to, 7), d === "off" ? "none" : d) : []]; }));
    return findFree({...q, to}, {busy:freeBusy(ids, q.from, to), today:todayIso(), now:nowHm(), stateOff:d => state0.has(d), adults:ids.some(id => isAdult(child(id))),
      kids:kids.map(c => ({id:c.id, off:d => own.get(c.id).some(x => x.date <= d && (x.endDate || x.date) >= d),
        school:d => { const tt = ttOn() && ttOf(c.id); if (!tt) return null; const x = ttDayOf(tt, c, d); return x.from && x.to ? [x.from, x.to] : null; }}))});
  }
  // „pá 26. 3.“ v pořadí podle jazyka
  const dayMini = d => { const x = new Date(d + "T12:00:00"); return ["cs","sk"].includes(getLang()) ? weekdayShort(x).toLocaleLowerCase(locale()) + " " + x.getDate() + ". " + (x.getMonth() + 1) + "." : new Intl.DateTimeFormat(locale(), {weekday:"short", day:"numeric", month:"short"}).format(x); };
  const slotText = s => dayMini(s.date) + (s.endDate ? " – " + dayMini(s.endDate) : "") + (s.time ? ", " + hmText(s.time) + (s.endTime ? "–" + hmText(s.endTime) : "") : "");
  const slotKey = s => [s.date, s.endDate, s.time].join("|");
  /** „4 dny · bez dovolené · děti zmeškají školu: 1 den“ */
  const slotSub = (s, q) => [s.days > 2 ? t("free.d", s.days) : "", !["hours","weekend"].includes(q.kind) && freeIds(q.who).some(id => isAdult(child(id))) ? t("free.vacN", s.vac) : "", s.school ? t("free.schoolN", s.school) : ""].filter(Boolean).join(" · ");
  /** „Velikonoční prázdniny (čt 25. 3.) · Velký pátek“: prázdniny s daty, svátek s datem, jen když je mimo termín */
  function slotHols(s, q){
    const ids = freeIds(q.who).filter(id => !isAdult(child(id))), hols = holsFor(addDays(s.date, -8), addDays(s.endDate || s.date, 8), ids.length ? ids : "all");
    return slotHolidays(s, hols).map(x => holLabel(x) + (x.kind === "school" || !x.inside ? " (" + slotText({date:x.date, endDate:x.endDate}) + ")" : "")).join(" · ");
  }
  const hitText = b => { const who = b.ids ? byMeFirst(b.ids).map(child).filter(Boolean).map(nm).join(", ") : "", when = b.endDate ? slotText({date:b.date, endDate:b.endDate}) : dayMini(b.date) + (b.time ? " " + hmText(b.time) : "");
    return b.title ? b.title + (who && state.children.length > 1 ? " (" + who + ")" : "") + ", " + when : t("free.priv", who) + ", " + when; };
  const slotWho = who => ({childId:who.childId || "", also:[...(who.also || [])], forParents:!!who.forParents, forKids:!!who.forKids});
  const slotItem = (s, who, title, kind = "") => ({...newItem(), ...slotWho(who), type:"udalost", title, kind, date:s.date, endDate:s.endDate || "", time:s.time || "", endTime:s.endTime || ""});
  function slotSave(s, who, title, kind){
    const it = slotItem(s, who, title, kind); delete it._new;
    state.items.push({...it, createdAt:Date.now(), source:t("src.manual")}); save();
  }
  function viewFree(v){
    const td = todayIso(), q = v.q ||= {...freeDefaults(td), who:{type:"udalost", ...annWho(), also:[]}};
    if (q.from < td) q.from = td;
    if (q.to < q.from) q.to = q.from;
    const set = (k, x) => { q[k] = x; v.more = false; };
    const pick = (k, lab, opts) => field(lab, menuField("free-" + k, lab, opts, q[k], "", x => set(k, x)));
    const day = (k, lab, min) => field(lab, h("input",{type:"date",id:"free-" + k,value:q[k],min,max:addDays(td, FREE_MAX),required:true,onchange:e=>{ if (e.target.value) set(k, e.target.value); render(); }}));
    const days = [["any", t("free.on.any")], ["work", t("free.on.work")], ["we", t("free.on.we")]];
    const r = freeFind(q), sel = v.pick, on = s => !!sel?.some(x => slotKey(x) === slotKey(s));
    const tap = s => { if (!sel){ slotMenu(v, s); return; }
      if (on(s)) v.pick = sel.filter(x => slotKey(x) !== slotKey(s)); else if (sel.length >= 5){ toast(t("poll.max")); return; } else sel.push(s);
      render(); };
    const row = s => h("button",{class:"annrow freerow",...(sel ? {role:"checkbox","aria-checked":String(on(s))} : {}),onclick:()=>tap(s)},
      sel ? h("span",{class:"box"}, on(s) ? svg(ICON.tick) : null) : null,
      h("span",{class:"annname"}, slotText(s), slotSub(s, q) ? h("small",{}, slotSub(s, q)) : null, slotHols(s, q) ? h("small",{class:"freehol"}, slotHols(s, q)) : null, s.hits.map(b => h("small",{class:"freehit"}, t("free.hit") + " " + hitText(b)))),
      sel ? null : svg(ICON.next));
    const cap = v.more ? 60 : 8, part = (title, list) => list.length ? [h("div",{class:"subhead"}, title), h("section",{class:"annsec",style:"margin-top:4px"}, list.slice(0, cap).map(row))] : [];
    const more = !v.more && (r.free.length > cap || r.near.length > cap);
    // Školní prázdniny známe jen do konce posledního zadaného školního roku
    const known = SCHOOL_YEARS[SCHOOL_YEARS.length - 1].year.slice(5) + "-08-31";
    const blind = schoolOn() && q.to > known && q.kind !== "hours" && freeIds(q.who).some(id => !isAdult(child(id)));
    return h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"calendar"})}, svg(ICON.back)),
        sel ? h("button",{class:"btn ghost small",onclick:()=>{ v.pick = null; render(); }}, t("cancel")) : h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t(sel ? "poll.choose" : "free.title")),
      h("div",{class:"card",style:"margin-top:20px"}, h("div",{class:"fields"},
        state.children.length > 1 ? h("div",{class:"full typerow"}, h("span",{}, t("f.who")), whoSelect("free-who", q.who, () => { v.more = false; })) : null,
        h("div",{class:"full"}, pick("kind", t("free.what"), FREE_KINDS.map(k => [k, t("free.k." + k)]))),
        q.kind === "hours" ? [pick("hours", t("free.long"), [1, 2, 3, 4, 6].map(n => [n, t("free.h", n)])), pick("part", t("free.part"), ["any","am","pm","eve"].map(k => [k, t("free.part." + k)]))] : null,
        q.kind === "days" ? pick("days", t("free.long"), [3, 4, 5, 7, 9, 10, 14, 16].map(n => [n, t("free.d", n)])) : null,
        ["hours","day"].includes(q.kind) ? h("div",{class:q.kind === "hours" ? "full" : ""}, pick("on", t("free.on"), days)) : null,
        ["long","days"].includes(q.kind) ? h("div",{class:q.kind === "long" ? "full" : ""}, pick("vac", t("free.vac"), [...[0, 1, 2, ...(q.kind === "days" ? [3, 5] : [])].map(n => [n, n ? t("free.d", n) : t("free.vac0")]), [null, t("free.vacAny")]])) : null,
        q.kind === "day" ? h("div") : null,
        day("from", t("free.from"), td), day("to", t("free.to"), q.from))),
      part(t("free.free"), r.free),
      !r.free.length ? h("p",{class:"empty",role:"status"}, t(r.near.length ? "free.none" : "free.noneAll")) : null,
      part(t("free.near"), r.near),
      more ? h("button",{class:"btn ghost small",style:"margin-top:14px",onclick:()=>{ v.more = true; render(); }}, t("free.more")) : null,
      h("p",{class:"note",style:"margin-top:20px"}, t("free.note"), blind ? " " + t("free.blind", Number(known.slice(0, 4))) : ""));
  }
  // Co s vybraným termínem: událost, podržet, hlasování
  function slotMenu(v, s){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const row = (icon, label, small, fn) => h("button",{class:"qrow freeact",onclick:()=>closeThen(close, fn)}, svg(icon), h("span",{class:"annname"}, label, small ? h("small",{}, small) : null));
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-label":slotText(s)},
        h("div",{class:"dlgttl quickttl"}, slotText(s)), slotHols(s, v.q) ? h("p",{class:"dlgnote"}, slotHols(s, v.q)) : null,
        h("div",{class:"dlgbtns"}, h("div",{class:"qlist"},
          row(ICON.cal, t("free.event"), "", () => { prevView = view; go({name:"edit", item:slotItem(s, v.q.who, "")}); }),
          extraOn ? row(ICON.pin, t("free.hold"), t("free.holdS"), () => askHold(v, s)) : null,
          pollsOn && !anon() ? row(ICON.people, t("free.vote"), t("free.voteS"), () => { v.pick = [s]; render(); }) : null),
          h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".qrow").focus();
  }
  // Podržený termín = událost s kind "hold": je v kalendáři jako „předběžně“, dokud se nepotvrdí
  const isHold = it => it?.type === "udalost" && it.kind === "hold";
  function askHold(v, s){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const inp = h("input",{type:"text",id:"hold-name",maxlength:"80",autocomplete:"off",enterkeyhint:"done",onkeydown:e=>{ if (e.key === "Enter"){ e.preventDefault(); ok(); } }});
    const ok = () => { const name = inp.value.replace(/\s+/g, " ").trim(); if (!name){ toast(t("poll.needName")); inp.focus(); return; }
      slotSave(s, v.q.who, name, "hold"); closeThen(close, () => { go({name:"calendar", month:s.date.slice(0, 7), sel:s.date}); toast(t("free.held")); if (anon()) openReg("saved"); }); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg sickdlg famdlg",role:"dialog","aria-modal":"true","aria-labelledby":"hold-h"},
        h("div",{class:"dlgq",id:"hold-h"}, t("free.hold")), h("p",{class:"dlgnote"}, slotText(s)),
        h("div",{class:"fields",style:"margin-top:14px"}, field(t("free.holdName"), inp, true)),
        h("div",{class:"dlgbtns"}, h("button",{class:"btn primary",onclick:ok}, t("save")), h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    setTimeout(() => inp.focus(), 60);
  }
  function holdConfirm(it){ const src = base(it); src.kind = ""; save(); render(); toast(t("free.confirmed")); }

  // Hlasování: tabulky polls a poll_votes (supabase/hlasovani.sql), hosté přes /hlasovani/<kód>
  let polls = [], pollsOn = false;
  async function loadPolls(){
    if (!familyOn || ro() || anon()){ polls = []; pollsOn = false; return; }
    const uid0 = session?.user?.id, r = await supabase.from("polls").select("*,poll_votes(voter,user_id,name,answers,updated_at)").order("created_at", {ascending:false}).then(x => x, e => ({error:e}));
    if (session?.user?.id !== uid0) return;
    if (r.error && pollsOn && !/PGRST205|42P01/.test(r.error.code || "")) return; // výpadek: nechat, co už máme
    pollsOn = !r.error; polls = r.error ? [] : r.data || [];
  }
  const pollMine = p => p.poll_votes.find(x => x.voter === session?.user?.id);
  // Termín, na kterém ještě záleží: hlasování s vybraným termínem nebo jen s prošlými termíny se v Kalendáři neukazuje
  const pollLive = p => !p.picked && p.options.some(o => (o.endDate || o.date) >= todayIso());
  const pollWaits = p => pollLive(p) && p.options.some(o => !pollMine(p)?.answers?.[o.id]);
  const pollRow = (p, from) => h("button",{class:"annrow",onclick:()=>go({name:"poll", id:p.id, from})}, h("span",{class:"annic"}, svg(ICON.people)),
    h("span",{class:"annname"}, p.title, h("small",{}, pollWaits(p) ? h("b",{class:"urg"}, t("poll.waits")) : t("poll.votesN", p.poll_votes.length))), svg(ICON.next));
  function pollCard(list, from){
    return list.length ? h("section",{class:"card pollcard"}, h("div",{class:"eyebrow"}, t("poll.title")), list.map(p => pollRow(p, from))) : null;
  }
  const voterName = x => { const m = x.user_id && members.find(y => y.user_id === x.user_id), c = m && child(m.self_child_id); return x.user_id === session?.user?.id ? t("me") : c ? nm(c) : m?.display_name || x.name || "?"; };
  const POLL_ANS = ["yes","maybe","no"];
  function viewPollNew(v){
    const inp = h("input",{type:"text",id:"poll-name",maxlength:"80",autocomplete:"off",value:v.title || "",enterkeyhint:"done",oninput:e=>{ v.title = e.target.value; },onkeydown:e=>{ if (e.key === "Enter") savePoll(); }});
    return h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"calendar"})}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("poll.new")),
      h("div",{class:"card",style:"margin-top:20px"}, h("div",{class:"fields"}, field(t("poll.what"), inp, true)),
        v.pick.map(s => h("div",{class:"annrow"}, h("span",{class:"annname"}, slotText(s), s.hits?.length ? h("small",{}, t("free.hit") + " " + s.hits.map(hitText).join("; ")) : null)))));
  }
  async function savePoll(){
    const v = view, title = (v.title || "").replace(/\s+/g, " ").trim(); if (v.busy) return;
    if (!title){ toast(t("poll.needName")); document.getElementById("poll-name")?.focus(); return; }
    v.busy = "save"; fab();
    const options = [...v.pick].sort((a, b) => slotKey(a).localeCompare(slotKey(b))).map((s, k) => ({id:"o" + (k + 1), date:s.date, endDate:s.endDate || "", time:s.time || "", endTime:s.endTime || ""}));
    const r = await supabase.from("polls").insert({title, options, who:slotWho(v.who)}).select("*").single().then(x => x, e => ({error:e}));
    v.busy = "";
    if (r.error){ toast(t("err.save")); if (view === v) fab(); return; }
    polls.unshift({...r.data, poll_votes:[]});
    if (view === v) go({name:"poll", id:r.data.id, from:{name:"calendar"}});
  }
  const pollLink = p => location.origin + "/hlasovani/" + p.token;
  async function pollVote(p, o, a){
    const me0 = session.user.id, was = pollMine(p), answers = {...(was?.answers || {}), [o.id]:a};
    const x = {voter:me0, user_id:me0, name:myName() === t("me") ? "" : myName().slice(0, 40), answers};
    p.poll_votes = [...p.poll_votes.filter(y => y.voter !== me0), x]; render();
    const n = p._n = (p._n || 0) + 1;
    const r = await supabase.from("poll_votes").upsert({poll_id:p.id, ...x, updated_at:new Date().toISOString()}, {onConflict:"poll_id,voter"}).then(y => y, e => ({error:e}));
    if (r.error && p._n === n){ p.poll_votes = [...p.poll_votes.filter(y => y.voter !== me0), ...(was ? [was] : [])]; toast(t("err.save")); render(); }
  }
  async function pollPick(p, o){
    if (p._busy) return; p._busy = true;
    // Podmínka na prázdné picked: když termín vybírají oba rodiče zároveň, událost vznikne jen jednou
    const r = await supabase.from("polls").update({picked:o.id}).eq("id", p.id).eq("picked", "").select("id").then(y => y, e => ({error:e}));
    p._busy = false;
    if (r.error){ toast(t("err.save")); return; }
    if (!r.data?.length){ await loadPolls(); render(); return; }
    p.picked = o.id; slotSave(o, p.who || {}, p.title, "");
    go({name:"calendar", month:o.date.slice(0, 7), sel:o.date}); toast(t("poll.done"));
  }
  function pollDelete(p){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const yes = async () => { const r = await supabase.from("polls").delete().eq("id", p.id).then(y => y, e => ({error:e}));
      if (r.error){ toast(t("err.save")); return; } polls = polls.filter(x => x !== p); closeThen(close, () => { go({name:"calendar"}); toast(t("deleted")); }); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true"}, h("div",{class:"dlgico"}, svg(ICON.trash)), h("div",{class:"dlgq"}, t("poll.delQ")), h("div",{class:"dlgttl"}, p.title),
        h("div",{class:"dlgbtns"}, h("button",{class:"btn primary",onclick:yes}, t("yes")), h("button",{class:"btn ghost",onclick:close}, t("no")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  function viewPoll(v){
    const p = polls.find(x => x.id === v.id), top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"calendar"})}, svg(ICON.back)), h("span"));
    // Čerstvé hlasy při otevření
    if (!v.fresh){ v.fresh = true; loadPolls().then(() => { if (view === v) render(); }); }
    if (!p) return h("div",{}, top, h("p",{class:"empty"}, t("poll.gone")));
    const mine = pollMine(p)?.answers || {}, by = (o, a) => p.poll_votes.filter(x => x.answers?.[o.id] === a);
    const best = Math.max(0, ...p.options.map(o => by(o, "yes").length));
    return h("div",{}, top, h("h1",{class:"h",style:"margin-top:12px"}, p.title),
      p.options.map(o => { const yes = by(o, "yes"), won = p.picked === o.id;
        return h("section",{class:"card pollopt" + (won || (!p.picked && best && yes.length === best) ? " best" : "")},
          h("div",{class:"pollhead"}, h("b",{}, slotText(o)), won ? h("span",{class:"urg"}, t("poll.picked")) : null),
          p.picked ? null : h("div",{class:"seg pollseg",role:"group","aria-label":slotText(o)}, POLL_ANS.map(a => h("button",{type:"button","aria-pressed":String(mine[o.id] === a),onclick:()=>pollVote(p, o, a)}, t("poll." + a)))),
          POLL_ANS.map(a => { const l = by(o, a); return l.length ? h("p",{class:"note pollwho"}, h("b",{}, t("poll." + a) + " " + l.length), " · " + l.map(voterName).join(", ")) : null; }),
          p.picked ? null : h("button",{class:"btn ghost small",style:"margin-top:10px",onclick:()=>pollPick(p, o)}, svg(ICON.cal), t("poll.pick"))); }),
      h("div",{style:"margin-top:22px;display:flex;gap:10px;flex-wrap:wrap"},
        h("button",{class:"btn ghost small danger",onclick:()=>pollDelete(p)}, svg(ICON.trash), t("poll.del"))));
  }

  // ---------- narozeniny a výročí (uživatel 29. 12.) ----------
  const annIcon = k => k === "bday" ? ICON.cake : ICON.heart;
  const annTitle = (kind, name) => t(kind === "bday" ? "an.tBday" : "an.tAnniv", name);
  /** „narozeniny · 40 let“ v daný den */
  const annSub = (it, day) => { const n = yearsOn(Number(it.pay?.year) || 0, day); return t(it.kind === "bday" ? "an.lowBday" : "an.lowAnniv") + (n ? " · " + t("an.years", n) : ""); };
  const annOf = it => { const [, m, d] = it.date.split("-").map(Number); return {kind:it.kind, name:it.pay?.name || it.title, y:Number(it.pay?.year) || 0, m, d}; };
  const annNext = it => nextOccurrence("yearly", it.date, todayIso());
  const annWho = () => parentsOn && kidsOn && state.children.length > 1 ? {childId:"", forParents:true, forKids:true} : {childId:selfId() || state.children[0]?.id || "", forParents:false, forKids:false};
  const annItem = x => ({id:uid(), userId:session?.user?.id||"", ...annWho(), type:"udalost", kind:x.kind, title:annTitle(x.kind, x.name), date:firstDay(x, todayIso()), endDate:"", time:"", endTime:"", place:"", note:"",
    repeat:"yearly", until:"", skip:[], done:false, parentId:"", sourceId:"", createdAt:Date.now(), source:t("src.manual"), remind:"", pay:{name:x.name, year:x.y}, doneDates:[], review:"", also:[]});
  // Den a měsíc v pořadí podle jazyka, rok jen když ho známe
  const annDate = x => new Intl.DateTimeFormat(locale(), {day:"numeric", month:"long", ...(x.y ? {year:"numeric"} : {})}).format(new Date(x.y || 2024, x.m - 1, x.d, 12));
  const annTop = v => header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>v.name === "day" ? leaveEdit(() => go(v.from || {name:"calendar"})) : go(v.from || {name:"calendar"})}, svg(ICON.back)), h("span"));
  // Skupiny (uživatel 30. 12.): název je v pay.group, kdo ji vidí mají všechny její záznamy stejné; „Jen já“ = soukromé záznamy
  const annMine = i => !i.userId || i.userId === session?.user?.id;
  const annSeen = g => g.priv ? t("an.onlyMe") : groupLabel(g) || whoNames(g);
  function annGroups(){
    const m = new Map(), gm = giftMap();
    for (const i of state.items) if (isAnn(i) && i.pay?.group){
      const g = m.get(i.pay.group);
      // „Jen já“ jen když jsou soukromé všechny, jinak by popisek sliboval víc, než platí
      if (g && (i.isPrivate || !g.priv)) g.n++;
      else m.set(i.pay.group, {name:i.pay.group, n:(g?.n || 0) + 1, priv:!!i.isPrivate, childId:i.childId || "", also:i.also || [], forParents:!!i.forParents, forKids:!!i.forKids, gift:m.get(i.pay.group)?.gift});
      // Připomínka dárku platí pro skupinu, když ji mají všichni v ní
      if (giftable(i)){ const x = m.get(i.pay.group), n = leadOf(gm.get(i.id)); x.gift = x.gift === undefined ? n : x.gift && n ? x.gift : 0; }
    }
    return new Map([...m].sort((a, b) => a[0].localeCompare(b[0], locale())));
  }
  /** Dá záznam do skupiny (null = bez skupiny, viditelnost zůstane). false = cizí záznam nejde udělat soukromý */
  function annPut(i, g){
    const {group:_, ...pay} = i.pay || {}; void _;
    if (!g){ i.pay = pay; return true; }
    if (g.priv && !annMine(i)) return false;
    Object.assign(i, {pay:{...pay, group:g.name}, isPrivate:!!g.priv}, g.priv ? {childId:selfId() || state.children[0]?.id || "", also:[], forParents:false, forKids:false}
      : {childId:g.childId || "", also:[...(g.also || [])], forParents:!!g.forParents, forKids:!!g.forKids});
    return true;
  }
  function annPutAll(list, g){
    const no = list.filter(i => !annPut(i, g)).length;
    if (g?.gift) list.forEach(i => { if (!leadOf(giftOf(i.id))) giftSet(i, g.gift); });
    save(); toast(no ? t("an.notMine", no) : t("an.moved", list.length));
  }
  // Pole Skupina ve formuláři a při importu; nová skupina se založí na vlastní obrazovce a vrátí se sem do o.g
  function annGroupField(o, mine = true){
    const gs = annGroups(); if (o.g && !gs.has(o.g.name)) gs.set(o.g.name, o.g);
    const v = view;
    return pmPick(t("an.group"), menuField("an-group", t("an.group"), [["", t("an.noGroup")], ...[...gs.values()].filter(g => mine || !g.priv).map(g => [g.name, g.name]), null, ["\n", t("an.newGroup") + "…"]], o.g?.name || "", "", x => {
      if (x === "\n") setTimeout(() => go({name:"daygroup", into:o, from:v}), 0); else { o.g = gs.get(x) || null; if ("gift" in o && !o.gift && o.g?.gift) o.gift = o.g.gift; } }), true);
  }
  function annAskGroup(ids, from){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const list = () => state.items.filter(i => ids.includes(i.id));
    const row = (icon, label, small, fn) => h("button",{class:"qrow",onclick:()=>closeThen(close, fn)}, svg(icon), h("span",{class:"annname"}, label, small ? h("small",{}, small) : null));
    const put = g => () => { annPutAll(list(), g); if (view === from) from.sel = null; render(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-label":t("an.toGroup")},
        h("div",{class:"dlgttl quickttl"}, t("an.toGroup")),
        h("div",{class:"dlgbtns"}, h("div",{class:"qlist anngroups"},
          [...annGroups().values()].map(g => row(g.priv ? ICON.lock : ICON.people, g.name, annSeen(g), put(g))),
          row(ICON.plus, t("an.newGroup"), "", () => go({name:"daygroup", ids, from})),
          list().some(i => i.pay?.group) ? row(ICON.close, t("an.noGroup"), "", put(null)) : null),
          h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".qrow").focus();
  }
  // Založení a úprava skupiny: název a kdo ji uvidí. Změna platí hned pro všechny její záznamy.
  function viewDayGroup(v){
    const old = v.group ? annGroups().get(v.group) : null;
    if (v.group && !old) return h("div",{}, annTop(v), h("p",{class:"empty"}, t("an.gone")));
    const d = v.d ||= {type:"udalost", name:"", priv:privateOn, ...annWho(), also:[], gift:0, ...(old || {}), ...(old?.priv ? annWho() : {})};
    return h("div",{}, annTop(v), h("h1",{class:"h",style:"margin-top:12px"}, t(old ? "an.editGroup" : "an.newGroup")),
      h("div",{class:"card",style:"margin-top:20px"}, h("div",{class:"fields"},
        field(t("an.groupName"), h("input",{id:"an-gname",type:"text",maxlength:"40",value:d.name,autocomplete:"off",oninput:e=>{ d.name = e.target.value; }}), true),
        privateOn ? h("div",{class:"full typerow",style:"margin-top:14px"}, h("div",{class:"seg typeseg",role:"group","aria-label":t("an.seen")},
          [true, false].map(x => h("button",{type:"button","aria-pressed":String(d.priv === x),onclick:()=>{ d.priv = x; render(); }}, t(x ? "an.onlyMe" : "an.fam")))), d.priv ? null : whoSelect("an-gwho", d)) : whoSelect("an-gwho", d),
        h("p",{class:"note full",style:"margin:10px 0 0"}, t(d.priv ? "an.meNote" : "an.famNote")),
        giftField("an-ggift", d.gift || 0, n => { d.gift = n; render(); }))),
      old ? h("div",{style:"margin-top:18px"}, h("button",{class:"btn ghost small danger",onclick:()=>{
        state.items.filter(i => isAnn(i) && i.pay?.group === old.name).forEach(i => annPut(i, null)); save(); toast(t("an.groupGone")); go({name:"days", from:{name:"calendar"}}); }}, svg(ICON.trash), t("an.delGroup"))) : null);
  }
  function saveDayGroup(){
    const v = view, d = v.d, name = d?.name.replace(/\s+/g, " ").trim(); if (!d) return;
    if (!name){ toast(t("an.needGroup")); document.getElementById("an-gname")?.focus(); return; }
    if ([...annGroups().keys()].some(x => x !== v.group && x.toLocaleLowerCase() === name.toLocaleLowerCase())){ toast(t("an.groupHas")); return; }
    const g = {name, priv:!!d.priv, childId:d.childId, also:d.also || [], forParents:!!d.forParents, forKids:!!d.forKids, gift:d.gift || 0};
    if (v.into){ if ("gift" in v.into && g.gift) v.into.gift = g.gift; v.into.g = g; go(v.from); return; }
    const list = state.items.filter(i => isAnn(i) && (v.group ? i.pay?.group === v.group : v.ids.includes(i.id)));
    // Skupinu se záznamy někoho jiného nejde změnit na „Jen já“, rozpadla by se na dvě
    if (v.group && g.priv && list.some(i => !annMine(i))){ toast(t("an.notMine", list.filter(i => !annMine(i)).length)); return; }
    const was = v.group ? annGroups().get(v.group)?.gift || 0 : 0;
    if (g.gift !== was) list.forEach(i => giftSet(i, g.gift));
    annPutAll(list, g);
    if (v.group) toast(t("saved"));
    go({name:"days", g:name, from:{name:"calendar"}});
  }
  const annSelEnd = v => { v.sel = null; render(); };
  function viewDays(v){
    const every = state.items.filter(i => isAnn(i) && i.date), gs = annGroups();
    if (v.g && !gs.has(v.g)) v.g = undefined;
    if (v.g === "" && !gs.size) v.g = undefined;
    const list = every.filter(i => v.g === undefined || (i.pay?.group || "") === v.g).map(i => ({i, next:annNext(i)})).sort((a, b) => a.next.localeCompare(b.next) || a.i.title.localeCompare(b.i.title, locale()));
    const cur = v.g ? gs.get(v.g) : null, sel = v.sel;
    const ids = list.map(x => x.i.id), all = () => ids.length > 0 && ids.every(id => sel.has(id));
    const allBtn = sel ? h("button",{class:"btn ghost small",onclick:()=>{ const on = !all(); ids.forEach(id => on ? sel.add(id) : sel.delete(id)); render(); }}, t(all() ? "an.uncheck" : "an.checkAll")) : null;
    // Skupiny i akce jsou v nabídce pod nadpisem, na obrazovce zůstává jen seznam (uživatel 30. 12.); při označování jen křížek a Vybrat vše
    const none = every.filter(i => !i.pay?.group).length, show = (g, label, n, icon) => ({icon:svg(icon), label:label + " · " + n, on:v.g === g, fn:()=>{ v.g = g; render(); window.scrollTo(0, 0); }});
    const picks = gs.size ? [show(undefined, t("an.all"), every.length, ICON.cake), ...[...gs.values()].map(g => show(g.name, g.name, g.n, g.priv ? ICON.lock : ICON.people)), none ? show("", t("an.noGroup"), none, ICON.list) : null].filter(Boolean) : [];
    const root = h("div",{}, sel ? header(h("button",{class:"iconbtn bare","aria-label":t("cancel"),onclick:()=>annSelEnd(v)}, svg(ICON.close)), allBtn) : annTop(v),
      h("section",{class:"datehead taskshead anntitle"}, sel ? h("h1",{class:"h"}, t("an.mark")) : titleMenu(t("an.title"), picks, [
        every.length ? {icon:svg(ICON.tasks), label:t("an.mark"), fn:()=>{ v.sel = new Set(); render(); }} : null,
        cur ? {icon:svg(ICON.pen), label:t("an.editGroup"), fn:()=>go({name:"daygroup", group:cur.name, from:v})} : null,
        {icon:svg(ICON.file), label:t("an.fromContacts"), fn:()=>go({name:"dayimport", from:v})},
        giftsOn() ? {icon:svg(ICON.gift), label:t("gf.allIdeas"), fn:()=>go({name:"gifts", from:v})} : null,
        giftsOn() ? {icon:svg(ICON.plus), label:t("gf.idea"), fn:()=>giftNew()} : null],
        cur ? {icon:svg(cur.priv ? ICON.lock : ICON.people), label:cur.name + " · " + annSeen(cur)} : v.g === "" ? {icon:null, label:t("an.noGroup")} : null)));
    if (!list.length){ root.append(h("p",{class:"empty"}, t("an.empty"))); return root; }
    let month = "", sec = null; const gm = giftMap();
    for (const {i, next} of list){
      if (next.slice(0, 7) !== month){ month = next.slice(0, 7); sec = h("section",{class:"annsec"}, h("h2",{class:"subhead"}, monthYear(new Date(month + "-01T12:00:00")))); root.append(sec); }
      const x = annOf(i), sub = annSub(i, next) + (v.g === undefined && i.pay?.group ? " · " + i.pay.group : "");
      const name = h("span",{class:"annname"}, x.name, h("small",{}, sub)), day = h("span",{class:"annday"}, prettyDate(next), leadOf(gm.get(i.id)) ? h("span",{class:"anngift",role:"img","aria-label":t("gf.on")}, svg(ICON.gift)) : null);
      if (sel){
        const box = h("span",{class:"box"}, sel.has(i.id) ? svg(ICON.tick) : null);
        sec.append(h("button",{class:"annrow pick",role:"checkbox","aria-checked":String(sel.has(i.id)),onclick:e=>{
          const on = !sel.has(i.id); on ? sel.add(i.id) : sel.delete(i.id);
          e.currentTarget.setAttribute("aria-checked", String(on)); box.replaceChildren(...(on ? [svg(ICON.tick)] : [])); allBtn.textContent = t(all() ? "an.uncheck" : "an.checkAll"); fab(); }}, box, name, day));
        continue;
      }
      const row = h("button",{class:"annrow",onclick:()=>go({name:"day", id:i.id, from:v})}, h("span",{class:"annic"}, svg(annIcon(i.kind))), name, day);
      moduleRowActions(row, i.title, t("edit.title"), ICON.pen, () => go({name:"day", id:i.id, from:v}), () => { const more = annDrop(i); save(); render(); toast(t("deleted"), {label:t("undo"), fn:()=>undoDelete(i, more)}); },
        [{icon:ICON.tasks, label:t("an.markOne"), fn:()=>{ v.sel = new Set([i.id]); render(); }}, {icon:ICON.people, label:t("an.toGroup"), fn:()=>annAskGroup([i.id], v)},
          giftable(i) ? {icon:ICON.gift, label:t("gf.ideas"), fn:()=>go({name:"gift", id:i.id, from:v})} : null]);
      sec.append(row);
    }
    return root;
  }
  const dayKeyOf = d => JSON.stringify([d.kind, d.name.trim(), d.day, d.month, d.year, d.childId || "", d.also || [], !!d.forParents, !!d.forKids, d.remind || "", !!d.isPrivate, d.g?.name || "", d.gift || 0]);
  function viewDay(v){
    const src = v.id ? state.items.find(i => i.id === v.id) : null;
    if (v.id && !isAnn(src)) return h("div",{}, annTop({...v, name:""}), h("p",{class:"empty"}, t("an.gone")));
    if (!v.d){
      const x = src ? annOf(src) : null;
      v.d = {type:"udalost", kind:src?.kind || "bday", time:"", name:x?.name || v.who || "", day:x ? String(x.d) : "", month:x ? String(x.m) : "", year:x?.y ? String(x.y) : "",
        ...(src ? {childId:src.childId, also:src.also || [], forParents:src.forParents, forKids:src.forKids} : {...annWho(), also:[]}), remind:src?.remind || "", isPrivate:!!src?.isPrivate,
        g:annGroups().get(src ? src.pay?.group : v.from?.g) || null};
      v.d.gift = src ? leadOf(giftOf(src.id)) : v.d.g?.gift || (v.who ? GIFT_DEF : 0);
      v.snap = dayKeyOf(v.d);
    }
    const d = v.d;
    return h("div",{}, annTop(v),
      h("div",{class:"edithead"}, h("h1",{class:"h"}, t(src ? "edit.title" : "an.new")),
        !d.g && privateOn && (!src || src.userId === session?.user?.id) ? h("div",{class:"edithead-actions"}, privateSwitch(d)) : null),
      h("div",{class:"card",style:"margin-top:20px"}, h("div",{class:"fields"},
        h("div",{class:"full typerow"}, h("div",{class:"seg typeseg",role:"group","aria-label":t("f.type")},
          ["bday","anniv"].map(k => h("button",{type:"button","aria-pressed":String(d.kind === k),onclick:()=>{ d.kind = k; render(); }}, t(k === "bday" ? "an.bday" : "an.anniv")))), d.g ? null : whoSelect("an-kid", d)),
        field(t(d.kind === "bday" ? "an.name" : "an.what"), h("input",{id:"an-name",type:"text",maxlength:"80",value:d.name,autocomplete:"off",oninput:e=>{ d.name = e.target.value; }}), true),
        annDayFields(d, "an"),
        h("p",{class:"note full",style:"margin:8px 0 0"}, t("an.yearNote")),
        annGroupField(d, !src || annMine(src)),
        d.g ? h("p",{class:"note full",style:"margin:8px 0 0"}, t("an.sees", annSeen(d.g))) : null,
        remindField(d, "an"),
        !src || giftable(src) ? giftField("an-gift", d.gift, n => { d.gift = n; render(); }) : null)),
      src && giftable(src) ? h("button",{class:"annrow",style:"margin-top:10px",onclick:()=>leaveEdit(() => go({name:"gift", id:src.id, from:v.from}))}, h("span",{class:"annic"}, svg(ICON.gift)),
        h("span",{class:"annname"}, t("gf.ideas")), h("span",{class:"annday"}, String(giftOf(src.id)?.pay?.ideas?.length || ""))) : null,
      src ? h("div",{style:"margin-top:18px"}, h("button",{class:"btn ghost small danger",onclick:()=>askDelete({_base:src}, () => go(v.from || {name:"calendar"}))}, svg(ICON.trash), t("del.item"))) : null);
  }
  function saveDay(){
    const v = view, d = v.d, bad = (msg, id) => { toast(t(msg)); document.getElementById("an-" + id)?.focus(); };
    if (!d) return;
    const name = d.name.replace(/\s+/g, " ").trim(), r = annRead(d);
    if (!name) return bad("an.needName", "name");
    if (r.bad) return bad(r.bad, r.at);
    const x = {kind:d.kind, name, ...r}, y = x.y;
    const who = {childId:d.childId, also:d.also || [], forParents:!!d.forParents, forKids:!!d.forKids, remind:d.remind || "", isPrivate:!!d.isPrivate};
    const src = v.id && state.items.find(i => i.id === v.id);
    if (src){
      Object.assign(src, who, {kind:x.kind, review:""}); annMove(src, x);
      annPut(src, d.g); giftSet(src, d.gift);
    } else { const it = {...annItem(x), ...who}; annPut(it, d.g); state.items.push(it); giftSet(it, d.gift); }
    save(); toast(t("saved")); go(v.from || {name:"calendar"});
    if (!src && anon()) openReg("saved");
  }
  // Den, měsíc a rok (nepovinný) vedle sebe; d = {day, month, year} jako text
  function annDayFields(d, idp, dlg){
    const num = (key, lab, len) => field(lab, h("input",{id:idp + "-" + key,type:"text",inputmode:"numeric",maxlength:len,value:d[key],autocomplete:"off",dir:"ltr",oninput:e=>{ d[key] = e.target.value; }}));
    const months = Array.from({length:12}, (_, i) => [String(i + 1), new Date(2026, i, 15).toLocaleDateString(locale(), {month:"long"})]);
    return h("div",{class:"full anndate"}, num("day", t("an.day"), "2"),
      // V okně (mimo render) je výběr měsíce obyčejný select, menuField se překresluje s obrazovkou
      dlg ? h("div",{class:"fl pick"}, h("select",{id:idp + "-month","aria-label":t("cal.month"),onchange:e=>{ d.month = e.target.value; }}, [["", ""], ...months].map(([v, l]) => h("option",{value:v,selected:v === d.month}, l))), h("label",{class:"f",for:idp + "-month"}, t("cal.month"))) : pmPick(t("cal.month"), menuField(idp + "-month", t("cal.month"), months, d.month, "", m => { d.month = m; })), num("year", t("an.year"), "4"));
  }
  /** Přečte pole: {d, m, y}, nebo {bad: hláška, at: pole} */
  function annRead(d){
    const n = s => /^\d+$/.test(s.trim()) ? Number(s) : NaN, y = d.year.trim() ? n(d.year) : 0;
    if (d.year.trim() && !(y >= 1800 && y <= Number(todayIso().slice(0, 4)))) return {bad:"an.badYear", at:"year"};
    const x = {d:n(d.day), m:n(d.month), y};
    return validDay(x.d, x.m, x.y) ? x : {bad:"an.badDay", at:"day"};
  }
  /** Přepíše jméno a datum uloženého dne; skupina a připojený člen rodiny zůstanou */
  function annMove(it, x){
    const same = dayKey(annOf(it)).split("|")[2] === x.m + "-" + x.d;
    Object.assign(it, {title:annTitle(it.kind, x.name), pay:{...it.pay, name:x.name, year:x.y}, ...(same && it.date.slice(0, 4) >= x.y ? {} : {date:firstDay(x, todayIso()), skip:[]})});
  }

  // ---------- dárky (uživatel 30. 12.) ----------
  // K narozeninám patří nejvýš jeden úkol kind „gift“: každý rok, termín den předem, v pay {ann, lead, ideas, name, year, kind}.
  // Bez data = připomínka vypnutá, drží jen nápady. Je soukromý, ať ho oslavenec nevidí; u dítěte ho vidí rodiče.
  const giftOk = i => !i.isPrivate || annMine(i);
  const giftMap = () => { const m = new Map(); for (const i of state.items) if (isGift(i) && giftOk(i) && (!m.has(i.pay?.ann) || annMine(i))) m.set(i.pay?.ann, i); return m; };
  const giftOf = id => giftMap().get(id) || null;
  const leadOf = g => g?.date ? Number(g.pay?.lead) || GIFT_DEF : 0;
  // Sám sobě dárek nepřipomínáme
  const giftable = a => extraOn && privateOn && !(a.pay?.member && a.pay.member === selfId());
  const giftKid = a => { const c = child(a.pay?.member); return c && !isAdult(c) && parentsOn && !coOf(c).length ? c : null; };
  const giftsOn = () => extraOn && privateOn && !ro() && state.children.length > 0;
  // Nápady k člověku, u kterého narozeniny ještě nejsou: pay.ann je prázdné, drží se jména, dokud se narozeniny nedoplní
  const looseOf = name => state.items.find(i => isGift(i) && !i.pay?.ann && annMine(i) && normName(i.pay?.name) === normName(name)) || null;
  const giftBlank = () => ({id:uid(), userId:session?.user?.id||"", type:"ukol", kind:"gift", time:"", endTime:"", place:"", note:"", until:"", skip:[], done:false, parentId:"", sourceId:"", createdAt:Date.now(), source:t("src.manual"), doneDates:[], review:"", also:[], date:"", endDate:""});
  function looseSet(name, ideas){
    let g = looseOf(name);
    if (!ideas.length){ state.items = state.items.filter(i => i !== g); return; }
    if (!g) state.items.push(g = giftBlank());
    Object.assign(g, {title:t("gf.task", name), repeat:"", remind:"off", childId:selfId() || state.children[0]?.id || "", forParents:false, forKids:false, isPrivate:true,
      pay:{ann:"", lead:GIFT_DEF, ideas, name, year:0, kind:"bday"}});
  }
  /** Zapne (lead dní předem) nebo vypne (0) připomínku; ideas = nový seznam nápadů */
  function giftSet(a, lead, ideas){
    if (!giftable(a)) return;
    const x = annOf(a); let g = giftOf(a.id);
    // Nápady zapsané dřív jen ke jménu se připojí k narozeninám
    const loose = looseOf(x.name);
    if (loose){ ideas = [...(ideas || g?.pay?.ideas || []), ...loose.pay.ideas].slice(-50);
      if (g) state.items = state.items.filter(i => i !== loose); else { g = loose; g.pay = {...g.pay, ann:a.id}; } }
    const list = ideas || g?.pay?.ideas || [];
    if (!lead && !list.length){ if (g) state.items = state.items.filter(i => i !== g); return; }
    if (!g){
      g = giftBlank();
      state.items.push(g);
    }
    const kid = giftKid(a), date = !lead ? "" : g.date.slice(5) === giftDay(x.m, x.d) ? g.date : giftDate(x.m, x.d, todayIso());
    Object.assign(g, {title:t("gf.task", x.name), date, endDate:date, repeat:lead ? "yearly" : "", remind:lead ? giftRemind(lead) : "off",
      pay:{ann:a.id, lead:lead || g.pay?.lead || GIFT_DEF, ideas:list, name:x.name, year:x.y, kind:a.kind}});
    if (annMine(g)) Object.assign(g, kid ? {childId:kid.id, forParents:true, forKids:false, isPrivate:false} : {childId:selfId() || state.children[0]?.id || "", forParents:false, forKids:false, isPrivate:true});
  }
  /** Po načtení: narozeniny mohl změnit nebo smazat někdo jiný z rodiny. true = je co uložit */
  function giftTidy(){
    if (ro() || !extraOn || !privateOn) return false;
    let n = 0;
    for (const g of state.items.filter(i => isGift(i) && annMine(i))){
      if (!g.pay?.ann) continue; // jen jméno, narozeniny zatím nejsou
      const a = byIdItem(g.pay.ann), x = isAnn(a) && a.date ? annOf(a) : null, p = g.pay || {};
      if (!x){ state.items = state.items.filter(i => i !== g); n++; continue; }
      if (p.name !== x.name || p.year !== x.y || p.kind !== a.kind || (g.date && g.date.slice(5) !== giftDay(x.m, x.d)) || !!g.isPrivate === !!giftKid(a)){ if (giftable(a) && giftOf(a.id) === g){ giftSet(a, leadOf(g)); n++; } }
    }
    return n > 0;
  }
  /** Smaže narozeniny i s dárkem k nim; vrátí, co zmizelo navíc (pro Vrátit) */
  function annDrop(a){
    const more = state.items.filter(i => isGift(i) && i.pay?.ann === a.id);
    state.items = state.items.filter(i => i.id !== a.id && !more.includes(i)); return more;
  }
  const giftWhen = n => t("lead.before", n + " " + t("unit.day", n));
  const giftLeads = () => GIFT_LEADS.map(n => [n, giftWhen(n)]);
  // Přepínač Připomenout dárek; zapnutý ukáže, kolik dní předem
  function giftField(id, lead, set){
    if (!extraOn || !privateOn) return null;
    return h("div",{class:"full giftfield"}, h("label",{class:"wrow wall"}, h("span",{class:"giftlab"}, svg(ICON.gift), t("gf.on")),
      h("input",{type:"checkbox",class:"switch",role:"switch",id,checked:!!lead,onchange:e=>set(e.target.checked ? GIFT_DEF : 0)})),
      lead ? pmPick(t("gf.when"), menuField(id + "-n", t("gf.when"), giftLeads(), lead, giftWhen(lead), set)) : null);
  }
  // Připomínka dárku pro víc označených lidí najednou
  function giftAsk(ids, from){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const list = state.items.filter(i => ids.includes(i.id) && giftable(i)), cur = list.map(i => leadOf(giftOf(i.id)));
    const row = (n, label) => { const on = cur.length > 0 && cur.every(x => x === n); return h("button",{class:"qrow","aria-pressed":String(on),onclick:()=>closeThen(close, () => {
      list.forEach(i => giftSet(i, n)); save(); if (view === from) from.sel = null; render(); toast(t("saved")); })}, svg(n ? ICON.gift : ICON.close), label, on ? h("span",{class:"qcheck","aria-hidden":"true"}, "✓") : null); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-label":t("gf.on")},
        h("div",{class:"dlgttl quickttl"}, t("gf.on")),
        h("div",{class:"dlgbtns"}, h("div",{class:"qlist"}, giftLeads().map(([n, l]) => row(n, l)), row(0, t("gf.off"))),
          h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".qrow").focus();
  }
  // Dárek pro jednoho člověka: připomínka, nápady sbírané během roku a odškrtnutí. Vše se ukládá hned.
  function viewGift(v){
    // v.who = jen jméno bez narozenin; jakmile se doplní, ukáže se připomínka
    if (v.who && !looseOf(v.who)){ const b = state.items.find(i => isAnn(i) && i.date && giftable(i) && normName(annOf(i).name) === normName(v.who)); if (b){ v.id = b.id; v.who = ""; } }
    const a = v.who ? null : byIdItem(v.id);
    if (!v.who && (!isAnn(a) || !giftable(a))) return h("div",{}, annTop(v), h("p",{class:"empty"}, t("an.gone")));
    const cur = () => a ? giftOf(a.id) : looseOf(v.who);
    const g = cur(), x = a ? annOf(a) : {name:v.who}, next = a ? annNext(a) : "", ideas = g?.pay?.ideas || [], td = todayIso(), n = a ? daysBetween(td, next) : 0;
    const put = (lead, list) => { if (a) giftSet(a, lead, list); else looseSet(v.who, list); save(); render(); };
    const inp = h("input",{type:"text",id:"gf-new",maxlength:"200",autocomplete:"off",enterkeyhint:"done",onkeydown:e=>{ if (e.key === "Enter"){ e.preventDefault(); add(); } }});
    const add = () => { const s = inp.value.replace(/\s+/g, " ").trim(); if (!s){ inp.focus(); return; } inp.value = ""; put(leadOf(g), [...ideas, s].slice(-50)); document.getElementById("gf-new")?.focus(); };
    const drop = i => { const s = ideas[i]; put(leadOf(g), ideas.filter((_, k) => k !== i));
      toast(t("deleted"), {label:t("undo"), fn:()=>{ const now = cur()?.pay?.ideas || []; put(leadOf(cur()), [...now.slice(0, i), s, ...now.slice(i)]); }}); };
    const occ = g ? expand(td, addDays(td, 31)).find(i => i._base === g) : null;
    return h("div",{}, annTop(v), h("h1",{class:"h",style:"margin-top:12px"}, t("gf.task", x.name)),
      h("p",{class:"note",style:"margin:8px 0 0"}, a ? [annSub(a, next), prettyDate(next), n > 1 && n <= 60 ? t("by.left", n) : ""].filter(Boolean).join(" · ") : t("gf.noDay")),
      occ ? h("button",{class:"btn small " + (occ.done ? "ghost" : "primary"),style:"margin-top:16px",onclick:()=>{ toggleDone(occ); save(); render(); }}, svg(occ.done ? ICON.close : ICON.tick), t(occ.done ? "gf.notYet" : "gf.have")) : null,
      a ? h("div",{class:"card",style:"margin-top:20px"}, giftField("gf-on", leadOf(g), lead => put(lead)))
        : h("button",{class:"btn ghost small",style:"margin-top:16px",onclick:()=>go({name:"day", id:"", who:v.who, from:v})}, svg(ICON.cake), t("gf.addDay")),
      h("section",{class:"annsec"}, h("h2",{class:"subhead"}, t("gf.ideas")),
        h("div",{class:"giftadd"}, fl(t("gf.idea"), inp), h("button",{class:"btn ghost small",onclick:add}, t("add"))),
        ideas.map((s, i) => moduleRowActions(h("div",{class:"giftidea"}, h("span",{dir:"auto"}, s), h("button",{class:"iconbtn bare","aria-label":t("buy.remove", s),onclick:()=>drop(i)}, svg(ICON.trash))),
          s, "", null, null, () => drop(i))),
        h("p",{class:"note",style:"margin:12px 0 0"}, t(a && giftKid(a) ? "gf.seeParents" : "gf.seeMe"))),
      a ? h("button",{class:"btn ghost small",style:"margin-top:18px",onclick:()=>go({name:"day", id:a.id, from:v})}, svg(ICON.pen), t("gf.editDay")) : null);
  }
  // Přehled všech, ke komu je zapsaný nápad, podle abecedy
  function viewGifts(v){
    const list = state.items.filter(i => isGift(i) && giftOk(i) && i.pay?.ideas?.length).map(g => ({g, a:g.pay.ann ? byIdItem(g.pay.ann) : null})).filter(({g, a}) => !g.pay.ann || isAnn(a))
      .sort((x, y) => x.g.pay.name.localeCompare(y.g.pay.name, locale()));
    return h("div",{}, annTop(v), h("h1",{class:"h",style:"margin-top:12px"}, t("gf.allIdeas")),
      list.length ? h("section",{class:"annsec"}, list.map(({g, a}) => { const {name, ideas} = g.pay, open = () => go({name:"gift", ...(a ? {id:a.id} : {who:name}), from:v});
        // Smažou se jen nápady, narozeniny i připomínka dárku zůstanou
        const put = x => { if (a) giftSet(a, leadOf(giftOf(a.id)), x); else looseSet(name, x); save(); render(); };
        return moduleRowActions(h("button",{class:"annrow",onclick:open},
          h("span",{class:"annic"}, svg(ICON.gift)), h("span",{class:"annname"}, name, h("small",{}, ideas.join(", "))), a ? h("span",{class:"annday"}, prettyDate(annNext(a))) : null),
          name + " · " + ideas.join(", "), t("edit.title"), ICON.pen, open, () => { put([]); toast(t("deleted"), {label:t("undo"), fn:()=>put([...ideas, ...((a ? giftOf(a.id) : looseOf(name))?.pay?.ideas || [])])}); }); }))
        : h("p",{class:"empty"}, t("gf.none")));
  }
  // Rychlý zápis: Pro koho (jméno se našeptává, narozeniny mít nemusí) a Nápad. done = kam potom, jinak se jen překreslí
  function giftNew({idea = "", done} = {}){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const anns = state.items.filter(i => isAnn(i) && i.date && giftable(i)).map(a => ({name:annOf(a).name, sub:annSub(a, annNext(a)) + " · " + prettyDate(annNext(a)), a}));
    const seen = new Set(anns.map(x => normName(x.name)));
    const people = [...anns, ...[...state.children.filter(c => !isSelf(c)).map(c => c.name), ...state.items.filter(i => isGift(i) && !i.pay?.ann && annMine(i)).map(i => i.pay.name)]
      .filter(n => { const k = normName(n); if (!k || seen.has(k)) return false; seen.add(k); return true; }).map(name => ({name, sub:""}))];
    let pick = null;
    const whoIn = h("input",{type:"text",id:"gn-who",maxlength:"80",autocomplete:"off",enterkeyhint:"next",oninput:()=>{ pick = null; hints(); },onkeydown:e=>{ if (e.key === "Enter"){ e.preventDefault(); ideaIn.focus(); } }});
    const ideaIn = h("input",{type:"text",id:"gn-idea",maxlength:"200",autocomplete:"off",enterkeyhint:"done",value:idea.replace(/\s+/g, " ").slice(0, 200),onkeydown:e=>{ if (e.key === "Enter"){ e.preventDefault(); ok(); } }});
    const box = h("div",{class:"gifthints"});
    const exact = () => { const k = normName(whoIn.value).replace(/\s+/g, " "), m = people.filter(p => normName(p.name) === k); return m.find(p => p.a?.kind === "bday") || m[0] || null; };
    const hints = () => {
      const k = normName(whoIn.value).replace(/\s+/g, " ");
      if (!k || pick){ box.replaceChildren(); return; }
      const at = p => { const n = normName(p.name); return n.startsWith(k) ? 0 : n.includes(" " + k) ? 1 : n.includes(k) ? 2 : 9; };
      const hit = people.filter(p => at(p) < 9).sort((x, y) => at(x) - at(y) || x.name.localeCompare(y.name, locale())).slice(0, 4);
      box.replaceChildren(...hit.map(p => h("button",{type:"button",class:"annrow",onclick:()=>{ pick = p; whoIn.value = p.name; hints(); (ideaIn.value ? okBtn : ideaIn).focus(); }},
        h("span",{class:"annname"}, p.name, p.sub ? h("small",{}, p.sub) : null))), ...(hit.length || exact() ? [] : [h("p",{class:"note",style:"margin:8px 0 0"}, t("gf.newPerson"))]));
    };
    const ok = () => {
      const who = whoIn.value.replace(/\s+/g, " ").trim(), s = ideaIn.value.replace(/\s+/g, " ").trim();
      if (!who){ toast(t("gf.needWho")); whoIn.focus(); return; }
      if (!s){ toast(t("gf.needIdea")); ideaIn.focus(); return; }
      const p = pick || exact(), a = p?.a ? byIdItem(p.a.id) : null, name = p?.name || who;
      if (a){ const g = giftOf(a.id); giftSet(a, leadOf(g), [...(g?.pay?.ideas || []), s].slice(-50)); }
      else looseSet(name, [...(looseOf(name)?.pay?.ideas || []), s].slice(-50));
      save();
      const say = () => toast(t("gf.savedFor", name), {label:t("bg.show"), fn:()=>go({name:"gift", ...(a ? {id:a.id} : {who:name}), from:view})});
      closeThen(close, () => { if (done) done(); else render(); say(); });
    };
    const okBtn = h("button",{class:"btn primary",onclick:ok}, t("save"));
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg sickdlg famdlg",role:"dialog","aria-modal":"true","aria-labelledby":"gn-h"},
        h("div",{class:"dlgq",id:"gn-h"}, t("gf.newIdea")),
        h("div",{class:"fields",style:"margin-top:14px"}, h("div",{class:"full"}, fl(t("gf.who"), whoIn), box), h("div",{class:"full"}, fl(t("gf.idea"), ideaIn))),
        h("div",{class:"dlgbtns"}, okBtn, h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    setTimeout(() => whoIn.focus(), 60);
  }

  // ---------- datum narození u člena rodiny ----------
  // Je to jeden záznam v Narozeninách a výročích, člen je v pay.member. Stejně pojmenované sdílené narozeniny se připojí, ať nejsou dvakrát.
  function birthOf(c){
    const all = state.items.filter(i => isAnn(i) && i.kind === "bday" && i.date);
    return all.find(i => i.pay?.member === c.id) || all.find(i => !i.pay?.member && !i.isPrivate && normName(i.pay?.name) === normName(c.name)) || null;
  }
  function setBirth(c, r){
    const a = birthOf(c) || state.items.find(i => { if (!isAnn(i) || i.kind !== "bday" || !i.date || i.pay?.member) return false;
      const o = annOf(i); return o.m === r.m && o.d === r.d && normName(o.name).split(/\s+/).includes(normName(c.name)); });
    let it = a; const linked = a?.pay?.member === c.id;
    if (a){ const o = annOf(a); a.pay = {...a.pay, member:c.id}; annMove(a, {...r, kind:"bday", name:o.name, y:r.y || (linked ? 0 : o.y)}); }
    else { it = annItem({...r, kind:"bday", name:c.name}); it.pay.member = c.id; state.items.push(it); }
    // Dětem se připomínka dárku zapne rovnou, dospělým ne
    const g = giftOf(it.id); giftSet(it, g ? leadOf(g) : !linked && !isAdult(c) ? GIFT_DEF : 0);
  }
  const birthText = c => { const a = birthOf(c); return a ? annDate(annOf(a)) : ""; };
  function askBirth(c){
    const a = birthOf(c), o = a ? annOf(a) : null, d = {day:o ? String(o.d) : "", month:o ? String(o.m) : "", year:o?.y ? String(o.y) : ""};
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ok = () => { const r = annRead(d); if (r.bad){ toast(t(r.bad)); document.getElementById("fb-" + r.at)?.focus(); return; } setBirth(c, r); save(); close(); render(); toast(t("saved")); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg sickdlg famdlg",role:"dialog","aria-modal":"true","aria-labelledby":"fb-h"},
        h("div",{class:"dlgq",id:"fb-h"}, t("fam.birth")), h("p",{class:"dlgnote"}, t("fam.birthHint")),
        h("div",{class:"fields",style:"margin-top:14px"}, annDayFields(d, "fb", true)),
        h("div",{class:"dlgbtns"}, h("button",{class:"btn primary",onclick:ok}, t("save")),
          a?.pay?.member === c.id ? h("button",{class:"btn ghost danger",onclick:()=>{ const more = annDrop(a); save(); close(); render(); toast(t("deleted"), {label:t("undo"), fn:()=>undoDelete(a, more)}); }}, t("quick.del")) : null,
          h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    setTimeout(() => document.getElementById("fb-day")?.focus(), 60);
  }
  // Prohlížeč apce narozeniny z telefonu nedá (Contact Picker umí jen jméno, telefon a e-mail), proto soubor exportovaný z Kontaktů
  function viewDayImport(v){
    const pick = h("input",{type:"file",id:"an-file",multiple:true,hidden:true,onclick:e=>{ e.target.value = ""; },onchange:e=>readDays(v, [...(e.target.files || [])])});
    const root = h("div",{}, annTop(v), h("h1",{class:"h",style:"margin-top:12px"}, t("an.fromContacts")));
    const btn = cls => h("button",{class:"btn " + cls,style:"margin-top:18px",disabled:!!v.busy,onclick:()=>pick.click()}, pick, v.busy ? h("span",{class:"spin"}) : svg(ICON.file), t(v.rows ? "an.other" : "an.pickFile"));
    if (!v.rows){
      const phone = isIos ? "Ios" : /Android/.test(navigator.userAgent) ? "Android" : "Pc";
      root.append(h("section",{class:"card",style:"margin-top:20px"}, h("ol",{class:"annsteps"}, h("li",{}, t("an.how" + phone)), h("li",{}, t("an.how2"))),
        btn("primary"), h("p",{class:"note",style:"margin:14px 0 0"}, t("an.privacy"))));
      return root;
    }
    if (v.have) root.append(h("p",{class:"note"}, t("an.have", v.have)));
    if (!v.rows.length){ root.append(h("p",{class:"empty"}, t(v.have ? "an.allHave" : "an.none")), btn("ghost")); return root; }
    const all = () => v.rows.every(x => x.on), flipAll = h("button",{class:"btn ghost small",onclick:()=>{ const on = !all(); v.rows.forEach(x => { x.on = on; }); render(); }}, t(all() ? "an.uncheck" : "an.checkAll"));
    // Skupina hned při importu, ať známé rodina neuvidí ani na chvíli
    root.append(h("div",{class:"fields"}, annGroupField(v), h("p",{class:"note full",style:"margin:8px 0 0"}, t("an.sees", annSeen(v.g || {...annWho(), also:[]})))));
    root.append(h("div",{style:"margin-top:14px"}, flipAll), h("section",{class:"annsec"}, v.rows.map(x => {
      const box = h("span",{class:"box"}, x.on ? svg(ICON.tick) : null);
      return h("button",{class:"annrow pick",role:"checkbox","aria-checked":String(x.on),onclick:e=>{
        x.on = !x.on; e.currentTarget.setAttribute("aria-checked", String(x.on)); box.replaceChildren(...(x.on ? [svg(ICON.tick)] : [])); flipAll.textContent = t(all() ? "an.uncheck" : "an.checkAll"); fab(); }}, box,
        h("span",{class:"annname"}, x.name, h("small",{}, t(x.kind === "bday" ? "an.lowBday" : "an.lowAnniv"))), h("span",{class:"annday"}, annDate(x)));
    })), btn("ghost"));
    return root;
  }
  async function readDays(v, files){
    if (!files.length || v.busy) return;
    v.busy = "read"; render();
    let text = "";
    try{ for (const f of files){ const x = f.size > 200e6 ? "" : await f.text(); if (isContacts(x)) text += (text ? "\n" : "") + x; } }catch(e){ console.warn("contacts", e); }
    v.busy = "";
    if (view !== v) return;
    if (!text){ render(); toast(t("an.badFile")); return; }
    const have = new Set(state.items.filter(i => isAnn(i) && i.date).map(i => dayKey(annOf(i)))), rows = readContacts(text), y = Number(todayIso().slice(0, 4));
    v.rows = rows.filter(x => !have.has(dayKey(x))).map(x => ({...x, y:x.y > y ? 0 : x.y, on:true})); v.have = rows.length - v.rows.length;
    render(); window.scrollTo(0, 0);
  }
  function saveDayImport(){
    const v = view, on = (v.rows || []).filter(x => x.on);
    if (!on.length){ toast(t("an.needPick")); return; }
    on.forEach(x => { const it = annItem(x); annPut(it, v.g); state.items.push(it); giftSet(it, v.g?.gift || 0); });
    save(); go({name:"days", ...(v.g ? {g:v.g.name} : {}), from:{name:"calendar"}}); toast(t("an.added", on.length));
    if (anon()) openReg("saved");
  }
  // Výchozí výběr: naposledy zvolený na tomto zařízení, jinak všichni.
  let filterReady = false;
  function initFilter(){
    if (filterReady || !state.children.length) return; filterReady = true;
    let saved = ""; try{ saved = localStorage.getItem("aloiz-filter") || ""; }catch{}
    if (saved === "all" || child(saved)) filter = saved;
  }
  const filterMembersKey = () => "aloiz-filter-members:" + (session?.user?.id || "device");
  function setFilter(v){ filter = v; try{ localStorage.setItem("aloiz-filter", v); localStorage.removeItem(filterMembersKey()); }catch{} }
  function getSelectedMembers(){
    try{
      const saved = localStorage.getItem(filterMembersKey());
      if (saved === null) return null;
      const ids = JSON.parse(saved);
      return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === "string" && child(id)).map(String))] : null;
    }catch{ return null; }
  }
  const activeMemberFilter = () => getSelectedMembers() ?? filter;
  const matchesMemberFilter = (item, who=activeMemberFilter()) => Array.isArray(who)
    ? who.some(id => forMember(item, id))
    : who === "all" || forMember(item, who);
  const showsMemberNames = () => {
    const selected = getSelectedMembers();
    return selected ? selected.length > 1 : filter === "all" && state.children.length > 1;
  };
  const memberFilterEmptyText = () => {
    const selected = getSelectedMembers();
    return selected ? selected.includes(selfId()) ? t("empty.me") : t("empty.other") : emptyText(filter);
  };
  function chooseMembers(){
    const saved = getSelectedMembers();
    const selected = new Set(saved ?? (filter === "all" ? state.children.map(c => c.id) : [filter]));
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const options = h("div",{class:"todaymembers-list"});
    meFirst().forEach(c => options.append(h("label",{class:"todaymember"},
      h("input",{type:"checkbox",checked:selected.has(c.id),onchange:e=>{ if (e.target.checked) selected.add(c.id); else selected.delete(c.id); }}),
      h("span",{class:"dot",style:"background:"+mc(c.color)}),
      h("span",{},nm(c)))));
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg todaymembers-dlg",role:"dialog","aria-modal":"true","aria-label":t("who.pick")},
        h("div",{class:"dlgq"},t("who.pick")),
        options,
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{
            try{ localStorage.setItem(filterMembersKey(), JSON.stringify(meFirst().filter(c => selected.has(c.id)).map(c => c.id))); }catch{}
            close(); render();
          }},t("save")),
          h("button",{class:"btn ghost",onclick:close},t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector('input[type="checkbox"]')?.focus();
  }
  // Jedno tlačítko s vybraným členem; po klepnutí se pod ním rozbalí ostatní.
  let whoOpen = false; // true = výběr člena, "title" = nabídka pod nadpisem modulu (titleMenu)
  // Filtr člena pro Dnes, Kalendář, Úkoly a Obědy.
  function memberDropdown(){
    const cur = filter === "all" ? null : child(filter);
    const selected = getSelectedMembers();
    const displayedIds = selected ?? (filter === "all" ? meFirst().map(c => c.id) : cur ? [cur.id] : []);
    const displayedMembers = displayedIds.map(child).filter(Boolean);
    const labelText = selected
      ? displayedMembers.map(nm).join(", ") || t("members.none")
      : cur ? nm(cur) : t("all");
    const label = !selected && cur
      ? [h("span",{class:"dot",style:"background:"+mc(cur.color)}), h("span",{class:"whoname"},labelText)]
      : selected && displayedMembers.length
      ? displayedMembers.flatMap((c, i) => [
          i ? h("span",{class:"member-comma"},", ") : null,
          h("span",{class:"dot",style:"background:"+mc(c.color)}),
          h("span",{class:"whoname"},nm(c)),
        ])
      : labelText;
    const pick = v => { setFilter(v); whoOpen = false; render(); };
    const item = (v, text, color, checked) => h("button",{class:"whoitem",role:"menuitemradio","aria-checked":String(checked),onclick:()=>pick(v)},
      color ? h("span",{class:"dot",style:"background:"+color}) : h("span",{class:"dot all"}), h("span",{class:"whoname"}, text),
      checked ? svg(ICON.tick) : null);
    return h("div",{class:"whodd"},
      h("button",{class:"chip who","aria-haspopup":"menu","aria-expanded":String(whoOpen === true),"aria-label":labelText,
        onclick:()=>{ whoOpen = whoOpen !== true; menuY = window.scrollY; menuOpen = false; render(); }}, label, svg(ICON.next)),
      whoOpen === true ? h("div",{class:"whomenu",role:"menu","aria-label":labelText},
        item("all", t("all"), null, !selected && filter === "all"),
        meFirst().map(c => item(c.id, nm(c), mc(c.color), selected ? selected.includes(c.id) : filter === c.id)),
        h("div",{class:"who-more-sep"}),
        h("button",{type:"button",class:"whoitem who-more",role:"menuitem",onclick:()=>{
          whoOpen = false; render(); chooseMembers();
        }},t("members.more"))) : null);
  }
  // Klepnutí mimo roletku ji zavře (onMenuOutside)
  // Menu ≡ má taky třídu whodd, proto se vylučuje: otevření menu zavře výběr člena (a naopak), okna se nepřekrývají

  async function copyText(text, okMsg){
    try{ await navigator.clipboard.writeText(text); toast(okMsg); }
    catch(e){ prevView = view; go({name:"copy", text}); }
  }
  function copyList(c){
    const td = todayIso();
    const mine = expand(td, addDays(td,14)).filter(i => forMember(i, c.id) && !doneTask(i) && (!i.date || i.date >= td)).sort(byDate);
    const text = t("copy.head", nm(c)) + "\n" + mine.map(i => "• " + (i.date?prettyDate(i.date)+(i.time?" "+i.time:"")+": ":"") + i.title + (i.place?" ("+i.place+")":"")).join("\n");
    copyText(text, t("copy.done"));
  }

  // ---------- navigace ----------
  // Systémové tlačítko Zpět (Android, gesto, prohlížeč): mimo úvod držíme v historii jeden záznam navíc,
  // takže Zpět vrátí v aplikaci o obrazovku zpět místo zavření. Z úvodu pak Zpět aplikaci normálně zavře.
  let ignorePop = false;
  // Po odeslání z Přidat má být Dnes nahoře (je tam řádek čtení). Návrat v historii ale obnoví posun, ve kterém Dnes
  // bylo před otevřením Přidat, a řádek by zůstal schovaný nad obrazovkou (uživatel 23. 12.)
  let popTop = 0;
  // Zavírání vrstvy přes history.back() je asynchronní: dokud nedoběhne, nesmí se naplánovat další, jinak by se
  // šlo zpět o dva kroky a apka by odešla ze stránky (= „reload“ po zavření menu, uživatel 16. 12.)
  let layerBack = false;
  // Otevřené okno, menu nebo výběr člena má v historii vlastní záznam, takže systémové Zpět zavře nejdřív je
  // a obrazovka pod ním zůstane (uživatel 3. 12.). Okna se zavírají přes Escape, který poslouchají všechna.
  // Zavření vrstvy jde přes history.back() a prohlížeč by přitom vrátil posun z chvíle otevření (při posouvání by obrazovka
  // uskočila zpět). Záznam pod vrstvou proto posun neobnovuje sám; při návratu z jiné obrazovky ho vrátíme my (layerY).
  let layerY = 0;
  const layerEl = () => document.querySelector(".dlgwrap:not(.out), .intro");
  const layerOpen = () => !!layerEl() || menuOpen || !!whoOpen || !!whoSelOpen || drawerOpen || pickOpen();
  function syncLayer(){
    try{
      if (shareFlow) return;
      if (layerOpen() && !history.state?.layer){ history.scrollRestoration = "manual"; layerY = window.scrollY; history.pushState({aloiz:1, layer:1}, ""); }
      // Zavření až po doběhnutí kliknutí: když položka menu nebo tlačítko v okně zároveň otevře jinou obrazovku,
      // převezme záznam ta (go) a zpět se nejde
      else if (!layerOpen() && history.state?.layer && !layerBack){ layerBack = true; setTimeout(() => { try{
        if (!layerOpen() && history.state?.layer){ ignorePop = true; history.back(); } else layerBack = false; }catch{ layerBack = false; } }, 0); }
    }catch{}
  }
  function closeLayer(){
    if (pickOpen()){ closePick(); return true; }
    if (layerEl()){ document.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape", bubbles:true})); return true; }
    if (menuOpen || whoOpen){ menuOpen = whoOpen = false; render(); return true; }
    if (whoSelOpen){ whoSelOpen = ""; render(); return true; }
    if (drawerOpen){ setDrawer(false); return true; }
    return false;
  }
  new MutationObserver(syncLayer).observe(document.body, {childList:true});
  // Obnovení stránky (stažení prstem dolů): zapamatujeme si obrazovku, vybraného člena a posun,
  // ať po načtení zůstane rodič tam, kde byl. Jen v této záložce (sessionStorage) a jen při obnovení.
  const KEEP_VIEWS = ["today","tasks","shop","lunch","calendar","child","settings","pack","done","family","trash","lojzik","plans","search","check","contact","receipts","receipt","subs","sub","car","buy","chron","chronday","exp","docs","tt","cards","pocket","days","gift","gifts","free","poll"];
  // Úpravy a formuláře se vrátí i s rozepsanými změnami a s cestou zpět (uživatel 30. 12.), stejně jako okno Nová položka (view.mk)
  const KEEP_FORMS = ["add","edit","buyedit","day","daygroup","chronedit","chronbook","expone","explimit","expcats","doc","docplan","ttedit","ttbring","cardedit","pocketform","pocketset"];
  // Obrazovky, které bez stavu v paměti nejdou znovu ukázat: cesta zpět z formuláře pak vede na Dnes
  const KEEP_NOT = ["review","join","copy","tour","welcome","register","expio","chronio"];
  const KEEP_KEY = "aloiz-keep";
  // Obrazovky odkazují samy na sebe (view.mk.keep) a mají v sobě Set, prostý JSON na ně nestačí: každý objekt je uložený jednou
  // a odkazuje se na něj číslem. Co uložit nejde (soubory, funkce) a co se načte znovu (y v ročním přehledu výdajů), se vynechá.
  function packView(root, photos){
    const ids = new Map(), out = [];
    const put = (x, key) => {
      if (x === null || ["string","number","boolean"].includes(typeof x)) return [x];
      if (typeof x !== "object" || x instanceof Blob || x instanceof Node) return null;
      if (["from","prev","back","prevView"].includes(key) && KEEP_NOT.includes(x.name)) x = {name:"today"};
      if (ids.has(x)) return ids.get(x);
      const n = out.length; ids.set(x, n); out.push(null);
      if (x instanceof Set || Array.isArray(x)) out[n] = {[Array.isArray(x) ? "a" : "s"]: [...x].map(y => put(y) ?? [null])};
      else {
        const o = {};
        for (const [k, y] of Object.entries(x)){
          if (["busy","wait","err","shown"].includes(k) || (k === "y" && x.name === "expyear") || (k === "url" && x.full) || (k === "keep" && x.full && !photos)) continue;
          const z = put(y, k); if (z !== null) o[k] = z;
        }
        out[n] = {o};
      }
      return n;
    };
    put(root);
    return out;
  }
  function unpackView(list){
    const made = list.map(x => x.a ? [] : x.s ? new Set() : {}), get = z => Array.isArray(z) ? z[0] : made[z];
    list.forEach((x, n) => { if (x.a) x.a.forEach(z => made[n].push(get(z))); else if (x.s) x.s.forEach(z => made[n].add(get(z))); else for (const [k, z] of Object.entries(x.o)) made[n][k] = get(z); });
    return made[0];
  }
  // Předplatné, účtenka a auto čtou hodnoty až z polí na obrazovce: po překreslení i obnovení se vrátí, co už je napsané
  const DOM_FIRST = "#sb-name,#rc-product,#car-name";
  let domVals = null, domShown = null; // {v, key, vals} | {v, key}
  const domForm = v => v.mk ? "" : ["sub","receipt"].includes(v.name) && v.edit ? v.name + ":" + (v.id || "") : v.name === "car" && ["new","edit"].includes(v.mode) ? "car:" + v.mode + ":" + (v.id || "") : "";
  const domSame = (x, key) => !!x && x.v === view && x.key === key;
  function domRead(){
    const vals = {};
    appEl.querySelectorAll("input[id],textarea[id],.pickbtn[id],.dtbtn[id]").forEach(el => { if (el.type !== "file") vals[el.id] = el.type === "checkbox" ? el.checked : el.value; });
    return vals;
  }
  function domKeep(){ // před překreslením
    const key = domForm(view);
    if (key && domSame(domShown, key)) domVals = {v:view, key, vals:domRead()};
    else if (!key || !domSame(domVals, key)) domVals = null;
  }
  function domFill(){ // po překreslení
    const key = domForm(view);
    domShown = key && appEl.querySelector(DOM_FIRST) ? {v:view, key} : null;
    if (!domShown || !domSame(domVals, key)) return;
    const vals = domVals.vals;
    // Přepínače v autě mají hodnotu ve skrytém poli, mění se tlačítkem
    if (view.name === "car"){
      if (vals["car-oil-unit"] !== document.getElementById("car-oil-unit")?.value) appEl.querySelectorAll(".car-oil-units button")[vals["car-oil-unit"] === "months" ? 1 : 0]?.click();
      if (vals["car-mounted"] && vals["car-mounted"] !== document.getElementById("car-mounted")?.value) appEl.querySelectorAll(".car-season-toggle")[vals["car-mounted"] === "winter" ? 1 : 0]?.click();
    }
    for (const [id, x] of Object.entries(vals)){
      const el = document.getElementById(id), k = el?.type === "checkbox" ? "checked" : "value";
      if (!el || el[k] === x) continue;
      el[k] = x;
      for (const type of ["input","change"]) el.dispatchEvent(new Event(type, {bubbles:true}));
    }
  }
  let keepSaved = null;
  try{
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav?.type === "reload") keepSaved = JSON.parse(sessionStorage.getItem(KEEP_KEY) || "null");
  }catch{}
  function keepNow(){
    if (keepSaved || loading) return; // ještě se nenačetlo: necháme původní záznam
    try{
      sessionStorage.removeItem(KEEP_KEY);
      const key = domForm(view), form = !!key || !!view.mk || KEEP_FORMS.includes(view.name), base = {uid:session?.user?.id, filter, y:Math.round(window.scrollY || 0),
        // Rozepsaný text z Přidat. Vybrané soubory obnovení nepřežijí, poznámka k nim se přidá k textu jako při jejich zrušení
        ...(shareFlow ? {} : {add:{text:[stagedNote.trim(), draftText].filter(Boolean).join("\n"), target:addTarget, day:addDay}})};
      if (form && !(view.name === "add" && shareFlow)){
        if (view.mk) formKeep(view);
        const vals = domSame(domShown, key) ? domRead() : domSame(domVals, key) ? domVals.vals : null;
        const set = photos => sessionStorage.setItem(KEEP_KEY, JSON.stringify({...base, form:packView({view, prevView, vals}, photos)}));
        // Fotky do Kroniky se do paměti záložky vejít nemusí, text ano
        try{ set(true); }catch{ set(false); }
        return;
      }
      if (!KEEP_VIEWS.includes(view.name)) return;
      const {from, edit, del, lines, addr, sel, ...v} = view; void from; void sel; void edit; void del; void lines; void addr;
      sessionStorage.setItem(KEEP_KEY, JSON.stringify({...base, view: v}));
    }catch{}
  }
  window.addEventListener("pagehide", keepNow);
  function restoreKept(){
    const k = keepSaved; keepSaved = null;
    try{ sessionStorage.removeItem(KEEP_KEY); }catch{}
    if (!k || k.uid !== session?.user?.id) return;
    if (k.add?.text && !draftText) draftText = k.add.text;
    let vals = null, prev = null;
    if (k.form) try{ ({view:k.view, vals, prevView:prev} = unpackView(k.form)); }catch{ return; }
    if (!k.view || !(k.form ? [...KEEP_FORMS, "sub", "receipt", "car"] : KEEP_VIEWS).includes(k.view.name) || /[?&](go|share|zabalit|kontrola|dnes|polozka|pozvanka|tyden|odlozit)=/.test(location.search)) return;
    const v = k.view;
    if (v.name === "child" && !child(v.id)) return;
    if (["shop","check","buy","docs","cards","pocket","days","gift","gifts","free","poll","add"].includes(v.name) && ro()) return;
    // Záznam mezitím smazal někdo jiný z rodiny
    if ((v.name === "edit" && !v.item && !state.items.some(i => i.id === v.id)) || (v.name === "buyedit" && !buyParts(buyItem(v)))) return;
    if (v.name === "add"){ addTarget = k.add?.target || ""; addDay = k.add?.day || ""; }
    if (k.form){
      if (prev) prevView = prev;
      v.del = false;
      for (const x of [v, ...Object.values(v.mk?.keep || {})]) if (x.name === "chronedit" && x.d) x.d.photos = krPhotosBack(x.d.photos);
      if (vals) domVals = {v, key:domForm(v), vals};
    }
    if (k.filter === "all" || state.children.some(c => c.id === k.filter)) filter = k.filter;
    if (v.name !== "today" || view.name !== "today") go(v); else render();
    const y = Number(k.y) || 0;
    if (y > 0) requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
  }
  function go(v){
    drawerOpen = false;
    // Narozeniny a výročí mají vlastní úpravu, ať se otevřou odkudkoli
    if (v.name === "edit" && v.id && !ro() && isAnn(state.items.find(i => i.id === v.id))) v = {name:"day", id:v.id, from:["edit","day","add"].includes(view.name) ? {name:"today"} : view};
    // Dárek: připomínka a nápady k člověku místo běžné úpravy úkolu
    const gf = v.name === "edit" && v.id && !ro() ? state.items.find(i => i.id === v.id) : null;
    if (isGift(gf)) v = {name:"gift", id:gf.pay?.ann, from:["edit","day","add","gift"].includes(view.name) ? {name:"today"} : view};
    // Nákupní seznam, který už seznamem není (smazaný úkol, jedna věc): zpátky, odkud se otevřel
    if (v.name === "buy" && !buyParts(buyItem(v))) v = v.from || {name:"today"};
    if (v.name !== "check" && !(checkFinishPending && view.name === "check" && ["edit","receipt","sub","car"].includes(v.name))) checkFinishPending = false;
    if (v.name === "check") checkFinishPending = true;
    if (!["add","edit"].includes(v.name) && !v.mk){ addDay = ""; addTarget = ""; }
    // Z úpravy otevřené z přehledu týdne se vracíme zpátky do okna s týdnem
    if (weekBack && !["edit","source","buy","buyedit"].includes(v.name)){ const wk = weekBack; weekBack = ""; setTimeout(() => openWeek(wk), 0); }
    if (v.name === "today" && view.name !== "today") todayAhead = 14;
    // Neuložený zápis do Kroniky: po odchodu ho jde vrátit
    const lost = view.name === "chronedit" && v !== view && view.d.dirty && !(v.mk && v.mk === view.mk) ? view : null;
    if (view.name === "chronedit") krRec?.stop(true);
    view = v; render(); window.scrollTo(0,0);
    if (lost) toast(t("kr.unsaved"), {label:t("kr.return"), fn:()=>go(lost)});
    if (v.name === "check") finishCheckIfEmpty();
    // Novinky, které přišly během úprav, ukážeme po návratu
    if (newsWait && !newsHold(v)) setTimeout(() => { if (newsWait) onNews(newsWait); }, 300);
    try{
      const inner = v.name !== "today";
      // Přechod z okna na jinou obrazovku: záznam okna převezme nová obrazovka
      if (inner && history.state?.layer){ history.replaceState({aloiz:1}, ""); history.scrollRestoration = "auto"; }
      // Okno ze sdílení bez dalších kroků v historii, jinak by ho po Vložit nešlo zavřít
      if (inner && !history.state?.aloiz && !shareFlow) history.pushState({aloiz:1}, "");
      else if (!inner && history.state?.aloiz){ ignorePop = true; history.back(); }
    }catch{}
  }
  function onPop(){
    const manual = history.scrollRestoration === "manual", y = layerY;
    // Zpět na běžné obnovování až po doběhnutí návratu, pokud se mezitím neotevřela další vrstva
    if (manual) setTimeout(() => { if (!layerOpen() && !history.state?.layer) history.scrollRestoration = "auto"; }, 100);
    const backToY = () => { if (manual) setTimeout(() => window.scrollTo(0, y), 0); };
    if (ignorePop){ ignorePop = false;
      if (Date.now() - popTop < 1500){ popTop = 0; const top = () => window.scrollTo(0, 0); setTimeout(top, 0); requestAnimationFrame(() => requestAnimationFrame(top)); return; }
      if (layerBack){ layerBack = false; syncLayer(); } else backToY(); return; }
    if (closeLayer()) return;
    backToY();
    if (view.name === "today") return;
    if (busy){ try{ history.pushState({aloiz:1}, ""); }catch{} return; }
    if (view.name === "tour"){
      if (tourIdx > 0){ try{ history.pushState({aloiz:1}, ""); }catch{} tourStep(-1); }
      else tourEnd();
      return;
    }
    if (view.name === "ask-history"){ go({name:"ask"}); return; }
    if (view.name === "lunch" && view.mode){ try{ history.pushState({aloiz:1}, ""); }catch{} lunchBack(view); return; }
    // Auto: systémové Zpět jde o krok zpět uvnitř modulu (díl → Díly → Auto), ne rovnou na Dnes (uživatel 17. 12.)
    if (view.name === "car" && view.mode && !view.mk){
      const v = view;
      if (v.mode === "log") carBackFromLog(v);
      else if (v.mode === "part"){ v.mode = "sec"; v.sec = "parts"; }
      else { v.mode = ""; v.del = false; }
      try{ history.pushState({aloiz:1}, ""); }catch{}
      render(); window.scrollTo(0,0); return;
    }
    if (editDirty(view)){ try{ history.pushState({aloiz:1}, ""); }catch{} leaveEdit(["ttedit","cardedit","day"].includes(view.name) ? () => go(view.from || {name:"cards"}) : view.mk ? () => go(view.mk.back) : back); return; }
    // Kapesné: stejně jako šipka zpět, formulář → dítě → přehled dětí → Dnes (uživatel 29. 12.)
    if (["pocketform","pocketset"].includes(view.name) || view.name === "pocket" && view.id){
      if (view.name === "pocket" && view.mode !== "show" || !pmAcc(view.id)) go({name:"pocket"}); else pmLeave(view);
      return;
    }
    if (view.name === "days" && view.sel){ try{ history.pushState({aloiz:1}, ""); }catch{} annSelEnd(view); return; }
    if (view.from){ go(view.from); return; }
    if (view.name === "family"){ go({name:"settings"}); return; }
    // Tarify a Na čem AI pracovala: stejně jako šipka zpět do Nastavení > Tarify a Lojzíci
    if (["plans","lojzik"].includes(view.name)){ openOnly("loj"); go({name:"settings"}); return; }
    const sub = ["edit","source","done","copy"].includes(view.name) && prevView && prevView.name !== view.name;
    go(sub && !["edit","source"].includes(prevView.name) ? prevView : {name:"today"});
  }
  window.addEventListener("popstate", onPop);
  const header = (left, right) => h("div",{class:"top"}, left, right);
  // Logo nahoře vede vždy na hlavní obrazovku (Dnes)
  const logoHome = () => h("a",{href:"/",class:"logohome","aria-label":t("nav.home"),onclick:e=>{ e.preventDefault(); go({name:"today"}); }}, svg(LOGO));
  // Na obrazovkách ze spodní lišty šipka zpět není, lišta je cesta zpět (uživatel 15. 12.)
  const topBack = () => barOn() ? h("span",{class:"topspacer"}) : backBtn();
  // Menu ≡ i na Úkolech, Koupit, Obědech, Účtenkách: vpravo na řádku s nadpisem jako na Dnes vedle data (uživatel 16. 12.)
  // Nadpis modulu je zároveň nabídka (uživatel 22. 12.): co se ukazuje a správa modulu, stejně v Kronice, Autě i Obědech.
  // picks = výběr toho, co se ukazuje, acts = akce ({icon, label, fn}, u výběru i on). Bez položek je to obyčejný nadpis.
  function titleMenu(title, picks, acts, sub){
    const all = [...picks, ...acts].filter(Boolean);
    if (!all.length) return h("h1",{class:"h"}, title);
    const row = (x, pick) => x && h("button",{class:"whoitem",role:pick ? "menuitemradio" : "menuitem",...(pick ? {"aria-checked":String(!!x.on)} : {}),
      onclick:()=>{ whoOpen = false; x.fn(); }}, x.icon, h("span",{class:"whoname"}, x.label));
    const open = whoOpen === "title";
    return h("div",{class:"whodd titledd"},
      h("h1",{class:"titlehead"}, h("button",{id:"title-menu","aria-haspopup":"menu","aria-expanded":String(open),onclick:()=>{ whoOpen = open ? false : "title"; menuOpen = false; menuY = window.scrollY; render(); }},
        h("span",{class:"h"}, title), svg(ICON.chev), sub ? h("small",{}, sub.icon, h("span",{}, sub.label)) : null)),
      open ? h("div",{class:"whomenu",role:"menu","aria-label":title}, picks.map(x => row(x, true)),
        picks.length && acts.some(Boolean) ? h("div",{class:"menusep"}) : null, acts.map(x => row(x, false))) : null);
  }
  const titleRow = (title, who) => h("section",{class:"datehead taskshead"}, typeof title === "string" ? h("h1",{class:"h"}, title) : title,
    h("div",{class:"dateright"}, who ? memberDropdown() : null, mainMenu()));
  function backBtn(close=false){ return h("button",{class:"iconbtn bare","aria-label":close?t("close"):t("back"),onclick:()=>go(close ? addHome(view) : {name:"today"})}, svg(close?ICON.close:ICON.back)); }

  // ---------- obrazovky ----------
  function itemRow(it, {showChild=true, showDate=false, nested=false, member=activeMemberFilter()}={}){
    const c = child(it.childId);
    const privateMark = it.isPrivate ? h("span",{class:"privmark","aria-label":t("item.private")}, svg(ICON.lock)) : null;
    // Nemoc: jeden podbarvený řádek, vlevo „Nemoc“, vpravo do kdy
    if (isSick(it)){
      const sp = spanOf(it);
      const row = h("div",{class:"row sickrow",style:"--sick:"+(mc(c?.color) || "#C98FA8")},
        h("button",{class:"ttl linkbtn sickl","aria-label":t("editAria", it.title) + (it.isPrivate ? ", " + t("item.private") : ""),onclick:()=>openEdit(it)},
          c && showChild ? h("span",{class:"dot",style:"width:6px;height:6px;background:"+mc(c.color)}) : null, it.title, privateMark, c && showChild ? " · " + nm(c) : ""),
        c ? lunchIcon(c.id, it.date && it.date < todayIso() && (sp?.end || it.date) >= todayIso() ? todayIso() : it.date) : null,
        sp ? h("span",{class:"sickr"}, untilText(sp.end)) : null);
      row.addEventListener("click", e => { if (e.defaultPrevented || e.target.closest("button,a,input")) return; openEdit(it); });
      if (!ro()) swipeDelete(row, it);
      return row;
    }
    const task = isTask(it);
    // Úkol pro rodiče / děti: „Rodiče · Honzík“, „Děti“ místo jednoho člena (i v pohledu jednoho člena, ať je jasné, že je společný)
    // Záznam dítěte zobrazený i u rodiče (Nastavení > Záznamy dětí i u rodičů): jméno dítěte vždy, ať je poznat, koho se týká (uživatel 12. 12.)
    const viewingMembers = Array.isArray(member) ? member : [member];
    const kidAtParent = !!c && !isAdult(c) && !viewingMembers.includes(c.id) && viewingMembers.some(id => isAdult(child(id))) && alsoParents(it);
    const whoOn = !!groupLabel(it) || (c && (showChild || kidAtParent));
    // Řádek pod názvem: kousky, které se nikdy nerozdělí (tečka + jméno, datum, „ještě N dní“…).
    // Když se nevejdou na jeden řádek, zalomí se mezi kousky a tečka na začátku řádku se schová (CSS .meta).
    const mi = (...k) => h("span",{class:"mi"}, ...k);
    const parts = [];
    if (groupLabel(it)) parts.push(mi(h("span",{class:"dot",style:"width:6px;height:6px;background:var(--muted)"}), groupLabel(it)));
    else if (isMulti(it)) whoKids(it).forEach(k => parts.push(mi(h("span",{class:"dot",style:"width:6px;height:6px;background:"+mc(k.color)}), nm(k))));
    else if (whoOn) parts.push(mi(h("span",{class:"dot",style:"width:6px;height:6px;background:"+mc(c.color)}), nm(c)));
    const amt = amountText(it) ? h("b",{class:"amt"}, amountText(it)) : null;
    if (isBy(it)){
      const bp = byParts(it);
      parts.push(mi(bp.date));
      if (isGift(it)){ const y = yearsOn(Number(it.pay?.year) || 0, addDays(it.date, 1)), k = it.pay?.ideas?.length;
        parts.push(mi(t(it.pay?.kind === "anniv" ? "an.lowAnniv" : "an.lowBday") + (y ? " · " + t("an.years", y) : ""))); if (k) parts.push(mi(t("gf.nIdeas", k))); }
      // Částka jde s počtem dní, ať nikdy netrčí sama na řádku
      if (bp.left) parts.push(mi(bp.left, amt ? h("span",{class:"misep"}, "·") : null, amt));
      else if (amt) parts.push(mi(amt));
    } else {
      if (showDate) parts.push(mi(nested && it.date ? dueText(it.date) : prettyDate(it.date)));
      // Úkol pod událostí nemá vlevo sloupec s časem, čas je proto v řádku pod názvem
      if (nested && it.time) parts.push(mi(it.time + (it.endTime && !spanOf(it) ? "–" + it.endTime : "")));
      parts.push(mi(isSick(it) ? t("sick.low") : isAnn(it) ? annSub(it, it.date) : isHold(it) ? t("free.low") : t("typeLow." + (isTask(it) && it.kind === "pay" ? "pay" : it.type)), amt ? h("span",{class:"misep"}, "·") : null, amt));
    }
    // Na obrazovce Úkoly místo neukazujeme (uživatel), jinde ano
    if (it.place && view.name !== "tasks") parts.push(h("span",{class:"mi wrap"}, it.place));
    tripParts(it).forEach(x => parts.push(mi(x)));
    if (isRepeat(it.repeat) && !isAnn(it) && !isGift(it)) parts.push(mi(repText(it)));
    if (spanText(it)) parts.push(mi(spanText(it)));
    if (buyCount(it)) parts.push(h("span",{class:"mi left"}, buyCount(it)));
    const sub = h("div",{class:"sub meta"}, h("div",{class:"mi-in"}, ...parts));
    const unc = checkOn && !ro() && !!base(it).review;
    const body = h("div",{style:"flex:1;min-width:0"}, h("button",{class:"ttl linkbtn","aria-label":t("editAria", it.title) + (unc ? ", " + t("check.dot") : "") + (it.isPrivate ? ", " + t("item.private") : ""),onclick:()=>openEdit(it)},
      unc ? h("i",{class:"revdot",title:t("check.dot")}) : null, ...ttlOf(it), privateMark), sub);
    const row = h("div",{class:"row"+(it.done?" done":"")+(nested?" nested":"")+(isHold(it)?" holdrow":"")+(isSick(it)?" sickrow":""),style: isSick(it) && c ? "--sick:"+mc(c.color) : null}, nested ? null : h("div",{class:"time"}, isBy(it) ? "" : timeCell(it)), body);
    // Otevřít klepnutím kamkoli na řádek; vlastní tlačítka a odkazy uvnitř fungují dál samostatně
    row.addEventListener("click", e => { if (e.defaultPrevented || e.target.closest("button,a,input,select,textarea,.check")) return; openEdit(it); });
    if (task && ro()){
      // Jen ke čtení: odškrtnout nejde, hotové je jen vidět
      if (it.done){ const s = h("span",{class:"check static","aria-label":t("done")}, h("span",{}, svg(ICON.tick))); row.append(s); }
      return row;
    }
    if (ro()) return row;
    if (task){
      const b = h("button",{class:"check","aria-label": it.done?t("row.undone"):t("done"),"aria-pressed":String(!!it.done),
        onclick:()=>{ const on = toggleDone(it); save(); render();
          if (on && view.name !== "done") toast(t(base(it).repeat ? "row.doneOcc" : "row.movedDone"), {label:t("undo"), fn:()=>{ toggleDone(it); save(); render(); }}); }});
      const s = h("span"); if (it.done) s.append(svg(ICON.tick)); b.append(s); row.append(b);
    }
    swipeDelete(row, it);
    return row;
  }
  // Přetažení položky doleva nebo doprava nabídne smazání (s potvrzením v okně).
  // Platí pro každý záznam v každém seznamu (uživatel 30. 12.): nový seznam přidat přes swipeDelete nebo moduleRowActions.
  function swipeDelete(row, it){
    swipeDeleteAction(row, () => askDelete(it));
    holdMenu(row, it);
  }
  function swipeDeleteAction(row, onDelete){
    row.classList.add("swipedelete");
    let x0 = 0, y0 = 0, dx = 0, on = false, dir = null;
    const reset = () => { on = false; row.classList.remove("swiping","swipeok","swl","swr"); row.style.removeProperty("--dx"); };
    row.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dir = null;
      // Co se uvnitř řádku samo posouvá do stran (fotky, proužek hodin), si tah nechá
      for (let n = e.target; n && n !== row; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; on = true;
    });
    row.addEventListener("pointermove", e => {
      if (!on) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (dir === null && (Math.abs(mx) > 12 || Math.abs(my) > 12)) dir = Math.abs(mx) > Math.abs(my) * 1.5 ? "x" : "y";
      if (dir !== "x") return;
      dx = mx; row.classList.add("swiping"); row.classList.toggle("swl", dx < 0); row.classList.toggle("swr", dx > 0);
      row.style.setProperty("--dx", dx + "px");
      row.classList.toggle("swipeok", Math.abs(dx) > 90);
    });
    row.addEventListener("pointerup", () => { if (!on) return; const ok = dir === "x" && Math.abs(dx) > 90; reset(); if (ok) onDelete(); });
    row.addEventListener("pointercancel", reset);
    // Po tažení neotevírat úpravu položky
    row.addEventListener("click", e => { if (dir === "x"){ e.stopPropagation(); e.preventDefault(); dir = null; } }, true);
  }
  // Podržení prstu (asi půl vteřiny bez pohybu) nebo pravé tlačítko myši: rychlé menu Upravit / Přidat úkol / Smazat (uživatel 12. 12.)
  // Pohyb prstu o víc než 10 px (posouvání, tažení ke smazání) podržení zruší; po otevření menu se klepnutí na řádek neprovede.
  function holdMenu(row, it){
    holdActionMenu(row, onClose => quickMenu(it, onClose));
  }
  function holdActionMenu(row, openMenu){
    let timer = 0, x0 = 0, y0 = 0, held = false;
    const stop = () => { clearTimeout(timer); timer = 0; };
    const fire = () => { stop(); if (held) return; held = true; try{ navigator.vibrate?.(15); window.getSelection()?.removeAllRanges(); }catch{} row.classList.add("held"); openMenu(() => row.classList.remove("held")); };
    row.addEventListener("pointerdown", e => {
      held = false;
      if (e.pointerType === "mouse") return; // myš: pravé tlačítko (contextmenu)
      x0 = e.clientX; y0 = e.clientY; stop(); timer = setTimeout(fire, 500);
    });
    row.addEventListener("pointermove", e => { if (timer && (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10)) stop(); });
    row.addEventListener("pointerup", stop);
    row.addEventListener("pointercancel", stop);
    row.addEventListener("contextmenu", e => { e.preventDefault(); fire(); });
    row.addEventListener("click", e => { if (held){ e.stopPropagation(); e.preventDefault(); held = false; } }, true);
  }
  // q = jiná otázka než „Opravdu smazat?“
  function moduleRowActions(row, title, openLabel, openIcon, open, remove, more = [], q = ""){
    swipeDeleteAction(row, () => askModDelete(title, remove, q));
    moduleHoldMenu(row, title, openLabel, openIcon, open, remove, more, q);
    return row;
  }
  function moduleHoldMenu(row, title, openLabel, openIcon, open, remove, more = [], q = ""){
    holdActionMenu(row, onClose => {
      const close = () => { onClose(); ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
      const esc = e => { if (e.key === "Escape") close(); };
      const act = fn => () => { close(); fn(); };
      const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
        h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-label":title},
          h("div",{class:"dlgttl quickttl"}, title),
          h("div",{class:"dlgbtns"},
            h("div",{class:"qlist"},
              open ? h("button",{class:"qrow",onclick:act(open)}, svg(openIcon), openLabel) : null,
              more.filter(Boolean).map(x => h("button",{class:"qrow",type:"button","aria-pressed":x.on == null ? null : String(x.on),onclick:act(x.fn)}, svg(x.icon), x.label, x.on ? h("span",{class:"qcheck","aria-hidden":"true"}, "✓") : null)),
              remove ? h("button",{class:"qrow",onclick:act(() => askModDelete(title, remove, q))}, svg(ICON.trash), t("quick.del")) : null),
            h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
      document.addEventListener("keydown", esc);
      document.body.append(ov);
      ov.querySelector(".qrow").focus();
    });
  }
  function quickMenu(it, onClose){
    const ev = !isTask(it) && !isSick(it) ? base(it) : null;
    const src = base(it);
    const canTogglePrivate = privateOn && !ro() && !isGift(src) && !(isAnn(src) && src.pay?.group) && src.userId === session?.user?.id;
    const close = () => { onClose?.(); ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const act = fn => () => { close(); fn(); };
    const togglePrivate = () => { src.isPrivate = !src.isPrivate; save(); render(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-label":base(it).title},
        h("div",{class:"dlgttl quickttl"}, ...ttlOf(base(it))),
        h("div",{class:"dlgbtns"},
          h("div",{class:"qlist"},
            h("button",{class:"qrow",onclick:act(() => openEdit(it, true))}, svg(ICON.pen), t("edit.title")),
            isHold(src) && !ro() ? h("button",{class:"qrow",onclick:act(() => holdConfirm(it))}, svg(ICON.pin), t("free.confirm")) : null,
            ev ? h("button",{class:"qrow",onclick:act(() => addTaskToEvent(ev))}, svg(ICON.plus), t("evt.add")) : null,
            krFromItemOk(it) ? h("button",{class:"qrow",onclick:act(() => krFromItem(it))}, svg(ICON.book), t("kr.title")) : null,
            canTogglePrivate ? h("button",{class:"qrow",type:"button","aria-pressed":String(!!src.isPrivate),onclick:act(togglePrivate)},
              svg(ICON.lock), t("item.private"), src.isPrivate ? h("span",{class:"qcheck","aria-hidden":"true"},"✓") : null) : null,
            !isSick(it) ? h("button",{class:"qrow",onclick:act(() => quickShare(it))}, svg(ICON.share), t("quick.share")) : null,
            h("button",{class:"qrow",onclick:act(() => askDelete(it))}, svg(ICON.trash), t("quick.del"))),
          h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".qrow").focus();
  }
  // Sdílet z rychlého menu (uživatel 12. 12.): událost stávajícím odkazem /akce/<kód> (jako v úpravě), úkol jako text.
  // U události se vždy ukáže okno s odkazem a tlačítky Poslat / WhatsApp / Zkopírovat (uživatel 12. 12.: nechce rovnou systémové Sdílet).
  async function quickShare(it){
    const src = base(it);
    if (src.type === "udalost" && sharesOn){
      if (anon()){ openReg(); return; }
      let tok = shares.get(src.id);
      if (!tok){
        const r = await supabase.rpc("share_item", {item: src.id});
        if (r.error || !r.data){ toast(t("err.saveSql")); return; }
        tok = r.data; shares.set(src.id, tok);
      }
      shareLinkDialog(src, location.origin + "/akce/" + tok);
      return;
    }
    const when = it.date ? (isTask(it) ? taskWhenText(it) : prettyDate(it.date) + (it.time ? ", " + it.time : "")) : "";
    const text = [src.title, when, it.place].filter(Boolean).join(" · ");
    if (navigator.share) navigator.share({title:src.title, text}).catch(()=>{});
    else copyText(text, t("copy.done"));
  }
  function shareLinkDialog(src, link, msg = t("evs.msg", src.title)){
    const text = msg + " " + link;
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-label":t("quick.share")},
        h("div",{class:"dlgttl quickttl"}, src.title),
        h("div",{class:"slink"}, link),
        h("div",{class:"sopts"},
          navigator.share ? h("button",{class:"sopt",onclick:()=>{ navigator.share({title:src.title, text}).catch(()=>{}); close(); }}, h("span",{}, svg(ICON.share)), t("quick.share")) : null,
          h("button",{class:"sopt",onclick:()=>{ copyText(link, t("linkCopied")); close(); }}, h("span",{}, svg(ICON.copy)), t("copyLink")),
          h("a",{class:"sopt",href:"https://wa.me/?text=" + encodeURIComponent(text),target:"_blank",rel:"noopener",onclick:close}, h("span",{}, svg(ICON.wa)), "WhatsApp")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn small",style:"background:transparent",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".sopt").focus();
  }
  // Vrátit smazání hned (záznam se uloží znovu a z Koše zmizí)
  async function undoDelete(it, more = []){
    for (const y of [it, ...more]) if (!state.items.some(x => x.id === y.id)) state.items.push(y);
    await save(); render();
    if (trashOn) supabase.from("trash").delete().in("id", [it, ...more].map(x => x.id)).then(() => {}, () => {});
  }
  // Potvrzovací okno uprostřed obrazovky
  // leave: kam po smazání (z úpravy záznamu zpět na předchozí obrazovku), jinak se jen překreslí
  function askDelete(it, leave){
    const src = base(it), ga = isGift(src) ? byIdItem(src.pay?.ann) : null; // dárek se jen vypne, nápady zůstanou
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const done = fn => () => { fn(); save(); if (leave){ closeThen(close, leave); return; } close(); render(); finishCheckIfEmpty(true); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true"},
        h("div",{class:"dlgico"}, svg(ICON.trash)),
        h("div",{class:"dlgq"}, ga ? t("gf.offQ") : src.repeat && !isAnn(src) ? t("del.series") : t("del.confirm")),
        h("div",{class:"dlgttl"}, src.title),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:done(() => { if (ga){ giftSet(ga, 0); toast(t("saved")); return; } const more = annDrop(src); toast(t("deleted"), {label:t("undo"), fn:()=>undoDelete(src, more)}); })}, t("yes")),
          it._occ ? h("button",{class:"btn ghost",onclick:done(() => { src.skip = [...(src.skip||[]), it._occ]; toast(t("del.skipped")); })}, t("del.onlyOcc", prettyDate(it._occ))) : null,
          h("button",{class:"btn ghost",onclick:close}, t("no")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.primary").focus();
  }
  // Úkoly, které patří k události (např. donést kytku na besídku), se ukážou hned pod ní.
  // pool: odkud brát úkoly; vrací mapu událost -> úkoly a množinu už zobrazených úkolů.
  function linkTasks(events, pool){
    const map = new Map(), used = new Set();
    for (const ev of events){
      const b = base(ev); const list = [];
      for (const t of pool){
        if (used.has(t) || !t.parentId || t.parentId !== b.id || doneTask(t)) continue;
        if (isRepeat(b.repeat) && t.date && t.date !== ev.date) continue;
        list.push(t); used.add(t);
      }
      if (list.length) map.set(ev, list.sort(byDate));
    }
    return {map, used};
  }
  function renderList(container, list, opts={}, pool=list){
    const events = list.filter(i => !isTask(i));
    const {map, used} = linkTasks(events, pool);
    list.forEach(i => {
      if (used.has(i)) return;
      container.append(itemRow(i, opts));
      (map.get(i) || []).forEach(t => container.append(itemRow(t, {...opts, showChild: opts.showChild !== false && t.childId !== i.childId, showDate: !!t.date && t.date !== i.date, nested:true})));
    });
    return used;
  }
  function doneLink(memberId){
    const matches = i => Array.isArray(memberId)
      ? memberId.some(id => forMember(i, id))
      : !memberId || memberId === "all" || forMember(i, memberId);
    const n = state.items.filter(i => doneTask(i) && matches(i)).length;
    if (!n) return null;
    return h("button",{class:"donelink",onclick:()=>{ prevView = view; go({name:"done", member: memberId || ""}); }},
      h("span",{class:"check",style:"margin:0;width:auto;height:auto","aria-hidden":"true"}, h("span",{style:"background:var(--rasp-btn);border-color:var(--rasp-btn)"}, svg(ICON.tick))),
      t("done"), h("span",{class:"muted"}, String(n)), svg(ICON.next));
  }

  // Karta „Našel jsem N věcí“. Školní systémy mají jednu kartu na systém (všechny stažené zprávy dohromady).
  function inboxCards(){
    const groups = [];
    for (const b of inbox){
      const sys = (/^(Bakaláři|EduPage|Škola OnLine|Twigsee)[:：]/.exec(b.source || "") || [])[1];
      const g = sys && groups.find(x => x.sys === sys);
      if (g) g.batches.push(b); else groups.push({sys, batches:[b]});
    }
    return groups.map(({sys, batches}) => {
      const items = batches.flatMap(b => b.items || []).filter(x => x && notHoliday(x));
      if (!items.length) return null;
      const first = items.find(x => x?.title)?.title;
      const title = first ? first + (items.length > 1 ? " " + t("inbox.more", items.length - 1) : "") : batches[0].source.replace(/^[^:：]{1,12}[:：] ?/,"");
      return h("section",{class:"inboxcard"},
        h("div",{class:"eyebrow",style:"display:flex;gap:8px;align-items:center"}, svg(ICON.mail), sys || t("inbox.title")),
        // Název vytvořeného záznamu (ne úryvek zprávy), u víc záznamů „a N dalších“
        h("div",{class:"ttl",style:"margin-top:8px"}, title),
        h("div",{class:"sub"}, foundCounts(items) + " " + t("inbox.safe")),
        h("div",{style:"display:flex;gap:8px;margin-top:12px"},
          h("button",{class:"btn primary small",onclick:()=> sys ? startReviewGroup(batches, sys) : (async()=>startReview(await legacyWho(batches[0]), batches[0].source, batches[0].id, batches[0].source_id))()},t("inbox.review")),
          h("button",{class:"btn small",style:"background:transparent",onclick:async()=>{
            for (const b of batches){ await dropInbox(b.id); await dropSourceIfUnused(b.source_id, isSchoolSrc(b.source)); }
            render(); finishCheckIfEmpty(true); }},t("discard"))));
    }).filter(Boolean);
  }

  function viewToday(){
    initFilter();
    const selectedMembers = getSelectedMembers();
    const todayFilter = selectedMembers ?? filter;
    const showTodayItem = i => matchesMemberFilter(i, todayFilter);
    const showTodayChild = selectedMembers
      ? selectedMembers.length > 1
      : filter === "all" && state.children.length > 1;
    const todayEmptyText = memberFilterEmptyText();
    const td = todayIso(); const d = new Date();
    // Jeden plynulý seznam místo přehledu na 2 týdny + Agendy (uživatel 3. 12.): ukážeme dny do horizontu
    // a při posunutí dolů se donačtou další dva týdny (nejdál rok dopředu)
    const end = addDays(td, todayAhead);
    const all = expand(addDays(td,-60), end).filter(i => showTodayItem(i) && (!doneTask(i) || tickedToday(i)));
    const vis = all;
    const tm = addDays(td,1);
    // Úkoly „Nejpozději do“, kterým zbývají 3 a méně dny, patří už do Dnes (s růžovým „ještě N dní“), ať nic neuteče
    // (uživatel 3. 12.); v Zítra tě čeká ani v Dalších dnech se pak neopakují
    const byNear = vis.filter(i => isBy(i) && !i.done && i.date > td && daysBetween(td, i.date) <= 3).sort(byDate);
    const prep = vis.filter(i => i.date === tm && i.type !== "udalost" && !i.done && !byNear.includes(i));
    const today = [...vis.filter(i => i.date === td).sort((a,b) => Number(isSick(b)) - Number(isSick(a)) || Number(tickedToday(a)) - Number(tickedToday(b)) || byTime(a,b)), ...byNear]; // nemoc nahoře, lhůty na konci
    // Vícedenní akce (výstava St–Ne) je v Dalších dnech v každém svém dni, ne jen jednou (uživatel 9. 12.)
    const soon = vis.filter(i => i.date > td && i.date <= end && !prep.includes(i) && !byNear.includes(i)).sort(byDate);
    const nodate = vis.filter(i => !i.date && !i.done);
    // Prošlé termíny opakovaného úkolu (např. úbor na TV minulé úterý) se nehromadí jako „po termínu“
    const overdue = vis.filter(i => i.date && i.date < td && i.type!=="udalost" && !i.done && !i._occ);
    const [bigA, bigB] = t("bigDate", d.getDate(), d.getMonth()+1, monthShort(d));
    // Menu ≡ je vpravo vedle data, výběr člena vedle Kalendáře (uživatel 3. 12.)
    // Výběr člena je na řádku s datem vedle menu ≡; vedle něj lze otevřít vícenásobný výběr.
    ensureLunch();
    const root = h("div",{class:"todayview"},
      h("div",{class:"top today-brand"}, logoHome(), h("span")),
      h("section",{class:"datehead"},
        h("div",{class:"datetext"},
          h("div",{class:"muted",style:"font-size:14px"}, weekdayLong(d)),
          h("h1",{class:"big date",style:"margin-top:6px"}, bigA, h("span",{}, bigB))),
        h("div",{class:"dateright"}, state.children.length > 1 ? memberDropdown() : null,
          mainMenu())));
    if (view.name === "today" && session && !loading){
      todayStickyEl.replaceChildren(h("div",{class:"today-sticky-inner"},
        logoHome(),
        h("div",{class:"dateright"}, state.children.length > 1 ? memberDropdown() : null, mainMenu())));
    } else {
      todayStickyEl.replaceChildren();
    }
    if (!state.children.length && ro()){ root.append(h("p",{class:"empty"},t("ro.empty"))); return root; }
    // Vybrané jedno dítě: dokud má školu, je hned vidět, jestli je v hodině, nebo má přestávku (uživatel 28. 12.)
    const oneKid = child(selectedMembers ? (selectedMembers.length === 1 ? selectedMembers[0] : "") : filter);
    if (oneKid && view.name === "today" && ttNeed() && ttGoing(ttLive(oneKid))) root.append(ttChildRow(oneKid, view));
    if (!state.children.length){
      root.append(h("div",{class:"card sec"}, h("div",{class:"eyebrow"},t("today.first")),
        h("p",{style:"margin:8px 0 14px;line-height:1.45"},t("today.firstText")),
        h("button",{class:"btn primary small",onclick:()=>go({name:"family"})},t("fam.add"))));
      return root;
    }
    if (!ro()) root.append(...inboxCards());
    // Na Dnes je všechno, co je ke kontrole, v jednom řádku: záznamy, účtenky, předplatné i auto (uživatel 17. 12.)
    const cn = checkNav(); if (cn) root.append(h("div",{style:"margin-top:20px"}, cn));
    const pc = view.name === "today" ? pollCard(polls.filter(pollWaits), view) : null; if (pc) root.append(pc);
    const cc = clashCard(td, addDays(td, 14)); if (cc) root.append(cc);
    if (!selfId() && !ro()){
      root.append(h("section",{class:"inboxcard"}, h("div",{class:"eyebrow"},t("self.q")),
        h("p",{style:"margin:8px 0 12px;line-height:1.45"},t("self.text")),
        h("div",{class:"chips",style:"margin-top:0"},
          // Děti ne (uživatel 24. 12.); kdo nemá Dospělý/Dítě vyplněné, zůstává v nabídce
          state.children.filter(c => !partnerOf(c) && c.adult !== false).map(c => h("button",{class:"chip",onclick:async()=>{ await markSelf(c.id); toast(t("self.thanks", c.name)); render(); }},
            h("span",{class:"dot",style:"background:"+mc(c.color)}), t("self.isMe", c.name))),
          h("button",{class:"chip",onclick:async()=>{ const used = state.children.map(c=>c.color);
            const me = {id:uid(), name:myName(), cls:"", school:"", color: COLORS.find(x=>!used.includes(x)) || COLORS[0]};
            state.children.push(me); await save(); await markSelf(me.id); go({name:"welcome"}); }}, svg(ICON.plus), t("self.addMe")),
          h("button",{class:"chip",style:"background:transparent;border-color:transparent",onclick:async()=>{ await markSelf("none"); render(); }},t("self.no")))));
    }
    const ph = pushHint(); if (ph) root.append(ph);
    const hc = holidayCard(td); if (hc) root.append(hc);
    // Kalendář, Obědy, Koupit a Úkoly jsou ve spodní liště nebo v menu ≡, ne na Dnes (uživatel 15. 12.)
    // Dnešní program hned pod prázdninami, pak Po termínu, Zítra tě čeká, Bez termínu a Další dny (uživatel 24. 12.).
    // Bez termínu není až úplně dole: Další dny se při posouvání samy donačítají, takže by se k němu nedalo dojít
    root.append(h("section",{class:"todaycard"},
      h("h2",{class:"subhead"}, t("today")),
      group("", today, false, todayEmptyText, {showChild: showTodayChild})));
    if (overdue.length) root.append(...overdueSec(overdue, {showChild: showTodayChild}));
    const ps = prepSec(prep, showTodayChild); if (ps) root.append(ps);
    const nf = nodateSec(nodate, {showChild: showTodayChild}); if (nf) root.append(nf);
    const more = todayAhead < 366 && expand(addDays(end,1), addDays(td,366)).some(i => i.date > end && showTodayItem(i) && !doneTask(i));
    if (soon.length || more || fillSick([], todayFilter, addDays(td,1), end).length){ root.append(h("h2",{class:"subhead"}, t("today.next")));
      // Další dny po dnech s tučným datem
      const ss = h("section",{class:"sec daylist"});
      // Na začátku každého dalšího měsíce jeho název kapitálkami růžově (uživatel 3. 12.); jiný rok i s rokem
      // Vedle názvu měsíce oko: skryje / ukáže dny toho měsíce, pamatuje se pro každý měsíc zvlášť (uživatel 3. 12.)
      let hiddenM = []; try { hiddenM = JSON.parse(localStorage.getItem("aloiz-month-hidden") || "[]"); } catch(e){}
      const groups = fillSick(groupByDate(soon), todayFilter, addDays(td,1), end);
      let mon = td.slice(0,7); const shownLinked = new Set();
      groups.forEach(([dt, list]) => {
        const m = dt.slice(0,7), hid = m !== td.slice(0,7) && hiddenM.includes(m);
        if (m !== mon){ mon = m; const md = new Date(m+"-01T12:00:00");
          const n = groups.filter(g => g[0].startsWith(m)).reduce((k, g) => k + g[1].length, 0);
          const toggle = () => { const next = hid ? hiddenM.filter(x => x !== m) : [...hiddenM, m].slice(-24);
            try { localStorage.setItem("aloiz-month-hidden", JSON.stringify(next)); } catch(e){} render(); };
          ss.append(eyeRow(h("div",{class:"monthhead"+(hid ? " hid" : "")},
            h("h2",{class:"subhead"}, (m.slice(0,4) === td.slice(0,4) ? new Intl.DateTimeFormat(locale(), {month:"long"}).format(md) : monthYear(md)) + (hid && n ? " · " + n : "")),
            h("button",{class:"iconbtn bare eyebtn","aria-label":t(hid ? "nodate.show" : "nodate.hide"),title:t(hid ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hid),onclick:toggle},
              svg(hid ? ICON.eyeOff : ICON.eye))), toggle)); }
        if (hid) return;
        // Úkol k události je pod ní vždy, i když je zároveň v Dnes (blížící se lhůta) nebo v Zítra tě čeká (uživatel 13. 12.);
        // samostatně se v Dalších dnech neopakuje a u vícedenní akce je jen pod jejím prvním dnem
        const extra = [...byNear, ...prep].filter(x => x.parentId && !shownLinked.has(x));
        ss.append(dayHead(dt, todayFilter));
        const used = renderList(ss, list, {showChild: showTodayChild}, [...list, ...extra]);
        extra.forEach(x => { if (used.has(x)) shownLinked.add(x); }); });
      root.append(ss);
      if (more) root.append(moreDays()); }
    if (!state.items.length) root.append(h("p",{class:"empty"},t("today.nothing")));
    return root;
  }
  const byTime = (a,b) => (a.time||"99").localeCompare(b.time||"99");
  // Číslo u Úkolů bez záručních lhůt (ty mají na Úkolech vlastní záložku, uživatel 15. 12.)
  // Číslo v liště = úkoly v seznamu Úkoly; záruky a Auto mají na obrazovce vlastní záložku s vlastním počtem
  const taskCount = () => (l => [...l.dated, ...l.overdue, ...l.nodate, ...l.by].filter(i => !isWarrantyTask(i)).length)(taskLists());
  // Tlačítka, která jdou dát do spodní lišty: ikona, název, kam vede, číslo / tečka
  function barDefs(){
    return {
      calendar: {icon:ICON.cal, label:t("cal.title"), open:()=>go({name:"calendar"})},
      tasks: {icon:ICON.tasks, label:t("tasks.title"), open:()=>go({name:"tasks"}), n: () => taskCount()},
      shop: ro() ? null : {icon:ICON.bag, label:t("shop.title"), open:()=>go({name:"shop"}), n: () => shopList().length},
      lunch: ro() ? null : {icon:ICON.meal, label:t("lunch.title"), open:()=>go({name:"lunch"})},
      // Výdaje, Účtenky a Předplatné jsou jeden modul se záložkami (uživatel 22. 12.); každý vidí jen záložky, na které má právo
      exp: exTabs().length ? {icon:ICON.wallet, label:t("ex.title"), open:openExp, dot:exDot} : null,
      // Auto (od Zlaté klasiky): samostatná obrazovka, v liště nebo v menu ≡ (uživatel 17. 12.)
      car: carOn() ? {icon:ICON.car, label:t("car.title"), open:()=>{ cars = null; go({name:"car"}); }} : null,
      chron: chronOn() ? {icon:ICON.book, label:t("kr.title"), open:openChron} : null,
      // Hlídač termínů (od Zlaté klasiky): chůva a babička s přístupem ke čtení ho nevidí
      docs: docsOn() ? {icon:ICON.doc, label:t("hl.title"), tab:t("hl.bar"), open:()=>{ docs = null; go({name:"docs"}); }} : null,
      // Rozvrh dětí (od Zlaté klasiky); uložený vidí celá rodina
      tt: ttOn() ? {icon:ICON.tt, label:t("tt.title"), open:openTt} : null,
      // Zákaznické karty (zdarma pro všechny): kódy z obchodů, fungují i bez signálu
      cards: cardsOn() ? {icon:ICON.card, label:t("kt.title"), tab:t("kt.bar"), open:()=>{ go({name:"cards"}); loadCards(); }} : null,
      // Kapesné a Táta Banka (tarif určuje POCKET_TIER v lib/pocket.js); chůva a babička ho nevidí
      pocket: pmOn() ? {icon:ICON.pig, label:t("pm.title"), open:openPocket, dot:pmDot} : null,
    };
  }
  const barKeys = () => { const d = barDefs(); return barSel.filter(k => d[k]); };
  const BAR_VIEWS = {today:"today", calendar:"calendar", tasks:"tasks", shop:"shop", lunch:"lunch", receipts:"exp", receipt:"exp", subs:"exp", sub:"exp", car:"car", chron:"chron", docs:"docs", tt:"tt", cards:"cards", pocket:"pocket", exp:"exp", buy:"today", child:"child"};
  // Otevřená zásuvka lištu drží, i když si z ní člověk právě vytáhl modul, ve kterém je; zmizí až po zavření zásuvky
  const barOn = () => !view.mk && view.mode !== "show" && !!session && !loading && state.children.length > 0 && !!BAR_VIEWS[view.name] && (["today","child"].includes(BAR_VIEWS[view.name]) || drawerOpen || barKeys().includes(BAR_VIEWS[view.name]));
  function tabBar(){
    // Nákupní seznam svítí tam, odkud se otevřel (Nákup, Úkoly…), jinak Dnes (uživatel 24. 12.)
    const d = barDefs(), src = view.name === "buy" && BAR_VIEWS[view.from?.name], cur = src && barKeys().includes(src) ? src : BAR_VIEWS[view.name];
    // Tlačítko obrazovky, na které člověk právě je, otevírá zásuvku s moduly, které v liště nejsou (uživatel 28. 12.);
    // šipka nad ikonou to naznačí. Uvnitř modulu (detail, podstránka) klepnutí nejdřív vrátí na jeho začátek.
    const drawer = drawerKeys().length > 0, top = view.name !== "receipt" && view.name !== "sub" && view.name !== "buy" && !view.mode;
    const tab = (k, icon, label, open, n, dot) => h("button",{class:"tab","data-mod":k === "today" ? null : k,"aria-current":cur === k ? "page" : null,
      "aria-expanded":drawer && top && cur === k ? String(drawerOpen) : null,onclick:()=>{ if (drawer && top && cur === k) setDrawer(!drawerOpen); else if (top && cur === k) window.scrollTo({top:0,behavior:"smooth"}); else open(); }},
      drawer && top && cur === k ? h("span",{class:"tabup"}, svg(ICON.chev)) : null,
      h("span",{class:"tabic"}, svg(icon), n ? h("b",{class:"tabn"}, n > 99 ? "99+" : String(n)) : dot ? h("i",{class:"tabdot"}) : null),
      h("span",{class:"tablab"}, label));
    const tabs = [tab("today", ICON.home, t("today"), ()=>go({name:"today"})),
      ...barKeys().map(k => tab(k, d[k].icon, d[k].tab || d[k].label, d[k].open, d[k].n ? d[k].n() : 0, d[k].dot ? d[k].dot() : false))];
    // Přidat uprostřed, když to jde souměrně (2 nebo 4 tlačítka), jinak vpravo na konci
    if (!ro() || (cur === "chron" && krAdd())) tabs.splice(tabs.length % 2 ? tabs.length : tabs.length / 2, 0, h("button",{class:"tabadd","aria-label":t("add"),title:t("add"),
      onclick:()=>{ if (cur === "chron" && krAdd()){ krNew(); return; } if (view.name === "exp" && exReady()){ exNew(); return; } if (view.name === "docs" && docs && !docs.error && docsAdd()){ docNew(); return; } if (view.name === "cards"){ cardNew(); return; } addDay = view.name === "calendar" ? calSel : ""; go({name:"add", from:view}); }}, svg(ICON.plus)));
    return h("nav",{class:"tabbar"+(drawer ? " pull" : ""),"aria-label":t("menu.title")}, tabs);
  }
  // Zásuvka všude, kde je spodní lišta (uživatel 28. 12.): moduly, které v liště nejsou. Otevře ji klepnutí na svítící tlačítko nebo
  // tah lišty nahoru. Podržením se ikona zvedne a jde přesunout v zásuvce i mezi zásuvkou a lištou, jako na ploše telefonu.
  let drawerOpen = false;
  const drawerKeys = () => { const d = barDefs(), on = barKeys(); return modOrder().filter(k => d[k] && !on.includes(k)); };
  function drawerEls(){
    const d = barDefs(), held = lsGet("aloiz-mods-held") === "1";
    return [h("div",{class:"drawshade",onclick:()=>setDrawer(false)}),
      h("div",{class:"drawer",style:"height:"+(drawerOpen ? "auto" : "0")},
        h("div",{class:"drawerin"},
          h("div",{class:"drawgrid",role:"group","aria-label":t("menu.mods")}, drawerKeys().map(k => {
            const n = d[k].n ? d[k].n() : 0;
            return h("button",{class:"drawmod","data-mod":k,onclick:d[k].open},
              h("span",{class:"modic"}, svg(d[k].icon), n ? h("b",{class:"tabn"}, n > 99 ? "99+" : String(n)) : d[k].dot && d[k].dot() ? h("i",{class:"tabdot"}) : null),
              h("span",{class:"drawlab"}, d[k].tab || d[k].label));
          })),
          held ? null : h("p",{class:"drawhint"}, t("mods.holdHint"))))];
  }
  function setDrawer(open, now){
    const el = fabEl.querySelector(".drawer"); if (!el) return;
    el.style.visibility = ""; el.style.transition = now ? "none" : "";
    el.style.height = el.offsetHeight + "px"; void el.offsetHeight;
    drawerOpen = open; fabEl.classList.toggle("open", open); layerY = window.scrollY;
    el.style.height = open ? el.firstElementChild.offsetHeight + "px" : "0";
    fabEl.querySelector(".tab[aria-expanded]")?.setAttribute("aria-expanded", String(open));
    syncLayer();
    if (!open && !barOn()) setTimeout(() => { if (!drawerOpen && !gest && fabEl.classList.contains("hasbar") && !barOn()) render(); }, now ? 0 : 350);
  }
  // Uloží lištu a pořadí v zásuvce; v liště zůstane i modul, který teď není dostupný (třeba po konci tarifu), když se vejde
  function saveMods(bar, rest){
    const d = barDefs();
    setModOrder(rest); lsSet("aloiz-mods-held", "1");
    setBar([...bar, ...barSel.filter(k => !d[k])]);
  }
  // Prst na liště nebo v zásuvce: gest.mode "pull" = tah zásuvky, "drag" = přesun ikony, "no" = nic. Dokud prst drží,
  // spodní část se nepřekresluje (fabWait), aby pod ním tlačítka nezmizela.
  let gest = null, fabWait = false, gestEnd = 0;
  const gestOff = new AbortController(), {signal} = gestOff;
  const inBox = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  function liftMod(){
    const g = gest; if (!g || g.mode || !g.mod.isConnected) return;
    if (!drawerOpen) setDrawer(true, true);
    g.mode = "drag"; g.key = g.mod.dataset.mod; g.fromBar = !!g.mod.closest(".tabbar");
    g.grid = fabEl.querySelector(".drawgrid"); g.cells = [...g.grid.children].map(c => c.getBoundingClientRect());
    g.ghost = h("div",{class:"modic modghost"}, svg(barDefs()[g.key].icon)); document.body.append(g.ghost);
    g.mod.classList.add("lift"); navigator.vibrate?.(12); dragMod(g.x, g.y);
  }
  function dragMod(x, y){
    const g = gest; g.ghost.style.translate = `${x}px ${y}px`;
    fabEl.querySelectorAll(".aim").forEach(e => e.classList.remove("aim")); g.drop = null;
    const bar = fabEl.querySelector(".tabbar");
    if (y >= bar.getBoundingClientRect().top){
      const over = [...bar.querySelectorAll("[data-mod]")].find(e => { const r = e.getBoundingClientRect(); return x >= r.left && x <= r.right; });
      if (over === g.mod || (!over && (g.fromBar || barKeys().length >= BAR_MAX))) return;
      g.drop = {bar:true, key:over?.dataset.mod}; (over || bar).classList.add("aim");
      return;
    }
    if (!inBox(fabEl.querySelector(".drawer").getBoundingClientRect(), x, y)) return;
    const i = g.cells.findIndex(r => inBox(r, x, y)), tiles = [...g.grid.children];
    if (g.fromBar){ g.drop = {key:tiles[i]?.dataset.mod}; (tiles[i] || g.grid).classList.add("aim"); return; }
    const from = tiles.indexOf(g.mod); if (i < 0 || i === from) return;
    // Ostatní ikony uhnou plynule
    const was = new Map(tiles.map(e => [e, [e.offsetLeft, e.offsetTop]]));
    if (i > from) tiles[i].after(g.mod); else tiles[i].before(g.mod);
    was.forEach(([l, tp], e) => { const dx = l - e.offsetLeft, dy = tp - e.offsetTop;
      if ((dx || dy) && e !== g.mod) e.animate?.([{transform:`translate(${dx}px,${dy}px)`}, {transform:"none"}], {duration:180, easing:"ease-out"}); });
  }
  function dropMod(g, cancel){
    const rest = [...g.grid.children].map(e => e.dataset.mod), bar = barKeys(), k = g.key, to = g.drop;
    if (cancel) render();
    else if (!to){ if (g.fromBar) render(); else saveMods(bar, rest); }
    else if (to.bar && g.fromBar) saveMods(bar.map(x => x === k ? to.key : x === to.key ? k : x), rest);
    else if (to.bar && bar.length >= BAR_MAX) saveMods(bar.map(x => x === to.key ? k : x), rest.map(x => x === k ? to.key : x)); // plná lišta: vymění se
    else if (to.bar) saveMods(to.key ? bar.flatMap(x => x === to.key ? [k, x] : [x]) : [...bar, k], rest.filter(x => x !== k));
    else saveMods(bar.filter(x => x !== k), to.key ? rest.flatMap(x => x === to.key ? [k, x] : [x]) : [...rest, k]);
    // Zvednutá ikona doletí na své nové místo
    const end = fabEl.querySelector(`[data-mod="${k}"] > .modic, [data-mod="${k}"] > .tabic`), r = end?.getBoundingClientRect();
    const fly = r && g.ghost.animate?.([{}, {translate:`${r.left + r.width / 2}px ${r.top + r.height / 2}px`, scale:String(r.width / 56), opacity:.4}], {duration:170, easing:"ease-out"});
    if (!fly){ g.ghost.remove(); return; }
    end.animate([{opacity:0}, {opacity:0}], {duration:170});
    fly.onfinish = fly.oncancel = () => g.ghost.remove();
  }
  fabEl.addEventListener("pointerdown", e => {
    if (gest || e.button || menuOpen || whoOpen || !e.target.closest(".tabbar.pull, .drawer")) return;
    gest = {id:e.pointerId, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, mode:"", mod:e.target.closest("[data-mod]"), h0:fabEl.querySelector(".drawer").offsetHeight};
    if (gest.mod) gest.timer = setTimeout(liftMod, 380);
  }, {signal});
  const onGestMove = e => {
    const g = gest; if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY;
    const dx = g.x - g.x0, dy = g.y - g.y0;
    if (!g.mode && Math.hypot(dx, dy) > 8){ clearTimeout(g.timer); g.mode = Math.abs(dy) > Math.abs(dx) ? "pull" : "no"; }
    if (g.mode === "drag") dragMod(g.x, g.y);
    else if (g.mode === "pull"){
      const el = fabEl.querySelector(".drawer");
      el.style.transition = "none"; el.style.visibility = "visible";
      el.style.height = Math.max(0, Math.min(el.firstElementChild.offsetHeight, g.h0 - dy)) + "px";
    }
  };
  const onGestEnd = e => {
    const g = gest; if (!g || e.pointerId !== g.id) return;
    clearTimeout(g.timer); gest = null; if (g.mode) gestEnd = Date.now();
    const cancel = e.type === "pointercancel";
    if (g.mode === "drag"){ fabWait = false; dropMod(g, cancel); return; }
    if (g.mode === "pull"){ const up = g.y0 - g.y; setDrawer(cancel ? drawerOpen : drawerOpen ? up > -36 : up > 36); }
    if (fabWait){ fabWait = false; fab(); }
  };
  window.addEventListener("pointermove", onGestMove, {signal});
  window.addEventListener("pointerup", onGestEnd, {signal});
  window.addEventListener("pointercancel", onGestEnd, {signal});
  // Puštění po tahu nebo přesunu není klepnutí; dlouhý stisk nesmí vyvolat nabídku prohlížeče
  fabEl.addEventListener("click", e => { if (Date.now() - gestEnd < 350){ e.preventDefault(); e.stopPropagation(); } }, {capture:true, signal});
  fabEl.addEventListener("contextmenu", e => { if (e.target.closest(".tabbar.pull, .drawer")) e.preventDefault(); }, {signal});
  const onDrawerKey = e => { if (e.key === "Escape" && drawerOpen && !layerEl()) setDrawer(false); };
  document.addEventListener("keydown", onDrawerKey, {signal});
  // Kolik dní dopředu ukazuje seznam na Dnes; po návratu na Dnes zase 2 týdny
  let todayAhead = 14;
  // Konec seznamu: jakmile se k němu doroluje, sám donačte další 2 týdny (tlačítko je pro jistotu i ruční)
  function moreDays(){
    const load = () => { if (todayAhead >= 366) return; todayAhead = Math.min(366, todayAhead + 14); render(); };
    const el = h("div",{class:"moredays"}, h("button",{class:"chiplink",onclick:load}, t("today.more"), svg(ICON.next)));
    if ("IntersectionObserver" in window){
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ io.disconnect(); if (el.isConnected) load(); } }, {rootMargin:"0px 0px 300px 0px"});
      setTimeout(() => { if (el.isConnected) io.observe(el); }, 0);
    }
    return el;
  }
  // Řádek s nadpisem a okem: klepnutí kamkoli na řádek přepne oko (uživatel 14. 12.); jiná tlačítka v řádku (např. Doplnit) ne
  function eyeRow(el, toggle){
    el.classList.add("eyerow");
    el.addEventListener("click", e => { if (e.target.closest("button,a,select,input,label")) return; toggle(); });
    return el;
  }
  // Po termínu: oko vedle nadpisu seznam skryje / ukáže, klepnutí kamkoli na řádek (uživatel 16. 12.); pamatuje se, Dnes i Úkoly společně
  function overdueSec(list, opts={}){
    let hidden = false; try { hidden = localStorage.getItem("aloiz-overdue-hidden") === "1"; } catch(e){}
    const tog = () => { try { localStorage.setItem("aloiz-overdue-hidden", hidden ? "0" : "1"); } catch(e){} render(); };
    const head = eyeRow(h("div",{class:"prephead byhead"},
      h("h2",{class:"subhead over"}, t("today.overdue") + (hidden ? " · " + list.length : "")),
      h("button",{class:"iconbtn bare eyebtn","aria-label":t(hidden ? "nodate.show" : "nodate.hide"),title:t(hidden ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hidden),
        onclick:tog}, svg(hidden ? ICON.eyeOff : ICON.eye))), tog);
    return hidden ? [head] : [head, group("", list, true, null, opts)];
  }
  // Zítra tě čeká: nadpis stejný jako Dnes, vpravo Doplnit a oko (skrýt / ukázat, pamatuje se) – uživatel 1. 12.
  function prepSec(prep, showChild=state.children.length>1){
    if (!prep.length) return null;
    let hidden = false; try { hidden = localStorage.getItem("aloiz-prep-hidden") === "1"; } catch(e){}
    const tog = () => { try { localStorage.setItem("aloiz-prep-hidden", hidden ? "0" : "1"); } catch(e){} render(); };
    const p = h("section",{class:"prep"+(hidden?" hid":"")},
      eyeRow(h("div",{class:"prephead"},
        h("h2",{class:"subhead"}, t("today.prep") + (hidden ? " · " + prep.length : "")),
        ro() ? null : h("button",{class:"chiplink packbtn",onclick:()=>go({name:"pack"})}, t("pack.open"), svg(ICON.next)),
        h("button",{class:"iconbtn bare eyebtn","aria-label":t(hidden ? "nodate.show" : "nodate.hide"),title:t(hidden ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hidden),
          onclick:tog}, svg(hidden ? ICON.eyeOff : ICON.eye))), tog));
    if (!hidden) prep.forEach(i => p.append(itemRow(i,{showChild})));
    return p;
  }
  // Hamburgerové menu vpravo nahoře: Rodina, Nastavení, Nemoc, Zeptat se | Koš | jazyk (vlajka), lupa = Hledat a obálka
  const FLAGS = {cs:"🇨🇿", en:"🇬🇧", sk:"🇸🇰", pl:"🇵🇱", de:"🇩🇪", es:"🇪🇸", fr:"🇫🇷", it:"🇮🇹", pt:"🇧🇷", tr:"🇹🇷", ar:"🇸🇦", hi:"🇮🇳", id:"🇮🇩", vi:"🇻🇳"};
  let menuOpen = false;
  // Nákup je mezi moduly od 22. 12. (uživatel); popis má ze shop.hint, který je ve všech jazycích
  // Pořadí určil uživatel 22. 12.: Kronika, Kalendář, Úkoly, Obědy, pak zbytek (stejně v hlášce o testovacím režimu)
  const MODS = ["chron","calendar","tasks","lunch","tt","shop","cards","pocket","exp","car","docs"];
  // Popis, který v tomhle jazyce ještě není přeložený, se vynechá (jinak by se ukázal česky)
  // Výdaje bez Přehledu a Pohybů (účet jen pro čtení, nižší tarif) slibují jen to, co v nich člověk uvidí
  const modText = k => { const key = k === "shop" ? "shop.hint" : k === "exp" && !exOn() ? (subsOn() ? "mods.expDocs" : "rc.title") : "mods." + k; return hasText(key) ? t(key) : ""; };
  const modTx = (label, k) => h("span",{class:"modtx"}, label, modText(k) ? h("small",{}, modText(k)) : null);
  // Vlastní pořadí modulů (uživatel 23. 12.), jen v tomhle zařízení jako spodní lišta. Nový modul, který v uloženém
  // pořadí ještě není, se zařadí na konec.
  const modOrder = () => {
    let saved = []; try{ saved = JSON.parse(lsGet("aloiz-mods") || "[]"); }catch{}
    saved = Array.isArray(saved) ? saved.filter((k, i) => MODS.includes(k) && saved.indexOf(k) === i) : [];
    return [...saved, ...MODS.filter(k => !saved.includes(k))];
  };
  // Zobrazené moduly se přerovnají na svých místech, právě nedostupné (třeba po konci tarifu) si to své nechají
  function setModOrder(shown){
    const rest = [...shown];
    lsSet("aloiz-mods", JSON.stringify(modOrder().map(k => shown.includes(k) ? rest.shift() : k)));
  }
  // Přesouvání řádků tažením za šest teček. Tažený řádek zůstává v dokumentu na místě a přeskakují ho sousedé,
  // aby prohlížeč nepustil prst; u kraje obrazovky se stránka sama posouvá. Z klávesnice šipkami nahoru a dolů.
  function dragSort(row, grip, saved){
    const near = down => down ? row.nextElementSibling : row.previousElementSibling;
    // Soused přeskočí na druhou stranu a dojede tam plynule
    const jump = down => {
      const n = near(down), was = n.offsetTop;
      if (down) row.before(n); else row.after(n);
      n.animate?.([{transform:`translateY(${was - n.offsetTop}px)`}, {transform:"none"}], {duration:160, easing:"ease-out"});
    };
    let y = 0, grab = 0, raf = 0;
    const place = () => {
      const top = y + window.scrollY - grab;
      for (let n; (n = near(true)) && top + row.offsetHeight > n.offsetTop + n.offsetHeight / 2;) jump(true);
      for (let n; (n = near(false)) && top < n.offsetTop + n.offsetHeight / 2;) jump(false);
      row.style.transform = `translateY(${top - row.offsetTop}px)`;
    };
    const scroll = () => {
      const by = y < 90 ? -7 : y > window.innerHeight - 110 ? 7 : 0;
      if (by){ window.scrollBy(0, by); place(); }
      raf = requestAnimationFrame(scroll);
    };
    grip.addEventListener("pointerdown", e => {
      if (e.button || raf) return;
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      y = e.clientY; grab = y + window.scrollY - row.offsetTop;
      row.classList.add("drag"); navigator.vibrate?.(10); raf = requestAnimationFrame(scroll);
    });
    grip.addEventListener("pointermove", e => { if (raf){ y = e.clientY; place(); } });
    const end = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; row.classList.remove("drag"); row.style.transform = ""; saved(); };
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) grip.addEventListener(ev, end);
    grip.addEventListener("keydown", e => {
      const down = e.key === "ArrowDown";
      if (!down && e.key !== "ArrowUp") return;
      e.preventDefault(); if (!near(down)) return;
      jump(down); row.scrollIntoView({block:"nearest"}); saved();
    });
  }
  // Obrazovka Moduly: velká tlačítka se stručným popisem, klepnutím se modul otevře (uživatel 17. 12.), tečkami vpravo se řadí
  function viewModules(){
    const bd = barDefs(), list = modOrder().filter(k => bd[k]), sortable = list.length > 1;
    const cards = h("div",{class:"modcards"});
    for (const k of list){
      const grip = sortable ? h("button",{type:"button",class:"modgrip","aria-label":t("mods.move", bd[k].label)}, svg(ICON.grip)) : null;
      const row = h("div",{class:"modrow","data-mod":k},
        h("button",{class:"modcard",onclick:bd[k].open},
          h("span",{class:"modic"}, svg(bd[k].icon)),
          modTx(h("b",{}, bd[k].label, bd[k].dot && bd[k].dot() ? h("i",{class:"revdot"}) : null), k),
          sortable ? null : svg(ICON.next)), grip);
      if (grip) dragSort(row, grip, () => setModOrder([...cards.children].map(r => r.dataset.mod)));
      cards.append(row);
    }
    return h("div",{}, header(backBtn(), h("span")), titleRow(t("menu.mods")),
      sortable ? h("p",{class:"note",style:"margin:8px 0 0"}, t("mods.sortHint")) : null, cards);
  }
  function mainMenu(){
    const close = () => { menuOpen = false; };
    const item = (icon, label, fn) => h("button",{class:"whoitem",role:"menuitem",onclick:()=>{ close(); fn(); }}, svg(icon), h("span",{class:"whoname"}, label));
    const kids = state.children.length > 0;
    // Nahoře Úkoly, když si je člověk nedal do spodní lišty (uživatel 15. 12.)
    const bd = barDefs(), inBar = kids ? barKeys() : [];
    const dot = !inBar.includes("exp") && exDot();
    // Ostatní je jen pod jednou položkou Moduly → obrazovka s velkými tlačítky (uživatel 17. 12.), od 23. 12. i Kalendář.
    // Ten má každý, i kdo rodinu jen čte, proto je položka Moduly v menu vždy.
    const basic = kids && !inBar.includes("tasks") ? ["tasks"] : [];
    const barItem = k => item(bd[k].icon, bd[k].label, bd[k].open);
    return h("div",{class:"whodd menudd"},
      h("button",{class:"iconbtn","aria-haspopup":"menu","aria-expanded":String(menuOpen),"aria-label":t("menu.title"),title:t("menu.title"),
        onclick:()=>{ menuOpen = !menuOpen; menuY = window.scrollY; whoOpen = false; whoSelOpen = ""; render(); }}, svg(menuOpen ? ICON.close : ICON.menu), dot && !menuOpen ? h("i",{class:"menudot"}) : null),
      menuOpen ? h("div",{class:"whomenu mainmenu",role:"menu","aria-label":t("menu.title")},
        ...basic.map(barItem),
        kids ? (b => { if (dot) b.append(h("i",{class:"revdot"})); return b; })(item(ICON.grid, t("menu.mods"), ()=>go({name:"modules"}))) : null,
        ro() ? null : item(ICON.people, t("fam.title"), ()=>go({name:"family", from:{name:"today"}})),
        item(ICON.gear, t("set.title"), ()=>go({name:"settings"})),
        // Nemoc nad Zeptat se (uživatel 8. 12.)
        state.children.some(canSick) ? item(ICON.therm, t("sick.btn"), ()=>{ render(); openSick(); }) : null,
        kids ? item(ICON.ask, t("ask.title"), ()=>go({name:"ask"})) : null,
        // Dole Koš; Archiv jen pod lupou, na obrazovce Hledat (uživatel 23. 12.)
        ro() || trashOn === false ? null : item(ICON.trash, t("trash.title"), ()=>{ trash = null; go({name:"trash"}); }),
        // Časté otázky: veřejná stránka /faq (uživatel 9. 12.)
        item(ICON.info, t("faq.title"), ()=>{ location.href = "/faq"; }),
        // Správa (kalkulačka, Lojzíci, semafor) jen pro správce: server to pozná podle ADMIN_EMAILS (uživatel 11. 12.)
        lojzik?.admin ? item(ICON.chart, "Admin", ()=>{ location.href = "/admin"; }) : null,
        // Úplně dole na jednom řádku: jazyk (ikona + vlajka, seznam jazyků se otevře klepnutím), vpravo lupa = Hledat
        // a obálka = Kontaktuj mě (uživatel 3. 12., lupa místo položky Hledat 8. 12.)
        h("div",{class:"menufoot"},
          h("label",{class:"menuflag",title:t("lang.label")}, svg(ICON.globe),
            h("span",{class:"flag","aria-hidden":"true"}, FLAGS[getLang()] || ""), svg(ICON.chev),
            langPicker("menu-lang", true)),
          h("div",{class:"menuicons"},
            h("button",{class:"iconbtn bare menusearch","aria-label":t("search.title"),title:t("search.title"),onclick:()=>{ close(); go({name:"search", q:""}); }}, svg(ICON.search)),
            h("button",{class:"iconbtn bare menumail","aria-label":t("contact.title"),title:t("contact.title"),onclick:()=>{ close(); go({name:"contact"}); }}, svg(ICON.mail))))) : null);
  }
  // Klepnutí mimo otevřené menu nebo výběr člena je jen zavře a nic jiného neudělá, třeba neotevře záznam pod nimi
  // (uživatel 22. 12.). Proto se zachytává dřív, než dojde k prvku pod prstem; okna (dialogy) nad menu fungují dál.
  const onMenuOutside = e => {
    if (!(menuOpen || whoOpen) || e.target.closest?.(".whodd, .dlgwrap, .intro, .pickwrap")) return;
    e.preventDefault(); e.stopPropagation();
    menuOpen = whoOpen = false; render();
  };
  document.addEventListener("click", onMenuOutside, true);
  // Posouvání obrazovky pod otevřeným menu nebo výběrem člena ho zavře, jinak se při posunu třese (uživatel 22. 12.). Pár pixelů se toleruje,
  // ať ho nezavře chvění prstu; posouvání uvnitř samotného menu událost okna nevyvolá.
  let menuY = 0;
  const onMenuScroll = () => { if ((menuOpen || whoOpen) && Math.abs(window.scrollY - menuY) > 6){ menuOpen = whoOpen = false; render(); } };
  window.addEventListener("scroll", onMenuScroll, {passive:true});
  // Prázdniny a svátky až den předem (uživatel 10. 12.) a během nich,
  // a dokud není vybraný okres, výzva k výběru (kvůli jarním prázdninám)
  function holidayCard(td){
    const list = holsFor(td, addDays(td,1), activeMemberFilter());
    const ask = schoolOn() && distOn() && !district() && !ro() && schoolKids().length > 0 && !schoolKids().some(c => c.district);
    if (!list.length && !ask) return null;
    // Vpravo malými písmeny jako „do neděle 3. 1.“ (uživatel 23. 12.); dny v týdnu se v angličtině a němčině píšou velkým
    const low = s => s.toLocaleLowerCase(locale());
    const holSoon = x => low(t("tomorrow")) + (x.endDate ? " – " + (["en","de","id","vi"].includes(getLang()) ? prettyDate(x.endDate) : low(prettyDate(x.endDate))) : "");
    const sec = h("section",{class:"holcard"}, h("h2",{class:"subhead"}, list.length ? holT("eyebrow") : holT("title")));
    list.forEach(x => sec.append(h("div",{class:"holrow"}, h("span",{}, holLabel(x)),
      h("small",{}, x.date <= td ? (x.endDate ? untilText(x.endDate) : low(t("today"))) : holSoon(x)))));
    if (ask) sec.append(h("p",{class:"note",style:"margin:10px 0 10px"}, holT("promptText")),
      h("div",{class:"chips",style:"margin-top:0"},
        h("button",{class:"chip",onclick:()=>{ openOnly("hol"); go({name:"settings"}); }}, holT("promptBtn")),
        h("button",{class:"chip",style:"background:transparent;border-color:transparent",onclick:()=>{ saveNotify({district:"none"}); render(); }}, holT("promptNo"))));
    return sec;
  }

  // ---------- Co zabalit ----------
  // Na daný den: úkoly s tímto termínem a úkoly bez termínu u akcí toho dne. Odškrtnuté zůstávají vidět.
  function packList(day){
    const occ = expand(addDays(day,-1), day);
    const evs = occ.filter(i => i.type === "udalost" && i.date === day).sort(byTime);
    const evIds = new Set(evs.map(e => base(e).id));
    const things = occ.filter(i => isTask(i) && (i.date === day || (!i.date && i.parentId && evIds.has(i.parentId))));
    return {evs, things};
  }
  function packRow(it){
    const parent = it.parentId ? state.items.find(e => e.id === it.parentId) : null;
    const meta = [amountText(it), parent ? t("pack.for", parent.title) : "", it.note].filter(Boolean).join(" · ");
    const box = h("span",{class:"box"}); if (it.done) box.append(svg(ICON.tick));
    const row = h("div",{style:"display:flex;align-items:center;gap:4px"},
      h("button",{class:"packrow",role:"checkbox","aria-checked":String(!!it.done),onclick:()=>{ toggleDone(it); save(); render(); }},
        box, h("span",{class:"pt"}, ...ttlOf(it), meta ? h("small",{}, meta) : null)),
      h("button",{class:"iconbtn bare","aria-label":t("editAria", it.title),style:"width:40px;height:40px;flex:none",onclick:()=>openEdit(it)}, svg(ICON.pen)));
    if (!ro()) swipeDelete(row, it);
    return row;
  }
  function viewPack(v){
    const td = todayIso();
    const day = v.day || addDays(td,1);
    const {evs, things} = packList(day);
    const doneN = things.filter(i => i.done).length;
    const dayChip = (d, label) => h("button",{class:"chip","aria-pressed":String(d===day),onclick:()=>{ view = {...view, day:d}; render(); }}, label);
    const root = h("div",{}, header(backBtn(), h("div",{class:"chips",style:"margin:0"}, dayChip(td, t("today")), dayChip(addDays(td,1), t("tomorrow")))),
      h("h1",{class:"h",style:"margin-top:12px"}, t("pack.title")),
      h("p",{class:"muted",style:"margin:6px 0 0;font-size:15px"}, dayLabel(new Date(day+"T12:00:00"))));
    if (things.length) root.append(h("div",{style:"margin-top:18px"},
      h("div",{class:"note"}, t("pack.progress", doneN, things.length)),
      h("div",{class:"packbar"}, h("i",{style:"width:" + Math.round(doneN / things.length * 100) + "%"}))));
    // Rozvrh: od kdy do kdy je škola a co s sebou k předmětům; při nemoci nic
    if (ttOn() && !tts) loadTts();
    const lessons = new Map(state.children.filter(c => ttOf(c.id) && !sickOn(day, c.id).length).map(c => [c.id, ttDayOf(ttOf(c.id), c, day)]).filter(x => x[1].from));
    const extra = v.extra || [];
    const who = meFirst().filter(c => lessons.has(c.id) || extra.includes(c.id) || evs.some(e => whoIds(e).includes(c.id)) || things.some(i => whoIds(i).includes(c.id)));
    const orphan = things.filter(i => !child(i.childId));
    who.forEach(c => {
      const mine = things.filter(i => whoIds(i).includes(c.id)).sort((a,b) => Number(!!a.done) - Number(!!b.done));
      const card = h("section",{class:"card",style:"margin-top:16px"},
        h("div",{class:"packwho"}, h("span",{class:"dot",style:"width:10px;height:10px;background:"+mc(c.color)}), nm(c)));
      evs.filter(e => whoIds(e).includes(c.id)).forEach(e => card.append(h("div",{class:"packev"}, [e.time, e.title, e.place].filter(Boolean).join(" · "))));
      const tt = lessons.get(c.id), bags = tt ? bringOn(ttOf(c.id), tt) : [];
      if (tt) card.append(h("div",{class:"packev"}, t("tt.title") + " · " + ttSpan(tt)), ...bags.map(x => h("div",{class:"packev packbring"}, h("b",{}, x.what), " · " + x.s)));
      const list = h("div",{style:"margin-top:6px"}); mine.forEach(i => list.append(packRow(i)));
      if (!mine.length && !bags.length) list.append(h("p",{class:"note",style:"margin:8px 0 0"}, t("pack.nothingFor")));
      const inp = h("input",{type:"text",id:"pk-"+c.id,placeholder:t("pack.addPh"),enterkeyhint:"done",onkeydown:e=>{ if (e.key === "Enter") add(); }});
      const add = () => { const title = inp.value.trim(); if (!title) return;
        state.items.push({id:uid(), childId:c.id, type:"ukol", kind:"", title, date:day, time:"", place:"", note:"", repeat:"", until:"", skip:[], done:false,
          parentId:"", sourceId:"", createdAt:Date.now(), source:t("src.manual"), doneDates:[]});
        save(); render(); document.getElementById("pk-"+c.id)?.focus(); };
      card.append(list, h("div",{class:"packadd"}, inp, h("button",{class:"iconbtn","aria-label":t("add"),onclick:add}, svg(ICON.plus))));
      root.append(card);
    });
    // Společné věci s nadpisem Rodiče, Děti nebo Celá rodina (uživatel 24. 12.)
    for (const label of new Set(orphan.map(groupLabel))){
      const card = h("section",{class:"card",style:"margin-top:16px"}, label ? h("div",{class:"packwho"}, label) : null);
      const list = h("div",{style:label ? "margin-top:6px" : ""}); orphan.filter(i => groupLabel(i) === label).forEach(i => list.append(packRow(i)));
      card.append(list); root.append(card);
    }
    const others = meFirst().filter(c => !who.includes(c));
    if (others.length) root.append(h("div",{class:"chips",style:"margin-top:16px"},
      others.map(c => h("button",{class:"chip",onclick:()=>{ view = {...view, extra:[...extra, c.id]}; render(); document.getElementById("pk-"+c.id)?.focus(); }},
        svg(ICON.plus), isSelf(c) ? t("pack.addForMe") : t("pack.addFor", nm(c))))));
    if (!things.length && !who.length) root.append(h("p",{class:"empty"}, t("pack.empty")));
    else if (things.length && doneN === things.length) root.append(h("p",{class:"packdone"}, t("pack.allDone")));
    return root;
  }
  // ---------- Nákup ----------
  // Všechny nesplněné úkoly „koupit…“ z celé rodiny. U opakovaného úkolu jen nejbližší termín.
  // Co se na téhle obrazovce právě odškrtlo, zůstává vidět (přeškrtnuté), aby šlo omylem odškrtnuté vrátit.
  const shopKey = it => base(it).id + (it._occ ? "@" + it._occ : "");
  function shopList(keep = []){
    const td = todayIso(), seen = new Set(), out = [];
    expand(addDays(td,-366), addDays(td,90))
      .filter(i => isTask(i) && isShopTitle(i.title) && (!i.done || keep.includes(shopKey(i))) && !(i._occ && i.date < td && !keep.includes(shopKey(i))))
      .sort((a,b) => (a.date||"9999").localeCompare(b.date||"9999"))
      .forEach(i => { const id = base(i).id; if (seen.has(id)) return; seen.add(id); out.push(i); });
    return out.sort((a,b) => Number(!!a.done) - Number(!!b.done));
  }
  function shopRow(it, ticked){ const row = shopRowEl(it, ticked); if (!ro()) swipeDelete(row, it); return row; }
  function shopRowEl(it, ticked){
    const c = child(it.childId);
    // Pod názvem jen tečka s barvou člena + jméno a termín (stejné kousky jako na obrazovce Úkoly).
    // Poznámka ani „k akci …“ se neukazují – to je v názvu nebo po rozkliknutí (uživatel 2. 12.).
    const mi = (...k) => h("span",{class:"mi"}, ...k), parts = [];
    if (groupLabel(it)) parts.push(mi(h("span",{class:"dot",style:"width:6px;height:6px;background:var(--muted)"}), groupLabel(it)));
    else if (isMulti(it)) whoKids(it).forEach(k => parts.push(mi(h("span",{class:"dot",style:"width:6px;height:6px;background:"+mc(k.color)}), nm(k))));
    else if (c) parts.push(mi(h("span",{class:"dot",style:"width:6px;height:6px;background:"+mc(c.color)}), nm(c)));
    if (it.date){ const bp = byParts(it); parts.push(mi(bp.date)); if (bp.left && !it.done) parts.push(mi(bp.left)); }
    if (buyCount(it)) parts.push(h("span",{class:"mi left"}, buyCount(it)));
    const meta = parts.length ? h("span",{class:"sub meta"}, h("span",{class:"mi-in"}, ...parts)) : null;
    const box = h("span",{class:"box"}); if (it.done) box.append(svg(ICON.tick));
    const tick = () => { const k = shopKey(it); if (!ticked.includes(k)) ticked.push(k); toggleDone(it); save(); render(); };
    // Velký nákup: okénko vyřídí celý úkol, klepnutí na text otevře odškrtávací seznam
    if (extraOn && isShopList(base(it))) return h("div",{class:"packrow","aria-checked":String(!!it.done)},
      h("button",{class:"linkbtn buybox",role:"checkbox","aria-checked":String(!!it.done),"aria-label":it.title,onclick:tick}, box),
      h("button",{class:"linkbtn pt",onclick:()=>openEdit(it)}, ...ttlOf(it, shopName), meta),
      svg(ICON.next));
    return h("div",{style:"display:flex;align-items:center;gap:4px"},
      h("button",{class:"packrow",role:"checkbox","aria-checked":String(!!it.done),onclick:tick},
        box, h("span",{class:"pt"}, shopName(it.title), meta, ...(it.done ? [] : dealItems(it)))),
      h("button",{class:"iconbtn bare","aria-label":t("editAria", it.title),style:"width:40px;height:40px;flex:none",onclick:()=>openEdit(it)}, svg(ICON.pen)));
  }
  // Úkol s jednou až třemi věcmi: akce ke každé zvlášť
  const dealItems = it => dealsOn() ? (parseShop(it.title)?.items || []).flatMap(n => dealLines(n)) : [];
  function addShop(what){
    const me = selfId() && child(selfId()) ? selfId() : "";
    // Seznam Nákup je společný pro rodiče: když je v rodině víc dospělých, nová položka patří „Rodiče“
    // (oba ji vidí i ve svých Úkolech a ve výběru člena), jinak jako dřív „Já“ (uživatel 15. 12.).
    const both = parentsOn && adults().length > 1;
    state.items.push({id:uid(), childId: both ? "" : me, forParents: both, type:"ukol", kind:"", title: isShopTitle(what) ? what : t("shop.verb", what), date:"", time:"", place:"", note:"", repeat:"", until:"", skip:[], done:false,
      parentId:"", sourceId:"", createdAt:Date.now(), source:t("src.manual"), doneDates:[]});
    save();
  }
  function viewShop(v){
    if (!v.ticked) v.ticked = [];
    const list = shopList(v.ticked);
    const open = list.filter(i => !i.done).length;
    const root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")),
      titleRow(t("shop.title")),
      h("p",{class:"muted",style:"margin:6px 0 0;font-size:15px"}, open ? t("shop.count", open) : t("shop.hint")), dealBar(false));
    const card = h("section",{class:"card",style:"margin-top:18px"});
    list.forEach(i => card.append(shopRow(i, v.ticked)));
    if (!list.length) card.append(h("p",{class:"note",style:"margin:0 0 4px"}, t("shop.empty")));
    const inp = h("input",{type:"text",id:"shop-add",placeholder:t("shop.addPh"),enterkeyhint:"done",onkeydown:e=>{ if (e.key === "Enter") add(); }});
    const add = () => { const what = inp.value.trim(); if (!what) return; addShop(what); render(); document.getElementById("shop-add")?.focus(); };
    card.append(h("div",{class:"packadd",style:list.length?"margin-top:14px":""}, inp, h("button",{class:"iconbtn","aria-label":t("add"),onclick:add}, svg(ICON.plus))));
    root.append(card);
    if (list.length && !open) root.append(h("p",{class:"packdone"}, t("shop.allDone")));
    return root;
  }
  const byDate = (a,b) => (a.date+(a.time||"99")).localeCompare(b.date+(b.time||"99"));
  function groupByDate(list){ const m = new Map(); list.forEach(i => { if(!m.has(i.date)) m.set(i.date,[]); m.get(i.date).push(i); }); return [...m.entries()]; }
  // Bez termínu: normální seznam hned nahoře (na očích), vedle nadpisu oko. Klepnutí na oko seznam skryje / ukáže;
  // volba se pamatuje (i po zavření apky).
  function nodateSec(list, opts){
    if (!list.length) return null;
    let hidden = false; try { hidden = localStorage.getItem("aloiz-nodate-hidden") === "1"; } catch(e){}
    const tog = () => { try { localStorage.setItem("aloiz-nodate-hidden", hidden ? "0" : "1"); } catch(e){} render(); };
    const s = h("section",{class:"sec daylist nodatesec"+(hidden?" hid":"")},
      eyeRow(h("div",{class:"nodatehead"}, h("span",{class:"eyebrow"}, t("noDate") + (hidden ? " · " + list.length : "")),
        h("button",{class:"iconbtn bare eyebtn","aria-label":t(hidden ? "nodate.show" : "nodate.hide"),title:t(hidden ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hidden),
          onclick:tog}, svg(hidden ? ICON.eyeOff : ICON.eye))), tog));
    if (!hidden) renderList(s, list, opts);
    return s;
  }
  // Úkoly: všechny nevyřízené úkoly vybraného člena (po termínu, bez termínu, pak po dnech)
  // Nevyřízené úkoly s lhůtou (Nejpozději do), která ještě neuplynula, podle termínu
  const byTasks = td => [...state.items.filter(i => isBy(i) && !isGift(i)), ...expand(td, addDays(td, 31)).filter(isGift)].filter(i => !i.done && i.date >= td && matchesMemberFilter(i)).sort(byDate);
  const isCarTask = i => { const b = i._base || i; return b.source === t("car.title") || b.source === "Auto"; };
  function taskLists(){
    const td = todayIso();
    const vis = expand(addDays(td,-60), addDays(td,366)).filter(i => isTask(i) && !i.done && matchesMemberFilter(i));
    const seenRep = new Set();
    const auto = state.items.filter(i => isTask(i) && !i.done && isCarTask(i) && matchesMemberFilter(i)).sort(byDate);
    const by = byTasks(td).filter(i => !isCarTask(i));
    const dated = vis.filter(i => i.date && i.date >= td && !isBy(i) && !isCarTask(i)).sort(byDate).filter(i => !i._base || !seenRep.has(i._base.id) && seenRep.add(i._base.id));
    const overdue = vis.filter(i => i.date && i.date < td && !i._occ && !isCarTask(i)).sort(byDate);
    const nodate = state.items.filter(i => isTask(i) && !i.date && !i.done && !isGift(i) && !isCarTask(i) && matchesMemberFilter(i));
    return {dated, overdue, nodate, by, auto, n: dated.length + overdue.length + nodate.length + by.length + auto.length};
  }
  // Úkol „Končí záruka“ z účtenky (lib/receipts.ts, saveReceipt): na obrazovce Úkoly má vlastní záložku Záruční lhůty
  const isWarrantyTask = i => { const b = i._base || i; return b.source === "Účtenka" || b.source === t("rc.title") || String(b.title || "").startsWith("Končí záruka:"); };
  let tasksTab = "tasks";
  function viewTasks(){
    initFilter();
    const all = taskLists();
    const warr = [...all.overdue, ...all.by, ...all.dated, ...all.nodate, ...all.auto].filter(isWarrantyTask).sort(byDate);
    const keep = l => l.filter(i => !isWarrantyTask(i));
    const ticked = expand(todayIso(), todayIso()).filter(i => tickedToday(i) && matchesMemberFilter(i) && !isCarTask(i));
    const today = todayIso(), open = keep(all.dated), at = open.findIndex(i => i.date > today);
    const dated = at < 0 ? [...open, ...keep(ticked)] : [...open.slice(0, at), ...keep(ticked), ...open.slice(at)], overdue = keep(all.overdue), nodate = keep(all.nodate), by = keep(all.by), auto = keep(all.auto);
    if (tasksTab === "warr" && !warr.length) tasksTab = auto.length ? "auto" : "tasks";
    if (tasksTab === "auto" && !auto.length) tasksTab = warr.length ? "warr" : "tasks";
    const n = dated.length + overdue.length + nodate.length + by.length;
    const opts = {showChild: showsMemberNames()};
    const root = h("div",{class:"tasksview"}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")),
      // Výběr člena vpravo vedle nadpisu jako na Dnes; Hotovo (vyřízené úkoly v novém okně) je až pod posledním úkolem
      titleRow(t("tasks.title"), state.children.length > 1));
    // Záložky Úkoly | Záruční lhůty (jen když nějaké lhůty jsou), ať záruky nezahlcují seznam
    if (warr.length || auto.length){
      const tab = (k, lab) => h("button",{"aria-pressed":String(tasksTab === k),onclick:()=>{ tasksTab = k; render(); }}, lab);
      root.append(h("div",{class:"seg small taskstabs",role:"group","aria-label":t("tasks.title")},
        tab("tasks", t("tasks.title")),
        warr.length ? tab("warr", t("rc.warrTab") + " · " + warr.length) : null,
        auto.length ? tab("auto", t("car.title") + " · " + auto.length) : null));
      if (tasksTab === "warr"){ root.append(group("", warr, true)); return root; }
      if (tasksTab === "auto"){ root.append(group("", auto, true)); return root; }
    }
    // Nadpisy kapitálkami růžově jako na Dnes (.subhead)
    if (overdue.length) root.append(...overdueSec(overdue));
    // Do termínu: oko vedle nadpisu seznam skryje / ukáže (pamatuje se jako u Bez termínu)
    if (by.length){
      let hidden = false; try { hidden = localStorage.getItem("aloiz-by-hidden") === "1"; } catch(e){}
      const tog = () => { try { localStorage.setItem("aloiz-by-hidden", hidden ? "0" : "1"); } catch(e){} render(); };
      root.append(eyeRow(h("div",{class:"prephead byhead"},
        h("h2",{class:"subhead"}, t("today.by") + (hidden ? " · " + by.length : "")),
        h("button",{class:"iconbtn bare eyebtn","aria-label":t(hidden ? "nodate.show" : "nodate.hide"),title:t(hidden ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hidden),
          onclick:tog}, svg(hidden ? ICON.eyeOff : ICON.eye))), tog));
      if (!hidden) root.append(group("", by, true));
    }
    const nd = nodateSec(nodate, opts); if (nd) root.append(nd);
    const sec = h("section",{class:"sec daylist"});
    if (!n) sec.append(h("p",{class:"empty",style:"padding:12px 0"}, t("tasks.empty")));
    // Po měsících jako Další dny na Dnes: od příštího měsíce název kapitálkami růžově s okem (uživatel 16. 12.);
    // skrytí se pamatuje zvlášť pro Úkoly, ať oko na Dnes neschová úkoly a naopak
    const tdt = todayIso(); let hiddenM = []; try { hiddenM = JSON.parse(localStorage.getItem("aloiz-task-month-hidden") || "[]"); } catch(e){}
    const dg = groupByDate(dated); let mon = tdt.slice(0,7);
    dg.forEach(([dt, list]) => {
      const m = dt.slice(0,7), hid = m !== tdt.slice(0,7) && hiddenM.includes(m);
      if (m !== mon){ mon = m; const md = new Date(m+"-01T12:00:00");
        const cnt = dg.filter(g => g[0].startsWith(m)).reduce((k, g) => k + g[1].length, 0);
        const toggle = () => { const next = hid ? hiddenM.filter(x => x !== m) : [...hiddenM, m].slice(-24);
          try { localStorage.setItem("aloiz-task-month-hidden", JSON.stringify(next)); } catch(e){} render(); };
        sec.append(eyeRow(h("div",{class:"monthhead"+(hid ? " hid" : "")},
          h("h2",{class:"subhead"}, (m.slice(0,4) === tdt.slice(0,4) ? new Intl.DateTimeFormat(locale(), {month:"long"}).format(md) : monthYear(md)) + (hid && cnt ? " · " + cnt : "")),
          h("button",{class:"iconbtn bare eyebtn","aria-label":t(hid ? "nodate.show" : "nodate.hide"),title:t(hid ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hid),onclick:toggle},
            svg(hid ? ICON.eyeOff : ICON.eye))), toggle)); }
      if (hid) return;
      if (dt === tdt){
        const todayList = h("section",{class:"sec daylist"});
        renderList(todayList, list, opts);
        root.append(h("section",{class:"todaycard"},
          h("h2",{class:"subhead"}, t("today")),
          todayList));
      } else {
        sec.append(dayHead(dt, activeMemberFilter())); renderList(sec, list, opts);
      } });
    root.append(sec);
    const dl = doneLink(activeMemberFilter()); if (dl) root.append(h("div",{class:"sec"}, dl));
    return root;
  }
  function group(title, list, showDate=false, emptyText, opts={}){
    const s = h("section",{class:"sec daylist"}, title ? h("div",{class:"eyebrow",style:"padding-bottom:4px"}, title) : "");
    if (!list.length && emptyText) s.append(h("p",{class:"empty snug"}, emptyText));
    renderList(s, list, {...(opts.member ? {member: opts.member} : {}), showChild: opts.showChild ?? showsMemberNames(), showDate});
    return s;
  }

  // Aloiz přemýšlí: „ai“ z loga, tečka nad „i“ poskakuje a při dopadu se rozvlní. Překryje obrazovku, ať je jasné, že se pracuje.
  function aiWait(text){
    return h("div",{class:"aiwait",role:"status","aria-live":"polite","aria-label":text || t("working")},
      h("div",{class:"aiwait-box"},
        svg('<svg aria-hidden="true" width="124" height="124" viewBox="22 14 96 96" fill="none">'
          + '<g class="aiw-mark" transform="translate(4.5 -2)"><circle cx="58" cy="78" r="21" stroke="var(--brand)" stroke-width="2.6"/><line x1="79" y1="57" x2="79" y2="99" stroke="var(--brand)" stroke-width="2.6"/>'
          + '<line x1="94" y1="57" x2="94" y2="99" stroke="var(--brand)" stroke-width="2.6"/>'
          + '<circle class="aiw-halo" cx="94" cy="45" r="2.6" stroke="var(--brand)" stroke-width="1.4" vector-effect="non-scaling-stroke"/><circle class="aiw-dot" cx="94" cy="45" r="2.9" fill="var(--brand)"/></g></svg>')));
  }
  function viewAdd(){
    const root = h("div",{}, header(logoHome(), backBtn(true)),
      h("section",{style:"margin-top:28px"}, h("h1",{class:"h"},t("add.title"))));
    if (!state.children.length){ root.append(h("p",{class:"empty"},t("add.noFam"))); return root; }
    // Uložení karty nestojí Lojzíka, nabídne se i po jejich vyčerpání
    if (lojOut()) return root.append(cardOffer(), lojzikOff()), root;
    const onPick = e => { const files = [...(e.target.files||[])]; e.target.value = ""; handleFiles(files); };
    const t1 = h("label",{class:"tile"}, svg(ICON.cam), h("div",{}, h("b",{},t("add.photo"))),
      h("input",{type:"file",accept:"image/*",capture:"environment","aria-label":t("add.photo"),onchange:onPick}));
    const t2 = h("label",{class:"tile"}, svg(ICON.file), h("div",{}, h("b",{},t("add.file"))),
      h("input",{type:"file",multiple:true,accept:"application/pdf,.pdf,image/*","aria-label":t("add.upload"),onchange:onPick}));
    // Na počítači (bez dotyku) není co fotit: jen Nahrát s nápovědou k přetažení
    const desktop = !window.matchMedia("(pointer: coarse)").matches;
    if (desktop) t2.querySelector("div").append(h("small",{}, t("add.drop")));
    root.append(h("div",{class:"grid2",style:"margin-top:24px" + (desktop ? ";grid-template-columns:1fr" : "")}, desktop ? null : t1, t2));
    if (staged.length){
      const thumbs = h("div",{class:"thumbs"}, staged.map((x, k) => h("div",{class:"thumb"},
        x.url ? h("img",{src:x.url,alt:""}) : h("div",{class:"pdf"}, svg(ICON.file), h("small",{}, x.file.name || "PDF")),
        h("button",{class:"x","aria-label":t("add.removeFile"),disabled:busy,onclick:()=>{ const [y] = staged.splice(k,1); if (y.url) URL.revokeObjectURL(y.url); if (staged.length) render(); else dropStaged(); }}, svg(ICON.close)))));
      const nt = h("textarea",{id:"stagednote",style:"min-height:64px",placeholder:t("add.noteLabel") + ". " + t("add.notePh"),"aria-label":t("add.noteLabel"),
        oninput:e=>stagedNote=e.target.value}, stagedNote);
      root.append(h("div",{class:"card staged",style:"margin-top:10px"},
        h("div",{class:"eyebrow"}, staged.length === 1 ? t("add.ready") : t("add.readyN", staged.length)),
        thumbs,
        cardOffer(),
        h("div",{style:"margin-top:16px"}, nt),
        targetRow(),
        h("div",{style:"display:flex;justify-content:center;gap:8px;margin-top:14px"},
          h("button",{class:"btn primary small",disabled:busy,onclick:()=> shareFlow ? sendShared() : readStaged()},t("add.go")),
          h("button",{class:"btn small",style:"background:transparent",disabled:busy,onclick:dropStaged},t("cancel")))));
    }

    const ta = h("textarea",{id:"msg",placeholder:"...",oninput:e=>draftText=e.target.value}, draftText);
    const card = h("div",{class:"card",style:"margin-top:10px"},
      h("label",{for:"msg",class:"eyebrow"},t("add.text")), ta,
      staged.length ? null : targetRow(), // s připraveným souborem je výběr u něj
      h("button",{class:"btn primary small",style:"display:flex;margin:14px auto 0",disabled:busy,onclick:()=>{ const v = ta.value.trim(); if(!v){ toast(t("add.empty")); ta.focus(); return; } draftText = ""; route(v, {source:t("src.text"), target: staged.length ? "" : addTarget}); }},t("add.go")));
    root.append(card);

    root.append(micBlock(t("voice.example")));
    root.append(h("p",{class:"note",style:"margin:4px 0 0;text-align:center"}, t("ask.fromAdd")));
    root.append(h("button",{class:"btn ghost manual",style:"width:100%;margin-top:10px",onclick:newManual}, svg(ICON.pen), t("add.manual")));
    if (busy) root.append(aiWait(busyText));
    if (inboundAddress){
      root.append(h("div",{class:"card",style:"margin-top:10px"},
        h("div",{class:"eyebrow"},t("mail.forward")),
        h("p",{class:"note",style:"margin:8px 0 0"},t("mail.a"), h("span",{class:"addr"}, inboundAddress),
          t("mail.b"), profile?.email || t("mail.yourEmail"), t("mail.c")),
        h("button",{class:"btn ghost small",style:"margin-top:12px",onclick:()=>copyText(inboundAddress,t("mail.copied"))},t("mail.copy"))));
    }
    // Chaty v jedné kartě: jedno vysvětlení a tlačítka (uživatel 30. 12.)
    const chats = [
      [waNumber, "wa_phone", "https://wa.me/", "wa.openApp", "wa.link"],
      [fbPage, "fb_psid", "https://m.me/", "ms.open", "ms.link"],
      [tgBot, "tg_chat", "https://t.me/", "tg.open", "tg.link"],
    ].filter(([id, col]) => id && profile && col in profile);
    if (chats.length){
      root.append(h("div",{class:"card",style:"margin-top:10px"},
        h("div",{class:"eyebrow"},t("chat.add")),
        h("p",{class:"note",style:"margin:8px 0 12px"},t("chat.addNote")),
        h("div",{class:"chatrow"}, ...chats.map(([id, col, url, open, link]) => profile[col]
          ? h("a",{class:"btn ghost small",href:url+id,target:"_blank",rel:"noopener"},t(open))
          : h("button",{class:"btn ghost small",onclick:()=>{ openOnly("wa"); go({name:"settings"}); }},t(link))))));
    }
    // Klávesová zkratka jen na počítači (uživatel 24. 12.)
    if (desktop) root.append(h("p",{class:"note",style:"margin-top:10px"},t("add.paste")));
    return root;
  }

  // Kontrola: přehled všech údajů jen ke čtení; Upravit otevře formulář
  function summary(it){
    const rows = [];
    const row = (lab, val) => { if (val) rows.push(h("div",{class:"rvlab"}, lab), h("div",{class:"rvval"}, val)); };
    const when = it.date ? prettyDate(it.date) : (it.type === "udalost" ? t("noDate") : "");
    row(it.type === "udalost" ? t("f.date") : t("f.due"), [when, it.time].filter(Boolean).join(" · "));
    if (it.type === "udalost"){
      const multi = spanDays(it.date, it.endDate);
      row(multi ? t("f.end") : t("f.endTime"), multi ? [prettyDate(it.endDate), it.endTime].filter(Boolean).join(" · ") : it.endTime);
    }
    if (isParcel(it)){
      row(t("f.place"), clipText(t("f.place"), it.place));
      row(t("parcel.carrier"), clipText(t("parcel.carrier"), it.pay?.carrier));
      row(t("parcel.code"), clipText(t("parcel.code"), it.pay?.code));
      row(t("parcel.pin"), clipText(t("parcel.pin"), it.pay?.pin));
    } else row(t("f.place"), it.place);
    if (isRepeat(it.repeat)) row(t("f.repeat"), repLabel(it.repeat, it.date) + (it.until ? " · " + t("f.untilShort").toLowerCase() + " " + prettyDate(it.until) : ""));
    if (isTask(it) && it.kind === "pay" && it.pay){
      row(t("pay.amount"), amountText(it));
      row(t("pay.account"), it.pay.account);
      row(t("pay.vs"), it.pay.vs);
    }
    if (isTask(it) && it.parentId){
      const par = pending.find(e => e.id === it.parentId) || byIdItem(it.parentId);
      if (par) row(t("f.parent"), (par.title || t("newEvent")) + (par.date ? " · " + prettyDate(par.date) : ""));
    }
    return h("div",{class:"rv"},
      h("div",{class:"ttl"}, (it.title||"").trim() || t("untitled")),
      rows.length ? h("div",{class:"rvgrid"}, ...rows) : null);
  }
  let editScroll = 0, editShown = "";
  function viewReview(){
    let editing = null;
    const root = h("div",{}, header(h("div",{style:"display:flex;align-items:center;gap:6px;min-width:0"}, backBtn(), h("span",{class:"muted",style:"font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"}, reviewSrcName())), h("span")),
      h("section",{style:"margin-top:16px"}, h("h1",{class:"h"}, foundCounts(pending)),
        h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:10px 0 0"},t("review.sub")),
        pendingSourceId ? h("button",{class:"btn ghost small",style:"margin-top:12px",onclick:()=>go({name:"source", id:pendingSourceId, from:{name:"review"}})}, svg(ICON.file), t("src.show")) : null));
    const list = h("div",{class:"stack",style:"margin-top:20px"});
    const clashes = reviewClashes();
    // Smazat položku, kterou nechci uložit (u školních systémů jich bývá hodně); jde vrátit
    const del = idx => () => {
      const [it] = pending.splice(idx,1);
      // Úkoly k smazané události už k ní nepatří
      pending.forEach(x => { if (x.parentId === it.id) x.parentId = ""; });
      syncInbox();
      if (!pending.length){ finishReview(); toast(t("deleted")); return; }
      render();
      toast(t("deleted"), {label:t("undo"), fn:()=>{ if (view.name !== "review") return; pending.splice(Math.min(idx, pending.length), 0, it); syncInbox(); render(); }});
    };
    const btn = (cls, icon, label, fn) => h("button",{class:"btn small " + cls,onclick:fn}, icon ? svg(icon) : null, label);
    const who = c => c ? [h("span",{class:"dot",style:"background:"+mc(c.color)}), nm(c)] : null;
    // Víc zpráv najednou (školní systém): u každého záznamu odkaz na jeho zprávu
    const many = new Set(pending.map(i => i._srcId || i._src)).size > 1;
    const srcBtn = it => many && it._srcId ? h("button",{class:"btn ghost small",style:"margin-top:10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap",onclick:()=>go({name:"source", id:it._srcId, from:{name:"review"}})}, svg(ICON.file), srcLabel(it._src).replace(/^[^:：]{1,12}[:：] ?/,"") || t("src.show")) : null;
    pending.forEach((it, idx) => {
      const old = it.action !== "new" ? byIdItem(it.matchId) : null;
      // Zrušení: jen potvrdit, nic se nevyplňuje
      if (it.action === "cancel" && old){
        const occ = isRepeat(old.repeat) && it.occurrence;
        const n = occ ? 0 : linkedTasks(old.id);
        list.append(h("article",{class:"card warncard"},
          h("div",{style:"display:flex;justify-content:space-between;align-items:center"},
            h("span",{class:"pill"}, t("review.cancelPill")),
            h("div",{style:"display:flex;align-items:center;gap:8px;font-size:13px"}, groupLabel(old) || who(child(old.childId)))),
          h("div",{class:"warntext top"}, occ ? t("review.cancelOcc", prettyDate(occ)) : t("review.cancelDel") + (n ? " " + t("review.cancelTasks", n) : "")),
          h("div",{class:"ttl",style:"margin-top:10px"}, old.title),
          h("div",{class:"sub"}, brief({...old, title:"", date: occ || old.date}, prettyDate)),
          it.change ? h("p",{class:"note",style:"margin:10px 0 0"}, it.change) : null,
          srcBtn(it),
          h("div",{class:"checkbtns"},
            btn("primary", null, occ ? t("check.cancelOccYes") : t("check.cancelYes"), saveOne(it)),
            btn("ghost", null, t("check.keep"), del(idx)))));
        return;
      }
      // Už v kalendáři je: neuloží se znovu, jen když rodič chce
      if (it.action === "same" && old){
        list.append(h("article",{class:"card",style:"opacity:.75"},
          h("div",{style:"display:flex;justify-content:space-between;align-items:center"},
            h("span",{class:"pill"}, typeName(old.type)),
            h("div",{style:"display:flex;align-items:center;gap:8px;font-size:13px"}, groupLabel(old) || who(child(old.childId)))),
          h("p",{class:"note",style:"margin:10px 0 0"}, t("review.same")),
          h("div",{class:"ttl",style:"margin-top:10px"}, old.title),
          h("div",{class:"sub"}, brief({...old, title:""}, prettyDate)),
          srcBtn(it),
          h("div",{class:"checkbtns"},
            btn("primary", null, "OK", saveOne(it)),
            btn("ghost", null, t("review.saveAgain"), ()=>{ it.action = "new"; it.matchId = ""; it.dup = !!findDup(it, state.items); render(); }))));
        return;
      }
      const miss = it.uncertain || !hasWho(it) || (!it.date && it.type==="udalost");
      const hits = it.type === "udalost" ? clashesOf({id:it.id, date: spanDays(it.date, it.endDate) ? "" : it.date}, clashes) : [];
      const warn = it.dup || miss || hits.length;
      const c = child(it.childId);
      // Účet, který Aloiz ve zdroji našel (jen ten jde opravit)
      if (it._acc0 === undefined) it._acc0 = it.pay?.account || "";
      // Úprava se otevírá v samostatném okně (jen jedna položka naráz)
      const toggle = () => { const open = !it._edit; pending.forEach(x => x._edit = false); it._edit = open; editScroll = 0; render(); };
      const editBox = () => h("div",{class:"fields"},
          typeRow(it, "y"+it.id, whoSelect("c"+it.id, it, () => { it.dup = it.action==="new" && !!findDup(it, state.items); })),
          field(t("f.what"), h("input",{type:"text",id:"t"+it.id,value:it.title,oninput:e=>it.title=e.target.value}), true),
          ...whenFields(it, "n"+it.id, () => { it.dup = it.action==="new" && !!findDup(it, state.items); }, remindReset(it)),
          ttImpact(it, {id:"n"+it.id, full:true, onEnd:render, onDate:() => { it.dup = it.action==="new" && !!findDup(it, state.items); }}),
          ...(isParcel(it) ? parcelFields(it, "p"+it.id) : [
          placeField(it, "p"+it.id),
          repeatField(it, "r"+it.id),
          // Jako v běžné úpravě: „Opakovat do“ jen u opakované akce
          it.repeat ? field(t("f.until"), h("input",{type:"date",id:"u"+it.id,value:it.until||"",min:it.date||"",onchange:e=>{ it.until=e.target.value; render(); }})) : null]),
          it.date ? remindField(it, "m"+it.id) : null,
          accountField(it, "a"+it.id, !!it._acc0),
          isTask(it) ? parentField(it, "g"+it.id, pending) : null,
          field(t("f.note"), h("textarea",{id:"o"+it.id,style:"min-height:64px",oninput:e=>it.note=e.target.value}, it.note||""), true));
      // Při úpravě typ i člena ukazuje přepínač a výběr ve formuláři, nahoře se neopakují
      if (it._edit) editing = {it, idx, old, editBox, toggle};
      // Klepnutí kamkoli do karty (mimo tlačítka) otevře úpravu
      const card = h("article",{class:"card tapcard"+(warn?" warncard":""),onclick:e=>{ if (!e.target.closest("button,a,input,select,textarea")) toggle(); }},
        h("div",{style:"display:flex;justify-content:space-between;align-items:center"},
          h("span",{class:"pill"}, old ? t("review.changePill") : typeName(it.type)),
          h("div",{style:"display:flex;align-items:center;gap:8px;font-size:13px"}, groupLabel(it) ? groupLabel(it) : who(c))),
        // Zlatý rámeček = něco tu chce tvou pozornost; proč, je napsané hned nahoře
        it.dup ? h("div",{class:"warntext top"}, t("review.dup")) : null,
        miss ? h("div",{class:"warntext top"}, it.uncertain || (!hasWho(it) ? t("review.noWho") : t("review.noDate"))) : null,
        old ? h("div",{style:"margin-top:10px"},
          it.change ? h("div",{class:"ttl"}, it.change) : null,
          h("div",{class:"sub"}, t("review.was", brief(old, prettyDate))),
          h("button",{class:"btn ghost small",style:"margin-top:10px",onclick:()=>{ it.action = "new"; it.matchId = ""; it.dup = !!findDup(it, state.items); render(); }}, t("review.asNew"))) : null,
        summary(it),
        it.note ? h("p",{class:"note",style:"margin:10px 0 0"}, it.note) : null,
        ...clashLines(hits, it.id),
        ttImpact(it, {id:"h"+it.id, onEnd:render}),
        srcBtn(it),
        // Každá položka se schvaluje zvlášť: Uložit, Upravit, Smazat (při úpravě OK)
        h("div",{class:"checkbtns"},
          btn("primary", null, t("save"), saveOne(it)),
          btn("ghost", ICON.pen, t("review.edit"), toggle),
          btn("ghost", ICON.trash, t("check.del"), del(idx))));
      swipeDeleteAction(card, () => askModDelete(it.title, del(idx)));
      list.append(card);
    });
    root.append(list);
    // Okno s úpravou: překresluje se s celou obrazovkou, proto si pamatuje posun a animuje se jen poprvé
    if (editing){
      const {it, idx, old, editBox, toggle} = editing;
      const first = editShown !== it.id; editShown = it.id;
      const box = h("div",{class:"dlg editdlg",role:"dialog","aria-modal":"true","aria-label":t("review.edit"),style:first ? null : "animation:none",onscroll:e=>{ editScroll = e.target.scrollTop; }},
        old ? h("span",{class:"pill"}, t("review.changePill")) : null,
        editBox(),
        h("div",{class:"checkbtns"},
          btn("primary", null, t("review.doneEdit"), toggle),
          btn("ghost", ICON.trash, t("check.del"), () => { it._edit = false; del(idx)(); })));
      const ov = h("div",{class:"dlgwrap","data-live":"1",style:first ? null : "animation:none",onclick:e=>{ if (e.target === ov) toggle(); }}, box);
      root.append(ov);
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => { box.scrollTop = editScroll; });
    } else { editShown = ""; document.body.style.overflow = ""; }
    return root;
  }
  // Zdroj nahoře: u školního systému jen jeho název (bez „4 zprávy a 14 akcí“, počty jsou v nadpisu)
  function reviewSrcName(){
    const label = (srcLabel(pendingSource) || "").replace(/[:：]\s*$/,"");
    const sys = /^(Bakaláři|EduPage|Škola OnLine|Twigsee)[:：]/.exec(pendingSource || "");
    return sys ? sys[1] : label;
  }
  // Uloží jednu položku (nebo potvrdí zrušení / změnu) a odebere ji ze seznamu
  const saveOne = it => async () => {
    if (!hasWho(it) && it.action !== "cancel" && it.action !== "same"){ pending.forEach(x => x._edit = false); it._edit = true; editScroll = 0; render(); toast(t("review.needWho")); return; }
    const now = Date.now();
    const src = it._src ?? pendingSource, sid = it._srcId !== undefined ? it._srcId : pendingSourceId;
    if (it.action === "same"){ const o = byIdItem(it.matchId); if (o && !o.sourceId && sid) o.sourceId = sid; }
    else if (!((it.action === "update" || it.action === "cancel") && applyChange(it, src, sid, now)) && it.action !== "cancel"){
      const item = toItem(it, src, sid, now);
      ownRecord(item.id); state.items.push(item); // schválené rodičem: okno Nové záznamy už ho nehlásí
    }
    pending = pending.filter(x => x !== it);
    pending.forEach(i => { if (i.action === "new") i.dup = !!findDup(i, state.items); });
    syncInbox();
    await save();
    if (!pending.length){ finishReview(); toast(t("review.allDone")); return; }
    toast(it.action === "same" ? t("allKnown") : t("saved"));
    render();
  };
  // Vše vyřízeno: zpět na Dnes. Zprávy ze školních systémů zůstávají v Archivu.
  async function finishReview(){
    const sids = [...new Set([pendingSourceId, ...pending.map(i => i._srcId)].filter(Boolean))];
    await dropPendingInbox();
    pending = []; pendingSourceId = null;
    sids.forEach(sid => dropSourceIfUnused(sid, isSchoolSrc(pendingSource)));
    go({name:"today"});
  }
  // „Našel jsem 3 události a 10 úkolů.“
  function foundCounts(list){
    const typ = i => (i.action === "cancel" || i.action === "same") && byIdItem(i.matchId) ? byIdItem(i.matchId).type : i.type;
    const ev = list.filter(i => typ(i) === "udalost").length;
    return t("review.counts", ev, list.length - ev);
  }

  function viewChild(id){
    const c = child(id); if (!c) return viewToday();
    const td = todayIso(); const d = new Date(td+"T12:00:00"); const mon = addDays(td, -((d.getDay()+6)%7));
    const mine = expand(addDays(td,-60), addDays(td,60)).filter(i => forMember(i, id));
    // Klepnutí na týden otevře měsíční kalendář tohoto člena
    const week = h("button",{type:"button",class:"card week weekbtn","aria-label":t("child.week") + " · " + t("cal.title"),onclick:()=>{ filter = id; go({name:"calendar"}); }});
    for (let k=0;k<7;k++){ const ds = addDays(mon,k); const dd = new Date(ds+"T12:00:00"); const cnt = mine.filter(i=>i.date===ds && !doneTask(i)).length;
      const dots = h("div",{class:"dots"}); for (let j=0;j<Math.min(cnt,3);j++) dots.append(h("i",{style:"background:"+mc(c.color)}));
      const sk = sickOn(ds, id);
      week.append(h("div",{class: sk.length ? "sick" : null, style: sk.length ? "--sick:"+mc(c.color) : null}, h("div",{class:"d"},weekdayShort(dd)), h("div",{class:"n"+(ds===td?" today":"")}, dd.getDate()), dots)); }
    const events = oncePerSpan(mine.filter(i => i.type==="udalost" && i.date && i.date >= td && i.date <= addDays(td,21)).sort(byDate));
    const tasks = mine.filter(i => isTask(i) && !i.done && i.date).sort(byDate);
    // Bez termínu nahoře jako sbalitelná karta (místo úplně dole)
    const nodate = state.items.filter(i => forMember(i, id) && !i.date && !doneTask(i) && !isGift(i));
    const root = h("div",{}, header(backBtn(), h("span",{class:"muted",style:"font-size:14px"}, [c.cls, c.school].filter(Boolean).join(" · "))),
      h("section",{style:"margin-top:12px;display:flex;align-items:center;gap:14px"}, h("span",{class:"dot",style:"width:14px;height:14px;border-radius:7px;background:"+mc(c.color)}), h("h1",{class:"h",style:"font-size:48px;line-height:1"}, nm(c))),
      week, ttChildRow(c, view), nodateSec(nodate, {showChild:false}));
    const ev = h("section",{class:"sec daylist"}, h("div",{class:"eyebrow"},t("child.next3")));
    if (!events.length) ev.append(h("p",{class:"empty",style:"padding:12px 0"},t("child.noEvents")));
    // Nejdřív den a datum jako nadpis, pod ním položky toho dne
    const used = new Set();
    fillSick(groupByDate(events), id, td, addDays(td,21)).forEach(([dt, list]) => { ev.append(dayHead(dt, id));
      renderList(ev, list, {showChild:false, member:id}, tasks.filter(x => !used.has(x))).forEach(x => used.add(x)); });
    // Po termínu nahoře jako na Dnes a v Úkolech
    const late = tasks.filter(i => i.date < td && !i._occ && !used.has(i)), rest = tasks.filter(i => !used.has(i) && !late.includes(i));
    const tk = h("section",{class:"sec daylist"}, h("div",{class:"eyebrow"}, used.size ? t("child.moreTasks") : t("child.tasks")));
    if (!rest.length) tk.append(h("p",{class:"empty",style:"padding:12px 0"}, used.size ? t("child.restAbove") : emptyText(id)));
    groupByDate(rest).forEach(([dt, list]) => { tk.append(dayHead(dt, id)); list.forEach(i => tk.append(itemRow(i,{showChild:false, member:id}))); });
    const dl = doneLink(id);
    if (late.length) root.append(...overdueSec(late, {showChild:false, member:id}));
    root.append(ev, tk, ...(dl ? [h("div",{class:"sec"}, dl)] : []),
      h("div",{class:"sec",style:"display:flex;gap:8px;flex-wrap:wrap"},
        canSick(c) ? h("button",{class:"btn ghost small",onclick:()=>openSick(id)},t("sick.btn")) : null,
        h("button",{class:"btn ghost small",onclick:()=>copyList(c)},t("child.copy"))));
    return root;
  }

  // ---------- Nemocné dítě ----------
  // Okno: kdo, od kdy do kdy, upozornění na obědy a omluvenka. Uloží se jako celodenní záznam „Nemoc“ (událost, kind "sick"),
  // ty dny jsou pak podbarvené v kalendáři a v přehledech. Zruší se smazáním záznamu.
  const canSick = c => !!c && !ro() && !isSelf(c) && !partnerOf(c);
  const isSick = it => it?.kind === "sick" && it.type === "udalost";
  const fmtD = d => fullDate(new Date(d+"T12:00:00"));
  // Nemocní členové v daný den (podle filtru), pro podbarvení
  function sickOn(day, who){
    return state.items.filter(i => isSick(i) && i.date && i.date <= day && (i.endDate || i.date) >= day &&
      (!who || who === "all" || (Array.isArray(who) ? who.includes(i.childId) : i.childId === who)));
  }
  const sickColor = list => mc(child(list[0]?.childId)?.color) || "#C98FA8";
  // Podbarvení dne nemoci: barva dítěte, u více nemocných dětí přechod mezi jejich barvami
  function sickStyle(list){
    const cols = [...new Set(list.map(i => mc(child(i.childId)?.color) || "#C98FA8"))];
    const mix = c => "color-mix(in srgb, " + c + " 40%, transparent)";
    return "--sick:" + cols[0] + ";--sickbg:" + (cols.length > 1 ? "linear-gradient(90deg, " + cols.map(mix).join(", ") + ")" : mix(cols[0]));
  }
  // Do seznamu po dnech doplní i dny nemoci, kdy jinak nic není, ať je vidět celá nemoc
  function fillSick(groups, who, from, to){
    const have = new Set(groups.map(g => g[0])); const out = [...groups];
    for (const it of state.items) if (isSick(it) && it.date && (!who || who === "all" || (Array.isArray(who) ? who.includes(it.childId) : it.childId === who)))
      for (let d = it.date > from ? it.date : from; d <= (it.endDate || it.date) && d <= to; d = addDays(d,1))
        if (!have.has(d)){ have.add(d); out.push([d, []]); }
    return out.sort((a,b) => a[0].localeCompare(b[0]));
  }
  // Nadpis dne v přehledech; den nemoci je podbarvený
  function dayHead(dt, who){
    const sk = sickOn(dt, who);
    // U nemoci ikonka oběda: objednaný (nezrušený), nebo přeškrtnutý (zrušený) (uživatel 4. 12.)
    const ics = sk.map(i => lunchIcon(i.childId, dt)).filter(Boolean);
    return h("div",{class:"dayhead"+(sk.length?" sickday":""),style: sk.length ? sickStyle(sk) : null}, prettyDate(dt), ics.length ? h("span",{class:"lunchics"}, ...ics) : null);
  }
  function openSick(pre, after){
    const kids = state.children.filter(canSick); if (!kids.length) return;
    let c = child(pre && canSick(child(pre)) ? pre : canSick(child(filter)) ? filter : kids[0].id);
    const td = todayIso();
    let from = td, to = td, edited = false;
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
    const esc = e => { if (e.key === "Escape") close(); };
    const letter = () => t("sick.letter", c.name, t("sick.upto", fmtD(to)), myName() === t("me") ? "" : myName()).trim();
    const ta = h("textarea",{id:"sick-letter",style:"min-height:150px;margin-top:6px",oninput:()=>{ edited = true; }}, letter());
    const refresh = () => { if (!edited) ta.value = letter(); };
    const chips = h("div",{class:"chips",style:"margin-top:12px"});
    const drawChips = () => chips.replaceChildren(...kids.map(k => h("button",{type:"button",class:"chip","aria-pressed":String(k===c),onclick:()=>{ c = k; drawChips(); drawLunch(); refresh(); }},
      h("span",{class:"dot",style:"background:"+mc(k.color)}), nm(k))));
    drawChips();
    const toIn = h("input",{type:"date",required:true,id:"sick-to",value:to,min:from,onchange:e=>{ to = e.target.value && e.target.value >= from ? e.target.value : from; e.target.value = to; refresh(); }});
    const fromIn = h("input",{type:"date",required:true,id:"sick-from",value:from,onchange:e=>{ from = e.target.value || td; e.target.value = from; toIn.min = from; if (to < from){ to = from; toIn.value = to; } refresh(); }});
    // Propojená jídelna: rovnou nabídnout zrušení obědů na dny nemoci (zaškrtnuté), jinak jen připomínka
    let cancelLunch = true;
    const lunchBox = h("div",{});
    const drawLunch = () => lunchBox.replaceChildren(lunchOf(c.id)
      ? h("label",{class:"sickcheck"}, h("input",{type:"checkbox",id:"sick-lunch",checked:cancelLunch,onchange:e=>{ cancelLunch = e.target.checked; }}),
          h("span",{}, h("b",{}, t("sick.lunchCancel")), h("small",{}, sysT("sick.lunchCancelNote", lunchOf(c.id)?.system))))
      : h("p",{class:"sickwarn"}, t("sick.lunchWarn")));
    drawLunch();
    const confirm = async () => {
      state.items.push({id:uid(), childId:c.id, type:"udalost", kind:"sick", title:t("sick.event"), date:from, endDate: to > from ? to : "", endTime:"", time:"", place:"", note:"",
        repeat:"", until:"", skip:[], done:false, parentId:"", sourceId:"", createdAt:Date.now(), source:t("src.manual"), doneDates:[]});
      save(); close(); if (after) after(); else render();
      const l = cancelLunch ? lunchOf(c.id) : null;
      if (!l){ toast(t("sick.saved")); return; }
      const all = []; for (let x = from; x <= to; x = addDays(x,1)) all.push(x);
      // Dny, kdy by zrušený oběd už nešel objednat zpět: zeptat se, jestli i ty
      const risky = all.filter(x => noBack((l.days || []).find(d => d.date === x)));
      const days = !risky.length ? all : await new Promise(res => askNoBack(t("sick.noBackText", lunchDays(risky)), t("sick.noBackAll"), t("sick.noBackSkip"),
        () => res(all), () => res(all.filter(x => !risky.includes(x)))));
      if (!days.length){ toast(t("sick.saved")); return; }
      toast(t("sick.lunchWorking"));
      const r = await lunchChange(l, days, [], true);
      if (!r.ok) toast(t("sick.lunchFail"));
      else if (r.late?.length) toast(t("sick.lunchLate", lunchDays(r.late)));
      else toast(r.changed ? t("sick.lunchDone") : t("sick.lunchNone"));
      render();
    };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg sickdlg",role:"dialog","aria-modal":"true","aria-labelledby":"sick-h"},
        h("div",{class:"dlgq",id:"sick-h"}, t("sick.title")),
        chips,
        h("div",{class:"fields",style:"margin-top:14px"}, field(t("sick.from"), fromIn), field(t("sick.until"), toIn)),
        lunchBox,
        h("label",{class:"f",for:"sick-letter",style:"display:block;margin-top:14px"}, t("sick.letterHead")), ta,
        h("button",{type:"button",class:"btn ghost small",style:"margin-top:8px",onclick:()=>copyText(ta.value, t("sick.copied"))}, t("sick.copy")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:confirm}, t("sick.confirm")),
          h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    document.body.append(ov);
  }

  // ---------- Obědy (Strava.cz, iCanteen) ----------
  // Propojení s jídelnou drží jen server (/api/lunch). Aplikace si poslední stav pamatuje v localStorage,
  // ať u nemoci hned ukáže ikonku oběd / zrušený oběd i bez čekání na Strava.cz.
  const LUNCH_KEY = "aloiz-lunch", LUNCH_TTL = 20 * 60 * 1000;
  let lunch = null, lunchLoading = false, lunchBusy = "";
  const lf = {open:false, id:"", sys:"strava", canteen:"", user:"", pass:"", kid:"", busy:false, err:null};
  try{ lunch = JSON.parse(localStorage.getItem(LUNCH_KEY) || "null"); }catch{}
  const lunchData = () => lunch && lunch.uid === session?.user?.id ? lunch : null;
  function keepLunch(){ try{ if (lunch) localStorage.setItem(LUNCH_KEY, JSON.stringify(lunch)); }catch{} }
  async function lunchApi(path, opts = {}){
    try{
      const r = await apiFetch("/api/lunch" + path, {...opts, headers:{...(opts.body ? {"Content-Type":"application/json"} : {})}});
      const j = await r.json().catch(() => ({}));
      return {ok:r.ok, ...j};
    }catch{ return {ok:false, error:"st_offline"}; }
  }
  async function loadLunch(){
    if (lunchLoading || !session || offline) return; lunchLoading = true;
    const r = await lunchApi("");
    lunchLoading = false;
    const old = lunchData();
    if (r.ok && "configured" in r){
      // Když Strava.cz zrovna neodpoví, necháme u účtu poslední známý jídelníček (kvůli ikonkám u nemoci)
      const links = (r.links || []).map(l => l.error && !l.days ? {...l, days: old?.links?.find(x => x.id === l.id)?.days} : l);
      lunch = {uid: session.user.id, at: Date.now(), configured: r.configured, ro: !!r.ro, links}; keepLunch();
    }
    else if (old) old.at = Date.now();
    else lunch = {uid: session.user.id, at: Date.now(), failed: true, links: []};
    render();
  }
  // Na pozadí jednou za čas (a vždy při otevření obrazovky Obědy)
  function ensureLunch(force){
    if (ro() || !session) return;
    const d = lunchData();
    if (force || !d || Date.now() - (d.at || 0) > LUNCH_TTL) setTimeout(loadLunch, 0);
  }
  const lunchLinks = () => (lunchData()?.links || []);
  const lunchOf = childId => lunchLinks().find(l => l.childId === childId && l.days);
  // Stav oběda člena v daný den: null = nevíme / nevaří se, jinak {ordered}
  function lunchOn(childId, day){
    const l = lunchOf(childId); if (!l) return null;
    const d = (l.days || []).find(x => x.date === day);
    if (!d || d.off || !d.meals.some(m => m.kind !== "soup")) return null;
    return {ordered: d.meals.some(m => m.ordered && m.kind !== "soup") || d.meals.some(m => m.ordered)};
  }
  function lunchIcon(childId, day){
    const s = lunchOn(childId, day); if (!s) return null;
    const lab = t(s.ordered ? "lunch.has" : "lunch.cancelled");
    return h("span",{class:"lunchic" + (s.ordered ? "" : " off"),title:lab,role:"img","aria-label":lab}, svg(s.ordered ? ICON.meal : ICON.mealOff));
  }
  // Oběd, který jde zrušit, ale už ne objednat zpět (po uzávěrce objednávek). Některé jídelny ho pak dají do burzy
  // a peníze vrátí až po prodeji, nebo vůbec (tester 4. 12.), proto se před zrušením ptáme.
  const noBack = day => !!day && day.meals.some(m => m.ordered && m.canCancel && m.kind !== "soup" && !m.canOrder);
  function askNoBack(text, yes, no, onYes, onNo){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape"){ close(); onNo && onNo(); } };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov){ close(); onNo && onNo(); } }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"nb-h"},
        h("div",{class:"dlgico"}, svg(ICON.mealOff)),
        h("div",{class:"dlgq",id:"nb-h"}, t("lunch.noBackQ")),
        h("p",{class:"note",style:"margin:8px 0 0;text-align:center;font-size:14px"}, text),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); onYes(); }}, yes),
          h("button",{class:"btn ghost",onclick:()=>{ close(); onNo && onNo(); }}, no))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.ghost").focus();
  }
  // Texty o jídelně píší „Strava.cz“; u iCanteen se jméno systému jen vymění
  const SYS_NAME = {strava:"Strava.cz", icanteen:"iCanteen", webkredit:"MobilKredit"};
  const sysT = (key, sys, ...a) => { const v = t(key, ...a);
    return typeof v !== "string" || !SYS_NAME[sys] || sys === "strava" ? v : v.replace(/Strava\.cz|iCanteen/g, SYS_NAME[sys]); };
  function lunchErr(code, sys){
    const ic = sys === "icanteen" || sys === "webkredit";
    return sysT({bad_login: ic ? "lunch.errLoginUrl" : "lunch.errLogin", relogin:"lunch.relogin", st_blocked:"lunch.errBlocked", st_balance:"lunch.errBalance", exists:"lunch.errExists",
      bad_input: ic ? "lunch.fillUrl" : "lunch.fill", bad_url:"lunch.errUrl", not_allowed:"sch.errAllowed"}[code] || "lunch.err", sys);
  }
  const lunchDays = list => list.map(d => fmtD(d).replace(/ /g, " ")).join(", ");
  // Změna objednávek jednoho účtu; vrací odpověď serveru a obnoví uložený stav
  async function lunchChange(l, cancel, order, quiet){
    const r = await lunchApi("", {method:"POST", body:JSON.stringify({action:"change", id:l.id, cancel, order})});
    if (r.ok){
      Object.assign(l, {days: r.days || l.days, account: r.account || l.account}); delete l.error;
      if (lunchData()) lunchData().at = Date.now();
      keepLunch();
      if (!quiet){
        if (r.late?.length) toast(t("lunch.lateDays", lunchDays(r.late)));
        else if (r.failed?.length) toast(sysT("lunch.failed", l.system));
        else if (r.changed) toast(t(order.length ? "lunch.orderedOk" : "lunch.cancelledOk"));
      }
    } else {
      if (r.error === "relogin") l.error = "relogin";
      if (!quiet) toast(lunchErr(r.error, l.system));
    }
    return r;
  }

  function viewLunch(v){
    ensureLunch(!lunchData() || Date.now() - (lunchData().at || 0) > 60 * 1000);
    const d = lunchData();
    const has = !!d && !d.ro && !d.failed && d.configured && d.links.length > 0;
    if (!has) v.mode = "";
    if (v.mode === "canteens") return lunchCanteens(v);
    // Pod nadpisem správa jídelen: připojené účty a přidat další (má vlastní obrazovku)
    const root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")),
      titleRow(titleMenu(t("lunch.title"), [], has ? [
        {icon:svg(ICON.meal), label:t("lunch.canteens"), fn:()=>lunchOpen(v)},
        {icon:svg(ICON.plus), label:t("lunch.addMore"), fn:()=>lunchOpen(v, lunchNew())}] : []), state.children.length > 1));
    if (!d){ root.append(h("div",{class:"status",role:"status",style:"margin-top:18px"}, h("span",{class:"spin"}), t("loading"))); return root; }
    if (d.ro){ root.append(h("p",{class:"empty"}, t("lunch.ro"))); return root; }
    if (d.failed){ root.append(h("p",{class:"note"}, t("lunch.err")), h("button",{class:"btn ghost small",onclick:()=>{ lunch = null; loadLunch(); }}, t("lunch.retry"))); return root; }
    if (!d.configured){ root.append(h("p",{class:"note"}, t("lunch.err"))); return root; }
    const selected = activeMemberFilter();
    const links = d.links.filter(l => !l.childId || (Array.isArray(selected) ? selected.includes(l.childId) : selected === "all" || l.childId === selected));
    if (!d.links.length){
      root.append(h("p",{class:"muted",style:"margin:6px 0 0;font-size:15px;line-height:1.45"}, t("lunch.intro")), faqLink("obedy"), lunchForm());
      return root;
    }
    if (lunchLoading) root.append(h("div",{class:"status",role:"status",style:"margin-top:8px"}, h("span",{class:"spin"}), t("loading")));
    const who = l => child(l.childId);
    const multi = links.length > 1;
    // Konto a případné chyby účtů nahoře
    const heads = h("div",{class:"lunchheads"});
    for (const l of links){
      const c = who(l);
      const name = c ? nm(c) : l.name;
      if (l.error){
        heads.append(h("div",{class:"card warncard",style:"margin-top:12px"}, h("b",{}, name), h("p",{class:"note",style:"margin:4px 0 0"}, lunchErr(l.error, l.system)),
          l.error === "relogin" ? h("button",{class:"btn primary small",style:"margin-top:10px",onclick:()=>lunchOpen(v, lunchAgain(l))}, t("lunch.reloginBtn"))
            : h("button",{class:"btn ghost small",style:"margin-top:10px",onclick:()=>{ lunch.at = 0; loadLunch(); }}, t("lunch.retry"))));
      } else if (l.account && l.account.balance != null){
        heads.append(h("p",{class:"lunchbal"}, c ? h("span",{class:"dot",style:"background:"+mc(c.color)}) : null, multi ? name + " · " : "",
          t("lunch.balance", l.account.balance.toLocaleString(locale(), {maximumFractionDigits:2}) + " " + (l.account.currency || "Kč"))));
      }
    }
    // Konto v jemném rámečku, oddělené od jídel pod ním
    if (heads.childElementCount) root.append(h("div",{class:"lunchtopbox"}, heads));
    if (!links.length) root.append(h("p",{class:"empty"}, t("lunch.noMember")));
    // Dny ze všech jídelen, od dneška
    const td = todayIso();
    const dates = [...new Set(links.flatMap(l => (l.days || []).map(x => x.date)))].filter(x => x >= td).sort();
    const sec = h("section",{class:"sec daylist"});
    if (links.length && !dates.length && !links.every(l => l.error)) sec.append(h("p",{class:"empty"}, t("lunch.empty")));
    for (const ds of dates){
      sec.append(dayHead(ds, selected));
      for (const l of links){
        const day = (l.days || []).find(x => x.date === ds); if (!day) continue;
        sec.append(lunchBlock(l, day, multi));
      }
    }
    root.append(sec);
    return root;
  }
  // Jeden den jednoho strávníka: kdo, stav, Zrušit / Objednat, pod tím jídelníček (varianta = klepnutím objednat nebo vyměnit)
  function lunchBlock(l, day, multi){
    const c = child(l.childId);
    const mains = day.meals.filter(m => m.kind !== "soup"), soups = day.meals.filter(m => m.kind === "soup");
    const ordered = mains.find(m => m.ordered);
    const busy = lunchBusy === l.id + day.date;
    const act = async (cancel, order) => { if (lunchBusy) return; lunchBusy = l.id + day.date; render(); await lunchChange(l, cancel, order); lunchBusy = ""; render(); };
    let btn = null;
    if (ordered && day.meals.some(m => m.ordered && m.canCancel)) btn = h("button",{class:"btn ghost small",disabled:!!lunchBusy,onclick:()=>{
      if (noBack(day)) askNoBack(t("lunch.noBackText"), t("lunch.cancelAnyway"), t("lunch.keep"), () => act([day.date], []));
      else act([day.date], []); }}, busy ? t("working") + "…" : t("lunch.cancel"));
    // Víc variant: objednává se klepnutím na konkrétní jídlo v jídelníčku níž, horní tlačítko by se zdvojovalo
    else if (!ordered && mains.length === 1 && mains[0].canOrder) btn = h("button",{class:"btn primary small",disabled:!!lunchBusy,onclick:()=>act([], [mains[0].key])}, busy ? t("working") + "…" : t("lunch.order"));
    const status = day.off ? t("lunch.off") : !mains.length ? t("lunch.noMenu") : ordered ? (mains.length > 1 ? ordered.label : t("lunch.has")) : t("lunch.none");
    const late = !day.off && mains.length && !btn && !mains.some(m => m.canOrder);
    const box = h("div",{class:"lunchday" + (ordered ? "" : " none")},
      h("div",{class:"lunchtop"},
        h("div",{class:"lunchwho"}, multi || c ? h("span",{class:"dot",style:"background:"+(mc(c?.color) || "var(--muted)")}) : null, multi || c ? h("b",{}, c ? nm(c) : l.name) : null,
          h("span",{class:"lunchst"}, ordered ? svg(ICON.meal) : day.off ? null : svg(ICON.mealOff), status, late ? h("small",{}, " · " + t("lunch.late")) : null)),
        btn));
    if (!day.off){
      const list = h("div",{class:"lunchmenu"});
      for (const m of mains){
        // Jiná varianta téhož dne jde klepnutím objednat (a stávající se vymění)
        const can = !m.ordered && m.canOrder && (!ordered || ordered.canCancel);
        const line = h(can ? "button" : "div",{class:"lunchmeal" + (m.ordered ? " on" : ""),...(can ? {type:"button",disabled:!!lunchBusy,"aria-label":t("lunch.order") + ": " + m.name,onclick:()=>act([], [m.key])} : {})},
          h("span",{class:"lm-tick"}, m.ordered ? svg(ICON.tick) : null),
          h("span",{class:"lm-txt"}, mains.length > 1 ? h("small",{}, m.label + " · ") : null, m.name),
          can ? h("span",{class:"lm-go"}, ordered ? t("lunch.swap") : t("lunch.order")) : null);
        list.append(line);
      }
      if (soups.length) list.append(h("div",{class:"lunchsoup"}, t("lunch.soup") + ": " + soups.map(s => s.name).join(", ")));
      box.append(list);
    }
    return box;
  }
  // Obrazovka Jídelny (nabídka pod nadpisem Obědy); form = rovnou otevřít přihlášení (nová jídelna, přihlásit znovu)
  const lunchNew = () => { const selected = activeMemberFilter(); return {id:"", sys:"strava", canteen:"", user:"", kid: typeof selected === "string" && selected !== "all" ? selected : ""}; };
  const lunchAgain = l => ({id:l.id, sys:l.system || "strava", canteen:l.canteen, user:l.username, kid:l.childId || ""});
  function lunchOpen(v, form){ Object.assign(lf, {open:!!form, pass:"", err:null}, form || {}); v.mode = "canteens"; render(); window.scrollTo(0,0); }
  function lunchCanteens(v){
    return h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>lunchBack(v)}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("lunch.canteens")), lf.open ? lunchForm() : lunchManage(v));
  }
  function lunchBack(v){ Object.assign(lf, {open:false, pass:"", err:null}); v.mode = ""; render(); window.scrollTo(0,0); }
  // Připojené jídelny: komu patří, přihlásit znovu, odpojit, přidat další
  function lunchManage(v){
    const links = lunchLinks();
    const body = h("div",{});
    for (const l of links){
      const card = h("div",{style:"padding:14px 0;border-bottom:1px solid var(--line)"});
      card.append(h("b",{}, (SYS_NAME[l.system] || "Strava.cz") + " · " + (l.canteenName || l.canteen)), h("p",{class:"note",style:"margin:4px 0 0"}, [l.name, l.username].filter(Boolean).join(" · ")));
      card.append(field(t("lunch.who"), h("select",{id:"lunch-who-" + l.id,onchange:async e=>{
        const r = await lunchApi("", {method:"PATCH", body:JSON.stringify({id:l.id, childId:e.target.value || null})});
        if (!r.ok){ toast(t("err.saveShort")); return; }
        l.childId = e.target.value || null; keepLunch(); toast(t("saved")); render(); }},
        h("option",{value:""}, t("lunch.whoNone")), meFirst().filter(c => !isSelf(c)).map(c => h("option",{value:c.id,selected:c.id===l.childId}, nm(c))))));
      card.append(h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
        l.error === "relogin" ? h("button",{class:"btn primary small",onclick:()=>lunchOpen(v, lunchAgain(l))}, t("lunch.reloginBtn")) : null,
        h("button",{class:"btn ghost small",onclick:async()=>{
          const r = await lunchApi("?id=" + encodeURIComponent(l.id), {method:"DELETE"});
          if (!r.ok){ toast(t("err.saveShort")); return; }
          lunch.links = lunch.links.filter(x => x.id !== l.id); keepLunch(); toast(t("lunch.unlinked")); render(); }}, t("lunch.unlink")),
        h("button",{class:"btn ghost small",onclick:async()=>{
          toast(t("loading"));
          const r = await lunchApi("?raw=" + encodeURIComponent(l.id));
          if (!r.ok){ toast(lunchErr(r.error, l.system)); return; }
          // Jeden řádek na jídlo, ať se to dá poslat jako text
          const text = (SYS_NAME[l.system] || "Strava.cz") + " " + l.canteen + (r.version ? " · verze " + r.version : "") + " · konto " + r.balance + "\n" + (r.rows || []).map(x => JSON.stringify(x)).join("\n");
          prevView = view; go({name:"copy", text}); }}, t("sch.errDetail"))));
      body.append(card);
    }
    body.append(h("button",{class:"btn ghost small",style:"margin-top:14px",onclick:()=>lunchOpen(v, lunchNew())}, svg(ICON.plus), t("lunch.addMore")));
    return h("div",{class:"lunchtopbox"}, body);
  }
  function lunchForm(){
    const form = h("div",{class:"card",style:"margin-top:14px"});
    const ic = lf.sys === "icanteen" || lf.sys === "webkredit";
    form.append(h("b",{}, sysT(lf.id ? "lunch.reloginT" : "lunch.introT", lf.sys)),
      lf.id ? "" : h("p",{class:"note",style:"margin:6px 0 0"}, t("lunch.only")),
      // Systém jídelny: Strava.cz (číslo jídelny) nebo iCanteen (adresa jídelny)
      lf.id ? "" : h("div",{class:"seg small",role:"group","aria-label":t("lunch.sys"),style:"margin-top:12px"},
        ["strava","icanteen","webkredit"].map(v => h("button",{type:"button","aria-pressed":String(lf.sys === v),onclick:()=>{ if (lf.sys !== v){ Object.assign(lf, {sys:v, canteen:"", err:null}); render(); } }}, SYS_NAME[v]))),
      fl(t(ic ? "lunch.url" : "lunch.canteen"), ic ? h("input",{type:"url",id:"lunch-canteen",inputmode:"url",autocomplete:"off",autocapitalize:"off",spellcheck:"false",value:lf.canteen,disabled:!!lf.id,oninput:e=>{ lf.canteen = e.target.value.trim(); }})
        : h("input",{type:"text",id:"lunch-canteen",inputmode:"numeric",autocomplete:"off",value:lf.canteen,disabled:!!lf.id,oninput:e=>{ lf.canteen = e.target.value.replace(/\D/g, ""); }})),
      fl(t("lunch.user"), h("input",{type:"text",id:"lunch-user",autocomplete:"off",autocapitalize:"off",spellcheck:"false",value:lf.user,disabled:!!lf.id,oninput:e=>{ lf.user = e.target.value; }})),
      fl(t("lunch.pass"), h("input",{type:"password",id:"lunch-pass",style:"width:100%",autocomplete:"off",value:lf.pass,oninput:e=>{ lf.pass = e.target.value; }})),
      lf.id ? "" : field(t("lunch.who"), h("select",{id:"lunch-kid",onchange:e=>{ lf.kid = e.target.value; }},
        h("option",{value:""}, t("lunch.whoNone")), meFirst().filter(c => !isSelf(c)).map(c => h("option",{value:c.id,selected:c.id===lf.kid}, nm(c))))),
      h("p",{class:"note"}, sysT("lunch.safe", lf.sys)),
      lf.err ? h("p",{class:"note",role:"alert",style:"color:var(--accent)"}, lunchErr(lf.err.error, lf.sys), lf.err.detail ? h("span",{style:"display:block;font-size:12px;word-break:break-all;margin-top:4px"}, t("sch.errDetail") + ": " + lf.err.detail) : null) : "",
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
        h("button",{class:"btn primary small",disabled:lf.busy,onclick:async()=>{
          if (!lf.canteen || !lf.user.trim() || !lf.pass){ toast(t(ic ? "lunch.fillUrl" : "lunch.fill")); return; }
          lf.busy = true; render();
          const r = await lunchApi("", {method:"POST", body:JSON.stringify({action:"link", id: lf.id || undefined, system:lf.sys, canteen:lf.canteen, username:lf.user.trim(), password:lf.pass, childId:lf.kid || null})});
          lf.busy = false; lf.pass = "";
          if (!r.ok){ lf.err = r; toast(lunchErr(r.error, lf.sys)); render(); return; }
          Object.assign(lf, {open:false, id:"", sys:"strava", canteen:"", user:"", kid:"", err:null});
          toast(t("lunch.linked")); lunch = {...(lunchData() || {}), at:0}; await loadLunch(); }}, lf.busy ? t("working") + "…" : t("lunch.link")),
        lunchLinks().length ? h("button",{class:"btn ghost small",onclick:()=>{ Object.assign(lf, {open:false, pass:"", err:null}); render(); }}, t("cancel")) : null));
    return form;
  }

  // Sbalitelná sekce Nastavení; co je otevřené, si pamatujeme i přes překreslení
  const openSecs = new Set();
  function fold(key, title, summary, ...body){
    const d = h("details",{class:"fold",open:openSecs.has(key)},
      h("summary",{}, h("span",{}, h("b",{}, title), summary ? h("small",{}, summary) : null), svg(ICON.next)), h("div",{class:"foldbody"}, ...body));
    d.addEventListener("toggle", () => {
      if (!d.open){ openSecs.delete(key); return; }
      openSecs.add(key);
      // Otevřený může být jen jeden oddíl (vnořené oddíly uvnitř/okolo zůstanou)
      document.querySelectorAll("details.fold[open]").forEach(x => { if (x !== d && !x.contains(d) && !d.contains(x)) x.open = false; });
    });
    return d;
  }
  // Otevřít v Nastavení jen tento oddíl (ostatní sbalené)
  function openOnly(key){ openSecs.clear(); openSecs.add(key); }
  // Popisek pole s ikonkou „i“; klepnutí otevře vysvětlivku, další klepnutí kamkoli ji zavře.
  function closeTips(){ document.querySelectorAll(".tip.open").forEach(x=>x.classList.remove("open")); }
  document.addEventListener("click", closeTips);
  function infoButton(tipText, alignRight){
    const text = tipText || t("fam.info");
    const tip = h("div",{class:"tip"+(alignRight?" right":""),role:"tooltip"}, text);
    const btn = h("button",{type:"button",class:"info","aria-label":text,onclick:e=>{ e.preventDefault(); e.stopPropagation();
      const was = tip.classList.contains("open"); closeTips(); if(!was) tip.classList.add("open"); }}, svg(ICON.info));
    return [btn, tip];
  }
  function infoLabel(forId, text, alignRight, tipText){
    const [btn, tip] = infoButton(tipText, alignRight);
    return [h("label",{class:"f withinfo",for:forId}, h("span",{},text), btn), tip];
  }
  // Pole s popiskem v poli a ikonkou (i); vedle může být koš (del)
  function infoFl(inp, [lab, tip], del){
    const f = fl(null, inp, lab);
    return h("div",{class:"tipwrap"}, del ? h("div",{class:"withdel"}, f, del) : f, tip);
  }
  const normName = s => String(s||"").trim().toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function duplicates(){
    const out = [], seen = new Map();
    for (const c of state.children){
      if (isSelf(c) || partnerOf(c)) continue;
      const k = normName(c.name); if (!k) continue;
      if (!seen.has(k)){ seen.set(k, c); continue; }
      // Zůstat má společné dítě od druhého rodiče, zmizí vlastní dvojník
      const a = seen.get(k), [keep, drop] = coOf(c).length ? [c, a] : [a, c];
      if (!coOf(drop).length) out.push([keep, drop]);
    }
    return out;
  }
  // Spojí dva členy do jednoho: položky z „drop“ přejdou na „keep“
  async function mergeMembers(keep, drop){
    await saving;
    // Doklady převést předem, jinak by zmizely s dvojníkem (bez tabulky family_docs se nic nestane)
    if (!ro()){ const d = await supabase.from("family_docs").update({child_id: keep.id}).eq("child_id", drop.id); docs = null;
      if (d.error && !["42P01","PGRST205"].includes(d.error.code)){ toast(t("err.saveSql")); return; } }
    // Kapesné taky; když ho mají oba, zůstane nastavení toho, kdo zůstává, a pohyby se sečtou
    if (!ro()){ pm = null;
      for (const tb of ["pocket_accounts","pocket_goals","pocket_moves"]){ const d = await supabase.from(tb).update({child_id: keep.id}).eq("child_id", drop.id);
        if (d.error && !["42P01","PGRST205"].includes(d.error.code) && !(tb === "pocket_accounts" && d.error.code === "23505")){ toast(t("err.saveShort")); return; } } }
    if (ttOn() && !(await ttApi({action:"move", childId:drop.id, to:keep.id})).ok){ toast(t("err.saveShort")); return; }
    tts = null;
    const r = await supabase.rpc("merge_members", {keep: keep.id, drop_id: drop.id});
    if (r.error){ toast(t("err.saveSql")); return; }
    await load();
    // Narozeniny dvojníka připojit k tomu, kdo zůstává; stejné podruhé nenechávat
    const mine = state.items.find(i => isAnn(i) && i.pay?.member === keep.id);
    for (const b of state.items.filter(i => isAnn(i) && i.pay?.member === drop.id)){ if (mine) annDrop(b); else b.pay = {...b.pay, member:keep.id}; save(); }
    toast(t("fam.merged", nm(keep))); render();
  }
  // Přestat sdílet společné dítě: druhá domácnost si nechá svou kopii se vším, co sama zapsala
  async function unshareChild(c, fam){
    await saving;
    const r = await supabase.rpc("unshare_child", {cid: c.id, fam});
    if (r.error){ toast(t("err.saveSql")); return false; }
    return true;
  }
  function coControls(c){
    const wrap = h("div",{style:"margin-top:12px"});
    const myFam = me()?.family_id;
    const rows = sharedIn(c) ? [{family_id: myFam, names: coNames(c)}] : coOf(c);
    const show = () => wrap.replaceChildren(...rows.map(x => h("button",{class:"btn ghost small",style:"padding-inline-start:0",onclick:()=>ask(x)},
      sharedIn(c) ? t("co.leave") : t("co.stop", x.names || t("co.other")))));
    const ask = x => wrap.replaceChildren(h("div",{class:"card warncard"},
      h("p",{class:"note",style:"margin:0 0 12px"}, sharedIn(c) ? t("co.leaveQ", nm(c)) : t("co.stopQ", x.names || t("co.other"), nm(c))),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},
        h("button",{class:"btn primary small",onclick:async()=>{ if (await unshareChild(c, x.family_id)){ await reloadAll(); go({name:"family"}); toast(t("co.stopped")); } }}, t("co.stopYes")),
        h("button",{class:"btn small",style:"background:transparent",onclick:show}, t("no")))));
    show(); return wrap;
  }
  // Okno pro nového člena rodiny: Dospělý/Dítě, barva, jméno, přezdívky, třída a škola (u dospělého zaměstnání)
  function openAddMember(){
    const used = state.children.map(c=>c.color);
    let color = COLORS.find(x=>!used.includes(x)) || COLORS[0], adult = false;
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
    const esc = e => { if (e.key === "Escape") close(); };
    const nmIn = h("input",{type:"text",id:"nm-name",placeholder:t("fam.newPh"),enterkeyhint:"done",onkeydown:e=>{ if (e.key === "Enter") ok(); }});
    const nkIn = h("input",{type:"text",id:"nm-nicks",placeholder:t("fam.nicksPh")});
    const clIn = h("input",{type:"text",id:"nm-cls",placeholder:t("fam.clsPh")});
    const scIn = h("input",{type:"text",id:"nm-school"});
    const bd = {day:"", month:"", year:""}, bdIn = extraOn ? h("div",{class:"full"}, h("p",{class:"note",style:"margin:4px 0 8px"}, t("fam.birthOpt")), annDayFields(bd, "nb", true)) : null;
    const head = h("div",{class:"famhead",style:"margin-top:16px"});
    const fields = h("div",{class:"fields",style:"margin-top:14px"});
    const draw = () => {
      head.replaceChildren(
        h("div",{class:"swatches",role:"group","aria-label":t("color")}, COLORS.map(col => h("button",{type:"button",class:"sw","aria-label":t("color"),"aria-pressed":String(color===col),style:"background:"+mc(col),onclick:()=>{ color = col; draw(); }}))),
        adultOn ? h("div",{class:"seg small",role:"group","aria-label":t("fam.kind")},
          [[true,"fam.adult"],[false,"fam.child"]].map(([v,k]) => h("button",{type:"button","aria-pressed":String(adult === v),onclick:()=>{ if (adult !== v){ adult = v; draw(); } }}, t(k)))) : null);
      const cells = [
        h("div",{class:"full"}, fl(t("fam.name"), nmIn)),
        h("div",{class:"full"}, fl(t("fam.nicks"), nkIn)),
        adult ? null : h("div",{}, fl(t("fam.cls"), clIn)),
        h("div",{class:adult ? "full" : ""}, fl(adult ? t("fam.job") : t("fam.school"), scIn)), bdIn].filter(Boolean);
      fields.replaceChildren(...cells);
    };
    const ok = () => {
      const v = nmIn.value.trim(); if (!v){ nmIn.focus(); return; }
      const r = bd.day.trim() || bd.month || bd.year.trim() ? annRead(bd) : null;
      if (r?.bad){ toast(t(r.bad)); document.getElementById("nb-" + r.at)?.focus(); return; }
      const c = {id:uid(), name:v, nicks:nkIn.value.trim(), cls: adult ? "" : clIn.value.trim(), school:scIn.value.trim(), color};
      if (adultOn) c.adult = adult;
      state.children.push(c); if (r) setBirth(c, r); save(); close(); render(); toast(t("fam.added", v));
    };
    draw();
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg sickdlg famdlg",role:"dialog","aria-modal":"true","aria-labelledby":"nm-h"},
        h("div",{class:"dlgq",id:"nm-h"}, t("fam.add")),
        h("p",{class:"dlgnote"}, t("fam.addHint")),
        head, fields,
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:ok}, t("save")),
          h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    document.body.append(ov);
    setTimeout(() => nmIn.focus(), 60);
  }
  function viewFamily(){
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(view.from || {name:"settings"})}, svg(ICON.back)), h("span")), h("h1",{class:"h",style:"margin-top:16px"},t("fam.title")));
    const list = h("div",{class:"stack",style:"margin-top:20px"});
    const shared = partners().length > 0 || coKids.length > 0;
    // Přidat otevře okno s údaji; Uložit vytvoří člena, Zrušit nevytvoří nic (uživatel 3. 12.)
    list.append(h("div",{class:"card famaddrow"}, h("span",{class:"eyebrow"},t("fam.add")),
      h("button",{class:"btn primary small",onclick:openAddMember},t("add"))));
    // Stejný člen zapsaný dvakrát (např. oba rodiče zapsali stejné dítě): nabídnout spojení
    if (shared) for (const [a, b] of duplicates()) list.append(h("div",{class:"card inboxcard"},
      h("p",{style:"margin:0 0 12px;line-height:1.45"}, t("fam.dupQ", a.name)),
      h("button",{class:"btn primary small",onclick:()=>mergeMembers(a, b)}, t("fam.merge"))));
    [...state.children].sort((a,b) => (isSelf(b)?1:0) - (isSelf(a)?1:0)).forEach(c => {
      const partner = partnerOf(c);
      const nmIn = h("input",{type:"text",id:"n"+c.id,value:c.name,onchange:e=>{ const b = birthOf(c), old = c.name; c.name=e.target.value.trim()||c.name;
        // Přejmenovaný člen se přejmenuje i v Narozeninách
        if (b?.pay?.member === c.id && b.pay.name === old){ annMove(b, {...annOf(b), name:c.name}); if (giftOf(b.id)) giftSet(b, leadOf(giftOf(b.id))); }
        save(); render();}});
      const own = shared && !isSelf(c) ? h("input",{type:"text",id:"o"+c.id,value:myNames.get(c.id)||"",placeholder:c.name,onchange:e=>setMyName(c, e.target.value)}) : null;
      const others = shared ? state.children.filter(x => x.id !== c.id && !(partnerOf(x) && partner)) : [];
      const co = coOf(c);
      // Spojit dvakrát zapsaného člena: nejdřív schované, po rozkliknutí výběr + vysvětlení + potvrzení
      const mergeBox = others.length && !partner && !isSelf(c) && !co.length ? mergeControls(c, others) : null;
      const cl = h("input",{type:"text",id:"k"+c.id,value:c.cls||"",onchange:e=>{c.cls=e.target.value.trim(); save();}});
      const sc = h("input",{type:"text",id:"s"+c.id,value:c.school||"",onchange:e=>{c.school=e.target.value.trim(); save();}});
      const nk = h("input",{type:"text",id:"p"+c.id,value:c.nicks||"",onchange:e=>{c.nicks=e.target.value.trim(); save();}});
      const adult = isAdult(c);
      // Pole ve dvou sloupcích: jméno | jak říkáš ty, přezdívky | třída, škola (u dospělého zaměstnání); lichý poslední přes celou šířku.
      // Koš je vedle posledního pole, dotaz na smazání se ukáže pod poli (uživatel 1. 12.)
      const delQ = h("div",{class:"famdelq"});
      const del = partner || sharedIn(c) ? null : confirmDelete(c, true, delQ);
      const nick = infoFl(nk, infoLabel(nk.id,t("fam.nicks"),true,t("fam.nicksInfo")));
      // Méně časté věci (vlastní pojmenování, přezdívky, spojení dvojníka) jsou pod Další; samotné přezdívky se neschovávají
      const more = own || mergeBox;
      const cells = [
        h("div",{}, fl(shared ? t("fam.sharedName") : t("fam.name"), nmIn)),
        more ? null : nick,
        adult ? null : infoFl(cl, infoLabel(cl.id,t("fam.cls"),!!more)),
        // Datum narození (uživatel 30. 12.): nepovinné, ukáže se v Narozeninách a výročích
        extraOn ? pmPick(t("fam.birth"), h("button",{type:"button",class:"selbtn"+(birthOf(c) ? "" : " ph"),id:"b"+c.id,"data-for":"b"+c.id,"aria-label":t("fam.birth") + (birthText(c) ? ": " + birthText(c) : ""),onclick:()=>askBirth(c)}, h("span",{class:"selval"}, birthText(c)))) : null,
        infoFl(sc, infoLabel(sc.id,adult ? t("fam.job") : t("fam.school"),true), del)].filter(Boolean);
      if (cells.length % 2) cells[cells.length-1].classList.add("full");
      const kindSeg = adultOn ? h("div",{class:"seg small",role:"group","aria-label":t("fam.kind")},
        [[true,"fam.adult"],[false,"fam.child"]].map(([v,k]) => h("button",{type:"button","aria-pressed":String(adult === v),onclick:()=>{ if (adult !== v){ c.adult = v; save(); render(); } }}, t(k)))) : null;
      const eyebrow = isSelf(c) ? t("you") : partner ? t("fam.hasAccount") : co.length ? t("co.with", coNames(c)) : "";
      // Nahoře barvy a vedle nich Dospělý / Dítě (uživatel 1. 12.)
      list.append(h("div",{class:"card famcard"},
        eyebrow ? h("div",{class:"eyebrow",style:"margin-bottom:12px"},eyebrow) : null,
        h("div",{class:"famhead"},
          h("div",{class:"swatches",role:"group","aria-label":t("color")}, COLORS.map(col => h("button",{class:"sw","aria-label":t("color"),"aria-pressed":String(c.color===col),style:"background:"+mc(col),onclick:()=>{c.color=col; save(); render();}}))),
          kindSeg),
        h("div",{class:"fields"}, cells),
        delQ,
        more ? fold("fam-" + c.id, t("nt.more"), [myNames.get(c.id), c.nicks].filter(Boolean).join(", "),
          h("div",{class:"fields"}, own ? infoFl(own, infoLabel(own.id,t("fam.myName"),false,t("fam.myNameHint"))) : null, own ? nick : (nick.classList.add("full"), nick)), mergeBox) : null,
        co.length && !ro() ? coControls(c) : null));
    });
    // Sdílet rodinu: hned pod nadpisem, nad seznamem členů (uživatel 1. 12.)
    if (familyOn && me()) root.append(h("div",{class:"folds",style:"margin-top:20px"}, lockFold(shareSection())));
    root.append(list);
    return root;
  }

  function viewSettings(){
    const root = h("div",{}, header(backBtn(), h("span")), h("h1",{class:"h",style:"margin-top:16px"},t("set.title")));
    const fam = h(ro() ? "div" : "button",{class:"famrow",onclick:ro() ? null : ()=>go({name:"family"})},
      h("span",{class:"famdots"}, meFirst().slice(0,6).map(c => h("i",{style:"background:"+mc(c.color)}))),
      h("span",{style:"flex:1;min-width:0"}, h("b",{},t("fam.title")),
        h("small",{}, state.children.length ? meFirst().map(c => (myNames.get(c.id) || c.name) + (isSelf(c) ? t("set.youSuffix") : "")).join(", ") : t("set.nobody"))),
      ro() ? null : svg(ICON.next));
    root.append(h("div",{style:"margin-top:20px"}, fam));
    const folds = h("div",{class:"folds"});
    root.append(folds);
    // Tarify a Lojzíci jako první hned pod Rodinou (uživatel 30. 12.)
    if (lojzik?.on && !ro()) folds.append(lojzikSection());
    // Zobrazení je sbalitelné stejně jako ostatní nastavení.
    const dark = isDark();
    const densityOptions = h("div",{class:"seg densityseg",role:"group","aria-label":t("dens.title")},
      ["airy","compact","economy"].map(v => h("button",{type:"button","aria-pressed":String(density === v),onclick:()=>{ if (density !== v) setDensity(v); }}, t("dens."+v))));
    const themeOptions = h("div",{class:"seg themeseg",role:"group","aria-label":t("theme.title")},
      [["light", ICON.sun], ["dark", ICON.moon]].map(([v, ic]) => h("button",{type:"button","aria-pressed":String((v === "dark") === dark),"aria-label":t("theme."+v),title:t("theme."+v),
        onclick:()=>setTheme(v)}, svg(ic))));
    const densityFold = fold("density", t("dens.title"), t("dens."+density) + " · " + t(dark ? "theme.dark" : "theme.light"), h("div",{class:"dispctl"}, densityOptions, themeOptions),
      h("div",{class:"schemes",role:"group","aria-label":t("scheme.title")}, SCHEMES.map(([k, n, p, a]) => h("button",{type:"button","data-k":k,"aria-pressed":String(scheme === k),onclick:()=>setScheme(k)}, h("i",{style:`background:${schemeBg ? SCHEMES[0][2] : p};--sa:${a}`}), t("scheme." + n)))),
      scheme ? h("div",{class:"seg schemebg",role:"group"},
        [["", "scheme.bgColor"], ["plain", dark ? "scheme.bgDark" : "scheme.bgLight"]].map(([v, k]) => h("button",{type:"button","aria-pressed":String(schemeBg === v),onclick:()=>{ if (schemeBg !== v) setSchemeBg(v); }}, t(k)))) : null);
    densityFold.classList.add("densityfold");
    folds.append(densityFold);
    // Spodní lišta: co v ní bude kromě Dnes a Přidat, každý si vybere sám (uživatel 15. 12.)
    if (state.children.length){
      const bd = barDefs(), keys = BAR_ALL.filter(k => bd[k]), on = barKeys();
      // Rozklikávací jako ostatní oddíly, v souhrnu vybraná tlačítka (uživatel 15. 12.)
      folds.append(fold("bar", t("bar.title"), on.length ? on.map(k => bd[k].label).join(", ") : t("bar.none"),
        h("p",{class:"note",style:"margin:0"}, t("bar.note")),
        // Zaškrtávací seznam: řádek = ikona, název, zaškrtávátko vpravo; při plné liště jsou ostatní ztlumené (uživatel 15. 12.)
        h("div",{class:"barlist",role:"group","aria-label":t("bar.title")}, keys.map(k => {
          const sel = on.includes(k), full = !sel && on.length >= BAR_MAX;
          return h("label",{class:"barrow"+(full ? " full" : "")},
            h("span",{class:"baric"}, svg(bd[k].icon)),
            h("span",{class:"barname"}, bd[k].label),
            h("input",{type:"checkbox",checked:sel,
              onclick:e=>{ if (full){ e.preventDefault(); toast(t("bar.max")); } },
              onchange:()=>{ if (sel) setBar(barSel.filter(x => x !== k)); else setBar([...barSel.filter(x => bd[x]), k]); }}));
        })), h("small",{class:"barcount"}, t("bar.count", on.length, BAR_MAX))));
    }
    if (!ro() && schoolKids().length) folds.append(kidsParentsSection());
    // Sdílení rodiny je na stránce Rodina; kdo má jen čtení (Rodinu neotevře), ho vidí tady
    if (familyOn && me() && ro()) folds.append(shareSection());

    // Chování po přečtení se nastavuje zvlášť pro každý typ.
    if (profile && !ro()){
      const modes = [
        {key:"udalost", label:t("auto.ev"), hint:t("auto.evHint")},
        {key:"ukol", label:t("auto.task"), hint:t("auto.taskHint")},
        ...(receiptsOn() ? [{key:"receipt", label:t("rc.title")}] : []),
        ...(subsOn() ? [{key:"sub", label:t("sb.title")}] : []),
        ...(carOn() ? [{key:"car", label:t("car.title")}] : []),
      ];
      let modeSaving = Promise.resolve();
      const setMode = (key, mode) => {
        modeSaving = modeSaving.then(async () => {
          const auto = new Set(autoTypes()), approvals = new Set(approvalTypes());
          auto.delete(key); approvals.delete(key);
          if (mode === "direct") auto.add(key);
          if (mode === "approval") approvals.add(key);
          const nextAuto = [...auto], nextApproval = [...approvals];
          const r = await supabase.from("profiles").update({auto_types: nextAuto, approval_types: nextApproval}).eq("id", profile.id);
          if (r.error){ toast(t("err.saveSql")); render(); return; }
          profile.auto_types = nextAuto; profile.approval_types = nextApproval; toast(t("saved")); render();
        });
        return modeSaving;
      };
      const modeLabel = mode => t("auto."+mode);
      const summary = modes.map(x => x.label + ": " + modeLabel(captureMode(x.key))).join(" · ");
      folds.append(fold("auto",t("auto.title"), summary || t("auto.none"),
        h("div",{},
          h("p",{class:"note",style:"margin:0 0 10px"},t("auto.note")),
          h("p",{class:"note",style:"margin:0 0 14px"},t("auto.note2")),
          ...modes.map(x => h("div",{class:"capture-row"},
            h("div",{class:"capture-name"}, h("b",{},x.label), x.hint ? h("small",{},x.hint) : null),
            // Jen zvolená možnost, ostatní v nabídce: tři popisky vedle sebe se na mobil nevešly (uživatel 24. 12.)
            h("select",{id:"cap-"+x.key,class:"langsel","aria-label":x.label,onchange:e=>setMode(x.key,e.target.value)},
              ["direct","dot","approval"].map(mode => h("option",{value:mode,selected:captureMode(x.key)===mode},modeLabel(mode)))))),
          )));
    }

    if (profile) folds.append(lockFold(notifySection()));
    if (distOn()) folds.append(holidaySection());

    // Kalendář v telefonu
    if (profile?.feed_token){
      // Co odebírat: oboje (původní odkaz), jen události, nebo jen úkoly. Každá volba má vlastní odkaz,
      // takže jdou přidat dvě samostatné kalendáře a v Googlu / na iPhonu jim dát jinou barvu.
      const part = ["all","events","tasks"].includes(feedPart) ? feedPart : "all";
      const feed = location.origin + "/api/calendar/" + profile.feed_token + (part === "all" ? "" : "-" + part) + ".ics";
      const webcal = feed.replace(/^https?:/, "webcal:");
      const calName = part === "all" ? "Aloiz" : "Aloiz · " + t("feed." + part);
      folds.append(lockFold(fold("cal",t("feed.title"),"Google, iPhone, Outlook",
        h("div",{},
          h("p",{class:"note",style:"margin:0"},t("feed.note")), faqLink("kalendar"),
          h("p",{class:"note",id:"feed-lab",style:"margin:12px 0 6px;color:var(--ink);font-weight:500"},t("feed.what")),
          h("div",{class:"seg",role:"group","aria-labelledby":"feed-lab"},
            ["all","events","tasks"].map(v => h("button",{type:"button","aria-pressed":String(part === v),onclick:()=>{ if (part !== v){ feedPart = v; try{ localStorage.setItem("aloiz-feed-part", v); }catch{} render(); } }}, t("feed." + v)))),
          h("div",{class:"links"},
            // Google neumí odběr přes odkaz z mobilu („Kalendář již neexistuje“): otevřeme stránku „Přidat z URL“ a adresu zkopírujeme
            h("a",{href:"https://calendar.google.com/calendar/u/0/r/settings/addbyurl",target:"_blank",rel:"noopener",onclick:()=>{ navigator.clipboard?.writeText(feed).catch(()=>{}); toast(t("feed.googleCopied")); }},t("feed.google")),
            h("a",{href:webcal},t("feed.apple")),
            h("a",{href:"https://outlook.live.com/calendar/0/addfromweb?url=" + encodeURIComponent(feed) + "&name=" + encodeURIComponent(calName),target:"_blank",rel:"noopener"},"Outlook"),
            h("button",{onclick:()=>copyText(feed,t("linkCopied"))},t("copyLink"))),
          h("p",{class:"note"},t("feed.googleHint")),
          h("p",{class:"note"},t("feed.appleHint")),
          h("p",{class:"note"},t("feed.colorTip"))))));
    }

    // Přeposílání e-mailů
    if (inboundAddress && profile && !ro()){
      const extra = h("input",{type:"text",id:"senders",value:(profile.sender_emails||[]).join(", "),placeholder:t("mail.extraPh")});
      folds.append(lockFold(fold("mail",t("mail.title"), anon() ? "" : inboundAddress,
        h("div",{},
          h("p",{class:"note",style:"margin:0"},t("mail.addr"), h("span",{class:"addr"}, inboundAddress)),
          // Bez známé adresy (např. zkouška bez registrace) věta bez dvojtečky a adresy
          profile.email ? h("p",{class:"note"},t("mail.senderA"), h("b",{}, profile.email), t("mail.senderB")) : h("p",{class:"note"},t("mail.senderNone")),
          fl(t("mail.extra"), extra),
          h("button",{class:"btn primary small",style:"margin-top:12px",onclick:async()=>{
            const list = extra.value.split(/[,;\s]+/).map(s=>s.trim().toLowerCase()).filter(s=>/.+@.+\..+/.test(s));
            const r = await supabase.from("profiles").update({sender_emails:list}).eq("id", profile.id);
            if (r.error){ toast(t("err.saveShort")); return; }
            profile.sender_emails = list; toast(t("saved")); render(); }},t("save"))))));
    }

    // WhatsApp: propojení čísla kódem, který rodič odešle Aloizovi
    // WhatsApp a Messenger v jedné položce: připojení kódem, který rodič pošle Aloizovi
    const chatFold = ro() ? null : chatSection(); if (chatFold) folds.append(lockFold(chatFold));

    // Školní systémy: Bakaláři, EduPage a Škola OnLine (zobrazí se, až je na serveru nastavený SCHOOL_SECRET)
    const schoolFold = ro() ? null : schoolSection(); if (schoolFold) folds.append(lockFold(schoolFold));

    folds.append(h("button",{class:"fold tourrow",onclick:()=>startTour({name:"settings"})},
      h("span",{}, h("b",{},t("tour.replay")), h("small",{},t("tour.replayHint"))), svg(ICON.next)));

    if (profile) folds.append(dataSection());

    if (anon()){ folds.append(trialAccount()); return root; }
    const lockSec = lockSection(); if (lockSec) folds.append(lockSec);
    folds.append(fold("acc",t("acc.title"), session?.user?.email || "",
      h("button",{class:"btn ghost small",onclick:askLogout},t("acc.logout")),
      h("p",{class:"note",style:"margin-top:16px"}, legalLinks()),
      deleteAccount()));
    // Koš je v menu ≡ na Dnes a v Hledat, v Nastavení už ne (uživatel 3. 12.)
    return root;
  }
  // Lojzíci: kolik použití AI zbývá, a odkaz na přehled, na co se AI použila
  function lojzikSection(){
    const q = lojzik;
    const mLeft = q.monthLeft ?? q.left;
    // Název tarifu i bez předplatného („Zdarma · Zbývá 3 z 4“, uživatel 30. 12.); zkouška a účty bez omezení tarif nemají
    const sum = (q.plan ? t("plan.t" + q.plan.tier) + " · " : !q.unlimited && !q.trial ? t("plan.free") + " · " : "") + (q.unlimited ? t("loj.unl") : q.dayCap ? t("loj.dayCap") : t("loj.left", mLeft, q.limit) + (q.bonus ? " + " + q.bonus : ""));
    // Co je Lojzík hned nahoře nad počítadlem (uživatel 16. 12.)
    const body = h("div",{});
    if (q.unlimited) body.append(h("p",{class:"note",style:"margin:0"}, t("loj.unlNote") + " " + t("loj.used", q.used, "∞") + "."));
    else {
      const used = Math.min(q.used, q.limit);
      // Málo Lojzíků (zdarma, zkouška) = tečky; u tarifů (25–500) by teček bylo moc → pruh
      // Plné = Lojzíci, kteří zbývají; prázdné = použité
      if (q.limit <= 10) {
        const dots = h("div",{class:"lojdots","aria-label":t("loj.used", used, q.limit)});
        for (let k = 0; k < q.limit; k++) dots.append(h("i",{class: k < mLeft ? "" : "on"}));
        body.append(dots);
      } else body.append(h("div",{class:"lojprog",role:"img","aria-label":t("loj.used", used, q.limit)},
        h("i",{style:"width:" + Math.max(0, Math.min(100, mLeft / q.limit * 100)) + "%"})));
      // Stručně pod sebou: popisek vlevo, číslo vpravo (uživatel 16. 12.: méně textu, schematicky)
      // Element.append by z null udělal text „null“: bonus a datum obnovy jen když jsou (zkouška je nemá)
      const kv = h("div",{class:"lojkv"},
        h("span",{}, t(q.plan?.family ? "loj.kvUsedFam" : "loj.kvUsed")), h("b",{}, used + " / " + q.limit));
      if (q.bonus) kv.append(h("span",{}, t("loj.kvBonus")), h("b",{}, String(q.bonus)));
      // S tarifem se řádek neukazuje (uživatel 16. 12.): vypadal jako obnova 4 Lojzíků zdarma, obnovu ukazuje tarif
      if (lojReset() && !q.plan) kv.append(h("span",{}, t("loj.kvReset")), h("b",{}, lojReset()));
      body.append(kv);
    }
    // V Nastavení jen spotřeba a proklik na Tarify, nabídka je na vlastní obrazovce (uživatel 17. 12.)
    if (!q.trial) body.append(h("button",{class:"btn primary small",style:"margin-top:16px",onclick:()=>go({name:"plans"})}, t("plan.open"), svg(ICON.next)));
    body.append(h("button",{class:"btn ghost small",style:"margin-top:8px",onclick:()=>{ lojHist = null; go({name:"lojzik"}); }}, t("loj.hist"), svg(ICON.next)));
    return fold("loj", t("loj.title"), sum, body);
  }
  const LOJ_ICON = {email:"mail", hlas:"mic", pdf:"file", foto:"cam", text:"pen", dotaz:"ask", bakalari:"list", edupage:"list", skolaonline:"list", twigsee:"list", whatsapp:"ask", doklad:"doc", rozvrh:"tt"};
  function viewLojzik(){
    if (!lojHist) loadLojzik(true);
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>{ openOnly("loj"); go({name:"settings"}); }}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("loj.hist")),
      h("p",{class:"note",style:"margin:6px 0 0"}, t("loj.histNote")));
    const sec = h("section",{class:"sec",style:"margin-top:14px"});
    if (!lojHist) sec.append(h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("loading")));
    else if (!lojHist.length) sec.append(h("p",{class:"empty"}, t("loj.histEmpty")));
    else {
      let month = "";
      lojHist.forEach(u => {
        const d = new Date(u.created_at), m = monthYear(d);
        if (m !== month){ month = m; sec.append(h("div",{class:"dayhead month"}, m)); }
        const label = u.kind === "dotaz" ? t("loj.ask") + ": " + u.label.replace(/^WhatsApp: /, "") : u.kind === "vydaje" ? t("ex.io") : u.kind === "doklad" ? t("hl.docs") : u.kind === "rozvrh" ? t("tt.title") : srcTitle(u.label) || t("src.msg");
        const meta = h("span",{class:"srcmeta"}, h("b",{}, label),
          h("small",{}, fullDate(d) + " " + d.getHours() + ":" + String(d.getMinutes()).padStart(2,"0")));
        const icon = h("span",{class:"srcthumb"}, svg(ICON[LOJ_ICON[u.kind] || "file"]));
        sec.append(u.source_id
          ? h("button",{class:"srcrow",onclick:()=>go({name:"source", id:u.source_id, from:{name:"lojzik"}})}, icon, meta, svg(ICON.next))
          : h("div",{class:"srcrow"}, icon, meta));
      });
    }
    root.append(sec);
    return root;
  }
  // Odkazy na Ochranu soukromí a Podmínky (přihlášení, Nastavení)
  function legalLinks(){
    // Jméno provozovatele musí být na webu vidět (ověření firmy u Mety pro WhatsApp)
    return h("span",{}, operatorName ? t("operatorL") + ": " + operatorName + " · " : "",
      h("a",{href:"/faq",style:"color:inherit"},t("faq.title")), " · ",
      h("a",{href:"/soukromi",style:"color:inherit"},t("privacy")), " · ", h("a",{href:"/podminky",style:"color:inherit"},t("terms")));
  }
  // Odkaz „Jak to funguje“ na konkrétní otázku v /faq (sekce Nastavení)
  function faqLink(id){ return h("a",{class:"faqlink",href:"/faq#" + id}, svg(ICON.info), t("faq.how")); }
  // Nahlásit chybu / nápad: zpráva se uloží provozovateli (tabulka feedback)
  let fbKind = "bug", fbText = "", fbSent = false;
  function viewContact(){
    return h("div",{}, header(backBtn(), h("span")),
      h("h1",{class:"h",style:"margin-top:16px"}, t("contact.title")),
      h("p",{class:"muted",style:"margin:6px 0 18px;font-size:15px"}, t("contact.sum")),
      h("div",{class:"card"}, feedbackBody()));
  }
  function feedbackBody(){
    const body = h("div",{});
    if (fbSent){
      body.append(h("p",{class:"note",style:"margin:0"},t("fb.thanks")),
        h("button",{class:"btn ghost small",style:"margin-top:12px",onclick:()=>{ fbSent = false; render(); }},t("fb.another")));
      return body;
    }
    const ta = h("textarea",{id:"fb-msg",style:"min-height:96px",placeholder:t("fb.ph." + fbKind),"aria-label":t("fb.msg"),oninput:e=>fbText=e.target.value}, fbText);
    const kinds = h("div",{class:"chips",style:"margin-top:0",role:"group","aria-label":t("fb.kind")},
      ["bug","idea","other"].map(k => h("button",{class:"chip","aria-pressed":String(fbKind===k),onclick:()=>{ fbKind = k; render(); }},t("fb." + k))));
    const send = h("button",{class:"btn primary small",style:"margin-top:12px",onclick:async()=>{
      const message = ta.value.trim();
      if (!message){ toast(t("fb.empty")); ta.focus(); return; }
      send.disabled = true;
      try{
        const r = await apiFetch("/api/feedback", {method:"POST", headers:{"content-type":"application/json"},
          body: JSON.stringify({kind: fbKind, message, lang: getLang()})});
        if (r.status === 429){ toast(t("fb.limit")); send.disabled = false; return; }
        if (!r.ok) throw new Error("http " + r.status);
        fbText = ""; fbKind = "bug"; fbSent = true; render();
      }catch(e){ console.error(e); toast(t("fb.fail")); send.disabled = false; }
    }},t("fb.send"));
    body.append(kinds,
      h("div",{style:"margin-top:12px"}, ta), send,
      h("p",{class:"note"},t("fb.privacy")));
    return body;
  }
  // Moje data: stažení všeho jako soubor (záloha, přenos jinam) a kalendáře
  function dataSection(){
    const btn = h("button",{class:"btn ghost small",onclick:async()=>{
      btn.disabled = true;
      try{
        const r = await apiFetch("/api/export");
        if (!r.ok) throw new Error("http " + r.status);
        const blob = await r.blob();
        const a = h("a",{href:URL.createObjectURL(blob),download:"aloiz-data-" + new Date().toISOString().slice(0,10) + ".json"});
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        toast(t("data.done"));
      }catch(e){ console.error(e); toast(t("data.fail")); }
      btn.disabled = false;
    }},t("data.json"));
    const ics = profile?.feed_token ? h("a",{class:"btn ghost small",href:"/api/calendar/" + profile.feed_token + ".ics",download:"aloiz.ics"},t("data.ics")) : null;
    return fold("data",t("data.title"),t("data.sum"),
      h("div",{},
        h("p",{class:"note",style:"margin:0"},t("data.note")),
        h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"}, btn, ics),
        h("p",{class:"note"},t("data.note2"))));
  }
  // Sdílená rodina: pozvat partnera nebo chůvu/babičku odkazem, přístup dospělých, odejít
  let inviteLink = "", inviteRole = "", inviteKids = null, accessEdit = "";
  // Koho z rodiny může vidět ten, kdo má jen čtení (bez dospělých s účtem)
  const kidChoices = () => meFirst().filter(c => !isSelf(c) && !partnerOf(c));
  const roleOn = () => members.some(m => "role" in m);
  // Děti, které jdou sdílet s druhým rodičem z jiné domácnosti (jen ty, které jsou doma u nás)
  const coChoices = () => kidChoices().filter(c => !sharedIn(c));
  // Výběr druhu přístupu a dětí (pro pozvánku i pro úpravu přístupu); withCo: i druhý rodič z jiné domácnosti
  function accessPicker(role, kids, onRole, onKids, idp, withCo){
    const opt = (v, label, hint) => h("label",{class:"opt"},
      h("input",{type:"radio",name:idp,checked:role===v,onchange:()=>{ onKids([]); onRole(v); }}),
      h("span",{}, h("b",{}, label), h("small",{}, hint)));
    const box = h("div",{}, opt("full", t("axs.full"), t("axs.fullHint")),
      withCo && coOn && coChoices().length ? opt("coparent", t("co.opt"), t("co.optHint")) : null,
      opt("read", t("axs.read"), t("axs.readHint")));
    const list = role === "coparent" ? coChoices() : kidChoices();
    if ((role === "read" || role === "coparent") && list.length){
      const all = !kids || !kids.length;
      const ch = (c) => h("label",{class:"chip kidpick"}, h("input",{type:"checkbox",checked: all || kids.includes(c.id),onchange:e=>{
          const cur = all ? list.map(x => x.id) : [...kids];
          const next = e.target.checked ? [...new Set([...cur, c.id])] : cur.filter(x => x !== c.id);
          onKids(next.length === list.length ? [] : next.length ? next : cur); }}),
        h("span",{class:"dot",style:"background:"+mc(c.color)}), nm(c));
      box.append(h("div",{class:"f",style:"margin-top:12px"}, role === "coparent" ? t("co.whichKids") : t("axs.whichKids")), h("div",{class:"chips",style:"margin-top:8px"}, list.map(ch)));
      // Pozor: Element.append(null) vypíše „null“, proto zvlášť
      if (role === "coparent") box.append(h("p",{class:"note",style:"margin:8px 0 0"}, t("co.kidsHint")));
    }
    return box;
  }
  const kidNames = ids => ids.map(id => child(id)).filter(Boolean).map(nm).join(", ");
  const accessLabel = m => !isHelper(m) ? t("axs.fullShort") : (m.kids?.length ? t("axs.readKids", kidNames(m.kids)) : t("axs.readShort"));
  async function saveAccess(m, role, kids){
    const r = await supabase.rpc("set_member_access", {u:m.user_id, r:role, k:kids || []});
    if (r.error){ toast(t("err.saveSql")); return; }
    m.role = role; m.kids = role === "read" ? (kids || []) : [];
    accessEdit = ""; toast(t("saved")); render();
  }
  async function removeMember(m){
    const r = await supabase.rpc("remove_member", {u:m.user_id});
    if (r.error){ toast(t("err.saveSql")); return; }
    accessEdit = ""; await reloadAll(); go({name: ro() ? "settings" : "family"}); toast(t("axs.removed", m.display_name || t("share.someone")));
  }
  function memberCard(m){
    const name = m.display_name || t("share.someone");
    const head = h("div",{class:"memrow"}, h("span",{style:"flex:1;min-width:0"}, h("b",{}, name), h("small",{}, accessLabel(m))),
      !ro() && roleOn() ? h("button",{class:"btn ghost small",onclick:()=>{ memberCard.draft = null; accessEdit = accessEdit === m.user_id ? "" : m.user_id; render(); }}, accessEdit === m.user_id ? t("close") : t("axs.edit")) : null);
    if (accessEdit !== m.user_id) return head;
    const draft = accessEdit === m.user_id && memberCard.draft?.id === m.user_id ? memberCard.draft : (memberCard.draft = {id:m.user_id, role: m.role || "full", kids: m.kids || []});
    const wrap = h("div",{class:"card memedit"});
    const askRm = h("div",{style:"margin-top:14px"});
    const rmBtn = () => h("button",{class:"btn ghost small danger",onclick:()=>askRm.replaceChildren(
      h("p",{class:"note",style:"margin:0 0 10px"}, t("axs.removeQ", name)),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},
        h("button",{class:"btn primary small",onclick:()=>removeMember(m)}, t("axs.removeYes")),
        h("button",{class:"btn small",style:"background:transparent",onclick:()=>askRm.replaceChildren(rmBtn())}, t("no"))))}, t("axs.remove"));
    askRm.append(rmBtn());
    wrap.append(accessPicker(draft.role, draft.kids, v => { draft.role = v; render(); }, k => { draft.kids = k; render(); }, "acc-" + m.user_id),
      h("button",{class:"btn primary small",style:"margin-top:14px",onclick:()=>saveAccess(m, draft.role, draft.kids)}, t("save")), askRm);
    return h("div",{}, head, wrap);
  }
  function updateBadge(n){
    if (!("setAppBadge" in navigator)) return;
    try{
      // Číslo na ikoně = kolik nově přidaných věcí čeká na kontrolu (tečka Ke kontrole + školní várky ke schválení)
      if (n === undefined){
        n = !session ? 0 : unchecked().length + inboxCount() + modsUnchecked().length;
      }
      (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
    }catch{}
  }
  // Zkratky z ikony na ploše (podržet ikonu): /?go=add, /?go=search, /?go=calendar (stará /?go=agenda otevře Dnes)
  function takeShortcut(){
    let g = ""; try{ g = new URLSearchParams(location.search).get("go") || ""; }catch{}
    if (!g) return;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    if (g === "add" && state.children.length && !offline) go({name:"add"});
    else if (g === "search") go({name:"search", q:""});
    else if (g === "calendar") go({name:"calendar"});
    else if (g === "shop" && !ro()) go({name:"shop"});
    else if (g === "timetable") (lojzik ? Promise.resolve() : loadLojzik()).then(() => { if (ttOn() && !newsHold(view)) openTt(); }); // z upozornění na změnu rozvrhu
    else if (g === "schools"){ openOnly("school"); go({name:"settings"}); } // z upozornění „Přihlášení neplatí“
  }

  function shareSection(){
    const ps = partners();
    const names = ps.map(m => m.display_name || t("share.someone"));
    const body = h("div",{});
    if (ro()){
      // Chůva, babička: vidí, s kým rodinu sdílí, a co smí
      const m = me();
      body.append(h("p",{class:"note",style:"margin:0"}, t("share.with", names.join(", ") || t("share.someone"))),
        h("p",{class:"note"}, m?.kids?.length ? t("ro.youSeeKids", kidNames(m.kids)) : t("ro.youSee")));
    } else {
      // Vysvětlení „Pozvi partnera…“ jen na začátku, ne při výběru druhu pozvánky ani u QR
      const inviting = inviteRole || inviteLink;
      if (ps.length || !inviting) body.append(h("p",{class:"note",style:"margin:0"}, ps.length ? t("share.with", names.join(", ")) : t("share.note")));
      if (ps.length) body.append(h("div",{class:"members"}, ps.map(memberCard)));
      // Střídavá péče: společné děti s druhou domácností (přestat sdílet jde v Rodině u dítěte)
      const co = state.children.filter(c => coOf(c).length);
      if (co.length) body.append(h("p",{class:"note"}, t("co.summary", co.map(c => nm(c) + " (" + coNames(c) + ")").join(", "))));
    }
    const make = async () => {
      // Druhý rodič: nevybráno nic zvlášť = všechny děti, které jdou sdílet
      if (inviteRole === "coparent" && !inviteKids?.length) inviteKids = coChoices().map(c => c.id);
      const r = roleOn() || inviteRole !== "full" ? await supabase.rpc("create_invite", {r: inviteRole || "full", k: inviteRole !== "full" ? (inviteKids || []) : []})
        : await supabase.rpc("create_invite");
      if (r.error || !r.data){ toast(t("err.saveSql")); return; }
      inviteLink = location.origin + "/?pozvanka=" + r.data; render();
    };
    if (ro()){ /* pozvat nemůže */ }
    else if (inviteLink){
      const who = me()?.display_name || (myName() !== t("me") ? myName() : t("share.someone"));
      const text = (inviteRole === "read" ? t("share.msgHelper", who) : inviteRole === "coparent" ? t("co.msg", who) : t("share.msg", who)) + " " + inviteLink;
      // QR kód: partner ho naskenuje fotoaparátem a rovnou se dostane na pozvánku
      const qr = qrcode(0, "M"); qr.addData(inviteLink); qr.make();
      const code = h("div",{class:"qrbox",role:"img","aria-label":t("share.qr")});
      code.innerHTML = qr.createSvgTag({cellSize:6, margin:3, scalable:true});
      body.append(h("div",{class:"f",style:"margin-top:18px"}, inviteRole === "read" ? t("axs.inviteRead", inviteKids?.length ? kidNames(inviteKids) : t("axs.allKids"))
          : inviteRole === "coparent" ? t("co.invite", kidNames(inviteKids || [])) : t("axs.inviteFull")),
        code,
        // Odkaz jen malým šedým písmem (kopíruje se tlačítkem)
        h("p",{class:"note",style:"margin:16px 0 0;font-size:12px;word-break:break-all"}, inviteLink),
        h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px"},
          navigator.share ? h("button",{class:"btn primary small",onclick:()=>navigator.share({title:"Aloiz", text}).catch(()=>{})},t("share.send")) : null,
          h("button",{class:"btn ghost small",onclick:()=>copyText(text, t("linkCopied"))},t("share.copy"))),
        h("p",{class:"note"},t("share.valid")),
        // Zpět = znovu výběr druhu pozvánky (třeba po překliknutí), Pozvat dalšího = od začátku
        h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},
          h("button",{class:"btn small",style:"background:transparent;padding-inline-start:0",onclick:()=>{ inviteLink = ""; render(); }}, t("back")),
          h("button",{class:"btn small",style:"background:transparent",onclick:()=>{ inviteLink = ""; inviteRole = "full"; inviteKids = []; render(); }}, t("axs.another"))));
    } else if (inviteRole){
      // Komu pozvánka je: partner (vše), nebo chůva/babička (jen čtení, případně jen některé děti)
      body.append(h("div",{class:"card invitecard"},
        h("div",{class:"f"}, t("axs.whoQ")),
        accessPicker(inviteRole, inviteKids, v => { inviteRole = v; render(); }, k => { inviteKids = k; render(); }, "inv-role", true),
        h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"},
          h("button",{class:"btn primary small",onclick:make}, t("axs.makeLink")),
          h("button",{class:"btn small",style:"background:transparent",onclick:()=>{ inviteRole = ""; render(); }}, t("cancel")))));
    } else body.append(h("button",{class:"btn primary small",style:"margin-top:12px",onclick:()=>{ inviteRole = "full"; inviteKids = []; render(); }},t("share.invite")));
    if (ps.length){
      const wrap = h("div",{style:"margin-top:24px"});
      const btn = () => h("button",{class:"btn ghost small",onclick:ask},t("share.leave"));
      const ask = () => wrap.replaceChildren(h("div",{class:"card warncard"},
        h("b",{},t("share.leaveQ")), h("p",{class:"note",style:"margin:6px 0 14px"},t("share.leaveText")),
        h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},
          h("button",{class:"btn primary small",onclick:leaveFamily},t("share.leaveYes")),
          h("button",{class:"btn small",style:"background:transparent",onclick:()=>wrap.replaceChildren(btn())},t("no")))));
      wrap.append(btn()); body.append(wrap);
    }
    return fold("share", t("share.title"), ps.length ? names.join(", ") : t("share.sumOff"), body);
  }
  async function reloadAll(){
    await saving; loading = true; render();
    await load(); await ensureSelf(); await syncMember();
    loading = false; filter = "all"; render();
  }
  async function leaveFamily(){
    const r = await supabase.rpc("leave_family");
    if (r.error){ toast(t("err.saveSql")); return; }
    await reloadAll(); go({name:"today"}); toast(t("share.left"));
  }
  // Pozvánka z odkazu: zeptat se a připojit k rodině
  async function checkInvite(){
    let tok = ""; try{ tok = localStorage.getItem("aloiz-invite") || ""; }catch{}
    if (!tok || !familyOn) return false;
    const r = await supabase.rpc("invite_info", {tok});
    const info = r.data?.[0];
    if (r.error || !info || !info.valid || info.already){
      try{ localStorage.removeItem("aloiz-invite"); }catch{}
      if (!r.error && info && !info.already) toast(t("join.invalid"));
      return false;
    }
    invite = {token: tok, info}; go({name:"join"}); return true;
  }
  function dropInvite(){ try{ localStorage.removeItem("aloiz-invite"); }catch{} invite = null; }
  async function acceptInvite(){
    if (!invite || busy) return;
    busy = true; render();
    try{
      // Kdo se připojuje, má v nové rodině být jako „Já“
      // (i chůva nebo babička, aby si mohla vzít třeba vyzvednutí)
      if (!child(selfId()) && (selfId() !== "none" || invite.info.role === "read")){
        const used = state.children.map(c=>c.color);
        const meRow = {id:uid(), name:myName(), cls:"", school:"", color: COLORS.find(x=>!used.includes(x)) || COLORS[0]};
        state.children.push(meRow); await save(); await markSelf(meRow.id);
      }
      await saving;
      const r = await supabase.rpc("join_family", {tok: invite.token});
      if (r.error) throw r.error;
      const read = invite.info.role === "read", co = invite.info.role === "coparent";
      dropInvite(); busy = false;
      await reloadAll(); go({name: read ? "today" : "family"}); toast(read ? t("join.doneRead") : co ? t("co.joined") : t("join.done"));
    }catch(e){ console.error(e); busy = false; dropInvite(); toast(t("join.invalid")); go({name:"today"}); }
  }
  function viewJoin(){
    if (!invite) return viewToday();
    const who = invite.info.inviter || t("share.someone");
    return h("div",{}, header(svg(LOGO), h("span")),
      h("section",{style:"margin-top:32px"}, h("div",{class:"eyebrow"},t("join.eyebrow")),
        h("h1",{class:"h",style:"margin-top:8px"}, invite.info.role === "coparent" ? t("co.joinH", who) : t("join.h", who)),
        h("p",{class:"lead muted"}, invite.info.role === "read" ? t("join.textRead") : invite.info.role === "coparent" ? t("co.joinText", invite.info.kid_names || "") : t("join.text"))),
      !["read", "coparent"].includes(invite.info.role) && (state.items.length || state.children.length > 1) ? h("p",{class:"note",style:"margin-top:16px"}, t("join.move")) : null,
      busy ? h("div",{class:"status",role:"status",style:"margin-top:24px"}, h("span",{class:"spin"}), t("loading")) : null);
  }

  // ---------- Školní systémy (Bakaláři, EduPage, Škola OnLine, Twigsee pro školky) ----------
  // Propojení drží jen server. Aplikace zná školu, jméno, stav a čas stažení, nikdy heslo ani klíč.
  let school = null, schoolLoading = false;
  const sch = {sys:"bakalari", open:false, town:"", schools:null, url:"", name:"", manual:false, user:"", pass:"", kid:"", busy:false, relogin:{}, err:null};
  async function schoolApi(path, opts = {}){
    const r = await apiFetch("/api/school" + path, {...opts, headers:{...(opts.body ? {"Content-Type":"application/json"} : {})}});
    const j = await r.json().catch(() => ({}));
    return {ok:r.ok, ...j};
  }
  function schoolCache(){
    try{ const x = JSON.parse(localStorage.getItem("aloiz-school") || "null"); return x && x.uid === session?.user?.id ? x.r : null; }catch{ return null; }
  }
  async function loadSchool(){
    if (schoolLoading) return; schoolLoading = true;
    // Nepovedené načtení (výpadek sítě, offline, vypršelý token) si NEpamatovat jako „nenastaveno“,
    // jinak by sekce zmizela z Nastavení až do restartu apky (uživatel 2. 12.)
    // Povedené načtení si telefon pamatuje (bez signálu a hned po otevření se ukáže poslední stav, uživatel 16. 12.)
    try{
      const r = await schoolApi("");
      if (r.ok && "configured" in r){ school = r; try{ localStorage.setItem("aloiz-school", JSON.stringify({uid: session?.user?.id, r})); }catch{} }
      else school = schoolCache() || {failed:true, links:[]};
    }
    catch{ school = schoolCache() || {failed:true, links:[]}; }
    schoolLoading = false; render();
  }
  async function refreshAfterSchool(){ await saving; await load(); render(); }
  function schoolErr(code){
    return t({bad_login:"sch.errLogin", bad_url:"sch.errUrl", unreachable:"sch.errReach", exists:"sch.errExists", not_allowed:"sch.errAllowed",
      bk_timeout:"sch.errTimeout", bk_offline:"sch.errOffline", bk_blocked:"sch.errBlocked", bk_not_found:"sch.errNotFound", bk_server:"sch.errServer", bk_other:"sch.errReach",
      ep_bad_url:"sch.errEpUrl", ep_twofactor:"sch.errEp2fa", ep_captcha:"sch.errEpCaptcha", ep_not_found:"sch.errEpNotFound", ep_changed:"sch.errEpChanged",
      ep_blocked:"sch.errEpBlocked", ep_timeout:"sch.errEpReach", ep_offline:"sch.errEpReach", ep_server:"sch.errEpReach", ep_other:"sch.errEpReach",
      so_blocked:"sch.errSoBlocked", so_changed:"sch.errSoChanged", so_timeout:"sch.errSoReach", so_offline:"sch.errSoReach", so_server:"sch.errSoReach", so_other:"sch.errSoReach",
      tw_blocked:"sch.errTwBlocked", tw_changed:"sch.errTwChanged", tw_timeout:"sch.errTwReach", tw_offline:"sch.errTwReach", tw_server:"sch.errTwReach", tw_other:"sch.errTwReach"}[code] || "err.saveShort");
  }
  // Chyba propojení zůstane vidět ve formuláři (toast zmizí), s technickým detailem pro případný screenshot
  function schoolErrBox(e){
    if (!e) return ""; // ne null: nativní append by vypsal text „null“
    return h("div",{role:"alert",style:"margin-top:12px"},
      h("p",{class:"note",style:"margin:0;color:var(--accent)"},schoolErr(e.error)),
      e.detail ? h("p",{class:"note",style:"margin:4px 0 0;font-size:12px;word-break:break-all"},t("sch.errDetail") + ": " + e.detail) : null);
  }
  const sysName = s => s === "edupage" ? "EduPage" : s === "skolaonline" ? "Škola OnLine" : s === "twigsee" ? "Twigsee" : "Bakaláři";
  const sysKey = (s, base, ep, so) => t(s === "edupage" ? ep : s === "skolaonline" ? so : s === "twigsee" ? base.replace(/^sch\.(pass|relogin|unlinked)$/, (m, k) => "sch." + k + "Tw") : base);
  function schoolSection(){
    if (!session) return null;
    if (!school){ const c = schoolCache(); loadSchool(); if (!c) return null; school = c; }
    if (school.failed) return fold("school", t("sch.title"), "",
      h("p",{class:"note",style:"margin:0"},t("sch.loadErr")),
      h("button",{class:"btn ghost small",style:"margin-top:12px",onclick:()=>{ school = null; render(); }},t("sch.loadRetry")));
    if (!school.configured) return null;
    if (!schoolOn()) return schoolHidden("school", t("sch.title"));
    const links = school.links || [];
    const kidName = id => { const c = child(id); return c ? nm(c) : ""; };
    const when = iso => new Date(iso).toLocaleString(locale(), {day:"numeric", month:"numeric", hour:"2-digit", minute:"2-digit"});
    const body = h("div",{});
    body.append(h("p",{class:"note",style:"margin:0"},t("sch.note2")), faqLink("skoly"));
    for (const l of links){
      // Propojení jen oddělená tenkou linkou, i to poslední nad tlačítky (uživatel 3. 12.)
      const card = h("div",{style:"padding:16px 0;border-bottom:1px solid var(--line)"});
      // Název školy jen když se liší od systému (u Twigsee a Školy OnLine bývá stejný, uživatel 9. 12.)
      card.append(h("b",{},sysName(l.system) + (l.school_name && l.school_name !== sysName(l.system) ? " · " + l.school_name : "")),
        h("p",{class:"note",style:"margin:4px 0 0"}, [l.student_name, l.username].filter(Boolean).join(" · ")));
      card.append(field(t("sch.who"), h("select",{id:"sch-who-" + l.id,onchange:async e=>{
        const r = await schoolApi("", {method:"PATCH", body:JSON.stringify({id:l.id, childId:e.target.value || null})});
        if (!r.ok){ toast(t("err.saveShort")); return; }
        l.child_id = e.target.value || null; toast(t("saved")); }},
        h("option",{value:""},t("sch.whoAi")), meFirst().map(c=>h("option",{value:c.id,selected:c.id===l.child_id},nm(c))))));
      if (l.status === "relogin"){
        const pw = h("input",{type:"password",autocomplete:"off",placeholder:sysKey(l.system, "sch.pass", "sch.epPass", "sch.soPass"),value:sch.relogin[l.id]||"",oninput:e=>{ sch.relogin[l.id] = e.target.value; }});
        const ep = l.system === "edupage";
        card.append(h("p",{class:"note",style:"margin:12px 0 6px;color:var(--accent)"},
          ep && l.last_error === "ep_twofactor" ? t("sch.errEp2fa") : ep && l.last_error === "ep_captcha" ? t("sch.errEpCaptcha") : sysKey(l.system, "sch.relogin", "sch.reloginEp", "sch.reloginSo")), pw,
          h("button",{class:"btn primary small",style:"margin-top:10px",disabled:sch.busy,onclick:async()=>{
            if (!pw.value) return;
            sch.busy = true; render();
            const r = await schoolApi("", {method:"POST", body:JSON.stringify({id:l.id, system:l.system || "bakalari", schoolUrl:l.school_url, schoolName:l.school_name, username:l.username, password:pw.value, childId:l.child_id})});
            sch.busy = false; delete sch.relogin[l.id];
            if (!r.ok){ sch.err = {...r, id:l.id}; toast(schoolErr(r.error)); render(); return; }
            sch.err = null;
            toast(t("sch.linked")); await loadSchool(); }},t("sch.reloginBtn")), schoolErrBox(sch.err && sch.err.id === l.id ? sch.err : null));
      } else {
        card.append(h("p",{class:"note",style:"margin:10px 0 0"}, l.last_sync ? t("sch.last", when(l.last_sync)) : t("sch.first"),
          l.last_error && l.last_error !== "login" ? " " + t(l.last_error === "no_lojzik" ? "sch.noLojzik" : l.last_error.startsWith("part:") ? "sch.partErr" : "sch.lastErr") : ""));
        if (l.last_error && !["login","ai","no_lojzik"].includes(l.last_error))
          card.append(h("p",{class:"note",style:"margin:4px 0 0;font-size:12px;word-break:break-all"},t("sch.errDetail") + ": " + l.last_error));
      }
      card.append(h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
        l.status === "relogin" ? null : h("button",{class:"btn ghost small",disabled:sch.busy,onclick:async()=>{
          sch.busy = true; render();
          const r = await schoolApi("/sync", {method:"POST", body:JSON.stringify({id:l.id})});
          sch.busy = false;
          if (r.status === "relogin") toast(sysKey(l.system, "sch.relogin", "sch.reloginEp", "sch.reloginSo"));
          else if (r.status === "busy" || r.recent) toast(t("sch.busy"));
          else if (r.status === "no_lojzik") toast(t("sch.noLojzik"));
          else if (!r.ok && !r.found) toast(t("sch.syncErr"));
          else toast(r.found ? t("sch.found", r.found) : t("sch.nothing"));
          await loadSchool(); if (r.found) await refreshAfterSchool(); }}, sch.busy ? t("working") + "…" : t("sch.sync")),
        h("button",{class:"btn ghost small",onclick:async()=>{
          const r = await schoolApi("?id=" + encodeURIComponent(l.id), {method:"DELETE"});
          if (!r.ok){ toast(t("err.saveShort")); return; }
          toast(sysKey(l.system, "sch.unlinked", "sch.unlinkedEp", "sch.unlinkedSo")); await loadSchool(); }},t("sch.unlink"))));
      body.append(card);
    }

    if (!sch.open){
      // Tlačítka jen s názvem systému pod nadpisem Nové připojení (uživatel 3. 12.)
      body.append(h("h3",{class:"subhead",style:"margin-top:20px"},t("sch.newHead")), h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
        h("button",{class:"btn primary small",onclick:()=>{ Object.assign(sch, {open:true, sys:"bakalari", url:"", name:"", err:null}); render(); }},"Bakaláři"),
        h("button",{class:"btn primary small",onclick:()=>{ Object.assign(sch, {open:true, sys:"edupage", url:"", name:"", err:null}); render(); }},"EduPage"),
        h("button",{class:"btn primary small",onclick:()=>{ Object.assign(sch, {open:true, sys:"skolaonline", url:"https://aplikace.skolaonline.cz", name:"", err:null}); render(); }},"Škola OnLine"),
        h("button",{class:"btn primary small",onclick:()=>{ Object.assign(sch, {open:true, sys:"twigsee", url:"https://app.twigsee.com", name:"", err:null}); render(); }},"Twigsee")));
    } else {
      const form = h("div",{class:"card",style:"margin-top:14px;background:var(--bg)"});
      const town = h("input",{type:"text",id:"sch-town",value:sch.town,placeholder:t("sch.townPh"),oninput:e=>{ sch.town = e.target.value; },
        onkeydown:e=>{ if (e.key === "Enter"){ e.preventDefault(); search(); } }});
      const search = async () => {
        if (sch.town.trim().length < 2) return;
        sch.schools = "loading"; render();
        const r = await schoolApi("/schools?town=" + encodeURIComponent(sch.town.trim()));
        sch.schools = r.ok ? (r.schools || []) : "error"; render();
      };
      const isEp = sch.sys === "edupage", isSo = sch.sys === "skolaonline", isTw = sch.sys === "twigsee";
      form.append(h("b",{},t(isEp ? "sch.epTitle" : isSo ? "sch.soTitle" : isTw ? "sch.twTitle" : "sch.addTitle")));
      if (isTw){
        // Twigsee (školky) má jednu adresu pro všechny: stačí e-mail a heslo
        sch.url = "https://app.twigsee.com";
        form.append(h("p",{class:"note",style:"margin:6px 0 0"},t("sch.twHint")));
      } else if (isSo){
        // Škola OnLine má jednu adresu pro všechny školy: stačí jméno a heslo
        sch.url = "https://aplikace.skolaonline.cz";
        form.append(h("p",{class:"note",style:"margin:6px 0 0"},t("sch.soWarn")), h("p",{class:"note"},t("sch.soHint")));
      } else if (isEp){
        form.append(h("p",{class:"note",style:"margin:6px 0 0"},t("sch.epWarn")),
          h("label",{class:"f",for:"sch-url"},t("sch.epUrl")),
          // Společnou část adresy (.edupage.org) doplníme sami, rodič napíše jen jméno školy; vložená celá adresa se zkrátí
          h("div",{class:"epurl"},
            h("input",{type:"text",id:"sch-url",autocomplete:"off",autocapitalize:"off",spellcheck:"false",inputmode:"url",value:sch.url.replace(/^https?:\/\//i, "").replace(/\.edupage\.org.*$/i, ""),placeholder:"skola",
              oninput:e=>{ const slug = e.target.value.trim().replace(/^https?:\/\//i, "").replace(/\.edupage\..*$/i, "").replace(/[\/?#].*$/, "").toLowerCase();
                if (slug !== e.target.value && /edupage|\/\//i.test(e.target.value)) e.target.value = slug;
                sch.url = slug ? slug + ".edupage.org" : ""; sch.name = ""; }}),
            h("span",{"aria-hidden":"true"}, ".edupage.org")),
          h("p",{class:"note"},t("sch.epUrlHint")));
      } else if (!sch.manual){
        form.append(
          h("div",{style:"display:flex;gap:8px;align-items:flex-end"}, h("div",{style:"flex:1;min-width:0"}, fl(t("sch.town"), town)), h("button",{class:"btn ghost small",onclick:search},t("sch.search"))));
        if (sch.schools === "loading") form.append(h("div",{class:"status",role:"status",style:"margin-top:10px"}, h("span",{class:"spin"}), t("loading")));
        else if (sch.schools === "error") form.append(h("p",{class:"note"},t("sch.errDir")));
        else if (Array.isArray(sch.schools)){
          if (!sch.schools.length) form.append(h("p",{class:"note"},t("sch.noSchools")));
          else form.append(h("label",{class:"f",for:"sch-school"},t("sch.school")),
            h("select",{id:"sch-school",onchange:e=>{ const x = sch.schools[+e.target.value]; sch.url = x ? x.url : ""; sch.name = x ? x.name : ""; }},
              h("option",{value:""},t("f.choose")),
              sch.schools.map((x,k)=>h("option",{value:String(k),selected:x.url===sch.url},x.name + (x.town && x.town.toLowerCase() !== sch.town.trim().toLowerCase() ? " (" + x.town + ")" : "")))));
        }
        form.append(h("button",{class:"linkbtn",style:"margin-top:8px;background:none;border:0;padding:0;color:var(--muted);text-decoration:underline;font:inherit;font-size:13px",
          onclick:()=>{ sch.manual = true; render(); }},t("sch.manual")));
      } else {
        form.append(fl(t("sch.url"), h("input",{type:"url",id:"sch-url",value:sch.url,placeholder:"https://bakalari.skola.cz/bakaweb",oninput:e=>{ sch.url = e.target.value; sch.name = ""; }})),
          h("p",{class:"note"},t("sch.urlHint")));
      }
      form.append(
        fl(t(isEp ? "sch.epUser" : isSo ? "sch.soUser" : isTw ? "sch.twUser" : "sch.user"),
          h("input",{type:"text",id:"sch-user",autocomplete:"off",autocapitalize:"off",spellcheck:"false",value:sch.user,oninput:e=>{ sch.user = e.target.value; }})),
        fl(t(isEp ? "sch.epPass" : isSo ? "sch.soPass" : isTw ? "sch.passTw" : "sch.pass"),
          h("input",{type:"password",id:"sch-pass",autocomplete:"off",value:sch.pass,oninput:e=>{ sch.pass = e.target.value; }})),
        field(t("sch.who"), h("select",{id:"sch-kid",onchange:e=>{ sch.kid = e.target.value; }},
          h("option",{value:""},t("sch.whoAi")), meFirst().map(c=>h("option",{value:c.id,selected:c.id===sch.kid},nm(c))))),
        schoolErrBox(sch.err && !sch.err.id ? sch.err : null),
        h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
          h("button",{class:"btn primary small",disabled:sch.busy,onclick:async()=>{
            if (!sch.url || !sch.user.trim() || !sch.pass){ toast(t("sch.fill")); return; }
            sch.busy = true; render();
            const r = await schoolApi("", {method:"POST", body:JSON.stringify({system:sch.sys, schoolUrl:sch.url, schoolName:sch.name, username:sch.user, password:sch.pass, childId:sch.kid || null})});
            sch.busy = false; sch.pass = "";
            if (!r.ok){ sch.err = r; toast(schoolErr(r.error)); render(); return; }
            Object.assign(sch, {err:null, open:false, town:"", schools:null, url:"", name:"", manual:false, user:"", kid:""});
            toast(t("sch.linked")); await loadSchool(); }}, sch.busy ? t("working") + "…" : t("sch.link")),
          h("button",{class:"btn ghost small",onclick:()=>{ Object.assign(sch, {open:false, pass:"", err:null}); render(); }},t("cancel"))));
      body.append(form);
    }
    const sum = links.length ? links.map(l => sysName(l.system) + (kidName(l.child_id) ? " · " + kidName(l.child_id) : "")).join(", ") : t("sch.sumOff");
    return fold("school", t("sch.title"), sum, body);
  }

  // Název položky podle zapnutých chatů: „WhatsApp, Messenger a Telegram“
  function chatTitle(wa, ms, tg){
    const n = [wa && "WhatsApp", ms && "Messenger", tg && "Telegram"].filter(Boolean);
    return n.length < 2 ? n[0] || "" : n.slice(0, -1).join(", ") + t("chat.and") + n[n.length - 1];
  }
  // WhatsApp, Messenger a Telegram: jedna položka Nastavení, uvnitř každý chat zvlášť
  function chatSection(){
    const wa = !!(waNumber && profile && "wa_phone" in profile), ms = !!(fbPage && profile && "fb_psid" in profile), tg = !!(tgBot && profile && "tg_chat" in profile);
    if (!wa && !ms && !tg) return null;
    const title = chatTitle(wa, ms, tg);
    const on = [wa && profile.wa_phone ? "WhatsApp +" + profile.wa_phone : "", ms && profile.fb_psid ? "Messenger" : "", tg && profile.tg_chat ? "Telegram" : ""].filter(Boolean);
    const sum = on.length ? on.join(", ") : t("wa.sumOff");
    // Nahoře jeden společný popis, pod ním každý chat jen s tučným podnadpisem a tlačítky (uživatel 17. 12.)
    const waOff = wa && !profile.wa_phone, msOff = ms && !profile.fb_psid, tgOff = tg && !profile.tg_chat;
    const part = (name, ...rest) => h("div",{class:"chatpart"}, h("div",{class:"chathead"}, name), ...rest);
    const body = h("div",{}, h("p",{class:"note",style:"margin:0"}, tg ? t("chat.note3") : t("chat.note")));
    if (wa) body.append(part("WhatsApp", waOff ? [h("div",{class:"chatrow"}, whatsappLinkBtn()), faqLink("whatsapp")] : whatsappLinked()));
    if (ms) body.append(part("Messenger", msOff ? (fbCode ? messengerCode() : [h("div",{class:"chatrow"}, messengerLinkBtn()), msSoon()]) : messengerLinked()));
    if (tg) body.append(part("Telegram", tgOff ? h("div",{class:"chatrow"}, telegramLinkBtn()) : telegramLinked()));
    return fold("wa", title, sum, body);
  }
  function whatsappLinked(){
    const chat = "https://wa.me/" + waNumber;
    return h("div",{class:"chatrow"},
          h("a",{class:"btn ghost small",href:chat,target:"_blank",rel:"noopener"},t("wa.open")),
          h("button",{class:"btn ghost small",onclick:async()=>{
            const r = await supabase.from("profiles").update({wa_phone:null}).eq("id", profile.id);
            if (r.error){ toast(t("err.saveShort")); return; }
            profile.wa_phone = null; toast(t("wa.unlinked")); render(); }},t("wa.unlink")));
  }
  function whatsappLinkBtn(){
    // Kód se vyrobí hned, aby odkaz šel otevřít rovnou klepnutím (prohlížeč jinak okno zablokuje)
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % abc.length]).join("");
    const href = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(t("wa.prefill") + " ALOIZ-" + code);
    return h("a",{class:"btn primary small",href,target:"_blank",rel:"noopener",onclick:()=>{
      supabase.from("profiles").update({wa_code:code, wa_code_at:new Date().toISOString()}).eq("id", profile.id)
        .then(r => { if (r.error) toast(t("err.saveSql")); });
    }},t("wa.link"));
  }
  function messengerLinked(){
    const chat = "https://m.me/" + fbPage;
    return h("div",{class:"chatrow"},
          h("a",{class:"btn ghost small",href:chat,target:"_blank",rel:"noopener"},t("ms.open")),
          // Zkušební zpráva z aplikace do Messengeru (ukázka pro schvalování u Mety; jde jen do 24 h od poslední zprávy rodiče)
          h("button",{class:"btn ghost small",onclick:async(e)=>{
            const b = e.currentTarget; b.disabled = true;
            try{ const r = await apiFetch("/api/messenger/test", {method:"POST"}); toast(r.ok ? t("ms.testOk") : t("ms.testFail")); }
            catch{ toast(t("ms.testFail")); }
            b.disabled = false; }},t("ms.test")),
          h("button",{class:"btn ghost small",onclick:async()=>{
            const r = await supabase.from("profiles").update({fb_psid:null}).eq("id", profile.id);
            if (r.error){ toast(t("err.saveShort")); return; }
            profile.fb_psid = null; toast(t("ms.unlinked")); render(); }},t("wa.unlink")));
  }
  // Messenger čeká na schválení Metou. Tlačítko zůstává funkční (zkouší ho i schvalovatelé), poznámka je vedle něj.
  // Po schválení smazat ms.soon ve slovnících a tuhle funkci.
  const msSoon = () => profile.fb_psid ? null : h("p",{class:"note",style:"margin:8px 0 0"}, t("ms.soon"));
  function messengerLinkBtn(){
    return h("button",{class:"btn primary small",onclick:async()=>{
      const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % abc.length]).join("");
      const r = await supabase.from("profiles").update({fb_code:code, fb_code_at:new Date().toISOString()}).eq("id", profile.id);
      if (r.error){ toast(t("err.saveSql")); return; }
      fbCode = "ALOIZ-" + code; render(); }},t("ms.link"));
  }
  function telegramLinked(){
    return h("div",{class:"chatrow"},
          h("a",{class:"btn ghost small",href:"https://t.me/" + tgBot,target:"_blank",rel:"noopener"},t("tg.open")),
          h("button",{class:"btn ghost small",onclick:async()=>{
            const r = await supabase.from("profiles").update({tg_chat:null}).eq("id", profile.id);
            if (r.error){ toast(t("err.saveShort")); return; }
            profile.tg_chat = null; toast(t("tg.unlinked")); render(); }},t("wa.unlink")));
  }
  function telegramLinkBtn(){
    // Odkaz t.me/<bot>?start=ALOIZ-XXXXXX: po klepnutí na Start pošle Telegram kód sám. Kód se vyrobí hned,
    // aby odkaz šel otevřít rovnou klepnutím (prohlížeč jinak okno zablokuje), a uloží se při klepnutí.
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % abc.length]).join("");
    const href = "https://t.me/" + tgBot + "?start=ALOIZ-" + code;
    return h("a",{class:"btn primary small",href,target:"_blank",rel:"noopener",onclick:()=>{
      supabase.from("profiles").update({tg_code:code, tg_code_at:new Date().toISOString()}).eq("id", profile.id)
        .then(r => { if (r.error) toast(t("err.saveSql")); });
    }},t("tg.link"));
  }
  function messengerCode(){
    // Odkaz nese kód (ref), ale v Evropě ho Messenger nemusí předat – proto kód i ke zkopírování
    const chat = "https://m.me/" + fbPage;
    return h("div",{},
      h("p",{class:"note",style:"margin:0"},t("ms.codeNote")),
      h("div",{class:"addr",style:"font-size:20px;letter-spacing:.06em;margin-top:6px"}, fbCode),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"},
        h("a",{class:"btn primary small",href:chat + "?ref=" + encodeURIComponent(fbCode),target:"_blank",rel:"noopener",onclick:()=>{
          try{ navigator.clipboard.writeText(fbCode); }catch{} }},t("ms.open")),
        h("button",{class:"btn ghost small",onclick:()=>copyText(fbCode,t("ms.copied"))},t("ms.copy"))));
  }
  // Odhlášení až po potvrzení v okénku, aby se nikdo neodhlásil omylem (uživatel 16. 12.)
  // Jedu bomby: po vyčerpání denní pojistky (20 Lojzíků za den) okénko, že AI zase pojede zítra; jednou za den (uživatel 17. 12.)
  function dayCapDlg(){
    const today = new Date().toDateString();
    try{ if (localStorage.getItem("aloiz-daycap") === today) return; localStorage.setItem("aloiz-daycap", today); }catch{}
    if (document.querySelector(".dlgwrap")) return;
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"dc-h"},
        h("div",{class:"dlgico"}, svg(ICON.info)),
        h("div",{class:"dlgq",id:"dc-h"}, t("loj.dayCap")),
        h("div",{class:"dlgttl"}, t("loj.dayNote")),
        h("div",{class:"dlgbtns"}, h("button",{class:"btn primary",onclick:close}, t("close")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn").focus();
  }
  // Testovací období Google Play (lib/open-modules.ts): po otevření jednou řekne, že jsou k dispozici všechny moduly, a vypíše je
  let testTimer = 0;
  // Značka zobrazené hlášky; nová přípona = hláška se všem ukáže znovu (22. 12. kvůli Kronice)
  const testMark = () => lojzik.openUntil + "-kronika";
  const testPending = () => !!session && !loading && !!lojzik?.openUntil && lojzik.openUntil >= todayIso()
    && state.children.length > 0 && lsGet("aloiz-testmode") !== testMark();
  function testDlg(){
    clearTimeout(testTimer);
    if (!testPending()) return;
    if (view.name !== "today" || busy || shareFlow || document.querySelector(".dlgwrap")){ testTimer = setTimeout(testDlg, 1500); return; }
    lsSet("aloiz-testmode", testMark());
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const bd = barDefs(), until = openUntilText();
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg testdlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"tm-h"},
        h("div",{class:"dlgq",id:"tm-h"}, t("test.title")),
        h("div",{class:"dlgttl"}, t("test.text", until)),
        h("div",{class:"testmods"}, ...MODS.filter(k => bd[k]).map(k => h("div",{class:"testmod"},
          h("span",{class:"modic"}, svg(bd[k].icon)),
          modTx(h("b",{}, bd[k].label), k)))),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); go({name:"modules"}); }}, t("test.open")),
          h("button",{class:"btn ghost",onclick:close}, t("close")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn").focus({preventScroll:true});
  }
  function askLogout(){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"lo-h"},
        h("div",{class:"dlgico"}, svg(ICON.user)),
        h("div",{class:"dlgq",id:"lo-h"}, t("acc.logoutQ")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:async()=>{ close(); await disablePush(true); dropSnapshot(); updateBadge(0); await supabase.auth.signOut(); }}, t("acc.logout")),
          h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".btn.ghost").focus();
  }
  function deleteAccount(){
    const wrap = h("div",{style:"margin-top:28px"});
    const btn = () => h("button",{class:"btn ghost small danger",onclick:ask}, svg(ICON.trash), t("acc.delete"));
    const ask = () => wrap.replaceChildren(h("div",{class:"card warncard"},
      h("b",{},t("acc.q")),
      h("p",{class:"note",style:"margin:6px 0 14px"},t("acc.text")),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},
        h("button",{class:"btn primary small",onclick:doDelete},t("acc.yes")),
        h("button",{class:"btn ghost small",onclick:()=>wrap.replaceChildren(btn())},t("acc.no")))));
    const doDelete = async () => {
      wrap.replaceChildren(h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("acc.deleting")));
      try{
        await disablePush(true);
        const r = await apiFetch("/api/account", {method:"DELETE"});
        if (!r.ok) throw new Error("http " + r.status);
        try{ localStorage.removeItem("aloiz-push-hint"); }catch{}
        dropSnapshot(); updateBadge(0);
        try{ await supabase.auth.signOut(); }catch{}
        toast(t("acc.deleted"));
      }catch(e){ console.error(e); toast(t("acc.fail")); wrap.replaceChildren(btn()); }
    };
    wrap.append(btn()); return wrap;
  }
  function notifySection(){
    const card = h("div",{});
    const st = {
      on: [h("p",{class:"note",style:"margin:0"},t("push.onA"), h("b",{},t("push.onB")), t("push.onC")),
        h("div",{class:"links"}, h("button",{onclick:testPush},t("push.test")), h("button",{onclick:()=>disablePush()},t("push.offBtn"))),
        pushTestBox()],
      off: [pushTestBox(),
        h("button",{class:"btn primary small",style:pushTest ? "margin-top:12px" : "margin:0",disabled:busy,onclick:enablePush},t("push.enable")),
        h("p",{class:"note",style:"margin:8px 0 0"},t("push.offHint"))],
      "ios-install": [h("p",{class:"note",style:"margin:0"},t("push.iosA"), h("b",{},t("push.iosShare")), t("push.iosB"), h("b",{},t("push.iosAdd")), t("push.iosC"))],
      denied: [h("p",{class:"note",style:"margin:0"},t("push.denied"))],
      unsupported: [h("p",{class:"note",style:"margin:0"},t("push.unsupported"))],
      unknown: [h("div",{class:"status",style:"margin:0"}, h("span",{class:"spin"}), t("push.checking"))],
    };
    if (!pushServer && pushState !== "unknown") card.append(h("p",{class:"note",style:"margin:0"},t("push.serverPending")));
    else card.append(...st[pushState].filter(Boolean));

    // Přepínače jsou uložené na účtu (co posílat). Dokud toto zařízení nemá upozornění zapnutá,
    // ukážou se zašedlé a neaktivní; uložené hodnoty se nemění.
    const live = pushServer && pushState === "on";
    // Text „Název|vysvětlení“: vysvětlení na novém řádku malým písmem (jazyk bez „|“ = jeden řádek)
    const opt = (id, text, on, time, onToggle, onTime) => { const [label, sub] = text.split("|"); return h("div",{class:"nopt" + (live ? "" : " dim")},
      h("input",{type:"checkbox",class:"switch",id,checked:on,disabled:!live,onchange:e=>onToggle(e.target.checked)}),
      h("label",{for:id}, label, sub ? h("small",{class:"noptsub"}, sub) : null),
      h("input",{type:"time",required:true,id:id+"-t",value:time,"aria-label":t("timeAria", label),disabled:!on || !live,onchange:e=>{ if (e.target.value) onTime(e.target.value); }})); };
    const m = profile.morning_on !== false, ev = !!profile.evening_on;
    const lead = profile.event_lead ?? 60;
    card.append(h("div",{style:"margin-top:14px"},
      opt("n-morning",t("push.morning"), m, profile.morning_time || "07:00",
        v=>{ saveNotify({morning_on:v}); render(); }, v=>saveNotify({morning_time:v})),
      opt("n-evening",t("push.evening"), ev, profile.evening_time || "19:00",
        v=>{ saveNotify({evening_on:v}); render(); }, v=>saveNotify({evening_time:v})),
      opt("n-pending",t("push.pending"), profile.pending_on !== false, profile.pending_time || "18:00",
        v=>{ saveNotify({pending_on:v}); render(); }, v=>saveNotify({pending_time:v})),
      opt("n-weekly",t("push.weekly"), profile.weekly_on !== false, profile.weekly_time || "18:00",
        v=>{ saveNotify({weekly_on:v}); render(); }, v=>saveNotify({weekly_time:v})),
      h("div",{class:"nopt"}, h("label",{for:"n-lead"},t("push.lead")),
        leadPicker("n-lead", String(lead), [["0",t("push.noRemind")], ...TIMED_LEADS()], v=>saveNotify({event_lead:Number(v)}), false))),
      h("p",{class:"note",style:"margin:10px 0 0"},t("push.note")));
    const sum = pushState === "on" ? t("push.sumOn", profile.morning_on !== false ? (profile.morning_time || "07:00") : "") : t("push.sumOff");
    return fold("push",t("push.title"), sum, card);
  }
  // Připomenutí předem, v minutách. U celodenních položek jde o minuty před půlnocí toho dne,
  // takže 360 = večer předem v 18:00, 1800 = dva dny předem v 18:00, -420 = v ten den v 7:00.
  function leadLabel(min){
    if (min >= 10080 && min % 10080 === 0){ const n = min/10080; return n + " " + t("unit.week", n); }
    if (min >= 1440 && min % 1440 === 0){ const n = min/1440; return n + " " + t("unit.day", n); }
    if (min >= 60 && min % 60 === 0){ const n = min/60; return n + " " + t("unit.hour", n); }
    return t("lead.min", min);
  }
  const TIMED_LEADS = () => [5,15,30,60,120,1440,10080].map(m => [String(m), t("lead.before", leadLabel(m))]);
  const dayLead = days => String((days - 1) * 1440 + 360);
  const ALLDAY_LEADS = () => [["-420",t("lead.dayOf")], [dayLead(1),t("lead.eveBefore")], [dayLead(2),t("lead.daysBefore", 2)], [dayLead(7),t("lead.weekBefore")]];
  const MAX_LEAD = 365 * 1440;

  // Celodenní položka: kolik dní předem a v kolik (minuty před půlnocí ↔ den a čas)
  const leadDay = n => { const days = Math.ceil(n / 1440) || 0; return {days, time: minHm(days * 1440 - n)}; };
  const dayLeadAt = (days, time) => String(days * 1440 - hmMin(time));
  /** Vlastní připomínka: číslo a jednotka (5 minut až klidně 5 týdnů). Mění se hned, bez potvrzování. Bez času i vlastní hodina. */
  function leadCustom(id, value, allDay, onPick, hidden, menu){
    const units = allDay ? [[1,"unit.day"],[7,"unit.week"]]
      : [[1,"unit.minute"],[60,"unit.hour"],[1440,"unit.day"],[10080,"unit.week"]];
    const at = allDay ? leadDay(Number(value)) : null;
    const timeIn = allDay ? h("input",{type:"time",required:true,id:id+"-t",value:at.time,"aria-label":t("f.time"),onchange:()=>commit()}) : null;
    // Text kolem pole s časem („předem, v [18:00]“)
    const around = key => { const [a, b] = t(key, "|").split("|"); return [h("span",{class:"leadat"}, a.trim(), timeIn, b?.trim() || null)]; };
    const same = !!at && at.days <= 0;
    let n0 = allDay ? at.days : Number(value) > 0 ? Number(value) : 3 * 1440, unitV = 1;
    for (const [m] of [...units].reverse()) if (n0 % m === 0){ n0 /= m; unitV = m; break; }
    const num = h("input",{type:"number",id:id+"-n",min:1,max:999,step:1,inputmode:"numeric",value:n0,"aria-label":t("lead.howMany")});
    const count = () => Math.round(Number(num.value)) || 0;
    const commit = () => {
      if (allDay && !timeIn.value) return;
      if (same) return onPick(dayLeadAt(0, timeIn.value));
      if (count() < 1) return;
      onPick(allDay ? dayLeadAt(Math.min(count() * unitV, 365), timeIn.value) : String(Math.min(count() * unitV, MAX_LEAD)));
    };
    const opts = () => units.map(([m, k]) => [m, t(k, count())]);
    const unit = menu ? menuField(id+"-u", t("lead.unit"), opts(), unitV, "", v => { unitV = v; commit(); })
      : h("select",{id:id+"-u","aria-label":t("lead.unit"),onchange:e=>{ unitV = Number(e.target.value); commit(); }}, opts().map(([m, l]) => h("option",{value:m,selected:m===unitV}, l)));
    num.addEventListener("input", () => { if (menu) unit.querySelector(".selval").textContent = opts().find(o => o[0] === unitV)[1];
      else { opts().forEach(([, l], i) => { unit.options[i].textContent = l; }); unit._sync(); } });
    num.addEventListener("change", commit);
    const row = h("div",{class:"leadcustom",hidden:!!hidden}, same ? around("lead.dayOf") : [num, unit, ...(allDay ? around("lead.beforeAt18") : [h("span",{}, t("lead.beforeWord"))])]);
    row._commit = commit; row._num = num;
    return row;
  }
  /** Výběr připomínky: rychlé volby a „Vlastní…“ (Nastavení > Upozornění). */
  function leadPicker(id, value, presets, onPick, allDay){
    const custom = !presets.some(([v]) => v === value);
    const row = leadCustom(id, value, allDay, onPick, !custom);
    const sel = h("select",{id,onchange:e=>{
      const v = e.target.value;
      row.hidden = v !== "custom";
      if (v === "custom"){ row._commit(); row._num.focus(); row._num.select(); } else onPick(v);
    }}, [...presets, ["custom",t("lead.custom")]].map(([v,l]) => h("option",{value:v,selected:custom ? v === "custom" : v === value},l)));
    return h("div",{class:"leadpick"}, sel, row);
  }
  /** Název jedné připomínky („1 den předem“, „Večer předem v 18:00“) */
  function leadName(n, allDay){
    if (allDay){
      const {days, time} = leadDay(n), hm = time.replace(/^0/, "");
      if (days <= 0) return n === -420 ? t("lead.dayOf") : t("lead.dayOf", hm);
      return n === 360 ? t("lead.eveBefore") : leadLabel(days * 1440) + " " + t("lead.beforeAt18", hm);
    }
    return n === 0 ? t("lead.atStart") : t("lead.before", leadLabel(n));
  }
  /** Připomínky se vážou na to, jestli má záznam čas: když se to změní, vrátí se na výchozí (vypnuté zůstane). */
  const remindReset = it => { const timed = !!it.time; return () => { if (!!it.time !== timed && it.remind && it.remind !== "off"){ it.remind = ""; it._cust = ""; } }; };
  /**
   * Upozornění u záznamu (uživatel 15. 12.): víc připomínek, každá jako tlačítko s napsanou hodnotou.
   * Uloženo v items.remind jako minuty oddělené čárkou („1440,60“), "" = podle nastavení, "off" = bez upozornění.
   */
  function remindField(it, idp){
    const timed = !!it.time;
    const raw = (it.remind || "").trim();
    const list = raw && raw !== "off" ? [...new Set(raw.split(",").map(x => x.trim()).filter(x => /^-?\d+$/.test(x)))] : [];
    const lead = profile?.event_lead ?? 60;
    const defText = timed ? t("lead.default", lead ? t("lead.before", leadLabel(lead)) : t("lead.noRemindLow")) : t("lead.morningOnly");
    const presets = timed ? [["0",t("lead.atStart")], ...TIMED_LEADS()] : ALLDAY_LEADS();
    const name = v => presets.find(([p]) => p === v)?.[1] || leadName(Number(v), !timed);
    // Hodnota platí hned, překreslí se až po klepnutí: jinak by se při odchodu z pole ztratilo klepnutí na další tlačítko
    const put = (arr, cust) => {
      it.remind = [...new Set(arr)].sort((a, b) => Number(b) - Number(a)).slice(0, 5).join(",");
      it._cust = cust || ""; setTimeout(render, 0);
    };
    const custInit = timed ? String(3 * 1440) : dayLead(3), OWN = "own", dayInit = dayLeadAt(0, "09:00");
    const isDayOf = v => !timed && leadDay(Number(v)).days <= 0;
    // Bez času jde zvolit i vlastní hodina v ten den (uživatel 23. 12.)
    const tail = [null, timed ? null : [OWN, t("lead.dayOfOwn")], ["custom", t("lead.custom")]].filter((x, k) => x || !k);
    const btn = (id, icon, text, cls, opts, cur, onPick, side) => appMenu(id, t("f.remind") + ": " + text, [svg(ICON[icon]), h("span",{}, text)], side ? "optmain" : "optbtn" + cls, opts, cur, onPick, side);
    const btns = [];
    if (!list.length){
      const text = raw === "off" ? t("lead.off") : defText;
      btns.push(btn(idp+"-remind", "bell", text, "", [["",defText], ["off",t("lead.off")], null, ...presets, ...tail], raw === "off" ? "off" : "", v => {
        if (v === "custom") return put([custInit], custInit);
        if (v === OWN) return put([dayInit], dayInit);
        if (v === "" || v === "off"){ it.remind = v; it._cust = ""; return; }
        put([v]);
      }));
    } else {
      list.forEach((cur, k) => {
        const rest = list.filter(x => x !== cur);
        const opts = [...presets.filter(([p]) => !rest.includes(p)), ...(presets.some(([p]) => p === cur) ? [] : [[cur, name(cur)]]), ...tail];
        // Křížek vpravo upozornění rovnou odebere (uživatel 23. 12.)
        btns.push(btn(idp+"-remind"+(k ? k : ""), "bell", name(cur), "", opts, cur, v => {
          if (v === "custom" || v === OWN){ const val = isDayOf(cur) === (v === OWN) ? cur : v === OWN ? dayInit : custInit; return put([...rest, val], val); }
          put([...rest, v]);
        }, h("button",{type:"button",class:"optx","aria-label":t("rem.remove") + ": " + name(cur),title:t("rem.remove"),onclick:()=>{ whoSelOpen = ""; put(rest); }}, svg(ICON.close))));
        if (it._cust === cur) btns.push(leadCustom(idp+"-remc", cur, !timed, v => put([...rest, v], v), false, true));
      });
      if (list.length < 5) btns.push(btn(idp+"-remadd", "plus", t("rem.add"), " empty optadd", [...presets.filter(([p]) => !list.includes(p)), ...tail], "", v => {
        if (v === "custom") return put([...list, custInit], custInit);
        if (v === OWN) return put([...list, dayInit], dayInit);
        put([...list, v]);
      }));
    }
    return h("div",{class:"full optwrap optrem"}, ...btns);
  }
  function pushHint(){
    // „Teď ne“ se pamatuje v účtu, takže se nabídka neukáže znovu po přihlášení ani na jiném zařízení
    let dismissed = !!session?.user?.user_metadata?.aloiz_push_hint;
    try{ dismissed = dismissed || localStorage.getItem("aloiz-push-hint") === "1"; }catch{}
    if (dismissed || !pushServer || !["off","ios-install"].includes(pushState)) return null;
    const hide = async () => {
      try{ localStorage.setItem("aloiz-push-hint","1"); }catch{}
      render();
      const r = await supabase.auth.updateUser({data:{aloiz_push_hint:"1"}});
      if (!r.error && r.data?.user) session = {...session, user: r.data.user};
    };
    return h("div",{class:"card sec"}, h("div",{class:"eyebrow"},t("push.hintTitle")),
      h("p",{style:"margin:8px 0 14px;line-height:1.45"},t("push.hintText")),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"},
        h("button",{class:"btn primary small",onclick:()=> pushState === "off" ? enablePush() : go({name:"settings"})}, pushState === "off" ? t("push.enable") : t("push.howTo")),
        h("button",{class:"btn small",style:"background:transparent",onclick:hide},t("notNow"))));
  }
  // Spojení dvakrát zapsaného člena (např. oba rodiče zapsali stejné dítě): vše od c přejde na vybraného, c zmizí
  function mergeControls(c, others){
    const wrap = h("div",{class:"mergebox"});
    const show = () => wrap.replaceChildren(h("button",{type:"button",class:"linkbtn",onclick:ask}, t("fam.twiceQ")));
    const ask = () => {
      const sel = h("select",{id:"m"+c.id,"aria-label":t("fam.mergeWith")}, h("option",{value:""},t("fam.mergeWith")), others.map(x => h("option",{value:x.id}, nm(x))));
      wrap.replaceChildren(h("p",{class:"note",style:"margin:0 0 8px"}, t("fam.mergeHint", nm(c))), sel,
        h("div",{style:"display:flex;gap:8px;margin-top:10px"},
          h("button",{class:"btn primary small",onclick:()=>{ const x = child(sel.value); if (x) mergeMembers(x, c); else sel.focus(); }}, t("fam.merge")),
          h("button",{class:"btn small",style:"background:transparent",onclick:show}, t("cancel"))));
    };
    show(); return wrap;
  }
  function confirmDelete(c, iconOnly, qBox){
    const wrap = h("div",{});
    // qBox: dotaz se ukáže tam (koš zůstane na místě), jinak místo tlačítka
    const ask = () => { (qBox || wrap).replaceChildren(h("span",{class:"note",style:"margin-inline-end:10px"},t("fam.delQ", c.name)),
      h("button",{class:"btn ghost small",onclick:async()=>{
        // Společné dítě: druhá domácnost si napřed nechá svou kopii, ať o své zápisy nepřijde
        for (const x of coOf(c).filter(x => x.home)) if (!(await unshareChild(c, x.family_id))) return;
        coKids = coKids.filter(x => x.child_id !== c.id);
        state.children = state.children.filter(x=>x.id!==c.id); state.items.filter(i=>isAnn(i) && i.pay?.member===c.id).forEach(annDrop); state.items = state.items.filter(i=>i.childId!==c.id); if(filter===c.id) filter="all"; save(); render(); }},t("yes")),
      h("button",{class:"btn small",style:"background:transparent",onclick:()=>{ if (qBox) qBox.replaceChildren(); else wrap.replaceChildren(btn()); }},t("no"))); };
    const btn = () => iconOnly ? h("button",{class:"iconbtn bare famdel","aria-label":t("remove"),title:t("remove"),onclick:ask}, svg(ICON.trash))
      : h("button",{class:"btn ghost small",onclick:ask}, svg(ICON.trash), t("remove"));
    wrap.append(btn()); return wrap;
  }

  // ---------- úvodní prohlídka ----------
  // Ukáže se jednou po prvním přihlášení (pak vítání). Znovu ji jde spustit z Nastavení.
  let tourIdx = 0, tourDir = 1;
  const TOUR_ICON = {
    wa:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 19.5l1.2-3.9A8 8 0 1 1 8.6 18.4z"/><path d="M9.2 9.3c.3 2.3 2 4.3 4.6 5.2l1.2-1.2 1.8.9"/></svg>',
    school:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 5l9 4.5-9 4.5z"/><path d="M7 11.5v4c1.4 1.3 3 2 5 2s3.6-.7 5-2v-4M21 9.5V14"/></svg>',
  };
  function startTour(from){ tourIdx = 0; tourDir = 1; go({name:"tour", from}); }
  function tourSlides(){
    const found = (col, title, when, k) => h("div",{class:"tfound",style:"--k:"+k}, h("i",{style:"background:"+mc(col)}), h("span",{}, title), when ? h("small",{}, when) : null);
    const ways = (icon, names) => h("div",{class:"tart"}, h("div",{class:"tways"}, names.map((n, i) => h("div",{class:"tway",style:"--k:"+(i + 1)}, svg(icon), h("div",{}, h("b",{}, n))))));
    const s = [
      { art: h("div",{class:"tart"},
          h("div",{class:"tpaper"}, h("i"), h("i"), h("i",{style:"width:62%"}), h("i"), h("i",{style:"width:44%"}), h("span",{class:"tscan"})),
          h("div",{class:"tfounds"},
            found(mc(COLORS[1]), t("tour.ex.trip"), t("tour.ex.tripWhen"), 1),
            found(mc(COLORS[2]), t("tour.ex.bring"), "", 2),
            found(mc(COLORS[0]), t("tour.ex.meet"), t("tour.ex.meetWhen"), 3))), h:t("tour.c1h"), p:t("tour.c1p") },
      { art: ways(ICON.cal, ["Google", "Apple", "Outlook"]), h:t("tour.c2h"), p:t("tour.c2p") },
      schoolOn() ? { art: ways(TOUR_ICON.school, ["Bakaláři", "EduPage", "Škola OnLine", "Twigsee"]), h:t("tour.c3h"), p:t("tour.c3p") } : null,
      { art: ways(ICON.meal, ["Strava.cz", "iCanteen", "MobilKredit"]), h:t("tour.c4h"), p:t("tour.c4p") },
    ].filter(Boolean);
    // Kde co nastavíš: e-mail, WhatsApp, školní systémy a kalendář v telefonu. Cesta ≡ > Nastavení > sekce
    // a náhled seznamu v Nastavení, kde je sekce zvýrazněná s kroužkem „sem klepni“. Jen to, co je na serveru zapnuté.
    const rows = [
      ["cal", t("feed.title"), ICON.cal],
      inboundAddress ? ["mail", t("mail.title"), ICON.mail] : null,
      waNumber || fbPage || tgBot ? ["wa", chatTitle(waNumber, fbPage, tgBot), TOUR_ICON.wa] : null,
      school?.configured === false || !schoolOn() ? null : ["school", t("sch.title"), TOUR_ICON.school],
    ].filter(Boolean);
    const setArt = key => {
      const row = rows.find(r => r[0] === key);
      return h("div",{class:"tart"},
        h("div",{class:"tpath"},
          h("span",{class:"tstep",style:"--k:0"}, svg(ICON.menu)), h("i",{class:"tarrow",style:"--k:1"}),
          h("span",{class:"tstep",style:"--k:2"}, t("set.title")), h("i",{class:"tarrow",style:"--k:3"}),
          h("span",{class:"tstep on",style:"--k:4"}, row[1])),
        h("div",{class:"tset"}, rows.map(r => h("div",{class:"tsetrow" + (r[0] === key ? " on" : "")},
          svg(r[2]), h("b",{}, r[1]), r[0] === key ? h("span",{class:"ttap"}) : svg(ICON.next)))));
    };
    // Slajdy v pořadí e-mail, WhatsApp, školy, kalendář; seznam v náhledu je seřazený jako v Nastavení
    for (const key of ["mail","wa","school","cal"].filter(k => rows.some(r => r[0] === k))) s.push({ art: setArt(key), h:t("tour.set." + key + "H"), p:t("tour.set." + key + "P", rows.find(r => r[0] === key)[1]) });
    return s;
  }
  function tourEnd(){
    const to = view.from || (state.children.find(isSelf) ? {name:"welcome"} : {name:"today"});
    go(to);
  }
  function tourStep(d){
    const n = tourSlides().length, k = tourIdx + d;
    if (k < 0) return;
    if (k >= n){ tourEnd(); return; }
    tourDir = d; tourIdx = k; render();
  }
  function viewTour(){
    const slides = tourSlides(), sl = slides[Math.min(tourIdx, slides.length - 1)];
    const root = h("div",{class:"tour"},
      header(tourIdx ? h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>tourStep(-1)}, svg(ICON.back)) : h("span"),
        tourIdx < slides.length - 1 ? h("button",{class:"tskip",onclick:tourEnd}, t("skip")) : h("span")),
      h("div",{class:"tslide " + (tourDir < 0 ? "fromleft" : "fromright"),role:"group","aria-roledescription":"slide","aria-label":(tourIdx+1)+" / "+slides.length},
        sl.art,
        h("h1",{class:"h"}, sl.h),
        h("p",{class:"lead muted"}, sl.p)),
      h("div",{class:"tdots",role:"tablist"}, slides.map((_, k) => h("button",{class:"tdotbtn","aria-label":(k+1)+" / "+slides.length,"aria-current":k===tourIdx?"step":null,
        onclick:()=>{ tourDir = k < tourIdx ? -1 : 1; tourIdx = k; render(); }}, h("i")))));
    let x0 = null, y0 = 0;
    root.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
    root.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) tourStep((dx < 0) !== isRtl() ? 1 : -1); }, {passive:true});
    return root;
  }
  const onTourKey = e => { if (view.name !== "tour" || e.target?.closest?.("input,textarea,select")) return;
    if (e.key === "ArrowRight") tourStep(1); else if (e.key === "ArrowLeft") tourStep(-1); else if (e.key === "Escape") tourEnd(); };
  document.addEventListener("keydown", onTourKey);

  function viewWelcome(){
    const me = state.children.find(isSelf);
    if (!me) return viewToday();
    const nm = h("input",{type:"text",id:"w-name",value:me.name,oninput:e=>{ me.name = e.target.value; },
      onchange:e=>{ me.name = e.target.value.trim() || myName(); save(); }});
    return h("div",{}, header(svg(LOGO), h("span")),
      h("section",{style:"margin-top:32px"}, h("div",{class:"eyebrow"},t("welcome.eyebrow")),
        h("h1",{class:"h",style:"margin-top:8px"},t("welcome.h")),
        h("p",{class:"lead muted"},t("welcome.text"))),
      h("div",{class:"card",style:"margin-top:24px"},
        h("div",{style:"display:flex;align-items:center;gap:14px"}, h("span",{class:"dot",style:"width:14px;height:14px;border-radius:7px;background:"+mc(me.color)}),
          h("div",{style:"flex:1"}, fl(t("welcome.name"), nm))),
        h("div",{class:"f"},t("color")),
        h("div",{class:"swatches",role:"group","aria-label":t("welcome.color")}, COLORS.map(col => h("button",{class:"sw","aria-label":t("color"),"aria-pressed":String(me.color===col),style:"background:"+mc(col),
          onclick:()=>{ me.color = col; save(); render(); }})))));
  }

  function viewDone(v){
    const memberIds = Array.isArray(v.member) ? v.member : null;
    const mem = typeof v.member === "string" && v.member ? child(v.member) : null;
    const list = state.items.filter(i => doneTask(i) && (memberIds
      ? memberIds.some(id => forMember(i, id))
      : !mem || forMember(i, mem.id)))
      .sort((a,b) => (b.date||"0").localeCompare(a.date||"0") || (b.createdAt||0)-(a.createdAt||0));
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("done") + (mem ? " · " + nm(mem) : "")),
      h("p",{class:"note",style:"margin:8px 0 0"},t("done.sub")));
    const sec = h("section",{class:"sec"});
    if (!list.length) sec.append(h("p",{class:"empty"},t("done.empty")));
    list.forEach(i => sec.append(itemRow(i,{showChild: !mem && state.children.length>1, showDate:true})));
    root.append(sec);
    if (list.length > 1 && !ro()){
      const wrap = h("div",{class:"sec"});
      const ask = () => wrap.replaceChildren(h("span",{class:"note",style:"margin-inline-end:10px"},t("done.clearQ", list.length)),
        h("button",{class:"btn ghost small danger",onclick:()=>{ const ids = new Set(list.map(i=>i.id)); state.items = state.items.filter(i=>!ids.has(i.id)); save(); toast(t("deleted")); render(); }},t("yes")),
        h("button",{class:"btn small",style:"background:transparent",onclick:()=>wrap.replaceChildren(btn())},t("no")));
      const btn = () => h("button",{class:"btn ghost small",onclick:ask}, svg(ICON.trash), t("done.clear"));
      wrap.append(btn()); root.append(wrap);
    }
    return root;
  }

  function viewSource(v){
    const from = v.from || {name:"today"};
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(from)}, svg(ICON.back)), h("span")));
    if (!v.id){ root.append(h("p",{class:"empty"},t("src.notFound"))); return root; }
    const src = sourceCache.get(v.id);
    if (!src){
      root.append(h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("src.loading")));
      if (!v.loading){ v.loading = true; loadSource(v.id).then(x => { if (view !== v) return; if (!x) v.missing = true; render(); }); }
      if (v.missing){ root.replaceChildren(root.firstChild, h("p",{class:"empty"},t("src.loadFail"))); }
      return root;
    }
    const when = new Date(src.created_at);
    root.append(h("div",{class:"eyebrow",style:"margin-top:12px"}, t("src.eyebrow", fullDate(when))),
      h("h1",{class:"h",style:"margin-top:6px;overflow-wrap:anywhere"}, srcTitle(src.label) || t("src.msg")));
    // Zašifrovaný klíčem jiného zařízení nebo jiného člena rodiny: otevřít ho tady nejde
    if (src.locked) root.append(h("div",{class:"card",style:"margin-top:16px"}, h("div",{class:"eyebrow"}, t("src.lockedTitle")),
      h("p",{class:"srctext"}, src.user_id && src.user_id !== session?.user?.id ? t("src.lockedOther") : t("src.lockedDevice"))));
    // Přečíst znovu: hned pod nadpisem, růžově (dole bylo schované)
    if (!ro() && !src.locked && (src.body || (src.files || []).length)) root.append(h("button",{class:"btn primary small",style:"margin-top:14px",disabled:busy,onclick:()=>reread(src)}, svg(ICON.file), t("src.reread")));
    if (src.note) root.append(h("div",{class:"card",style:"margin-top:16px"}, h("div",{class:"eyebrow"},t("src.yourNote")), h("p",{class:"srctext"}, src.note)));
    const files = src.files || [];
    if (files.length){
      const g = h("div",{class:"srcfiles"});
      files.forEach(f => { const u = src.urls[f.path]; if (!u) return;
        g.append(f.type === "application/pdf"
          ? h("a",{class:"btn ghost small",href:u,target:"_blank",rel:"noopener"}, svg(ICON.file), t("src.openPdf") + (f.name ? " · " + f.name : ""))
          : h("a",{href:u,target:"_blank",rel:"noopener","aria-label":t("src.openPhoto")}, h("img",{src:u,alt:f.name||t("src.photoAlt")}))); });
      root.append(g);
    }
    if (src.body) root.append(h("div",{class:"card",style:"margin-top:16px"}, h("div",{class:"eyebrow"}, src.kind === "email" ? t("src.emailText") : t("src.msgText")), h("p",{class:"srctext"}, src.body)));
    const items = state.items.filter(i => i.sourceId === v.id);
    if (items.length){
      const sec = h("section",{class:"sec"}, h("div",{class:"eyebrow"},t("src.savedFrom")));
      items.forEach(i => sec.append(itemRow(i,{showChild: state.children.length>1, showDate:true})));
      root.append(sec);
    }
    return root;
  }

  // Přečíst zdroj znovu (např. omylem zahozenou zprávu ze školy). Co už v kalendáři je, se znovu neuloží.
  async function reread(src){
    // Hned zpátky na Dnes s řádkem nahoře (stažení fotek ze zdroje chvíli trvá)
    const job = anon() ? null : bgStart(t("bg.text"));
    if (job) go({name:"today"});
    try{
      const files = [];
      for (const f of src.files || []){
        const u = src.urls[f.path]; if (!u) continue;
        const b = await (await fetch(u)).blob();
        files.push(new File([b], f.name || "soubor", {type: f.type || b.type}));
      }
      await extract({text: src.body || "", note: src.note || "", files, source: src.label, voice: src.kind === "hlas", sourceId: src.id,
        review: ["bakalari", "edupage", "skolaonline", "twigsee"].includes(src.kind), job});
    }catch(e){ console.error(e); if (job) bgFail(job, () => reread(src)); else toast(t("aiErr.failed")); }
  }
  // ---------- hledání a archiv ----------
  // Bez diakritiky a velkých písmen: „schuzka“ najde „Schůzka“
  const plain = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase();
  let archive = null, archiveLoading = false; // nahrané zdroje: {list, thumbs, at, error}
  const lockThumbs = new Map(); // náhledy odemčených fotek (cesta → blob URL)
  async function loadArchive(force){
    if (archiveLoading || (archive && !force && Date.now() - archive.at < 5 * 60 * 1000)) return;
    if (offline){ if (!archive) archive = {list:[], thumbs:{}, at:0, error:true}; return; }
    archiveLoading = true;
    try{
      let r = await supabase.from("sources").select("id,user_id,kind,label,note,body,files,enc,created_at").order("created_at", {ascending:false}).limit(300);
      if (r.error) r = await supabase.from("sources").select("id,kind,label,note,body,files,created_at").order("created_at", {ascending:false}).limit(300);
      if (r.error) throw r.error;
      const list = r.data || [], thumbs = {};
      // Zašifrované zdroje: text odemkneme kvůli hledání, náhled fotky jen u pár nejnovějších (stahuje se celý soubor)
      let shown = 0;
      for (const s of list){
        if (!s.enc) continue;
        const open = await openSource(s).catch(() => ({locked: true}));
        delete s.enc;
        if (!open || open.locked){ s.locked = true; continue; }
        s.body = open.body; s.note = open.note;
        s.files = (s.files || []).map((f, k) => ({...f, name: open.names[k] || ""}));
        const img = s.files.find(f => String(f.type || "").startsWith("image/"));
        if (!img || shown >= 12) continue;
        shown++;
        if (lockThumbs.has(img.path)){ thumbs[img.path] = lockThumbs.get(img.path); continue; }
        const d = await supabase.storage.from("sources").download(img.path);
        if (!d.error && d.data){ try{ const u = URL.createObjectURL(await open.file(d.data, img.type)); lockThumbs.set(img.path, u); thumbs[img.path] = u; }catch{} }
      }
      const paths = list.slice(0, 80).filter(s => !s.files?.some(f => f.enc)).map(s => (s.files || []).find(f => String(f.type || "").startsWith("image/"))?.path).filter(Boolean);
      if (paths.length){
        const u = await supabase.storage.from("sources").createSignedUrls(paths, 3600);
        (u.data || []).forEach(x => { if (x.signedUrl) thumbs[x.path] = x.signedUrl; });
      }
      archive = {list, thumbs, at: Date.now()};
    }catch(e){ console.error(e); archive = {list:[], thumbs:{}, at: Date.now(), error:true}; }
    archiveLoading = false;
    renderResults();
  }
  function renderResults(){ const res = document.getElementById("s-res"); if (res && view.name === "search") fillResults(res, view); }
  function viewSearch(v){
    loadArchive();
    const input = h("input",{type:"search",id:"s-q",value:v.q || "",placeholder:t("search.ph"),autocomplete:"off",enterkeyhint:"search","aria-label":t("search.title"),
      oninput:e=>{ v.q = e.target.value; renderResults(); },
      onkeydown:e=>{ if (e.key === "Enter") e.target.blur(); }});
    const res = h("div",{id:"s-res","aria-live":"polite"});
    fillResults(res, v);
    if (!v.focused){ v.focused = true; setTimeout(() => document.getElementById("s-q")?.focus(), 60); }
    return h("div",{}, header(backBtn(), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("search.title")),
      h("label",{class:"searchbox"}, svg(ICON.search), input),
      res);
  }
  // Úryvek textu kolem nalezeného slova
  function snippet(text, word){
    const s = String(text || "").replace(/\s+/g, " ").trim(); const at = plain(s).indexOf(word);
    if (at < 0) return "";
    const a = Math.max(0, at - 40), b = Math.min(s.length, at + word.length + 60);
    return (a ? "…" : "") + s.slice(a, b) + (b < s.length ? "…" : "");
  }
  function fillResults(res, v){
    const words = plain(v.q).trim().split(/\s+/).filter(Boolean);
    res.replaceChildren();
    if (!words.length){
      // Prázdné hledání: archiv všeho, co se kdy nahrálo, vyfotilo nebo přeposlalo
      // Popis Archivu a vedle něj Koš na jednom řádku
      res.append(h("h2",{class:"subhead"}, t("arch.title")),
        h("div",{class:"archhead"}, h("p",{class:"note"}, t("arch.note")), trashLink()),
        archiveList(archive?.list || []));
      return;
    }
    const hit = text => { const p = plain(text); return words.every(w => p.includes(w)); };
    const td = todayIso();
    const who = c => c ? nm(c) + " " + c.name + " " + (c.nicks || "") : "";
    const showChild = state.children.length > 1;
    const found = state.items.filter(i => !isGift(i) && hit([i.title, i.place, i.note, i.source, who(child(i.childId)), groupLabel(i) || ""].join(" "))).map(i => {
      // Opakovaná akce: nejbližší termín od dneška (nebo poslední, když už skončila)
      if (!isRepeat(i.repeat) || !i.date || i.date >= td) return i;
      const d = nextOccurrence(i.repeat, i.date, td, i.until, i.skip||[]);
      return d ? {...i, date:d, _base:i, _occ:d} : i;
    });
    const upcoming = found.filter(i => !doneTask(i) && (!i.date || i.date >= td)).sort((a,b) => (a.date || "9999").localeCompare(b.date || "9999") || byTime(a,b));
    const past = found.filter(i => !upcoming.includes(i)).sort((a,b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt||0) - (a.createdAt||0));
    const srcs = (archive?.list || []).filter(s => hit([s.label, s.note, s.body, (s.files || []).map(f => f.name).join(" ")].join(" ")));
    const list = (title, arr) => {
      const sec = h("section",{class:"sec"}, h("div",{class:"eyebrow",style:"padding-bottom:4px"}, title + " · " + arr.length));
      arr.slice(0, 80).forEach(i => {
        sec.append(itemRow(i, {showChild, showDate: !!i.date}));
        if (i.sourceId) sec.append(h("button",{class:"srclink",onclick:()=>go({name:"source", id:i.sourceId, from:v})}, svg(ICON.file), t("search.original")));
      });
      return sec;
    };
    if (upcoming.length) res.append(list(t("search.upcoming"), upcoming));
    if (past.length) res.append(list(t("search.past"), past));
    if (srcs.length){
      const sec = h("section",{class:"sec"}, h("div",{class:"eyebrow",style:"padding-bottom:4px"}, t("search.inSources") + " · " + srcs.length));
      srcs.slice(0, 50).forEach(s => sec.append(sourceRow(s, snippet([s.body, s.note].join(" "), words[0]))));
      res.append(sec);
    }
    if (!found.length && !srcs.length) res.append(h("p",{class:"empty"}, t("search.none", v.q.trim())));
    if (offline || archive?.error) res.append(h("p",{class:"note",style:"margin-top:18px"}, t("search.noSources")));
  }
  let archOpen = null; // rozbalené měsíce v Archivu
  function archiveList(list){
    const sec = h("section",{class:"sec",style:"margin-top:14px"});
    if (!archive) sec.append(h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("src.loading")));
    else if (archive.error) sec.append(h("p",{class:"empty"}, offline ? t("off.needNet") : t("arch.fail")));
    else if (!list.length) sec.append(h("p",{class:"empty"}, t("arch.empty")));
    else {
      // Po měsících pod rozbalovacím tlačítkem; nejnovější měsíc je rozbalený (uživatel 1. 12.)
      const months = [];
      list.forEach(s => { const d = new Date(s.created_at); const key = d.getFullYear() + "-" + d.getMonth();
        let g = months[months.length-1]; if (!g || g.key !== key){ g = {key, name: monthYear(d), list: []}; months.push(g); }
        g.list.push(s); });
      if (!archOpen) archOpen = new Set([months[0].key]);
      months.forEach(g => {
        const open = archOpen.has(g.key);
        sec.append(h("button",{type:"button",class:"archmonth","aria-expanded":String(open),onclick:()=>{ open ? archOpen.delete(g.key) : archOpen.add(g.key); renderResults(); }},
          h("span",{class:"amname"}, g.name), h("span",{class:"muted cnt"}, String(g.list.length)), svg(ICON.chev)));
        if (open) sec.append(h("div",{class:"archlist"}, g.list.map(s => sourceRow(s))));
      });
    }
    return sec;
  }
  const KIND_ICON = {email:"mail", hlas:"mic", pdf:"file", foto:"cam", text:"pen"};
  function sourceRow(s, snip){
    const img = (s.files || []).find(f => String(f.type || "").startsWith("image/"));
    const thumb = img && archive?.thumbs[img.path];
    const n = state.items.filter(i => i.sourceId === s.id).length;
    const photos = (s.files || []).length;
    const open = () => go({name:"source", id:s.id, from:view}), title = srcTitle(s.label) || t("src.msg");
    const row = h("button",{class:"srcrow",onclick:open},
      h("span",{class:"srcthumb"}, thumb ? h("img",{src:thumb,alt:"",loading:"lazy"}) : svg(ICON[KIND_ICON[s.kind] || "file"])),
      h("span",{class:"srcmeta"}, h("b",{}, title),
        h("small",{}, [fullDate(new Date(s.created_at)), photos > 1 ? t("arch.files", photos) : "", t("arch.items", n)].filter(Boolean).join(" · ")),
        snip ? h("small",{class:"snip"}, snip) : null),
      svg(ICON.next));
    return ro() ? row : moduleRowActions(row, title, t("rc.show"), ICON.file, open, () => sourceDrop(s), [], t("src.delQ"));
  }
  // Smaže originál i se soubory; záznamy z něj zůstanou, jen už nemají odkaz na zdroj (v databázi on delete set null)
  async function sourceDrop(s){
    const r = await supabase.from("sources").delete().eq("id", s.id).select("id");
    if (r.error || !r.data.length){ toast(t("err.saveShort")); return; }
    const paths = (s.files || []).map(f => f.path).filter(Boolean);
    if (paths.length) supabase.storage.from("sources").remove(paths).then(x => { if (x.error) console.error("source files delete failed", x.error.message); });
    sourceCache.delete(s.id);
    if (archive) archive.list = archive.list.filter(x => x.id !== s.id);
    let n = 0; state.items.forEach(i => { if (i.sourceId === s.id){ i.sourceId = ""; n++; } });
    for (const x of [receipts?.list, subs?.list, cars?.logs].flatMap(l => l || [])) if (x.source_id === s.id) x.source_id = null;
    if (n) save();
    toast(t("deleted")); renderResults();
  }

  // ---------- účtenky a záruky (první verze 15. 12., zatím jen pro správce; tabulka receipts, supabase/uctenky.sql) ----------
  // AI při čtení zprávy pozná účtenku a uloží ji na serveru (lib/receipts.ts). Tady je seznam s hledáním, detail a úprava.
  let receipts = null; // {list, error} | null = načíst
  let receiptsRequest = 0;
  function invalidateReceipts(){ receipts = null; receiptsRequest++; }
  // Než dorazí odpověď /api/lojzik, platí zapamatovaná hodnota z minula (jinak by Účtenky v liště chyběly a + by poskočilo)
  const receiptsOn = () => lojzik ? !!(lojzik.admin || lojzik.receipts) : (() => { try{ return !!session?.user?.id && localStorage.getItem("aloiz-rc") === session.user.id; }catch{ return false; } })();
  async function loadReceipts(){
    const request = ++receiptsRequest;
    const r = await supabase.from("receipts").select("*").order("bought", {ascending:false, nullsFirst:false}).order("created_at", {ascending:false}).limit(1000);
    if (request !== receiptsRequest) return;
    receipts = r.error ? {list:[], error:true} : {list: r.data || []};
    render(); updateBadge(); fillLogos(); finishCheckIfEmpty();
  }
  // Logo značky (receipts.logo, supabase/uctenky-logo.sql): starším účtenkám ho jednou doplní AI na serveru
  let logosAsked = false;
  async function fillLogos(){
    if (logosAsked || ro() || !receipts || receipts.error) return;
    // Bez značky, nebo bez loga obchodu (receipts.shop_logo, supabase/uctenky-logo-obchod.sql)
    const miss = receipts.list.filter(r => (r.logo === "" || r.shop_logo === "") && (r.product || r.shop));
    if (!miss.length) return;
    logosAsked = true;
    try{
      const res = await apiFetch("/api/receipts/logos", {method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({list: miss.slice(0, 50).map(r => ({id:r.id, product:r.product, shop:r.shop}))})});
      if (!res.ok) return;
      const {logos = {}} = await res.json();
      for (const [id, x] of Object.entries(logos)){
        const r = receipts?.list.find(y => y.id === id); if (!r) continue;
        const patch = {};
        if (r.logo === "" && x.brand) patch.logo = x.brand;
        if (r.shop_logo === "" && x.shop) patch.shop_logo = x.shop;
        if (!Object.keys(patch).length) continue;
        Object.assign(r, patch); supabase.from("receipts").update(patch).eq("id", id).then(() => {}, () => {});
      }
      if (Object.keys(logos).length && ["receipts","receipt"].includes(view.name)) render();
    }catch(e){ console.warn(e); }
  }
  // Malé logo v seznamu: značka, když není (nebo se nenačte), logo obchodu, jinak taška
  function rcLogo(r){
    const list = [...new Set([r.logo, r.shop_logo].filter(Boolean))];
    if (!list.length) return svg(ICON.bag);
    let k = 0;
    const url = d => "/api/logo?v=4&d=" + encodeURIComponent(d);
    return h("img",{class:"rclogo",src:url(list[0]),alt:"",loading:"lazy",
      onerror:e=>{ k++; if (k < list.length) e.target.src = url(list[k]); else e.target.replaceWith(svg(ICON.bag)); }});
  }
  // Otevření účtenky ji označí jako zkontrolovanou a schválí ji.
  const rcUnchecked = () => receiptsOn() && receipts && !receipts.error ? receipts.list.filter(r => r.checked === false || r.approval_required) : [];
  // Otevřením detailu potvrdí uživatel účtenku, včetně účtenek čekajících na schválení.
  function rcSeen(r){
    if (ro()) return;
    if (r.approval_required) { rcApprove(r); return; }
    if (r.checked !== false) return;
    r.checked = true; updateBadge();
    supabase.from("receipts").update({checked: true}).eq("id", r.id).then(({error}) => {
      if (!error) return;
      console.error("receipt seen update failed", error.message);
      r.checked = false; updateBadge(); render();
    });
  }
  function rcApprove(r){
    approveModule("receipts", r);
  }
  const rcMoney = r => r.total == null ? "" : money(Number(r.total), r.currency || "CZK", locale());
  const rcDate = s => s ? new Date(s + "T12:00:00").toLocaleDateString(locale(), {day:"numeric", month:"numeric", year:"numeric"}) : "";
  // „záruka ještě 14 měsíců“, „záruka končí za 20 dní“, „záruka skončila“
  // short: bez slova záruka, když už stojí v popisku řádku
  function rcWarranty(r, short){
    if (!r.warranty || !r.warranty_until) return "";
    const td = todayIso();
    if (r.warranty_until < td) return t(short ? "rc.wOver" : "rc.wEnded");
    const days = Math.round((new Date(r.warranty_until + "T12:00:00") - new Date(td + "T12:00:00")) / 86400000);
    return days <= 60 ? t(short ? "rc.wLeftD" : "rc.wDays", days) : t(short ? "rc.wLeftM" : "rc.wMonths", Math.floor(days / 30.44));
  }
  const rcSoon = r => r.warranty && r.warranty_until && r.warranty_until >= todayIso() && r.warranty_until <= addDays(todayIso(), 60);
  function rcMatch(r, q){
    if (!q) return true;
    const hay = plain([r.shop, r.product, r.note, (r.lines || []).map(l => l.name).join(" "), r.bought || "", rcDate(r.bought), r.total != null ? String(r.total) : ""].join(" "));
    return plain(q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
  }
  function viewReceipts(v){
    if (!receipts) loadReceipts();
    const input = h("input",{type:"search",id:"rc-q",value:v.q || "",placeholder:t("rc.ph"),autocomplete:"off",enterkeyhint:"search","aria-label":t("rc.title"),
      oninput:e=>{ v.q = e.target.value; const res = document.getElementById("rc-res"); if (res) fillReceipts(res, v); },
      onkeydown:e=>{ if (e.key === "Enter") e.target.blur(); }});
    const res = h("div",{id:"rc-res","aria-live":"polite"});
    fillReceipts(res, v);
    return h("div",{}, ...exHead("receipts"),
      h("label",{class:"searchbox"}, svg(ICON.search), input),
      res);
  }
  function fillReceipts(res, v){
    res.replaceChildren();
    if (!receipts){ res.append(h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading"))); return; }
    if (receipts.error){ res.append(h("p",{class:"empty"}, t("rc.off"))); return; }
    if (!receipts.list.length){ res.append(h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:14px 0 0"}, t("rc.empty"))); return; }
    const list = receipts.list.filter(r => rcMatch(r, v.q));
    if (!list.length){ res.append(h("p",{class:"empty"}, t("rc.none"))); return; }
    // Hledání: kolik to dělá dohromady (jen ve stejné měně)
    if (v.q && list.length > 1){
      const cur = list[0].currency || "CZK";
      if (list.every(r => (r.currency || "CZK") === cur && r.total != null))
        res.append(h("p",{class:"note",style:"margin:12px 0 0"}, t("rc.sum", list.length, money(list.reduce((s, r) => s + Number(r.total), 0), cur, locale()))));
    }
    const sec = h("section",{class:"sec"});
    list.forEach(r => {
      const w = rcWarranty(r);
      const title = r.product || r.shop || t("rc.untitled");
      const from = {name:"receipts", q:v.q || ""};
      const open = () => { rcSeen(r); go({name:"receipt", id:r.id, from}); };
      const row = h("button",{class:"srcrow",onclick:open},
        h("span",{class:"srcthumb"}, rcLogo(r)),
        h("span",{class:"srcmeta"}, h("b",{}, r.checked === false ? h("i",{class:"revdot"}) : null, title),
          // Obchod tučně (přání uživatele), za ním datum a částka
          h("small",{}, ...(() => {
            const rest = [rcDate(r.bought), rcMoney(r)].filter(Boolean).join(" · ");
            const shop = r.shop && r.product ? r.shop : "";
            return shop ? [h("b",{class:"rcshopname"}, shop), rest ? " · " + rest : ""] : [rest];
          })()),
          w ? h("small",{style: rcSoon(r) ? "color:var(--alert);font-weight:600" : ""}, w) : null),
        svg(ICON.next));
      moduleRowActions(row, title, t("rc.show"), ICON.file, open,
        () => delReceipt({del:true, from}, r));
      sec.append(row);
    });
    res.append(sec);
  }
  function viewReceipt(v){
    const r = receipts?.list.find(x => x.id === v.id);
    if (!receipts) loadReceipts();
    const back = () => go(v.from || {name:"receipts"});
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span"));
    if (!r) return h("div",{}, top, receipts ? h("p",{class:"empty"}, t("rc.gone")) : h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading")));
    if (v.edit) return receiptForm(v, r, top);
    const row = (lab, val) => val ? h("div",{class:"rcrow"}, h("span",{class:"muted"}, lab), h("b",{}, val)) : null;
    const w = rcWarranty(r, true);
    // Skryté položky (v úpravě účtenky) se v přehledu neukazují
    const lines = (r.lines || []).filter(l => l.name && !l.hide);
    // Klepnutím na obchod se ukáže malé okénko s adresou prodejny, když ji AI z účtenky vyčetla
    const addr = String(r.shop_address || "").trim();
    const shopRow = r.shop ? h("div",{class:"rcrow"}, h("span",{class:"muted"}, t("rc.shop")),
      addr ? h("button",{class:"rcshop","aria-expanded":String(!!v.addr),onclick:()=>{ v.addr = !v.addr; render(); }}, r.shop, svg(ICON.pin)) : h("b",{}, r.shop)) : null;
    const addrBox = addr && v.addr ? h("div",{class:"rcaddr"}, svg(ICON.pin), h("div",{},
      h("div",{}, addr),
      h("a",{href:"https://mapy.cz/zakladni?q=" + encodeURIComponent([r.shop, addr].filter(Boolean).join(", ")),target:"_blank",rel:"noopener"}, t("rc.map")))) : null;
    return h("div",{}, top,
      h("h1",{class:"h",style:"margin-top:12px"}, r.product || r.shop || t("rc.untitled")),
      h("section",{class:"sec rcbox"},
        shopRow, addrBox, row(t("rc.date"), rcDate(r.bought)), row(t("rc.total"), rcMoney(r)),
        row(t("rc.warranty"), r.warranty && r.warranty_until ? t("rc.until", rcDate(r.warranty_until)) + " · " + w : t("rc.noW")),
        r.online ? row(t("rc.online"), t("rc.onlineYes")) : null),
      lines.length ? h("section",{class:"sec"}, h("div",{class:"subhead"}, t("rc.lines")),
        ...lines.map(l => h("div",{class:"rcline"}, h("span",{}, (l.qty && l.qty !== 1 ? l.qty + "× " : "") + l.name),
          l.price != null ? h("span",{class:"muted"}, money(Number(l.price), r.currency || "CZK", locale())) : null))) : null,
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:18px"},
        r.source_id ? h("button",{class:"btn ghost small",onclick:()=>go({name:"source", id:r.source_id, from:{name:"receipt", id:r.id, from:v.from}})}, svg(ICON.file), t("rc.source")) : null,
        // Přidat do auta (modul Auto): jen u dokladů kolem auta a jen když ho auto ještě nemá
        !ro() && carOn() && isCarDoc(r) ? (cars ? (inCar(r) ? null : h("button",{class:"btn ghost small",onclick:()=>receiptToCar(r)}, svg(ICON.car), t("car.fromRc"))) : (loadCars(), null)) : null,
        ro() ? null : h("button",{class:"btn ghost small",onclick:()=>{ v.edit = true; render(); }}, svg(ICON.pen), t("rc.edit")),
        ro() ? null : h("button",{class:"btn ghost small",onclick:()=>delReceipt(v, r)}, svg(ICON.trash), v.del ? t("rc.delSure") : t("rc.del"))));
  }
  function receiptForm(v, r, top){
    const inp = (id, val, type="text", extra={}) => h("input",{id, type, value: val ?? "", ...extra});
    const months = [0, 6, 12, 24, 36, 48, 60, 120];
    const cur = r.warranty ? (r.warranty_months || 24) : 0;
    if (!months.includes(cur)) months.push(cur);
    // Položky: zaškrtnuté se ukazují v přehledu účtenky, odškrtnuté (drobnosti) se skryjí
    if (!v.lines) v.lines = (r.lines || []).filter(l => l.name).map(l => ({...l}));
    const lineBox = v.lines.length ? h("div",{class:"rclines"},
      h("div",{class:"subhead"}, t("rc.lines")), h("p",{class:"note",style:"margin:4px 0 6px"}, t("rc.linesHint")),
      ...v.lines.map((l, k) => h("label",{class:"rclinechk"},
        h("input",{type:"checkbox",checked:!l.hide,onchange:e=>{ v.lines[k].hide = !e.target.checked; }}),
        h("span",{}, (l.qty && l.qty !== 1 ? l.qty + "× " : "") + l.name),
        l.price != null ? h("span",{class:"muted"}, money(Number(l.price), r.currency || "CZK", locale())) : null))) : null;
    return h("div",{}, top,
      h("h1",{class:"h",style:"margin-top:12px"}, t("rc.edit")),
      h("div",{class:"fields"},
        field(t("rc.product"), inp("rc-product", r.product), true),
        field(t("rc.shop"), inp("rc-shop", r.shop), true),
        "shop_address" in r ? field(t("rc.address"), inp("rc-addr", r.shop_address), true) : null,
        "logo" in r ? field(t("rc.logo"), inp("rc-logo", r.logo, "text", {placeholder:"philips.com", inputmode:"url", autocapitalize:"off"}), true) : null,
        "shop_logo" in r ? field(t("rc.shopLogo"), inp("rc-shoplogo", r.shop_logo, "text", {placeholder:"tesco.cz", inputmode:"url", autocapitalize:"off"}), true) : null,
        field(t("rc.date"), inp("rc-date", r.bought || "", "date")),
        field(t("rc.total") + " (" + (r.currency || "CZK") + ")", inp("rc-total", r.total ?? "", "number", {step:"0.01", inputmode:"decimal"})),
        field(t("rc.warranty"), h("select",{id:"rc-months"}, months.sort((a, b) => a - b).map(m => h("option",{value:m, selected:m === cur}, m ? t("rc.months", m) : t("rc.noW")))), true),
        field(t("rc.note"), h("textarea",{id:"rc-note",rows:2}, r.note || ""), true)),
      lineBox,
      h("div",{style:"display:flex;gap:8px;margin-top:18px"},
        h("button",{class:"btn primary",onclick:()=>saveReceipt(v, r)}, t("rc.save")),
        h("button",{class:"btn ghost",onclick:()=>{ v.edit = false; v.lines = null; render(); }}, t("cancel"))));
  }
  // Konec záruky: datum nákupu + měsíce (31. 1. + 1 měsíc = konec února), stejně jako na serveru (lib/receipts.ts)
  function rcUntil(date, months){
    if (!date || !months) return "";
    const [y, m, d] = date.split("-").map(Number);
    const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
  }
  const rcDomain = s => String(s || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0].slice(0, 80);
  async function saveReceipt(v, r){
    const val = id => document.getElementById(id)?.value ?? "";
    const months = Number(val("rc-months")) || 0, bought = val("rc-date") || null;
    const totalS = String(val("rc-total")).replace(",", ".").trim();
    const patch = {product: val("rc-product").trim().slice(0, 140), shop: val("rc-shop").trim().slice(0, 80), bought,
      total: totalS === "" || !isFinite(Number(totalS)) ? null : Number(totalS), note: val("rc-note").trim().slice(0, 500),
      warranty: months > 0, warranty_months: months || null, warranty_until: rcUntil(bought, months) || null,
      ...("shop_address" in r ? {shop_address: val("rc-addr").trim().slice(0, 200)} : {}),
      ...("logo" in r ? {logo: rcDomain(val("rc-logo"))} : {}),
      ...("shop_logo" in r ? {shop_logo: rcDomain(val("rc-shoplogo"))} : {}),
      ...(v.lines ? {lines: v.lines.map(l => l.hide ? {...l, hide: true} : (({hide, ...x}) => x)(l))} : {})};
    // Úkol „Končí záruka“ posuneme (nebo založíme, nebo zrušíme) podle nové záruky
    const task = r.task_id ? state.items.find(i => i.id === r.task_id) : null;
    const td = todayIso();
    let warn = patch.warranty_until && patch.warranty_until >= td ? addDays(patch.warranty_until, -30) : "";
    if (warn && warn < td) warn = td;
    const what = patch.product || patch.shop || t("rc.untitled");
    const tnote = [t("rc.until", rcDate(patch.warranty_until)), patch.shop, patch.total != null ? money(patch.total, r.currency || "CZK", locale()) : ""].filter(Boolean).join(" · ");
    if (warn && task && !task.done){ Object.assign(task, {date: warn, endDate: warn, title: t("rc.taskTitle", what), note: tnote}); }
    else if (warn && !task){
      const who = selfId() || state.children[0]?.id || "";
      if (who){
        const it = {id:uid(), type:"ukol", title:t("rc.taskTitle", what), date:warn, endDate:warn, time:"", place:"", note:tnote, childId:who, done:false,
          source:t("rc.title"), sourceId:r.source_id || "", createdAt:Date.now(), skip:[], repeat:"", until:"", parentId:"", remind:"", kind:"", pay:null, doneDates:[], review:"", also:[]};
        state.items.push(it); patch.task_id = it.id;
      }
    } else if (!warn && task && !task.done){ state.items = state.items.filter(i => i !== task); patch.task_id = ""; }
    const res = await supabase.from("receipts").update(patch).eq("id", r.id);
    if (res.error){ toast(t("err.saveShort")); return; }
    Object.assign(r, patch); v.edit = false; v.lines = null;
    await save(); toast(t("saved")); render();
  }
  async function delReceipt(v, r){
    if (!v.del){ v.del = true; render(); setTimeout(() => { if (v.del){ v.del = false; if (view === v) render(); } }, 4000); return; }
    const res = await supabase.from("receipts").delete().eq("id", r.id);
    if (res.error){ toast(t("err.saveShort")); return; }
    // Úkol „Končí záruka“ k ní už nepatří
    const task = r.task_id ? state.items.find(i => i.id === r.task_id && !i.done) : null;
    if (task){ state.items = state.items.filter(i => i !== task); await save(); }
    receipts.list = receipts.list.filter(x => x.id !== r.id);
    toast(t("rc.deleted"));
    const from = v.from || {name:"receipts"};
    go(from);
    if (from.name === "check") finishCheckIfEmpty(true);
  }
  // Upozornění „Uložil jsem účtenku“ otevře seznam účtenek (/?uctenky=1)
  function openReceiptsUrl(){
    if (!/[?&]uctenky=1/.test(location.search)) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    invalidateReceipts(); go({name:"receipts"}); return true;
  }

  // ---------- výdaje (22. 12., návrh schválil uživatel; od Zlaté klasiky, lib/expenses-server.ts) ----------
  // Příjmy a výdaje rodiny po měsících: ručně, z výpisu a samy z účtenek, Předplatného, Auta a zaplacených úkolů.
  // V databázi jsou částky a názvy zašifrované, proto vše jde přes /api/expenses. Výpočty a třídění jsou v lib/expenses.js,
  // výpis z banky čte telefon sám (lib/bank-csv.js): server dostane jen den, částku, název a kategorii.
  let exData = null, exRequest = 0; // {month, list, rules, consent, error} | null = načíst
  const exOn = () => !ro() && (lojzik ? !!lojzik.expenses : !!session?.user?.id && lsGet("aloiz-ex") === session.user.id);
  const EX_VIEWS = ["exp","expone","expio","explimit","expask","expcats","expyear"];
  const exMonth = v => v?.month || todayIso().slice(0, 7);
  async function exApi(body){
    const r = await apiFetch("/api/expenses", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error("expenses " + (out.error || r.status)), {code: out.error || "failed"});
    return out;
  }
  async function loadExp(month){
    const request = ++exRequest, uid = session?.user?.id;
    exData = {month, loading:true, list:[], rules:exData?.rules || {}, cats:exData?.cats, names:exData?.names, gone:exData?.gone, consent:exData?.consent};
    let next;
    try{
      const r = await apiFetch("/api/expenses?month=" + month);
      if (!r.ok) throw new Error("expenses " + r.status);
      next = {...await r.json(), month};
    }catch(e){ console.warn("expenses", e); next = {month, list:[], rules:{}, error:true}; }
    if (request !== exRequest || uid !== session?.user?.id) return;
    exData = next;
    if (EX_VIEWS.includes(view.name)) render();
  }
  // Rychlé zařazení v Nezařazených měsíc nenačítá, načte ho až další obrazovka
  let exStale = false;
  const exNeed = month => { if (exStale && view.name !== "expyear"){ exStale = false; loadExp(month); return; } if (!exData || (exData.month !== month && exData.consent !== false)) loadExp(month); };
  const exNew = () => { if (exReady()) go({name:"expone", id:"", month:exMonth(view), from:{name:"exp", month:exMonth(view), tab:view.tab}}); };
  // Záložky modulu: Přehled a Pohyby (dospělí, od Zlaté klasiky), Účtenky (každý placený tarif, i babička ke čtení), Předplatné
  const exTabs = () => [...(exOn() ? [["sum", "ex.sum"], ["list", "ex.list"]] : []), ...(receiptsOn() ? [["receipts", "rc.title"]] : []), ...(subsOn() ? [["subs", "sb.title"], ["adv", "adv.title"]] : [])];
  const exDot = () => (receiptsOn() && rcUnchecked().length > 0) || (subsOn() && sbUnchecked().length > 0);
  // Po konci tarifu jde přehled jen číst
  const exAdd = () => exOn() && !!(lojzik ? lojzik.expensesAdd : true);
  const exReady = () => exAdd() && !!exData?.consent && !exData.loading;
  function exTab(k){
    if (k === "receipts"){ invalidateReceipts(); go({name:"receipts"}); }
    else if (k === "subs"){ subs = null; go({name:"subs"}); }
    else if (k === "adv"){ subs = null; go({name:"subs", tab:"adv"}); }
    else if (view.name === "exp"){ Object.assign(view, {tab:k, cat:"", kid:""}); render(); }
    else go({name:"exp", tab:k, month:exData?.month});
  }
  const openExp = () => { exData = null; exTab(exTabs()[0]?.[0]); };
  // Společná hlavička všech záložek: nadpis s nabídkou (výpis, smazání) a přepínač
  function exHead(tab){
    const tabs = exTabs(), dots = {receipts: () => rcUnchecked().length > 0, subs: () => sbUnchecked().some(s => !isAdv(s)), adv: () => sbUnchecked().some(isAdv)};
    const from = view.name === "exp" ? {name:"exp", month:view.month, tab} : {name:view.name, ...(tab === "adv" ? {tab} : {})};
    const bar = tabs.length > 1 ? h("div",{class:"extabs" + (tabs.length > 4 ? " many" : "")}, h("div",{class:"seg small",role:"group","aria-label":t("ex.title")}, tabs.map(([k, key]) =>
      h("button",{type:"button","aria-pressed":String(tab === k),onclick:()=>exTab(k)}, dots[k]?.() ? h("i",{class:"revdot"}) : null, t(key))))) : null;
    // V delších jazycích se přepínač posouvá do strany: vybraná záložka musí být vidět
    if (bar) requestAnimationFrame(() => { const on = bar.querySelector('[aria-pressed="true"]'); if (on && bar.scrollWidth > bar.clientWidth) on.scrollIntoView({inline:"center", block:"nearest"}); });
    return [barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")),
      titleRow(titleMenu(t("ex.title"), [], [
        exAdd() ? {icon:svg(ICON.file), label:t("ex.io"), fn:()=>go({name:"expio", from})} : null,
        exOn() && exData?.consent ? {icon:svg(ICON.chart), label:t("ex.year"), fn:()=>go({name:"expyear", from})} : null,
        exOn() && exData?.consent ? {icon:svg(ICON.list), label:t("ex.unsorted"), fn:()=>go({name:"expyear", none:true, from})} : null,
        exReady() ? {icon:svg(ICON.ask), label:t("ex.q"), fn:()=>go({name:"expask", from})} : null,
        exReady() ? {icon:svg(ICON.grid), label:t("ex.cats"), fn:()=>go({name:"expcats", from})} : null,
        exReady() ? {icon:svg(ICON.bell), label:t("ex.limits"), fn:()=>go({name:"explimit", from})} : null,
        exOn() && exData?.consent ? {icon:svg(ICON.trash), label:t("ex.wipe"), fn:()=>askModDelete(t("ex.wipeQ"), exWipe)} : null])), bar];
  }
  let lockCan = false; // umí tohle zařízení ověřit otiskem, obličejem nebo kódem telefonu? (WebAuthn, server o tom neví)
  try{ window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then(x => { lockCan = x; }, () => {}); }catch{}
  // Samostatný zámek Výdajů zrušen (uživatel 30. 12.), nahradil ho zámek celé aplikace: po starém uklidit
  try{ Object.keys(localStorage).filter(k => k.startsWith("aloiz-ex-lock-")).forEach(k => localStorage.removeItem(k)); }catch{}
  const b64 = { to: b => btoa(String.fromCharCode(...new Uint8Array(b))), from: x => Uint8Array.from(atob(x), c => c.charCodeAt(0)) };
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  // Otisk, obličej nebo kód telefonu: ověření podle uloženého klíče a založení nového (vrací jeho id)
  const lockAsk = (id, signal) => navigator.credentials.get({signal, publicKey:{challenge:rnd(32), allowCredentials:[{type:"public-key", id:b64.from(id)}], userVerification:"required", timeout:60000}});
  const lockNew = async () => b64.to((await navigator.credentials.create({publicKey:{challenge:rnd(32), rp:{name:"Aloiz"}, user:{id:rnd(16), name:"Aloiz", displayName:"Aloiz"}, pubKeyCredParams:[{type:"public-key", alg:-7}, {type:"public-key", alg:-257}],
    authenticatorSelection:{authenticatorAttachment:"platform", userVerification:"required", residentKey:"discouraged"}, timeout:60000}})).rawId);
  // ---------- zámek celé aplikace (volitelný, výchozí vypnutý; Nastavení > Zámek aplikace) ----------
  // Neprůhledná vrstva přes všechno (.applock): aplikace pod ní běží dál, takže se neztratí rozepsaný text ani sdílená fotka.
  // Zamkne se po otevření a po pěti minutách mimo aplikaci. Kdo se vrátí dřív (i obnovením stránky), odemykat nemusí.
  const LOCK_AWAY = 5 * 60000, LOCK_STAMP = "aloiz-lock-open"; // sessionStorage: "<uživatel>|<kdy odemčená aplikace zmizela>"
  const appLockKey = () => "aloiz-lock-" + (session?.user?.id || "");
  const appLockOn = () => !!session?.user?.id && !!lsGet(appLockKey());
  let appOpenFor = "", lockEl = null, lockAuto = false, lockAbort = null, lockHidden = 0, lockTimer = 0;
  try{
    const [uid, at] = (sessionStorage.getItem(LOCK_STAMP) || "").split("|"), away = Date.now() - Number(at);
    if (uid && away >= 0 && away < LOCK_AWAY) appOpenFor = uid;
    sessionStorage.removeItem(LOCK_STAMP);
  }catch{}
  const lockStamp = () => { if (appOpenFor && appLockOn()) try{ sessionStorage.setItem(LOCK_STAMP, appOpenFor + "|" + (lockHidden || Date.now())); }catch{} };
  const lockAway = () => { if (lockHidden && Date.now() - lockHidden >= LOCK_AWAY){ appOpenFor = ""; try{ sessionStorage.removeItem(LOCK_STAMP); }catch{} lockSync(); } };
  document.addEventListener("visibilitychange", () => {
    clearTimeout(lockTimer);
    if (document.hidden){ lockHidden = Date.now(); lockStamp(); lockTimer = setTimeout(lockAway, LOCK_AWAY); return; }
    lockAway(); lockHidden = 0; lockFirst();
  }, {signal:gestOff.signal});
  window.addEventListener("pagehide", lockStamp, {signal:gestOff.signal});
  gestOff.signal.addEventListener("abort", () => { clearTimeout(lockTimer); lockAbort?.abort(); lockShow(false); });
  // Volá se na začátku každého render(), ještě než se cokoli z rodiny vykreslí
  function lockSync(){ lockShow(appLockOn() && appOpenFor !== session.user.id); lockFirst(); }
  function lockShow(on){
    if (on === !!lockEl) return;
    document.documentElement.classList.toggle("applocked", on);
    if (!on){ lockEl.remove(); lockEl = null; return; }
    const msg = h("div",{class:"lockmsg",role:"status"});
    lockEl = h("div",{class:"applock",role:"dialog","aria-modal":"true","aria-label":t("lock.locked")}, svg(LOGO), h("p",{}, t("lock.locked")),
      h("button",{class:"btn primary",onclick:()=>lockOpen(msg)}, svg(ICON.lock), t("lock.open")), msg);
    lockAuto = false;
    document.body.append(lockEl);
    lockEl.querySelector(".btn").focus({preventScroll:true});
  }
  // Otisk se nabídne sám, ale jen jednou po každém zamčení (odmítnutí se nesmí vracet pořád dokola)
  function lockFirst(){ if (lockEl && !lockAuto && !document.hidden){ lockAuto = true; lockOpen(); } }
  async function lockOpen(msg){
    const uid = session?.user?.id; if (!uid) return;
    lockAbort?.abort(); const ab = lockAbort = new AbortController();
    try{ await lockAsk(lsGet(appLockKey()), ab.signal); if (session?.user?.id === uid && !ab.signal.aborted){ appOpenFor = uid; lockSync(); } }
    catch(e){
      console.warn("app unlock", e?.name);
      if (msg && !ab.signal.aborted) msg.replaceChildren(h("p",{}, t("lock.fail")), h("p",{class:"note"}, t("lock.help")), h("button",{class:"btn ghost small",onclick:()=>lockLeave(msg)}, t("acc.logout")));
    }
  }
  // Nouzový východ: odhlášení zámek zruší, ale až když opravdu proběhlo (bez internetu zůstane zamčeno)
  async function lockLeave(msg){
    const key = appLockKey(), fail = () => msg.replaceChildren(h("p",{}, t("lock.outFail")));
    if (!navigator.onLine){ fail(); return; }
    msg.replaceChildren(h("div",{class:"status"}, h("span",{class:"spin"}), t("working")));
    try{
      await disablePush(true);
      const { error } = await supabase.auth.signOut(); if (error) throw error;
      lsSet(key, ""); dropSnapshot(); updateBadge(0);
    }catch(e){ console.warn("lock leave", e?.name); fail(); }
  }
  async function appLockToggle(){
    const on = appLockOn();
    try{
      if (on){ await lockAsk(lsGet(appLockKey())); lsSet(appLockKey(), ""); }
      else { const id = await lockNew(); appOpenFor = session.user.id; lsSet(appLockKey(), id); }
      toast(t(on ? "lock.offDone" : "lock.done"));
    }catch(e){ console.warn("app lock", e?.name); toast(t("lock.fail")); }
    render();
  }
  function lockSection(){
    if (!appLockOn() && !lockCan) return null; // telefon bez zámku obrazovky nebo starý prohlížeč
    return fold("lock", t("lock.title"), t(appLockOn() ? "lock.on" : "lock.off"),
      h("div",{class:"nopt"}, h("input",{type:"checkbox",class:"switch",id:"app-lock",checked:appLockOn(),onchange:appLockToggle}),
        h("label",{for:"app-lock"}, t("lock.sw"), h("small",{class:"noptsub"}, t("lock.how")))),
      h("p",{class:"note",style:"margin:10px 0 0"}, t("lock.note")));
  }
  // Měna (Výdaje i Kapesné, lib/currencies.js): v poli jen zkratka, v nabídce i název
  const curHere = () => curGuess(getLang(), navigator.languages || []);
  const curDef = () => lsGet("aloiz-ex-cur") || curHere();
  const curField = (id, cur, onPick) => appMenu(id, t("ex.cur"), [h("span",{class:"selval"}, cur), svg(ICON.chev)], "selbtn curbtn",
    curList([cur, lsGet("aloiz-ex-cur"), curHere(), "EUR", "USD"], locale()).map(x => x && [x[0], [h("b",{}, x[0]), " ", x[1]]]), cur, onPick);
  const exMoney = (n, cur, round) => { const a = round ? Math.round(Math.abs(n)) : Math.abs(n);
    try{ return new Intl.NumberFormat(locale(), {style:"currency", currency:cur, minimumFractionDigits:a % 1 ? 2 : 0, maximumFractionDigits:2}).format(a); }catch{ return a + " " + cur; } };
  // Znaménko patří k číslu, v arabštině by jinak skočilo na druhou stranu
  const exSigned = (n, cur, round) => h("span",{class:"exnum",dir:"ltr"}, (n < 0 ? "−" : "") + exMoney(n, cur, round));
  const exAmount = m => h("span",{class:"exnum" + (m.cat === "move" ? " off" : m.amount > 0 ? " in" : ""),dir:"ltr"}, (m.amount > 0 ? "+" : "−") + exMoney(m.amount, m.cur));
  const exName = m => m.name || (["manual","rc"].includes(m.src) ? exCat(m.cat) : t("ex.noName"));
  // Kategorie: pevné i vlastní (exData.cats) podle abecedy, Ostatní vždy poslední. exData.names = přejmenované, exData.gone = smazané a kam se přesunuly
  const exBook = () => ({cats:exData?.cats || [], gone:exData?.gone || {}});
  const exCats = income => { const {cats, gone} = exBook(), last = income ? "income" : "other";
    const list = [...(income ? EX_INS : EX_CATS), ...cats.map(c => c.id).filter(id => isIncome(id) === income)].filter(c => c !== last && !Object.hasOwn(gone, c));
    return [...list.map(c => [c, exCat(c)]).sort((a, b) => a[1].localeCompare(b[1], locale())).map(x => x[0]), last]; };
  const exOutCats = () => exCats(false), exInCats = () => exCats(true);
  const exCat = c => (exData?.cats || []).find(x => x.id === c)?.name || exData?.names?.[c] || t("ex.cat." + (EX_ALL.includes(c) ? c : isIncome(c) ? "income" : "other"));
  const exSetCats = r => { if (exData) for (const k of ["cats", "names", "gone"]) exData[k] = r[k]; };
  // Kategorie se stejným názvem, ať nejsou dvě
  const exTwin = (name, income, id) => exCats(income).find(c => c !== id && exCat(c).toLocaleLowerCase(locale()) === name.toLocaleLowerCase(locale()));
  // Odhad podle názvu obchodu, smazané kategorie převedené
  const exSort = (name, amount) => liveCat(sortMove(name, amount, exData?.rules), exBook());
  // Pole na novou vlastní kategorii (u zápisu pohybu i ve správě kategorií)
  function exCatAdd(v, income, done){
    const key = income ? "newIn" : "newOut", id = "ex-cat-" + key;
    const save = async () => {
      const name = (v[key] || "").trim();
      if (!name){ document.getElementById(id)?.focus(); return; }
      if (v.busy) return;
      const twin = exTwin(name, income);
      if (twin){ if (done){ v[key] = null; done(twin); render(); } else toast(t("ex.catTwin")); return; }
      v.busy = "cat"; render();
      try{ const out = await exApi({op:"cat", type:income ? "in" : "out", name}); exSetCats(out); v[key] = null; done?.(out.id); }
      catch(e){ console.warn(e); toast(t(e.code === "full" ? "ex.catFull" : "err.saveShort")); }
      v.busy = ""; if (view === v) render();
    };
    return h("div",{class:"excatadd"}, h("input",{id,type:"text",maxlength:OWN_NAME,autocomplete:"off",placeholder:t("ex.catName"),"aria-label":t("ex.catName"),value:v[key] || "",
        oninput:e=>{ v[key] = e.target.value; },onkeydown:e=>{ if (e.key === "Enter"){ e.preventDefault(); save(); } }}),
      h("button",{type:"button",class:"btn ghost small",disabled:!!v.busy,onclick:save}, t("add")));
  }
  // Co se koupilo: vlastní poznámka, jinak to, co stojí na účtence
  const exWhat = m => m.note || m.what || "";
  const exSrc = s => t({manual:"ex.srcManual", cash:"ex.srcCash", csv:"ex.srcCsv", rc:"ex.srcReceipt", sub:"sb.title", car:"car.title", task:"ex.srcTask"}[s] || "ex.srcManual");
  // Hlavní měna: ve které je nejvíc pohybů
  const exMain = list => { const n = {}; for (const m of list) n[m.cur] = (n[m.cur] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || curDef(); };
  const exKids = () => state.children.filter(c => !isAdult(c));
  const exBack = (v, to = {name:"exp"}) => header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || to)}, svg(ICON.back)), h("span"));
  const exWait = () => h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading"));
  const exFailed = month => h("div",{}, h("p",{class:"empty"}, t("err.load")), h("button",{class:"btn ghost small",onclick:()=>{ loadExp(month); render(); }}, t("ex.retry")));
  // Kdo přehled vidí: dospělí s plným přístupem
  const exSeen = () => members.filter(m => m.role !== "read").map(m => krPerson(m.user_id).name).join(", ") || t("me");
  function viewExp(v){
    const month = exMonth(v), td = todayIso(), tab = v.tab === "list" ? "list" : "sum";
    exNeed(month);
    const root = h("div",{class:"ex"}, ...exHead(tab));
    if (exData?.consent === false && !exData.error){ root.append(exConsent()); return root; }
    const shift = n => { const d = new Date(month + "-01T12:00:00"); d.setMonth(d.getMonth() + n); const m = iso(d).slice(0, 7); if (m > td.slice(0, 7)) return; v.month = m; v.cat = v.kid = ""; render(); };
    root.append(h("div",{class:"monthnav"},
      h("button",{class:"iconbtn bare","aria-label":t("cal.prev"),onclick:()=>shift(-1)}, svg(ICON.back)),
      h("h2",{class:"krcalh"}, monthYear(new Date(month + "-01T12:00:00"))),
      h("button",{class:"iconbtn bare","aria-label":t("cal.next"),disabled:month >= td.slice(0, 7),onclick:()=>shift(1)}, svg(ICON.next))));
    if (!exData || exData.loading){ root.append(exWait()); return root; }
    if (exData.error){ root.append(exFailed(month)); return root; }
    const list = exData.list, ask = exAdd() ? exAsks(list) : [];
    if (ask.length) root.append(h("div",{class:"card exaskrow"}, h("span",{}, t("ex.askCard", ask.length)),
      h("button",{class:"btn ghost small",onclick:()=>go({name:"expio", ask, from:{name:"exp", month, tab}})}, t("ex.askGo"))));
    if (!list.length && tab === "sum"){ const w = exAhead(v, month, exMain(list)); if (w.length) root.append(...w); }
    if (!list.length){
      root.append(h("p",{class:"empty"}, t(exAdd() ? "ex.empty" : "sb.emptyRo")), exAdd() ? h("button",{class:"btn ghost small",onclick:()=>go({name:"expio", from:{name:"exp", month, tab}})}, svg(ICON.file), t("ex.io")) : "");
      return root;
    }
    root.append(...(tab === "sum" ? exSum(v, list) : exList(v, list)));
    return root;
  }
  function exSum(v, list){
    const all = sums(list), main = exMain(list), s = all[main] || {in:0, out:0, by:{}}, lim = exData.limits?.cur === main ? exData.limits.by : {}, cats = exOutCats().filter(c => s.by[c] > 0 || lim[c]).sort((a, b) => (s.by[b] || 0) - (s.by[a] || 0));
    const max = s.by[cats[0]] || 1, open = x => () => { Object.assign(v, {tab:"list", cat:"", kid:""}, x); render(); window.scrollTo(0, 0); };
    // S limitem ukazuje proužek, kolik z něj už odešlo
    const row = (label, n, fn, top, full = max) => h("button",{class:"exrow",onclick:fn}, h("span",{class:"exmain"}, h("span",{}, label), h("span",{class:"exbar" + (side === "in" ? " in" : "")}, h("i",{style:"width:" + Math.max(n > 0 ? 2 : 0, Math.min(100, n / (top || full) * 100)) + "%"})),
      top ? h("small",{class:n > top ? "exover" : ""}, n > top ? t("ex.limitOver", exMoney(n - top, main, true)) : t("ex.limitLeft", exMoney(top - n, main, true))) : null), exSigned(n, main, true));
    const kids = exKids().map(c => [c, list.filter(m => m.kid === c.id && m.cur === main && m.cat !== "move" && !isIncome(m.cat)).reduce((n, m) => n - m.amount, 0)]).filter(x => x[1] > 0);
    const ins = exInCats().filter(c => s.inBy?.[c] > 0).sort((a, b) => s.inBy[b] - s.inBy[a]), top = s.inBy?.[ins[0]] || 1;
    const others = Object.keys(all).filter(c => c !== main), side = v.side === "in" ? "in" : "out";
    return [h("div",{class:"extiles"},
        h("div",{class:"wide",role:"group","aria-label":t("ex.left")}, h("b",{class:s.in > s.out ? "plus" : s.in < s.out ? "minus" : ""}, exSigned(s.in - s.out, main, true))),
        // Klepnutí přepne přehled pod okénky mezi příjmy a výdaji
        ...[["in", s.in], ["out", s.out]].map(([k, n]) => h("button",{type:"button",class:k,"aria-pressed":String(side === k),onclick:()=>{ v.side = k; render(); }}, h("small",{}, t("ex." + k)), h("b",{}, exSigned(n, main, true))))),
      others.length ? h("p",{class:"note",style:"margin:10px 0 0"}, t("ex.otherCur") + " ", others.flatMap((c, k) => [k ? ", " : "", exSigned(all[c].in - all[c].out, c)])) : "",
      ...exCompare(s, main, side),
      // Jednotlivé platby jsou jen v Pohybech, stejně jako u výdajů (uživatel 23. 12.)
      ...(side === "in" ? [h("h2",{class:"subhead exhead"}, t("ex.from")), ...(ins.length ? ins.map(c => row(exCat(c), s.inBy[c], open({cat:c}), 0, top)) : [h("p",{class:"empty"}, t("rc.none"))])] : [
      ...exAhead(v, exMonth(v), main),
      cats.length ? h("h2",{class:"subhead exhead"}, t("ex.where")) : "", ...cats.map(c => row(exCat(c), s.by[c] || 0, open({cat:c}), lim[c])),
      kids.length ? h("h2",{class:"subhead exhead"}, t("ex.forKids")) : "", ...kids.map(([c, n]) => row(nm(c), n, open({kid:c.id})))]),
      h("p",{class:"note",style:"margin-top:22px"}, t("ex.seen", exSeen()))];
  }
  // Srovnání výdajů nebo příjmů s minulým měsícem (běžící měsíc ke stejnému dni); víc srovnání uživatel nechce
  function exCompare(s, main, side){
    const prev = exData.prev?.[main]?.[side], n = s[side] - prev;
    return prev > 0 ? [h("section",{class:"sec rcbox excmp"}, h("div",{class:"rcrow"}, h("span",{class:"muted"}, t("ex.vsPrev")),
      h("b",{dir:"ltr"}, (n > 0 ? "+" : n < 0 ? "−" : "") + exMoney(n, main, true))))] : [];
  }
  // Co rodinu čeká k zaplacení v příštích 30 dnech: úkoly s platbou a pravidelné platby (lib/expenses.js ahead)
  function exAhead(v, month, main){
    const td = todayIso();
    if (month !== td.slice(0, 7)) return [];
    if (!subs && subsOn()) loadSubs();
    const list = ahead(state.items, subs?.list || [], td, addDays(td, 30));
    if (!list.length) return [];
    const by = {}; for (const x of list) by[x.cur] = (by[x.cur] || 0) + x.amount;
    const shown = v.more ? list : list.slice(0, 4), money1 = Object.keys(by).sort((a, b) => (b === main) - (a === main)).map(c => exMoney(by[c], c, true)).join(" + ");
    const open = x => () => { const it = x.src === "task" && state.items.find(i => i.id === x.id); if (it) openEdit(it); else go({name:"sub", id:x.id, from:{name:"exp", month}}); };
    return [h("h2",{class:"subhead exhead sbhead"}, h("span",{}, t("ex.ahead")), h("span",{class:"muted"}, money1)),
      ...shown.map(x => { const row = h("button",{class:"exrow",onclick:open(x)}, h("span",{class:"exmain"}, h("span",{}, x.name), h("small",{}, dayLabel(new Date(x.day + "T12:00:00")))), h("span",{class:"exnum",dir:"ltr"}, exMoney(x.amount, x.cur)));
        const it = x.src === "task" && state.items.find(i => i.id === x.id), s = !it && subs?.list?.find(i => i.id === x.id);
        if (it && !ro()) swipeDelete(row, it); else if (s && !ro()) moduleRowActions(row, x.name, t("rc.show"), ICON.file, open(x), () => delSub({del:true, from:{name:"exp", month}}, s));
        return row; }),
      list.length > shown.length ? h("button",{class:"chiplink",style:"margin-top:10px",onclick:()=>{ v.more = true; render(); }}, t("ex.more", list.length - shown.length)) : ""];
  }
  function exSub(v, title){ // společný začátek obrazovek z nabídky; null = data ještě nejsou
    exNeed(exData?.month || exMonth(v));
    const root = h("div",{class:"ex"}, exBack(v), h("h1",{class:"h",style:"margin-top:12px"}, t(title)));
    const wait = !exData || exData.loading ? exWait() : exData.error ? exFailed(exData.month) : exData.consent === false ? exConsent() : null;
    if (wait) root.append(wait);
    return [root, !wait];
  }
  // Roční přehled: příjmy a výdaje podle kategorií, letos od 1. ledna do dneška, sčítá server. Dole odkaz na starší rok.
  // cat = pohyby jedné kategorie, none = nezařazené výdaje za posledních 12 měsíců
  function viewExpYear(v){
    const [root, ok] = exSub(v, v.none ? "ex.unsorted" : "ex.year");
    if (!ok) return root;
    if (v.cat) root.querySelector("h1").textContent = exCat(v.cat);
    const load = async () => {
      v.wait = true; v.err = false;
      try{ const r = await apiFetch(v.none ? "/api/expenses?unsorted" : "/api/expenses?year=" + (v.year || todayIso().slice(0, 4)) + (v.cat ? "&cat=" + encodeURIComponent(v.cat) : "")); if (!r.ok) throw new Error("expenses " + r.status); v.y = await r.json(); }
      catch(e){ console.warn("year", e); v.err = true; }
      v.wait = false; if (view === v) render();
    };
    if (!v.y && !v.wait && !v.err) load();
    if (v.err) root.append(h("p",{class:"empty"}, t("err.load")), h("button",{class:"btn ghost small",onclick:()=>{ load(); render(); }}, t("ex.retry")));
    else if (!v.y) root.append(exWait());
    if (!v.y) return root;
    const {from, to, main} = v.y, all = v.y.sums || {}, s = all[main];
    root.append(h("p",{class:"muted",style:"margin:6px 0 0"}, rcDate(from) + " – " + rcDate(to)));
    if (v.none) return v.shop ? exShop(v, root) : exAside(v, root);
    if (v.cat){
      const list = v.y.list, by = sums(list), k = isIncome(v.cat) ? "in" : "out";
      if (!list.length) root.append(h("p",{class:"empty"}, t("rc.none")));
      // Po úpravě pohybu se seznam i součty načtou znovu, proto cesta zpět bez uložených dat
      else root.append(h("div",{class:"extiles"}, h("div",{class:"wide"}, h("b",{class:k === "in" ? "plus" : ""}, Object.keys(by).flatMap((c, i) => [i ? " + " : "", exSigned(by[c][k], c)])))),
        ...exMoveRows(v, list, {name:"expyear", year:v.year, cat:v.cat, from:{...v.from, y:null}}));
      return root;
    }
    const older = v.y.before ? h("button",{class:"chiplink",style:"margin-top:22px",onclick:()=>go({name:"expyear", year:v.y.before, from:v})}, t("ex.yearGo", v.y.before)) : "";
    if (!s){ root.append(h("p",{class:"empty"}, t("rc.none")), older); return root; }
    const others = Object.keys(all).filter(c => c !== main);
    root.append(h("div",{class:"extiles"},
      h("div",{class:"wide",role:"group","aria-label":t("ex.left")}, h("b",{class:s.in > s.out ? "plus" : s.in < s.out ? "minus" : ""}, exSigned(s.in - s.out, main, true))),
      ...["in", "out"].map(k => h("div",{}, h("small",{}, t("ex." + k)), h("b",{}, exSigned(s[k], main, true))))));
    if (others.length) root.append(h("p",{class:"note",style:"margin:10px 0 0"}, t("ex.otherCur") + " ", others.flatMap((c, k) => [k ? ", " : "", exSigned(all[c].in - all[c].out, c)])));
    // Vrácené peníze můžou kategorii dostat do minusu: i ta je v součtu, tak ať je vidět
    for (const [k, by, order] of [["in", s.inBy, exInCats()], ["out", s.by, exOutCats()]]){
      const cats = order.filter(c => by[c]).sort((a, b) => by[b] - by[a]), max = Math.max(by[cats[0]] || 0, 1);
      root.append(h("h2",{class:"subhead exhead"}, t("ex." + k)), ...(cats.length ? cats.map(c => h("button",{class:"exrow",onclick:()=>go({name:"expyear", year:from.slice(0, 4), cat:c, from:v})},
        h("span",{class:"exmain"}, h("span",{}, exCat(c)), h("span",{class:"exbar" + (k === "in" ? " in" : "")}, h("i",{style:"width:" + (by[c] > 0 ? Math.max(2, by[c] / max * 100) : 0) + "%"}))), exSigned(by[c], main, true)))
        : [h("p",{class:"empty"}, t("rc.none"))]));
    }
    root.append(older);
    return root;
  }
  // Nezařazené: nepočítané platby, vrácené peníze a výdaje bez kategorie, přepínají se nahoře (uživatel 23. 12.)
  function exAside(v, root){
    const g = v.g ||= "move", list = v.y.list.filter(m => m.g === g), n = k => v.y.list.filter(m => m.g === k).length;
    const tabs = [["move", exCat("move")], ["back", t("ex.back")], ["none", t("ex.noCat")]];
    root.append(h("div",{class:"extabs many"}, h("div",{class:"seg small",role:"group","aria-label":t("ex.unsorted")}, tabs.map(([k, label]) =>
        h("button",{type:"button","aria-pressed":String(g === k),onclick:()=>{ v.g = k; render(); }}, label + " " + n(k))))),
      g === "none" && !(list.length && exAdd()) ? "" : h("p",{class:"exp",style:"margin-top:14px"}, t("ex.aside." + g)));
    if (!list.length) root.append(h("p",{class:"empty"}, t(g === "none" ? "ex.unsortedNone" : "rc.none")));
    else {
      // Bez kategorie: víc plateb jednomu obchodu je jeden řádek, nejčastější nahoře, pod nimi jednotlivé platby po dnech
      const shops = new Map(), tools = g === "none" && exAdd() ? m => exTools(v, m) : null;
      if (g === "none") for (const m of list){ const k = exShopOf(m); if (k) shops.set(k, [...(shops.get(k) || []), m]); }
      const many = [...shops].filter(x => x[1].length > 1).sort((a, b) => b[1].length - a[1].length), grouped = new Set(many.flatMap(x => x[1]));
      root.append(...(many.length ? [h("div",{class:"exday"}, t("ex.many"))] : []), ...many.map(([shop, ms]) => {
        const row = h("button",{class:"exrow",onclick:()=>go({name:"expyear", none:true, g, shop, y:v.y, from:v})},
          h("span",{class:"exmain"}, h("span",{}, exName(ms[0])), h("small",{}, t("ex.moves", ms.length))), exSigned(ms.reduce((a, m) => a + m.amount, 0), ms[0].cur));
        return tools ? h("div",{class:"exrowq"}, row, ...tools(ms[0])) : row;
      }), ...exMoveRows(v, list.filter(m => !grouped.has(m)), {name:"expyear", none:true, g, from:v.from}, tools));
    }
    return root;
  }
  // Platby, které jdou zařadit najednou: stejný obchod a měna. Soukromé a ruční zápisy se zařazují po jednom.
  const exShopOf = m => m.priv || m.src === "manual" || !exKey(m.name) ? "" : m.cur + ":" + exKey(m.name);
  // Všechny nezařazené platby jednomu obchodu, tady jde vybrat i jen jednu
  function exShop(v, root){
    const list = v.y.list.filter(m => m.g === "none" && exShopOf(m) === v.shop);
    if (list.length) root.querySelector("h1").textContent = exName(list[0]);
    root.append(...(list.length ? exMoveRows(v, list, {name:"expyear", none:true, g:"none", shop:v.shop, from:{name:"expyear", none:true, g:"none", from:v.from?.from}}, exAdd() ? m => exTools(v, m) : null) : [h("p",{class:"empty"}, t("rc.none"))]));
    return root;
  }
  // Vpravo u výdaje bez kategorie: fajfka = nechat v Ostatních, ikonka = rovnou nabídka kategorií (uživatel 23. 12.).
  // V seznamu platí pro celý obchod i příště, v rozkliknutém obchodě jen pro jednu platbu.
  function exTools(v, m){
    const same = !m.priv && !v.shop;
    const btn = (icon, label, fn) => h("button",{type:"button",class:"iconbtn bare","aria-label":exName(m) + ": " + label,title:label,onclick:fn}, svg(icon));
    const pick = btn(ICON.grid, t("ex.cat"), e => openPick(e.currentTarget, [...exOutCats(), "move"].map(c => ({value:c, label:exCat(c)})), "", c => exQuick(v, m, c, same)));
    pick.setAttribute("aria-haspopup", "listbox");
    return [btn(ICON.tick, exCat("other"), () => exQuick(v, m, "other", same)), pick];
  }
  // Řádek zmizí hned, ukládá se na pozadí. Zařazení platí i pro další platby stejného obchodu, stejně jako v úpravě pohybu.
  async function exQuick(v, m, cat, same){
    const key = same && m.name ? exKey(m.name) : "";
    v.y.list = v.y.list.filter(x => x !== m && !(key && x.g === "none" && x.src !== "manual" && exKey(x.name) === key));
    if (v.shop && !v.y.list.some(x => x.g === "none" && exShopOf(x) === v.shop)) go(v.from); else render();
    toast(exName(m) + " · " + exCat(cat));
    try{ await exApi({op:"save", e:{id:m.id, day:m.day, amount:m.amount, cur:m.cur, name:(m.name || "").slice(0, 80), cat, kid:m.kid || "", note:m.note || "", priv:!!m.priv, same}}); }
    catch(x){ console.warn(x); toast(t(x.code === "gone" ? "ex.gone" : "err.saveShort")); v.y = null; if (v.from) v.from.y = null; }
    exStale = true;
    if (EX_VIEWS.includes(view.name) && !["expone","expio"].includes(view.name) && (view !== v || !v.y)) render();
  }
  function viewExpLimit(v){
    const [root, ok] = exSub(v, "ex.limits");
    if (!ok) return root;
    const l = exData.limits, d = v.d ||= {cur:l?.cur || exMain(exData.list), by:Object.fromEntries(exOutCats().map(c => [c, l?.by[c] ? String(l.by[c]) : ""]))};
    root.append(h("p",{class:"exp"}, t("ex.limitsHow")), h("div",{class:"fields"}, exOutCats().map(c =>
      field(exCat(c) + " (" + d.cur + ")", h("input",{id:"ex-l-" + c,type:"text",inputmode:"decimal",autocomplete:"off",value:d.by[c],oninput:e=>{ d.by[c] = e.target.value; }}), true))));
    return root;
  }
  // Kategorie: každou jde přejmenovat a kromě Ostatních i smazat, smazanou vrátit
  function viewExpCats(v){
    const [root, ok] = exSub(v, "ex.cats");
    if (!ok) return root;
    const send = async (body, done) => {
      try{ const out = await exApi(body); if (body.op === "cat") exSetCats(out); else exData = null; toast(done); }
      catch(e){ console.warn(e); toast(t(e.code === "full" ? "ex.catFull" : "err.saveShort")); }
      if (view === v) render();
    };
    const rename = (id, input) => {
      const old = exCat(id), name = input.value.trim(), income = isIncome(id);
      if (!name || name === old){ input.value = old; return; }
      if (exTwin(name, income, id)){ input.value = old; toast(t("ex.catTwin")); return; }
      send({op:"cat", id, type:income ? "in" : "out", name}, t("saved"));
    };
    for (const income of [false, true]) root.append(h("h2",{class:"subhead exhead"}, t(income ? "ex.in" : "ex.out")),
      ...exCats(income).map(id => { const del = () => exCatDel(id, to => send({op:"catdel", id, to}, t("deleted"))), row = h("div",{class:"excatadd"}, h("input",{id:"ex-" + id,type:"text",maxlength:OWN_NAME,autocomplete:"off","aria-label":t("ex.catName"),value:exCat(id),onchange:e=>rename(id, e.target)}),
        EX_KEEP.includes(id) ? h("span",{class:"iconbtn bare","aria-hidden":"true"})
          : h("button",{type:"button",class:"iconbtn bare","aria-label":t("rc.del") + ": " + exCat(id),onclick:del}, svg(ICON.trash)));
        if (!EX_KEEP.includes(id)) swipeDeleteAction(row, del); return row; }),
      exCatAdd(v, income));
    const gone = Object.keys(exBook().gone);
    if (gone.length) root.append(h("h2",{class:"subhead exhead"}, t("ex.catGone")),
      ...gone.map(id => h("div",{class:"excatadd"}, h("span",{class:"excatgone"}, exCat(id)),
        h("button",{type:"button",class:"btn ghost small","aria-label":t("trash.restore") + ": " + exCat(id),onclick:()=>send({op:"catback", id}, t("saved"))}, t("trash.restore")))));
    root.append(h("p",{class:"note",style:"margin-top:18px"}, t("ex.catNote")));
    return root;
  }
  // Před smazáním kategorie: kolik je v ní pohybů a kam je přesunout
  async function exCatDel(id, fn){
    const income = isIncome(id), name = exCat(id), limit = exData.limits?.by[id], cats = exCats(income).filter(c => c !== id);
    let to = cats[cats.length - 1];
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape" && !pickOpen()) close(); };
    const count = h("div",{class:"dlgttl",role:"status"}, t("loading")), sel = h("span",{class:"selval"}, exCat(to));
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"ex-cd-q"},
        h("div",{class:"dlgico"}, svg(ICON.trash)),
        h("div",{class:"dlgq",id:"ex-cd-q"}, t("ex.catDelQ", name)),
        count, limit ? h("div",{class:"dlgttl"}, t("ex.catDelLim")) : null,
        h("div",{class:"exmoveto"}, h("small",{id:"ex-cd-to"}, t("ex.catDelTo")),
          h("button",{type:"button",class:"selbtn","aria-labelledby":"ex-cd-to ex-cd-v",onclick:e=>openPick(e.currentTarget, cats.map(c => ({value:c, label:exCat(c)})), to, c => { to = c; sel.textContent = exCat(c); })}, sel, svg(ICON.chev))),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); fn(to); }}, t("rc.del")),
          h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    sel.id = "ex-cd-v";
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector(".selbtn").focus();
    // Počet je navíc: když se nenačte, upozornění platí i bez něj
    const n = await exApi({op:"catcount", id}).then(r => r.n, e => { console.warn(e); return null; });
    count.textContent = n === 0 ? t("ex.catDel0") : (n ? t("ex.catDelN", n) + " " : "") + t("ex.catDelMove");
  }
  async function saveExpLimit(){
    const v = view, by = {};
    if (!v.d || v.busy) return;
    for (const c of exOutCats()){ const raw = (v.d.by[c] || "").trim(); if (!raw) continue; const n = Math.abs(csvAmount(raw) || 0); if (!n || n >= 1e9){ toast(t("ex.needAmount")); document.getElementById("ex-l-" + c)?.focus(); return; } by[c] = n; }
    v.busy = "save"; render();
    try{ await exApi({op:"limits", cur:v.d.cur, by}); exData = null; toast(t("saved")); if (view === v) go({name:"exp", tab:"sum"}); }
    catch(e){ console.warn(e); v.busy = ""; toast(t("err.saveShort")); if (view === v) render(); }
  }
  // Dotaz na výdaje: AI jen pozná období, kategorii, dítě a obchod, součet dělá server bez ní
  function viewExpAsk(v){
    const [root, ok] = exSub(v, "ex.q");
    if (!ok) return root;
    const send = async () => {
      const q = (v.q || "").trim();
      if (q.length < 3 || v.busy) return;
      v.busy = "ask"; v.res = null; render();
      try{ v.res = await exApi({op:"ask", q}); loadLojzik(); }catch(e){ console.warn(e); toast(t(e.code === "no_lojzik" ? "aiErr.no_lojzik" : "aiErr.failed")); }
      v.busy = ""; if (view === v) render();
    };
    root.append(h("div",{class:"fields"}, field(t("ex.qLabel"), h("textarea",{id:"ex-q",rows:2,maxlength:300,placeholder:t("ex.qPh"),oninput:e=>{ v.q = e.target.value; }}, v.q || ""), true)),
      h("p",{class:"note",style:"margin:8px 0 14px"}, t("ex.qNote")), h("button",{class:"btn primary",disabled:!!v.busy,onclick:send}, t("ex.qGo")));
    if (v.busy) root.append(exWait());
    const a = v.res;
    if (a && !a.ok) root.append(h("p",{class:"card",role:"status",style:"margin-top:18px"}, t("ex.qNone")));
    if (a?.ok){
      const {type, from, to, cat, kid, shop} = a.query, curs = Object.keys(a.sums), val = x => type === "in" ? x.in : type === "out" ? x.out : x.in - x.out;
      root.append(h("section",{class:"card exans",role:"status"},
        h("small",{class:"muted"}, [t(type === "in" ? "ex.in" : type === "out" ? "ex.out" : "ex.left"), cat ? exCat(cat) : "", kid ? nm(child(kid) || {name:""}) : "", shop].filter(Boolean).join(" · ")),
        h("div",{class:"exbig"}, curs.length ? curs.flatMap((c, k) => [k ? " + " : "", exSigned(val(a.sums[c]), c)]) : t("rc.none")),
        h("small",{class:"muted"}, rcDate(from) + " – " + rcDate(to) + " · " + t("ex.moves", a.count)),
        ...a.top.map(m => h("div",{class:"exrow"}, h("span",{class:"exmain"}, h("span",{}, exName(m)), h("small",{}, rcDate(m.day) + " · " + exCat(m.cat))), exAmount(m)))));
    }
    return root;
  }
  function exList(v, all){
    const list = all.filter(m => (!v.cat || m.cat === v.cat) && (!v.kid || m.kid === v.kid)), out = [];
    if (v.cat || v.kid) out.push(h("div",{class:"chips",style:"margin-top:14px"}, h("button",{class:"chip","aria-pressed":"true","aria-label":t("ex.showAll"),onclick:()=>{ v.cat = v.kid = ""; render(); }}, v.cat ? exCat(v.cat) : nm(child(v.kid) || {name:""}), svg(ICON.close))));
    if (!list.length) return [...out, h("p",{class:"empty"}, t("rc.none"))];
    return [...out, ...exMoveRows(v, list)];
  }
  // Pohyby po dnech; posun do strany a podržení nabídnou totéž co na Dnes
  function exMoveRows(v, list, from = {name:"exp", month:exMonth(v), tab:v.tab, cat:v.cat, kid:v.kid, side:v.side}, tools = null){
    const out = [];
    let day = "";
    for (const m of list){
      if (m.day !== day){ day = m.day; out.push(h("div",{class:"exday"}, dayLabel(new Date(day + "T12:00:00")))); }
      const kid = m.kid && child(m.kid), src = [m, ...(m.also || [])].map(x => exSrc(x.cash ? "cash" : x.src)), open = () => go({name:"expone", id:m.id, month:m.day.slice(0, 7), from});
      const row = h("button",{class:"exrow",onclick:open},
        h("span",{class:"exmain"}, h("span",{}, m.priv ? h("span",{class:"exlock",title:t("ex.priv")}, svg(ICON.lock)) : null, exName(m)),
          exWhat(m) ? h("small",{class:"exwhat"}, exWhat(m)) : null,
          h("small",{}, [...new Set([exCat(m.cat), kid ? nm(kid) : "", [...new Set(src)].join(" + ")].filter(Boolean))].join(" · "))), exAmount(m));
      if (exAdd()) moduleRowActions(row, exName(m), t("edit.title"), ICON.pen, open, () => exDelete(m), [
        m.src !== "manual" && m.cat !== "move" ? {icon:ICON.close, label:t("ex.cat.move"), fn:()=>exPatch(m, {cat:"move"})} : null,
        exCanPriv(m) ? {icon:ICON.lock, label:t("item.private"), on:!!m.priv, fn:()=>exPatch(m, {priv:!m.priv})} : null]);
      out.push(tools ? h("div",{class:"exrowq"}, row, ...tools(m)) : row);
    }
    return out;
  }
  const exCanPriv = m => ["manual","csv"].includes(m.src) && m.by === session.user.id;
  // Po rychlé změně: měsíc se přepočítá z paměti, roční přehled se načte znovu
  function exRefresh(){
    if (view.name === "expyear"){ exData = null; view.y = null; if (view.from) view.from.y = null; render(); }
    else if (view.name === "exp") render();
  }
  // Rychlá změna z nabídky: uloží se hned a přehled se přepočítá bez nového načítání
  async function exPatch(m, change){
    const e = {...m, ...change};
    try{
      await exApi({op:"save", e:{id:m.id, day:m.day, amount:m.amount, cur:m.cur, name:(m.name || "").slice(0, 80), cat:e.cat, kid:m.kid || "", note:m.note || "", priv:!!e.priv, same:false}});
      Object.assign(m, change); toast(t("saved"));
    }catch(x){ console.warn(x); toast(t(x.code === "gone" ? "ex.gone" : "err.saveShort")); }
    exRefresh();
  }
  async function exDelete(m){
    try{
      await exApi({op:"delete", ids:[m.id, ...(m.also || []).map(x => x.id)]});
      if (exData?.list) exData.list = exData.list.filter(x => x !== m);
      // Účtenka, úkol nebo záznam v Autě zůstává, zmizí jen z výdajů
      toast(t(["manual","csv"].includes(m.src) ? "deleted" : "ex.delNote"));
    }catch(e){ console.warn(e); toast(t("err.saveShort")); }
    exRefresh();
  }
  // První otevření: co se ukládá, kdo to vidí a co dostane AI. Bez souhlasu server nic nečte ani neuloží.
  function exConsent(){
    return h("div",{class:"card exask"}, h("p",{}, t("ex.intro")),
      h("ul",{}, ["ex.c1", "ex.c2", "ex.c3", "ex.c4"].map(k => h("li",{}, k === "ex.c2" ? t(k, exSeen()) : t(k)))),
      h("button",{class:"btn primary",onclick:async e=>{ e.currentTarget.disabled = true; try{ await exApi({op:"consent"}); }catch{ toast(t("err.saveShort")); } exData = null; render(); }}, t("ex.agree")),
      h("p",{class:"note"}, h("a",{href:"/soukromi"}, t("ex.privacy"))));
  }
  async function exWipe(){
    try{ await exApi({op:"wipe"}); toast(t("deleted")); }catch(e){ console.warn(e); toast(t("err.saveShort")); }
    exData = null; exTab("sum");
  }
  function viewExpOne(v){
    const month = exMonth(v), isNew = !v.id;
    exNeed(month);
    const m = isNew ? null : exData?.list.find(x => x.id === v.id);
    const root = h("div",{class:"ex"}, v.mk ? null : exBack(v));
    if (!exData || exData.loading){ root.append(exWait()); return root; }
    if (exData.error){ root.append(exFailed(month)); return root; }
    if (isNew && !exData.consent){ root.append(exConsent()); return root; }
    if (!isNew && !m){ root.append(h("p",{class:"empty"}, t("ex.gone"))); return root; }
    const td = todayIso(), manual = isNew || m.src === "manual";
    const d = v.d ||= isNew ? {type:"out", amount:"", cur:exMain(exData.list), name:v.carry || "", day:v.day || (month === td.slice(0, 7) ? td : month + "-01"), cat:v.carry ? exSort(v.carry, -1) || "" : "", kid:"", note:"", priv:false, same:false, cash:false}
      : {type:isIncome(m.cat) ? "in" : "out", amount:String(Math.abs(m.amount)), cur:m.cur, name:m.name, day:m.day, cat:m.cat, kid:m.kid || "", note:m.note || "", priv:!!m.priv, same:!m.priv, cash:!!m.cash};
    const inp = (id, key, type, extra = {}) => h("input",{id, type, value:d[key], oninput:e=>{ d[key] = e.target.value; }, ...extra});
    if (manual){
      root.append(v.mk ? "" : h("h1",{class:"h",style:"margin-top:12px"}, t(isNew ? "ex.new" : "rc.edit")),
        h("div",{class:"seg",role:"group","aria-label":t("ex.title"),style:"margin-top:14px"}, [["out", "ex.typeOut"], ["in", "ex.typeIn"]].map(([k, key]) =>
          h("button",{type:"button","aria-pressed":String(d.type === k),onclick:()=>{ d.type = k; d.cat = k === "in" ? (isIncome(d.cat) ? d.cat : "income") : isIncome(d.cat) ? "" : d.cat; v.newOut = v.newIn = null; render(); }}, t(key)))),
        h("div",{class:"fields"},
          field(t("ex.amount"), inp("ex-amount", "amount", "text", {inputmode:"decimal", autocomplete:"off"})),
          field(t("ex.cur"), curField("ex-cur", d.cur, c => { d.cur = c; })),
          field(t("ex.name"), inp("ex-name", "name", "text", {maxlength:80, onchange:()=>{ if (d.type === "out" && !d.cat){ const c = exSort(d.name, -1); if (c){ d.cat = c; render(); } } }}), true),
          field(t("ex.day"), inp("ex-day", "day", "date", {max:td}), true)));
    } else {
      root.append(h("h1",{class:"h",style:"margin-top:12px"}, exName(m)), ...(m.what ? [h("p",{class:"exwhat"}, m.what)] : []), h("div",{class:"exbig"}, exAmount(m)),
        h("p",{class:"note",style:"margin:2px 0 26px"}, fullDate(new Date(m.day + "T12:00:00")) + " · " + exSrc(m.src)));
    }
    const open = x => ({rc:x.ref && (()=>go({name:"receipt", id:x.ref, from:{name:"exp", month}})), sub:x.ref && (()=>{ subs = null; go({name:"sub", id:x.ref, from:{name:"exp", month}}); }),
      car:()=>{ cars = null; go({name:"car"}); }, task:(it => it && (()=>openEdit(it)))(state.items.find(i => i.id === x.ref))})[x.src];
    if (m && open(m)) root.append(h("button",{class:"btn ghost small",style:"margin-top:12px",onclick:open(m)}, svg(ICON.next), t("ex.open")));
    // Stejná platba z víc míst je jeden pohyb; když se Aloiz splete, jde rozdělit
    if (m?.also?.length) root.append(h("div",{class:"card exalso"}, h("b",{}, t("ex.merged")), m.also.map(x => h("div",{class:"exrow"},
      h("span",{class:"exmain"}, h("span",{}, x.name || t("ex.noName")), h("small",{}, exSrc(x.src))), open(x) ? h("button",{class:"chiplink",onclick:open(x)}, t("ex.open")) : null)),
      h("button",{class:"btn ghost small",onclick:async()=>{ try{ for (const x of m.also) await exApi({op:"split", id:x.id}); exData = null; go(v.from || {name:"exp", month}); }catch{ toast(t("err.saveShort")); } }}, t("ex.split"))));
    // Příjmové a výdajové kategorie nikdy naráz (uživatel 23. 12.). Příchozí platba z výpisu může být i vrácený nákup:
    // pak patří k výdaji, který sníží. Přepíná se to nad kategorií.
    const plus = !manual && m.amount > 0, income = manual ? d.type === "in" : plus && !(v.back ??= !isIncome(d.cat) && d.cat !== "move"), key = income ? "newIn" : "newOut";
    if (plus) root.append(h("div",{class:"seg",role:"group","aria-label":t("ex.cat"),style:"margin:0 0 18px"}, [[false, "ex.typeIn"], [true, "ex.back"]].map(([k, label]) =>
      h("button",{type:"button","aria-pressed":String(v.back === k),onclick:()=>{ if (v.back === k) return; v.back = k; d.cat = k ? "" : "income"; v.newIn = v.newOut = null; render(); }}, t(label)))));
    const cats = [...(income ? exInCats() : exOutCats()), ...(manual ? [] : ["move"])];
    root.append(h("div",{class:"fields"}, field(t("ex.cat"), menuField("ex-cat", t("ex.cat"), [...cats.map(c => [c, exCat(c)]), null, ["+", "+ " + t("ex.catOwn")]], v[key] != null ? "+" : d.cat, t("ex.needCat"), c => {
      if (c === "+"){ v[key] = ""; setTimeout(() => document.getElementById("ex-cat-" + key)?.focus(), 0); return; }
      d.cat = c; v[key] = null; }), true)));
    if (v[key] != null) root.append(exCatAdd(v, income, id => { d.cat = id; }));
    const sw = (id, label, on, set) => h("label",{class:"wrow wall",style:"margin-top:12px"}, h("span",{}, label), h("input",{type:"checkbox",class:"switch",role:"switch",id,checked:on,onchange:e=>{ set(e.target.checked); render(); }}));
    // Zaplaceno hotově: takový pohyb se ve výpisu nehledá a s ničím z něj se nespojí
    if (manual) root.append(sw("ex-cash", t("ex.paidCash"), d.cash, x => { d.cash = x; }));
    if (!d.priv && (d.name || m?.name)) root.append(sw("ex-same", t("ex.same"), d.same, x => { d.same = x; }));
    if (exKids().length) root.append(h("div",{class:"fields"}, field(t("ex.kid"), h("select",{id:"ex-kid",onchange:e=>{ d.kid = e.target.value; }},
      h("option",{value:""}, t("ex.kidAll")), exKids().map(c => h("option",{value:c.id, selected:c.id === d.kid}, nm(c)))), true)));
    if (isNew || (["manual","csv"].includes(m.src) && m.by === session.user.id)) root.append(sw("ex-priv", t("ex.priv"), d.priv, x => { d.priv = x; }));
    root.append(h("div",{class:"fields"}, field(t("rc.note"), h("textarea",{id:"ex-note",rows:2,maxlength:300,oninput:e=>{ d.note = e.target.value; }}, d.note), true)));
    if (!isNew && exAdd()) root.append(h("button",{class:"btn ghost small",style:"margin-top:14px",onclick:()=>askModDelete(exName(m), async()=>{
      try{ await exApi({op:"delete", ids:[m.id, ...(m.also || []).map(x => x.id)]}); toast(t("deleted")); exData = null; go(v.from || {name:"exp", month}); }catch{ toast(t("err.saveShort")); } })}, svg(ICON.trash), t("rc.del")),
      manual || m.src === "csv" ? null : h("p",{class:"note",style:"margin-top:8px"}, t("ex.delNote")));
    return root;
  }
  async function saveExp(){
    const v = view, d = v.d, m = v.id ? exData?.list.find(x => x.id === v.id) : null;
    if (!d || v.busy) return;
    const manual = !m || m.src === "manual", n = manual ? csvAmount(d.amount) : m.amount;
    if (!n || Math.abs(n) >= 1e9){ toast(t("ex.needAmount")); document.getElementById("ex-amount")?.focus(); return; }
    if (!d.day){ document.getElementById("ex-day")?.focus(); return; }
    if (!d.cat){ toast(t("ex.needCat")); return; }
    v.busy = "save"; render();
    try{
      await exApi({op:"save", e:{...(m ? {id:m.id} : {}), day:d.day, amount:manual ? (d.type === "in" ? 1 : -1) * Math.abs(n) : n, cur:d.cur, name:d.name.trim(), cat:d.cat, kid:d.kid, note:d.note.trim(), priv:d.priv, same:d.same, cash:manual && d.cash}});
      if (manual) lsSet("aloiz-ex-cur", d.cur);
      exData = null; toast(t("saved")); if (view === v) go(v.mk ? mkHome(v) : {...(v.from || {name:"exp"}), month:d.day.slice(0, 7)});
    }catch(e){ console.warn(e); v.busy = ""; toast(t(e.code === "gone" ? "ex.gone" : "err.saveShort")); if (view === v) render(); }
  }
  // ---------- výdaje: výpis z banky ----------
  function viewExpIo(v){
    exNeed(exData?.month || exMonth(v));
    const root = h("div",{class:"ex"}, exBack(v), h("h1",{class:"h",style:"margin-top:12px"}, t(v.ask ? "ex.askGo" : "ex.io")));
    if (exData?.consent === false && !exData.error){ root.append(exConsent()); return root; }
    if (!exData || exData.loading){ root.append(exWait()); return root; }
    if (exData.error){ root.append(exFailed(exData.month)); return root; }
    if (v.busy === "read"){ root.append(h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("busy.pdf"))); return root; }
    if (v.ask){
      root.append(h("p",{class:"exp"}, t("ex.ask")), ...v.ask.map((q, k) => h("div",{class:"card exq"},
        h("label",{for:"ex-q" + k}, h("b",{}, q.name), h("small",{}, t("ex.moves", q.n) + " · ", exSigned(q.sum, q.cur))),
        menuField("ex-q" + k, q.name, [...exOutCats(), "move"].map(c => [c, exCat(c)]), q.cat, t("ex.askPick"), c => { q.cat = c; }))),
        h("p",{class:"note"}, t("ex.askNote")), h("button",{class:"btn primary",disabled:!!v.busy,onclick:()=>exAnswer(v)}, t("save")));
      return root;
    }
    // Neznámá banka: nejdřív ukázat, co přesně uvidí AI, a poslat to až po klepnutí
    if (v.outline){
      root.append(h("p",{class:"exp"}, t("ex.newBank")), h("h2",{class:"subhead exhead"}, t("ex.aiSees")),
        h("pre",{class:"card exmask",dir:"ltr",tabindex:"0"}, v.outline.map(l => l.c.map(c => c[2]).join("   ")).join("\n")),
        h("div",{class:"exbtns"}, h("button",{class:"btn primary",onclick:()=>exLearn(v)}, t("ex.newBankGo")),
          h("button",{class:"btn ghost",onclick:()=>{ v.outline = v.pages = null; v.err = "ex.errPdf"; render(); }}, t("cancel"))));
      return root;
    }
    if (!v.rows){
      const file = h("input",{type:"file",id:"ex-file",accept:".csv,.pdf,application/pdf,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel",hidden:true,onchange:e=>{ if (e.target.files[0]) exRead(v, e.target.files[0]); }});
      root.append(h("p",{class:"exp"}, t("ex.ioHow")), h("button",{class:"btn primary",onclick:()=>file.click()}, svg(ICON.file), t("ex.ioPick")), file,
        v.err ? h("p",{class:"card",role:"alert"}, v.err === "ex.errBig" ? exBigText() : t(v.err)) : null, h("p",{class:"note",style:"margin-top:14px"}, t("ex.ioSafe")));
      return root;
    }
    const line = (label, n) => h("div",{class:"rcrow"}, h("span",{class:"muted"}, label), h("b",{}, String(n)));
    const days = v.rows.map(r => r.day).sort(), names = exAiNames(v), moved = v.rows.filter(r => r.cat === "move").length;
    root.append(h("section",{class:"sec rcbox"}, line(t("ex.found"), v.rows.length), line(t("ex.period"), rcDate(days[0]) + " – " + rcDate(days.at(-1))),
        line(t("ex.sorted"), v.rows.filter(r => r.cat && r.cat !== "move").length), moved ? line(t("ex.moved"), moved) : null, v.skipped ? line(t("ex.skipped"), v.skipped) : null),
      // Zůstatky potvrdí částky, ne názvy a dny: u banky přečtené s pomocí AI je zkontroluje člověk
      v.learned ? h("section",{class:"sec rcbox"}, h("p",{class:"note",style:"margin:0 0 8px"}, t("ex.newBankCheck")), v.rows.slice(0, 6).map(r => h("div",{class:"rcrow"}, h("span",{style:"overflow-wrap:anywhere"}, rcDate(r.day) + " · " + (r.name || t("ex.noName"))), h("b",{}, exSigned(r.amount, r.cur))))) : null,
      h("label",{class:"wrow wall",style:"margin-top:12px"}, h("span",{}, t("ex.priv")), h("input",{type:"checkbox",class:"switch",role:"switch",checked:!!v.priv,onchange:e=>{ v.priv = e.target.checked; }})));
    if (names.length) root.append(h("h2",{class:"subhead exhead"}, t("ex.aiSees")), h("div",{class:"card"}, h("p",{style:"margin:0;overflow-wrap:anywhere"}, names.join(" · ")), h("p",{class:"note",style:"margin:8px 0 0"}, t("ex.aiNot"))));
    root.append(h("div",{class:"exbtns"},
      h("button",{class:"btn primary",onclick:()=>exSend(v, names)}, t(names.length ? "ex.goAi" : "ex.go")),
      names.length ? h("button",{class:"btn ghost",onclick:()=>exSend(v, [])}, t("ex.goNoAi")) : null));
    return root;
  }
  // Jen názvy obchodů, které nezná ani Aloiz, ani rodina; nikdy lidé, částky ani dny
  const exAiNames = v => [...new Map(v.rows.filter(r => !r.cat && r.ai).map(r => [exKey(r.name), r.name])).values()];
  // Vrácené peníze od neznámého obchodu nejsou příjem, zařadí se jako nákup
  const exSortRow = r => { const cat = exSort(r.name, r.amount); return r.back && isIncome(cat) ? "" : cat; };
  // Rozvržení bank, se kterými pomohla AI, si telefon pamatuje (jen polohy sloupců a začerněné popisky)
  const exPlans = () => { try{ const l = JSON.parse(localStorage.getItem("aloiz-bankplans") || "[]"); return Array.isArray(l) ? l : []; }catch{ return []; } };
  // Jak velký výpis zvládne tarif najednou (lib/plans.js); server to u pohybů hlídá taky
  const exMax = () => lojzik?.expensesMax || TIERS[2].statement;
  const nf = n => n.toLocaleString(locale());
  const exBigText = () => { const m = exMax(), top = TIERS[3].statement;
    return t("ex.errBig", nf(m.moves), nf(m.pages)) + (m.moves < top.moves ? " " + t("ex.errBigPlan", t("plan.t3"), nf(top.moves), nf(top.pages)) : ""); };
  function exRows(v, res){
    if (res.rows.length > exMax().moves) throw Object.assign(new Error("big"), {key:"ex.errBig"});
    v.skipped = res.skipped;
    v.rows = res.rows.map(r => ({...r, name: r.kind === "cash" ? t("ex.cash") : r.kind === "fee" ? t("ex.fee") : r.name,
      cat: r.kind === "move" ? "move" : r.kind ? "other" : exSortRow(r) || (r.hint ? liveCat(r.hint, exBook()) : "")}));
  }
  async function exRead(v, f){
    v.err = ""; v.learned = false;
    try{
      if (f.size > EX_BYTES) throw Object.assign(new Error("big"), {key:"ex.errBig"});
      const buf = await f.arrayBuffer(), pdf = isPdf(f) || new TextDecoder().decode(buf.slice(0, 5)) === "%PDF-";
      if (pdf){ v.busy = "read"; render(); }
      const pages = pdf ? await pdfPages(buf, exMax().pages) : null;
      let res = pdf ? readKnown(pages, exMain(exData.list)) : readStatement(decodeCsv(buf), exMain(exData.list));
      if (pdf && res.error === "pdf"){
        for (const plan of exPlans()){
          let r; try{ r = readWithPlan(pages, plan, exMain(exData.list)); }catch{ continue; }
          if (r.rows){ res = r; v.learned = true; break; }
        }
        const lines = res.error ? outline(pages) : [];
        if (lines.length >= 3){ v.pages = pages; v.outline = lines; }
      }
      if (!v.outline){
        if (res.error) throw Object.assign(new Error(res.error), {key: res.error === "empty" ? "ex.errEmpty" : pdf ? "ex.errPdf" : "ex.errFormat"});
        exRows(v, res);
      }
    }catch(e){ console.warn("statement", e.message); v.err = e.key || (e.name === "PasswordException" ? "ex.errLock" : v.busy ? "ex.errPdf" : "ex.errFormat"); }
    v.busy = "";
    if (view === v) render();
  }
  // AI řekne jen, kde je který sloupec. Pohyby přečte telefon a uzná je, jen když sedí se zůstatky.
  // Běží na pozadí jako čtení z Přidat; výsledek pak člověk zkontroluje na obrazovce výpisu.
  async function exLearn(v){
    const job = bgStart(t("ex.newBankBusy")), show = () => ({label:t("bg.check"), fn:()=>go(v)});
    go({...(v.from || {}), name:"exp"});
    try{
      const {layout} = await exApi({op:"layout", lines:v.outline});
      loadLojzik();
      const plan = layout && makePlan(v.pages, layout), res = plan ? readWithPlan(v.pages, plan, exMain(exData?.list || [])) : {error:"pdf"};
      if (res.error) v.err = "ex.newBankFail";
      else{
        exRows(v, res); v.learned = true;
        try{ localStorage.setItem("aloiz-bankplans", JSON.stringify([plan, ...exPlans()].slice(0, 5))); }catch{}
      }
      v.outline = v.pages = null;
      bgEnd(job, t(res.error ? "bg.fail" : "ex.ioRead"), show(), true);
    }catch(e){
      console.warn("layout", e.message);
      if (e.key){ v.err = e.key; v.outline = v.pages = null; bgEnd(job, t("bg.fail"), show(), true); }
      else bgEnd(job, t(e.code === "no_lojzik" ? "aiErr.no_lojzik" : "ex.newBankOff"), show(), true);
    }
  }
  // Uloží přečtený výpis a hned se vrátí na Výdaje. Neznámé obchody zařadí AI na serveru, doběhne to i po odchodu z apky (exStDone).
  function exSend(v, names){
    const job = bgStart(t("ex.ioBg"));
    job.st = {month: v.rows.map(r => r.day).sort().at(-1).slice(0, 7),
      body: {op:"import", rows:v.rows.map(r => ({day:r.day, amount:r.amount, cur:r.cur, name:r.name, cat:r.cat || ""})), names, priv:!!v.priv}};
    go({...(v.from || {}), name:"exp"});
    exPost(job);
  }
  async function exPost(job){
    const {st} = job;
    try{
      const out = await exApi(st.body);
      if (!out.later){ exStDone(out, job); return; }
      // Pojistka jako u čtení z Přidat: když signál nedojde, pošle se výpis bez AI znovu. Nic se nezdvojí a vrátí se počty.
      if (bgJobs.includes(job)){ job.sent = Date.now(); job.timer = setTimeout(() => { st.body = {...st.body, names: []}; st.late = true; exPost(job); }, 100000); }
    }catch(e){
      console.warn(e);
      const again = {label:t("bg.retry"), fn:()=>{ const j = bgStart(job.label); j.st = st; exPost(j); }};
      bgEnd(job, t(e.code === "no_lojzik" ? "aiErr.no_lojzik" : "err.saveShort"), e.code === "no_lojzik" ? {label:t("ex.goNoAi"), fn:()=>{ st.body = {...st.body, names: []}; again.fn(); }} : again, true);
    }
  }
  function exStDone(out, job){
    const st = job?.st;
    if (out.fail){ if (job) bgEnd(job, t("err.saveShort"), {label:t("bg.retry"), fn:()=>{ const j = bgStart(job.label); j.st = st; exPost(j); }}, true); else toast(t("err.saveShort")); return; }
    loadLojzik(); exData = null;
    const msg = out.noAi ? t("ex.ioNoAi") : st?.late && !out.added ? t("ex.savedTo") : t("ex.done", out.added, out.known) + (out.sorted ? ". " + t("ex.resorted", out.sorted) : "");
    const show = {label:t("bg.show"), fn:()=>go({name:"exp", tab:"list", month:st?.month})};
    if (job) bgEnd(job, msg, show); else toast(msg, show);
    if (view.name === "exp") render();
  }
  // Platby z výpisu, které nepoznal Aloiz ani AI
  const exAsks = list => askGroups(list.filter(m => m.ask && m.cat === "other"));
  async function exAnswer(v){
    if (v.busy) return;
    v.busy = "save"; render();
    try{
      await exApi({op:"answer", list:v.ask.map(q => ({ids:q.ids, cat:q.cat || "other"}))});
      exData = null; toast(t("saved")); if (view === v) go(v.from);
    }catch(e){ console.warn(e); v.busy = ""; toast(t("err.saveShort")); if (view === v) render(); }
  }

  // ---------- Rozvrh (27. 12. 2026, od tarifu Pohodinda; tabulka timetables, supabase/rozvrh.sql) ----------
  // Čte se přímo z databáze, zapisuje jen přes /api/timetable (hlídá tarif a práva). Pravidla jsou v lib/timetable.js.
  let ttReads = {};
  let tts = null, ttsLoading = false, ttTick = 0; // {list, error} | null = načíst
  const TT_SYS = ["bakalari","edupage","skolaonline"];
  const ttOn = () => lojzik ? !!lojzik.timetable : !!session && lsGet("aloiz-tt") === session.user.id;
  const ttAdd = () => !ro() && !!lojzik?.timetableAdd;
  const ttOf = id => tts?.list.find(x => x.child_id === id) || null;
  // Poslední stažený rozvrh zůstane v telefonu, ať je vidět i bez signálu
  const ttKept = () => { try{ const x = JSON.parse(lsGet("aloiz-tts") || "null"); return x && x.uid === session?.user?.id ? x.list : null; }catch{ return null; } };
  async function loadTts(){
    if (ttsLoading || !session) return;
    const uid = session.user.id, kept = ttKept();
    if (offlineOnly){ tts = {list: kept || [], error: !kept}; return; }
    ttsLoading = true;
    try{
      const r = await supabase.from("timetables").select("*");
      if (session?.user?.id !== uid){ ttsLoading = false; return; }
      if (r.error) tts = {list: kept || [], error: !kept};
      else { tts = {list: r.data || []}; lsSet("aloiz-tts", JSON.stringify({uid, list: tts.list})); }
    }catch(e){ console.warn(e); tts = {list: kept || [], error: !kept}; }
    ttsLoading = false;
    // Rozepsaný text by překreslení rušilo, ukáže se to při dalším
    const typing = /^(text|textarea|search)$/.test(document.activeElement?.type || "");
    if (["tt","ttedit","ttbring","pack"].includes(view.name) || (["today","child","edit","check","review"].includes(view.name) && !typing)) render();
  }
  // Rozvrh mimo svůj modul (karta dítěte, událost): hned ten uložený v telefonu, čerstvý se dotáhne
  function ttNeed(){
    if (!ttOn()) return false;
    if (!tts){ const kept = ttKept(); if (kept) tts = {list: kept}; loadTts(); }
    return !!tts?.list.length;
  }
  // Co dítě dělá právě teď: {k, main, sub}; null = bez rozvrhu
  function ttLive(c){
    const tt = ttOf(c.id); if (!tt) return null;
    const td = todayIso(), hm = nowHm(), x = ttDayOf(tt, c, td), n = ttNow(x, hm), at = a => hmText(a);
    if (sickOn(td, c.id).length) return {k:"free", main:t("sick.event"), sub:""};
    if (n.k === "free") return {k:n.k, main:ttOffText(x), sub:""};
    if (n.k === "before") return {k:n.k, main:t("tt.before"), sub:t("tt.from", at(n.next.from))};
    if (n.k === "after") return {k:n.k, main:t("tt.after"), sub:t("tt.from", at(x.to))};
    // Zrovna má něco v kalendáři (třeba lékaře), tak ve třídě nejspíš není
    const ev = expand(td, td).find(i => i.type === "udalost" && i.date === td && i.time && i.endTime && !i.endDate && tripOf(i).from <= hm && hm < tripOf(i).to && forMember(i, c.id));
    if (ev) return {k:n.k, main:ev.title, sub:t("tt.until", at(tripOf(ev).to))};
    if (n.k === "break") return {k:n.k, main:t("tt.break") + " · " + t("tt.until", at(n.next.from)), sub:t("tt.next") + ": " + n.next.s};
    return {k:n.k, main:n.cur.s + " · " + t("tt.until", at(n.cur.to)), sub:n.next ? t("tt.call", at(n.call)) : t("tt.last")};
  }
  const ttGoing = x => !!x && ["before","lesson","break"].includes(x.k);
  const ttEveryMin = (v, on) => { clearTimeout(ttTick); if (on) ttTick = setTimeout(() => { if (view === v && !document.hidden) render(); }, 60000 - Date.now() % 60000 + 200); };
  // Řádek s rozvrhem na kartě dítěte
  function ttChildRow(c, v){
    if (!ttNeed() || !ttOf(c.id)) return null;
    const tt = ttOf(c.id), x = ttLive(c), on = ttGoing(x), nx = on ? "" : nextSchoolDay(tt, addDays(todayIso(), 1), d => ttFree(c, d));
    ttEveryMin(v, on);
    return h("button",{class:"modcard ttchild",onclick:()=>go({name:"tt", kid:c.id})}, h("span",{class:"modic"}, svg(ICON.tt)),
      h("span",{class:"modtx"}, h("b",{}, x.main), h("small",{}, nx ? prettyDate(nx) + " · " + ttSpan(ttDayOf(tt, c, nx)) : x.sub)), svg(ICON.next));
  }
  // ---------- Událost a rozvrh: o které hodiny dítě přijde (uživatel 28. 12.) ----------
  const ttAway = (it, d) => state.children.filter(c => ttOf(c.id) && forMember(it, c.id) && !sickOn(d, c.id).length);
  const ttHitOn = (it, c, d, from, to) => ttHit(ttDayOf(ttOf(c.id), c, d), from, to);
  // Hodiny jako čtverečky vedle sebe a přes ně čas události (sytě) a cesta (světle); co se nevejde, jde posunout do stran
  const stripAt = {};
  // now = aktuální čas místo události: co uběhlo z právě běžící hodiny (o přestávce čárka mezi hodinami) a odučené hodiny bledě
  function ttStripBox(id, all, ev, now = ""){
    const st = ttStrip(all), pct = x => (x / st.total * 100).toFixed(2) + "%";
    // Barva jen uvnitř čtverečku, přes přestávku mezi nimi nejde (uživatel 28. 12.)
    const band = (c, cls, a, b) => { const lo = a > c.from ? a : c.from, hi = b < c.to ? b : c.to, at = x => (st.at(x) - c.x) / c.w * 100;
      return lo < hi ? h("i",{class:cls,style:"inset-inline-start:" + at(lo).toFixed(1) + "%;width:" + (at(hi) - at(lo)).toFixed(1) + "%"}) : null; };
    const box = h("div",{class:"ttstrip",id,tabindex:"0",role:"group","aria-label":all.filter(l => !l.g).map(l => l.s + " " + hmText(l.from) + "–" + hmText(l.to)).join(", ")},
      h("div",{style:"min-width:" + Math.round(st.total * 4.4) + "px"},
        st.cells.map(c => h("div",{class:"ttsq" + (c.g ? " gap" : "") + (ev && c.from < ev.to && ev.from < c.to ? " hit" : "") + (now && c.from <= now && now < c.to ? " cur" : now && c.to <= now ? " past" : ""),"aria-current":now && c.from <= now && now < c.to ? "time" : null,title:c.s,style:"inset-inline-start:" + pct(c.x) + ";width:" + pct(c.w)},
          ev ? [band(c, "trip", ev.from, ev.time), band(c, "ev", ev.time, ev.end), band(c, "trip", ev.end, ev.to)] : now ? band(c, "done", c.from <= now && now < c.to ? c.from : now, now) : null,
          // Volná hodina je prázdné okénko; čas události se vybarví i v něm, ať je vidět přesah (uživatel 29. 12.)
          c.g ? null : [h("b",{}, c.a), h("small",{}, hmText(c.from)), h("small",{}, hmText(c.to))])),
        now && now >= st.cells[0].from && !st.cells.some(c => c.from <= now && now < c.to) ? h("i",{class:"nowline",style:"inset-inline-start:" + pct(st.at(now))}) : null));
    const key = ev?.key || (now ? (st.cells.findLast(c => c.from <= now)?.from || "-") : ""); // s novou hodinou se proužek posune za ní
    // Po překreslení zůstane posunutý, kde byl; po změně času ukáže zasažené hodiny
    requestAnimationFrame(() => {
      if (!box.isConnected) return; // mezitím překresleno: posun by se uložil jako nula
      const kept = stripAt[id];
      if (kept?.key === key) box.scrollLeft = kept.x;
      else if (ev || now){ const mid = (st.at(ev ? ev.from : now) + st.at(ev ? ev.to : now)) / 2 / st.total * box.scrollWidth - box.clientWidth / 2; box.scrollLeft = (document.documentElement.dir === "rtl" ? -1 : 1) * Math.max(0, mid); }
      stripAt[id] = {key, x:box.scrollLeft};
    });
    box.addEventListener("scroll", () => { if (box.isConnected) stripAt[id] = {key, x:box.scrollLeft}; }, {passive:true});
    return box;
  }
  /** o: {id, full = formulář (celý den a porovnání dnů), occ = den výskytu, onDate, onEnd} */
  function ttImpact(it, o){
    if (it.type !== "udalost" || !it.date || isSick(it) || !ttNeed()) return null;
    const date = o.occ || it.date, n = Math.min(spanDays(it.date, it.endDate), 31), td = todayIso();
    if (addDays(date, n) < td) return null;
    // Celodenní záznam nemusí znamenat, že dítě ve škole není (narozeniny, sběr papíru): jen ve formuláři a jen kolik má hodin
    const allDay = !it.time;
    if (allDay && (!o.full || it._allDay === false)) return null;
    const guess = !o.full && !allDay && !n && (!it.endTime || !!it._endGuess);
    const end = allDay ? "" : it.endTime || (n ? "" : minHm(Math.min(hmMin(it.time) + 60, 1439)));
    // Cesta se počítá do zmeškaných hodin
    const single = !allDay && !n, trip = single ? tripOf({...it, endTime:end}) : null, from = trip ? trip.from : it.time, to = trip ? trip.to : end;
    // Událost těsně před školou nebo po ní: hodiny nezasáhne, ale cesta by mohla
    const near = all => o.full && single && all.length && minHm(Math.min(1439, hmMin(to) + 60)) > all[0].from && minHm(Math.max(0, hmMin(from) - 60)) < all.reduce((a, l) => l.to > a ? l.to : a, "");
    const rows = ttAway(it, date).map(c => {
      if (!n) return {c, ...ttHitOn(it, c, date, from, to)};
      const days = Array.from({length:n + 1}, (_, k) => ttHitOn(it, c, addDays(date, k), k ? "" : it.time, k === n ? to : ""));
      return {c, all:[], hit:days.flatMap(x => x.hit)};
    }).filter(x => x.hit.length || it._ttCmp || near(x.all));
    if (!rows.length) return null;
    const box = h("div",{class:"ttimpact" + (o.full ? " full" : "")}, rows.map(({c, all, hit}) => {
      const names = [...new Set(hit.map(l => l.s))].join(", ");
      const head = !hit.length ? t("tt.noHit") : n ? t("tt.total", hit.length) : allDay ? t("tt.dayOn") + " · " + ttSpan({from:all[0].from, to:all.reduce((a, l) => l.to > a ? l.to : a, "")})
        : hit.length === all.length ? t("tt.missAll") : t("tt.miss", hit.length);
      // Nad proužkem hodin jen jméno, o co dítě přijde, je vidět v něm (uživatel 28. 12.)
      return h("div",{class:"tthitrow",style:"--c:" + mc(c.color)},
        h("p",{}, h("i",{class:"dot",style:"background:" + mc(c.color)}), h("b",{}, nm(c)), o.full && single && all.length ? "" : " · " + head + (o.full || n || !names ? "" : ": " + names)),
        o.full && all.length ? ttStripBox(o.id + "-strip-" + c.id, withGaps(all, ttOf(c.id).hours), single ? {time:it.time, end, from, to, key:date + from + to} : null) : null);
    }));
    if (guess && o.onEnd && rows.some(x => x.hit.length)) box.append(h("div",{class:"ttback"}, h("span",{}, t("tt.guess")),
      pick("time", o.id + "-back", it.endTime || to, it.endTime || to, t("f.endTime"), v => { if (!v) return; setEndTime(it, v); it._endGuess = false; o.onEnd(); })));
    // Odchod ze školy a návrat: dokud nejsou vyplněné, platí začátek a konec události
    if (o.full && single && extraOn){
      const f = (k, label, dflt) => { const val = it.pay?.[k] || ""; return h("div",{}, h("span",{}, t(label)),
        pick("time", o.id + "-" + k, val || dflt, val || dflt, t(label), v => { it.pay = {...(it.pay || {}), [k]: v === dflt ? "" : v}; render(); })); };
      box.append(h("div",{class:"tttrip"}, f("leave", "tt.leave", it.time), f("back", "tt.return", end)));
    }
    // Stejný čas v ostatních dnech týdne; klepnutím se událost přesune
    if (o.full && !allDay && !n && !it.repeat){
      const mon = mondayOf(date), days = Array.from({length:5}, (_, k) => addDays(mon, k)).filter(d => d >= td || d === date);
      if (days.length > 1) box.append(h("p",{class:"note"}, t("tt.cmp")), h("div",{class:"ttcmp"}, days.map(d => {
        const x = ttAway(it, d).reduce((a, c) => a + ttHitOn(it, c, d, from, to).hit.length, 0), day = new Date(d + "T12:00:00");
        return h("button",{type:"button",id:o.id + "-cmp" + weekDay(d),class:x ? "" : "ok","aria-pressed":String(d === date),"aria-label":weekdayLong(day) + ": " + x,
          onclick:()=>{ it._ttCmp = true; setStart(it, d); o.onDate?.(); render(); }}, h("span",{}, weekdayShort(day)), h("b",{}, String(x)));
      })));
    }
    return box;
  }
  function openTt(){ tts = null; go({name:"tt", want:filter}); } // want = dítě vybrané na Dnes, když rozvrh má
  // Rozvrh se ukáže u dětí; u dospělého jen když ho už má
  const ttKids = () => state.children.filter(c => !isAdult(c) || ttOf(c.id));
  // Zkouška jen pro správce (uživatel 29. 12. 2026): do konce vánočních prázdnin rozvrh, jako by prázdniny nebyly. Po 3. 1. 2027 smazat.
  const ttTrial = d => !!lojzik?.admin && d >= "2026-12-23" && d <= "2027-01-03";
  const ttFree = (c, d) => { if (ttTrial(d)) return ""; const x = holsFor(d, d, c.id)[0]; return x ? holName(x) : ""; };
  const ttDayOf = (tt, c, d) => ttDay(ttTrial(d) && tt.days?.[d]?.o ? {...tt, days:{}} : tt, d, ttFree(c, d));
  const ttOffText = x => !x.off || x.off === "-" || x.off === true ? t("tt.free") : x.off;
  const nowHm = () => { const d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const hmText = s => s.replace(/^0/, "");
  const ttSpan = x => ltr(hmText(x.from) + "–" + hmText(x.to));
  // Dnešek, dokud vyučování neskončí, jinak nejbližší školní den
  function ttStart(tt, c){
    const td = todayIso(), x = tt ? ttDayOf(tt, c, td) : null;
    if (!tt || (x.to && x.to > nowHm())) return td;
    return nextSchoolDay(tt, addDays(td, 1), d => ttFree(c, d)) || td;
  }
  // O den dál; víkend se přeskočí, pokud na něj škola nic neposlala
  function ttStep(tt, d, by){
    for (let k = 1; k < 4; k++){ const x = addDays(d, k * by); if (weekDay(x) < 6 || tt?.days?.[x]) return x; }
    return addDays(d, by);
  }
  async function ttApi(body){
    try{
      const r = await apiFetch("/api/timetable", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(body)});
      return {ok:r.ok, status:r.status, ...await r.json().catch(() => ({}))};
    }catch(e){ console.warn(e); return {ok:false, error:"failed"}; }
  }
  function ttErr(out, reading){
    const e = out.error;
    if (e === "register"){ openReg("ai"); return; }
    if (e === "no_lojzik") loadLojzik();
    toast(t(["no_lojzik","not_allowed","login"].includes(e) ? "aiErr." + e : e === "plan" ? "tt.needPlan" : e === "busy" ? "sch.busy" : e === "relogin" ? "tt.relogin"
      : e === "school" ? "tt.schoolErr" : e === "empty" ? (reading ? "tt.noRead" : "tt.schoolEmpty") : reading ? "aiErr.failed" : "err.saveShort") + (reading && (e === "failed" || !e) ? " (" + (out.why || (out.status ? "HTTP " + out.status : "offline")) + ")" : ""),
      e === "relogin" ? {label:t("sch.title"), fn:()=>{ openOnly("school"); go({name:"settings"}); }} : undefined);
  }
  const ttPut = row => { if (row && tts) tts.list = [...tts.list.filter(x => x.child_id !== row.child_id), row]; };
  async function ttSchool(v, c, linkId, student = null){
    if (v.busy) return;
    v.busy = "school"; render();
    const out = await ttApi({action:"school", childId:c.id, linkId, student});
    v.busy = "";
    if (out.students) v.pick = {linkId, students: out.students};
    else if (!out.ok) ttErr(out);
    else { v.pick = null; v.setup = false; v.date = ""; await loadTts(); toast(t("tt.done")); }
    if (view === v) render();
  }
  async function ttRefresh(v, c){
    if (v.busy) return;
    v.busy = "school"; render();
    const out = await ttApi({action:"refresh", childId:c.id});
    v.busy = "";
    if (!out.ok) ttErr(out); else { await loadTts(); toast(t("tt.done")); }
    if (view === v) render();
  }
  // Ze snímku obrazovky vyřízne prázdné pruhy nad a pod rozvrhem, ať se tabulka před čtením nezmenší a drobné písmo zůstane čitelné
  // a podle čar tabulky najde spojená políčka (dvouhodinovky), ty AI z obrázku často přehlédne. Vrací {file, grid}
  async function ttCrop(file){
    let grid = null;
    try{
      const bmp = await openImage(file), w = bmp.width, h0 = bmp.height;
      if (w * h0 > 12e6) return {file, grid}; // velká fotka z foťáku prázdné pruhy nemá
      const c = document.createElement("canvas"); c.width = w; c.height = h0;
      const g = c.getContext("2d", {willReadFrequently:true}); g.drawImage(bmp, 0, 0);
      const px = g.getImageData(0, 0, w, h0).data;
      grid = gridGaps(px, w, h0);
      const parts = busyRows(px, w, h0), h1 = parts.reduce((n, p) => n + p.h, 0);
      if (h1 > h0 * .9 || h1 < 100) return {file, grid};
      const out = document.createElement("canvas"); out.width = w; out.height = h1;
      const o = out.getContext("2d"); let y = 0;
      for (const p of parts){ o.drawImage(bmp, 0, p.y, w, p.h, 0, y, w, p.h); y += p.h; }
      return {file: await new Promise(r => out.toBlob(b => r(b || file), "image/png")), grid};
    }catch(e){ console.warn(e); return {file, grid}; }
  }
  // Fotka nebo PDF: AI vrátí tabulku k opravě, uloží se až tlačítkem Uložit
  // Vrací odpověď serveru; job = řádek nahoře, když čtení nezačalo v modulu
  async function ttRead(v, c, files, again = "", job = null){
    files = [...files].filter(f => isPdf(f) || /^image\//.test(f.type)).slice(0, MAX_IMAGES);
    if (!files.length || v.busy) return;
    const pdf = files.find(isPdf);
    if (pdf && pdf.size > MAX_PDF_BYTES){ toast(t("aiErr.pdf_big")); return; }
    v.busy = "read"; v.kid = c.id; if (view === v) render();
    let out;
    try{
      const cut = pdf ? [] : await Promise.all(files.map(ttCrop)), grid = cut.length === 1 && cut[0].grid;
      out = await ttApi({action:"read", bg:true, again, ...(pdf ? {pdf: await blobToBase64(pdf)} : {images: await Promise.all(cut.map(x => shrinkImage(x.file))), ...(grid && {grid})})});
    }
    catch(e){ console.warn(e); out = {error:"failed"}; }
    v.busy = "";
    if (out.ok && out.id){ if (job) ttBars[c.id] = job; ttReads[c.id] = {id:out.id, at:Date.now()}; ttReadsKeep(); ttPoll(); }
    else if (!job) ttErr(out, true);
    if (view === v) render();
    return out;
  }
  // Rozvrh poslaný přes Přidat nebo Sdílet: Aloiz ho poznal sám, nebo ho člověk vybral. Přečte ho modul Rozvrh, uloží se až po kontrole.
  const ttSeen = (p, args) => !!p.rz && ttAdd() && !!args?.files?.length;
  async function ttFrom(args, again = "", job = null){
    job ||= bgStart(t("tt.reading"));
    bgLabel(job, t("tt.reading")); clearTimeout(job.timer);
    job.sent = 0; // výsledek z /api/share už k tomuto řádku nepatří
    if (!tts) await loadTts();
    const kids = ttKids();
    if (!kids.length){ bgEnd(job, t("tt.noKids"), {label:t("fam.title"), fn:()=>go({name:"family"})}, true); return; }
    if (kids.length === 1){ ttSend(kids[0], args, again, job); return; }
    const open = () => kamDialog(args, t("tt.whose"), "", done => h("div",{class:"kamkids"}, kids.map(c =>
      h("button",{type:"button",class:"btn ghost kamkid",onclick:()=>{
        if (netDown()){ toast(t("off.ai")); return; }
        done(); ttSend(c, args, again, bgStart(t("tt.reading")));
      }}, h("span",{class:"dot",style:"background:" + mc(c.color)}), nm(c)))));
    // Do rozdělané úpravy ani do jiného okna neskáčeme, výběr počká na řádku nahoře
    bgEnd(job, t("tt.whose"), {label:t("kam.pick"), fn:open}, true);
    if (!busy && !newsHold(view) && !document.querySelector(".dlgwrap:not(.out)")) open();
  }
  async function ttSend(c, args, again, job){
    const out = await ttRead({}, c, args.files, again, job);
    if (out?.ok) return;
    if (out && !["no_lojzik","not_allowed","login","plan","register"].includes(out.error)){
      bgFail(job, () => ttSend(c, args, again, bgStart(t("tt.reading")))); return; }
    bgEnd(job, ""); if (out) ttErr(out, true); // bez odpovědi (velké PDF) už to řekla hláška
  }
  // Čtení na pozadí: běží na serveru, tady se jen pamatuje číslo čtení (i přes zavření aplikace) a po dočtení výsledek, dokud ho člověk neuloží.
  // ttReads = {dítě: {id, at, out}}, out = přečtená tabulka
  const ttBars = {};
  let ttPollTimer = 0, ttPolling = false;
  const ttReadsKeep = () => lsSet("aloiz-tt-read", Object.keys(ttReads).length ? JSON.stringify({uid:session?.user?.id, list:ttReads}) : "");
  const ttReadDone = kid => { delete ttReads[kid]; ttReadsKeep(); };
  function ttResume(uid){
    ttReads = {};
    try{ const x = JSON.parse(lsGet("aloiz-tt-read") || "null"); if (x?.uid === uid) ttReads = Object.fromEntries(Object.entries(x.list || {}).filter(([, r]) => Date.now() - r.at < 7 * 86400000)); }catch{}
    if (Object.values(ttReads).some(r => !r.out)) ttPoll();
  }
  const ttReview = kid => { const c = child(kid), r = ttReads[kid]; if (c && r?.out) go({...ttEditView(c, r.out, "photo"), draft:r.id}); };
  async function ttPoll(){
    clearTimeout(ttPollTimer);
    const uid = session?.user?.id;
    for (const [kid, r] of Object.entries(ttReads)) if (!r.out && !bgJobs.includes(ttBars[kid])) ttBars[kid] = bgStart(t("tt.reading"));
    if (!uid || ttPolling) return;
    ttPolling = true;
    for (const [kid, r] of Object.entries(ttReads).filter(([, r]) => !r.out)){
      const x = await ttApi({action:"draft", id:r.id});
      if (session?.user?.id !== uid || ttReads[kid] !== r) continue;
      // Server čte nejdéle 3 minuty; bez signálu se čeká dál
      const res = x.out || (Date.now() - r.at > (x.wait ? 200000 : 86400000) ? {error:"failed", why:"timeout"} : null);
      if (!res) continue;
      loadLojzik();
      if (res.ok){
        r.out = {hours:res.hours, lessons:res.lessons}; ttReadsKeep();
        const here = view.name === "tt" && view.kid === kid;
        bgEnd(ttBars[kid], here ? "" : t("tt.waiting"), {label:t("bg.check"), fn:()=>ttReview(kid)}, true);
        if (here){ ttReview(kid); toast(t("tt.filled")); }
      } else {
        // Hláška zůstane nahoře, dokud na ni člověk neklepne: mohl být zrovna v jiné aplikaci
        ttReadDone(kid); bgEnd(ttBars[kid], res.error === "empty" ? t("tt.noRead") : t("aiErr.failed") + (res.why ? " (" + res.why + ")" : ""), null, true);
        if (view.name === "tt") render();
      }
    }
    ttPolling = false;
    clearTimeout(ttPollTimer);
    if (Object.values(ttReads).some(r => !r.out)) ttPollTimer = setTimeout(() => { if (!document.hidden) ttPoll(); }, 6000);
  }
  function viewTt(v){
    clearTimeout(ttTick);
    if (!tts) loadTts();
    const kids = ttKids(), c = kids.find(x => x.id === v.kid) || kids.find(x => x.id === v.want && ttOf(x.id)) || kids.find(x => ttOf(x.id)) || kids[0], tt = c && ttOf(c.id), school = tt?.source === "school";
    const edit = tt && ttAdd() && !v.setup;
    const root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")), titleRow(titleMenu(t("tt.title"), [], [
      edit && !school ? {icon:svg(ICON.pen), label:t("tt.edit"), fn:()=>go(ttEditView(c, tt, tt.source))} : null,
      edit ? {icon:svg(ICON.bag), label:t("tt.bring"), fn:()=>go({name:"ttbring", kid:c.id, from:{name:"tt", kid:c.id}})} : null,
      edit && school && tt.link_id ? {icon:svg(ICON.repeat), label:t("tt.refresh"), fn:()=>ttRefresh(v, c)} : null,
      tt?.lessons.length ? {icon:svg(ICON.share), label:t("tt.image"), fn:()=>{ render(); ttImage(c, tt); }} : null,
      edit ? {icon:svg(ICON.swap), label:t("tt.replace"), fn:()=>{ v.setup = true; v.kid = c.id; render(); }} : null,
      edit ? {icon:svg(ICON.trash), label:t("tt.del"), fn:()=>{ render(); askModDelete(t("tt.title") + " · " + nm(c), async () => {
        const out = await ttApi({action:"delete", childId:c.id});
        if (!out.ok){ ttErr(out); return; }
        await loadTts(); toast(t("tt.deleted")); }); }} : null])));
    if (!tts || tts.error){ root.append(tts ? h("p",{class:"empty"}, t("err.load")) : h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("loading"))); return root; }
    if (!c){
      root.append(h("p",{class:"empty"}, t("tt.noKids")));
      if (!ro()) root.append(h("button",{class:"btn ghost docphoto",onclick:()=>go({name:"family"})}, svg(ICON.people), t("fam.title")));
      return root;
    }
    const date = v.date || ttStart(tt || tts.list.find(x => kids.some(k => k.id === x.child_id)), tt ? c : kids.find(k => ttOf(k.id)) || c), td = todayIso();
    // Víc dětí: dokud dnes někdo má školu, co zrovna dělá; jinak kdo kdy začíná a končí. Klepnutím se přepne.
    const now = !v.date || v.date === td ? new Map(kids.map(k => [k.id, ttLive(k)])) : new Map(), live = [...now.values()].some(ttGoing);
    if (kids.length > 1) root.append(h("section",{class:"sec rcbox ttkids",role:"group","aria-label":t("f.who")}, kids.map(k => {
      const own = ttOf(k.id), x = own && ttDayOf(own, k, date);
      return h("button",{class:"carwatch",id:"tt-kid-" + k.id,"aria-pressed":String(k.id === c.id),onclick:()=>{ if (v.busy) return; v.kid = k.id; v.setup = false; v.pick = null; if (!live) v.date ||= tt ? date : ""; render(); }},
        h("i",{class:"dot",style:"background:" + mc(k.color)}), h("span",{}, nm(k)),
        live && own ? h("b",{class:"ttlive" + (ttGoing(now.get(k.id)) ? "" : " muted")}, now.get(k.id).main, h("small",{}, now.get(k.id).sub)) :
        h("b",{class:x?.from ? "" : "muted"}, !own ? t("tt.none") : sickOn(date, k.id).length ? t("sick.event") : x.from ? ttSpan(x) : t("tt.free"))); })));
    const rd = ttReads[c.id];
    if (rd?.out && ttAdd()) root.append(h("button",{class:"modcard",id:"tt-waiting",style:"margin:14px 0",onclick:()=>ttReview(c.id)}, h("span",{class:"modic"}, svg(ICON.cam)), h("span",{class:"modtx"}, h("b",{}, t("tt.waiting")), h("small",{}, t("bg.check"))), svg(ICON.next)));
    if (!tt || v.setup){ root.append(ttSetup(v, c, tt)); return root; }
    if (v.busy) root.append(h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("tt.loadingSchool")));
    const week = lsGet("aloiz-tt-view") === "week";
    // Hned po otevření, v Den i Týden: dnešní hodiny vedle sebe a kde v nich zrovna jsme (uživatel 29. 12.)
    const run = (!v.date || v.date === td) && !sickOn(td, c.id).length ? ttDayOf(tt, c, td).lessons.filter(l => l.c !== "x" && l.from && l.to) : [];
    const going = run.length > 0 && run.some(l => l.to > nowHm());
    if (going) root.append(h("div",{class:"ttrun",style:"--c:" + mc(c.color)}, ttStripBox("tt-run-" + c.id, withGaps(run, tt.hours), null, nowHm())));
    root.append(h("div",{class:"seg ttseg",role:"group","aria-label":t("tt.title")}, [["", "tt.day"], ["week", "tt.week"]].map(([k, label]) =>
      h("button",{type:"button","aria-pressed":String(week === !!k),onclick:()=>{ lsSet("aloiz-tt-view", k); render(); }}, t(label)))));
    const move = by => { v.date = week ? addDays(date, by * 7) : ttStep(tt, date, by); v.kid = c.id; render(); };
    const mon = mondayOf(date), short = d => new Date(d + "T12:00:00").toLocaleDateString(locale(), {day:"numeric", month:"numeric"});
    const twoWeeks = tt.lessons.some(l => l.w);
    const label = week ? short(mon) + " – " + short(addDays(mon, 4)) : date === td ? t("today") : date === addDays(td, 1) ? t("tomorrow") : dayLabel(new Date(date + "T12:00:00"));
    root.append(h("div",{class:"monthnav ttnav"},
      h("button",{class:"iconbtn bare","aria-label":t(week ? "tt.prevW" : "tt.prevD"),onclick:()=>move(-1)}, svg(ICON.back)),
      h("button",{class:"ttdate",onclick:()=>{ v.date = ""; render(); }}, h("b",{}, label), twoWeeks ? h("small",{}, t(weekKind(date) === 1 ? "tt.odd" : "tt.even")) : null),
      h("button",{class:"iconbtn bare","aria-label":t(week ? "tt.nextW" : "tt.nextD"),onclick:()=>move(1)}, svg(ICON.next))));
    const box = h("div",{class:"ttbox"}, week ? ttWeek(v, tt, c, mon) : ttDayBox(tt, c, date));
    onSwipe(box, move);
    root.append(box);
    if (school && tt.synced_at) root.append(h("p",{class:"note"}, t("sch.last", new Date(tt.synced_at).toLocaleString(locale(), {day:"numeric", month:"numeric", hour:"2-digit", minute:"2-digit"}))));
    // Teď a Potom se posouvají samy
    ttEveryMin(v, live || going || (!week && date === td));
    return root;
  }
  function ttDayBox(tt, c, date){
    const x = ttDayOf(tt, c, date), out = [], sick = sickOn(date, c.id).length, now = date === todayIso() ? nowHm() : "";
    if (sick) out.push(h("p",{class:"ttnote",style:sickStyle(sickOn(date, c.id))}, t("sick.event")));
    if (!x.lessons.length) return [...out, h("div",{class:"ttfree"}, h("b",{}, ttOffText(x)), x.off && ttOffText(x) !== t("tt.free") ? h("span",{}, t("tt.free")) : null)];
    const on = x.lessons.filter(l => l.c !== "x"), cur = now && on.find(l => l.from <= now && now < l.to), next = now && on.find(l => l.from > now);
    // Kde právě jsme, ukazuje proužek nahoře (viewTt); karta Teď a Potom zrušena (uživatel 29. 12.)
    if (x.from && !cur && !next) out.push(h("p",{class:"ttspan"}, ttSpan(x)));
    const bring = bringOn(tt, x);
    if (bring.length) out.push(h("section",{class:"card ttbring"}, h("span",{class:"eyebrow"}, t("tt.bring")), bring.map(b => h("p",{}, h("b",{}, b.what), " · " + b.s))));
    out.push(h("section",{class:"sec rcbox ttlist",style:"--c:" + mc(c.color)}, withGaps(x.lessons, tt.hours).map(l => h("div",{class:"ttrow" + (l.c === "x" ? " off" : l.c ? " chg" : "") + (l === cur ? " now" : ""),"aria-current":l === cur ? "time" : null},
      h("span",{class:"ttn"}, l.n), h("span",{class:"tttime"}, l.q ? null : [hmText(l.from), h("small",{}, hmText(l.to))]),
      h("span",{class:"ttsub"}, h("b",{}, l.s), l.c || l.i ? h("small",{}, [l.c === "x" ? t("tt.cancelled") : l.c ? t("tt.changed") : "", subjectKey(l.i) === subjectKey(l.c === "x" ? t("tt.cancelled") : t("tt.changed")) ? "" : l.i].filter(Boolean).join(" · ")) : null)))));
    return out;
  }
  function ttWeek(v, tt, c, mon){
    const days = Array.from({length:5}, (_, k) => ttDayOf(tt, c, addDays(mon, k))), td = todayIso();
    const key = l => l.n || l.from, rows = new Map();
    for (const l of days.flatMap(d => d.lessons)) if (!rows.has(key(l)) || (l.from && l.from < rows.get(key(l)).from)) rows.set(key(l), l);
    // Volné hodiny mezi vyučováním; když ji mají všechny dny (třeba oběd), dostane sloupec taky
    const gaps = days.map(d => ttGaps(d.lessons, tt.hours));
    for (const l of gaps.flat()) if (!rows.has(key(l))) rows.set(key(l), l);
    // Dny vlevo pod sebou, hodiny nahoře jako v běžném rozvrhu (uživatel 28. 12.); v políčkách zkratky, klepnutí otevře celý den
    const cols = [...rows.values()].sort((a, b) => a.from.localeCompare(b.from)), open = d => { lsSet("aloiz-tt-view", ""); v.date = d.date; render(); };
    const grid = h("div",{class:"ttgrid",style:"--c:" + mc(c.color) + ";--n:" + cols.length}, h("span",{class:"ttgd"}),
      cols.map(r => h("span",{class:"ttgn"}, h("b",{}, r.n), r.q ? null : [h("small",{}, hmText(r.from)), h("small",{}, hmText(r.to))])));
    for (const [k, d] of days.entries()){
      const day = new Date(d.date + "T12:00:00");
      grid.append(h("button",{class:"tth ttgd" + (d.date === td ? " today" : ""),"aria-label":weekdayLong(day) + " " + day.getDate() + ".",onclick:()=>open(d)}, weekdayShort(day), h("small",{}, day.getDate())));
      for (const r of cols){
        const ls = d.lessons.filter(l => key(l) === key(r));
        grid.append(h("div",{class:"ttcell" + (ls.length ? "" : gaps[k].some(l => key(l) === key(r)) ? " gap" : " none") + (ls.length && ls.every(l => l.c === "x") ? " off" : ls.some(l => l.c) ? " chg" : ""),
          title:ls.map(l => l.s).join(" / "),"aria-label":ls.map(l => l.s).join(" / ") || null,onclick:()=>open(d)},
          ls.map(l => h("span",{}, (l.a || subjectAbbr(l.s)).replace(/\//g, "/\u200b")))));
      }
    }
    const wide = h("div",{class:"ttwide"}, grid);
    // Když se hodiny nevejdou, posouvá prst je; jinak přepíná týdny
    requestAnimationFrame(() => wide.classList.toggle("scroll", wide.scrollWidth > wide.clientWidth + 1));
    const off = days.filter(d => !d.lessons.length);
    return [rows.size ? wide : null, off.length === 5 ? h("div",{class:"ttfree"}, h("b",{}, ttOffText(days[0]))) : null,
      ...(off.length < 5 ? off : []).map(d => h("p",{class:"note",style:"margin:8px 0 0"}, weekdayShort(new Date(d.date + "T12:00:00")) + ": " + ttOffText(d)))];
  }
  // Odkud rozvrh vzít: připojená škola, fotka nebo PDF, ručně
  function ttSetup(v, c, tt){
    if (!ttAdd()) return h("div",{}, h("p",{class:"empty"}, t(ro() ? "tt.emptyRo" : "tt.needPlan")),
      ro() ? null : h("button",{class:"btn ghost docphoto",onclick:()=>go({name:"plans"})}, t("plan.title")));
    if (v.busy) return h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t(v.busy === "read" ? "tt.reading" : "tt.loadingSchool"));
    if (ttReads[c.id] && !ttReads[c.id].out) return h("p",{class:"empty",id:"tt-bg"}, t("tt.readBg"));
    if (v.pick) return h("div",{}, h("p",{class:"empty"}, t("tt.which", nm(c))), h("section",{class:"sec rcbox"}, v.pick.students.map(s =>
      h("button",{class:"carwatch",onclick:()=>ttSchool(v, c, v.pick.linkId, s.id)}, h("span",{}, s.name), svg(ICON.next)))));
    if (!school) loadSchool();
    const links = (school?.links || []).filter(l => TT_SYS.includes(l.system)).sort((a, b) => Number(b.child_id === c.id) - Number(a.child_id === c.id));
    const file = h("input",{type:"file",id:"tt-file",accept:"image/*,application/pdf",multiple:true,hidden:true,onchange:e=>{ const f = [...e.target.files]; e.target.value = ""; ttRead(v, c, f); }});
    const opt = (icon, label, sub, fn, more) => h("button",{class:"modcard",onclick:fn}, more || null, h("span",{class:"modic"}, svg(icon)), h("span",{class:"modtx"}, h("b",{}, label), h("small",{}, sub)), svg(ICON.next));
    return h("div",{}, h("p",{class:"empty",style:"padding-bottom:0"}, t("tt.start", nm(c))), h("div",{class:"modcards"},
      schoolOn() && links.map(l => opt(TOUR_ICON.school, t("tt.fromSchool", sysName(l.system)), [l.student_name, t("tt.schoolNote")].filter(Boolean).join(" · "), () => ttSchool(v, c, l.id))),
      schoolOn() && !links.length ? opt(TOUR_ICON.school, t("tt.link"), t("tt.linkNote"), () => { openOnly("school"); go({name:"settings"}); }) : null,
      opt(ICON.cam, t("tt.photo"), t("tt.photoNote"), () => { if (anon()) openReg("ai"); else file.click(); }, file),
      opt(ICON.pen, t("tt.hand"), t("tt.handNote"), () => go(ttEditView(c, tt?.source === "school" ? tt : {}, "hand")))),
      tt ? h("button",{class:"btn ghost docphoto",onclick:()=>{ v.setup = false; render(); }}, t("tt.keep")) : null);
  }
  // Úprava rozvrhu: předměty po dnech a zvonění. cells = {"den|hodina|týden": {s, t}}, týden 0 = každý, 1 = lichý, 2 = sudý
  function ttEditView(c, tt, source){
    const cells = {};
    for (const l of tt.lessons || []) cells[[l.d, l.n, l.w || 0].join("|")] = {s:l.s, a:l.a || "", t:l.t || "", ...(l.o && {o:l.o, oa:l.oa || ""})};
    const hours = (tt.hours?.length ? tt.hours : DEF_HOURS.slice(1, 7)).map(x => ({...x}));
    return {name:"ttedit", kid:c.id, source, day:1, tab:"", hours, cells, dirty: source === "photo" && !tt.child_id, from:{name:"tt", kid:c.id}};
  }
  const ttSplit = (v, n) => !!(v.cells[[v.day, n, 1].join("|")] || v.cells[[v.day, n, 2].join("|")]);
  function viewTtEdit(v){
    const c = child(v.kid);
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>leaveEdit(() => go(v.from))}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("tt.title") + (c ? " · " + nm(c) : "")),
      h("div",{class:"seg ttseg",role:"group","aria-label":t("tt.title")}, [["", "tt.subjects"], ["bell", "tt.times"]].map(([k, label]) =>
        h("button",{type:"button","aria-pressed":String(v.tab === k),onclick:()=>{ v.tab = k; render(); }}, t(label)))));
    const nums = v.hours.map(x => Number(x.n)), add = n => { const from = DEF_HOURS.find(x => x.n === String(n)) || {n:String(n), from:"", to:""};
      v.hours = [...v.hours, {...from}].sort((a, b) => a.n - b.n); v.dirty = true; render(); };
    if (v.tab === "bell") root.append(h("section",{class:"sec rcbox"}, v.hours.map((x, i) => h("div",{class:"ttbell"}, h("span",{class:"ttn"}, x.n),
      ["from","to"].map(k => h("input",{type:"time",id:"tt-" + k + i,value:x[k],"aria-label":t("tt.hourN", x.n) + ", " + t(k === "from" ? "tt.begin" : "tt.end"),onchange:e=>{ x[k] = e.target.value; v.dirty = true; }})),
      h("button",{type:"button",class:"iconbtn bare","aria-label":t("tt.delHour", x.n),onclick:()=>{ v.hours.splice(i, 1); for (const k of Object.keys(v.cells)) if (k.split("|")[1] === x.n) delete v.cells[k]; v.dirty = true; render(); }}, svg(ICON.trash))))));
    else {
      root.append(h("div",{class:"chips ttdays",role:"group","aria-label":t("tt.day")}, [1,2,3,4,5].map(d => h("button",{type:"button",class:"chip","aria-pressed":String(v.day === d),onclick:()=>{ v.day = d; render(); }},
        weekdayShort(new Date(addDays("2027-01-03", d) + "T12:00:00"))))),
        h("datalist",{id:"tt-subjects"}, [...new Set(Object.values(v.cells).flatMap(x => { const p = ttParts(x.o || x.s); return p.length ? p : [x.s]; }).filter(Boolean))].map(s => h("option",{value:s}))));
      // Přepsaný předmět: zkratka podle stejného předmětu jinde v rozvrhu, jinak si ji Aloiz odvodí
      const abbrOf = (k, s) => Object.entries(v.cells).find(([o, x]) => o !== k && x.a && subjectKey(x.s) === subjectKey(s))?.[1].a || "";
      const line = (n, w) => { const k = [v.day, n, w].join("|"), put = (f, x) => { (v.cells[k] ||= {s:"", t:""})[f] = x; v.dirty = true; };
        const word = w ? t(w === 1 ? "tt.odd" : "tt.even") : t("tt.subject");
        // Dvě skupiny v jedné hodině: klepnutím zůstane jen předmět dítěte, dalším klepnutím se vrátí oba
        const pick = h("div",{class:"ttpick",role:"group"}), input = h("input",{type:"text",id:"tt-s" + n + "-" + w,list:"tt-subjects",maxlength:"80",autocomplete:"off",value:v.cells[k]?.s || "",placeholder:word,"aria-label":t("tt.hourN", n) + ", " + word,oninput:e=>{ put("s", e.target.value); put("t", ""); put("a", abbrOf(k, e.target.value)); if (!ttParts(v.cells[k].o).includes(e.target.value.trim())){ delete v.cells[k].o; delete v.cells[k].oa; } paint(); }});
        const paint = () => { const x = v.cells[k], parts = ttParts(x?.o || x?.s);
          pick.hidden = !parts.length; pick.setAttribute("aria-label", t("tt.hourN", n));
          pick.replaceChildren(...parts.map(s => h("button",{type:"button",class:"chip","aria-pressed":String(x.s === s),onclick:()=>{
            v.cells[k] = ttPick(x, x.s === s ? "" : s); v.dirty = true; input.value = v.cells[k].s; paint(); }}, s))); };
        paint();
        return h("div",{class:"ttin"}, w ? h("small",{}, word) : null, input, pick); };
      if (v.hours.some(x => [0, 1, 2].some(w => { const y = v.cells[[v.day, x.n, w].join("|")]; return ttParts(y?.o || y?.s).length; })))
        root.append(h("p",{class:"note",id:"tt-mine",style:"margin:12px 0 0"}, t("tt.mine")));
      root.append(h("section",{class:"sec rcbox"}, v.hours.map(x => { const split = ttSplit(v, x.n), at = w => [v.day, x.n, w].join("|");
        return h("div",{class:"ttedit"}, h("span",{class:"ttn"}, x.n, h("small",{}, hmText(x.from))), h("div",{}, split ? [line(x.n, 1), line(x.n, 2)] : line(x.n, 0)),
          h("button",{type:"button",class:"iconbtn bare",id:"tt-w" + x.n,"aria-pressed":String(split),"aria-label":t(split ? "tt.every" : "tt.split"),title:t(split ? "tt.every" : "tt.split"),onclick:()=>{
            const empty = {s:"", t:""};
            if (split){ v.cells[at(0)] = v.cells[at(1)]?.s ? v.cells[at(1)] : v.cells[at(2)] || empty; delete v.cells[at(1)]; delete v.cells[at(2)]; }
            else { const was = v.cells[at(0)] || empty; v.cells[at(1)] = {...was}; v.cells[at(2)] = {...(ttParts(was.o || was.s).length ? was : empty)}; delete v.cells[at(0)]; }
            v.dirty = true; render(); }}, svg(ICON.swap))); })),
        h("p",{class:"note",style:"margin:10px 0 0"}, t("tt.splitNote")));
    }
    root.append(h("div",{class:"chips",style:"margin-top:14px"},
      nums.includes(0) ? null : h("button",{type:"button",class:"chip",onclick:()=>add(0)}, svg(ICON.plus), t("tt.zero")),
      v.hours.length < 14 ? h("button",{type:"button",class:"chip",onclick:()=>add(Math.max(0, ...nums) + 1)}, svg(ICON.plus), t("tt.addHour")) : null));
    return root;
  }
  async function saveTt(){
    const v = view;
    if (v.busy) return;
    const lessons = Object.entries(v.cells).filter(([, x]) => x.s.trim()).map(([k, x]) => { const [d, n, w] = k.split("|"); return {d:Number(d), n, w:Number(w), ...x}; });
    if (!lessons.length){ toast(t("tt.needOne")); return; }
    if (v.hours.some(x => !x.from || !x.to || x.from >= x.to)){ v.tab = "bell"; render(); toast(t("tt.badTime")); return; }
    v.busy = "save"; render();
    const out = await ttApi({action:"save", childId:v.kid, source:v.source === "photo" ? "photo" : "hand", hours:v.hours, lessons, ...(v.draft && {draft:v.draft})});
    v.busy = "";
    if (!out.ok){ ttErr(out.error === "empty" ? {error:"failed"} : out); if (view === v) render(); return; }
    if (!tts) await loadTts();
    if (v.draft && ttReads[v.kid]?.id === v.draft) ttReadDone(v.kid);
    ttPut(out.row); v.dirty = false; toast(t("saved"));
    if (view === v) go(v.from);
  }
  // Co s sebou k předmětům a upozornění na změnu začátku nebo konce
  function viewTtBring(v){
    if (!tts) loadTts();
    const c = child(v.kid), tt = ttOf(v.kid);
    const root = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from)}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"}, t("tt.bring") + (c ? " · " + nm(c) : "")));
    if (!tt){ root.append(h("p",{class:"empty"}, t(tts ? "err.load" : "loading"))); return root; }
    v.bring ||= {...tt.bring}; v.notify ??= tt.notify;
    if (tt.source === "school") root.append(h("label",{class:"ttswitch"}, h("span",{}, t("tt.notify"), h("small",{}, t("tt.notifyNote"))),
      h("input",{type:"checkbox",class:"switch",role:"switch",id:"tt-notify",checked:v.notify,onchange:e=>{ v.notify = e.target.checked; }})));
    root.append(h("p",{class:"note",style:"margin:14px 0 0"}, t("tt.bringNote")),
      h("div",{class:"fields"}, subjectsOf(tt).map((s, i) => field(s, h("input",{type:"text",id:"tt-b" + i,maxlength:"120",value:v.bring[subjectKey(s)] || "",placeholder:t("tt.bringPh"),oninput:e=>{ v.bring[subjectKey(s)] = e.target.value; }}), true))));
    return root;
  }
  async function saveTtBring(){
    const v = view;
    if (v.busy || !v.bring) return;
    v.busy = "save"; render();
    const out = await ttApi({action:"bring", childId:v.kid, bring:v.bring, notify:!!v.notify});
    v.busy = "";
    if (!out.ok){ ttErr(out); if (view === v) render(); return; }
    ttPut(out.row); toast(t("saved"));
    if (view === v) go(v.from);
  }
  // Stálý rozvrh jako obrázek: poslat dítěti, vytisknout na dveře. Vždy světlý, ať jde tisknout.
  async function ttImage(c, tt){
    const used = tt.hours.filter(x => tt.lessons.some(l => l.n === x.n)), first = tt.hours.findIndex(x => x === used[0]), last = tt.hours.findIndex(x => x === used[used.length - 1]);
    // Dny v řádcích, hodiny ve sloupcích; široká podle počtu hodin, ať se vejdou celé názvy
    const cols = tt.hours.slice(first, last + 1), P = 60, N = 190, W = Math.max(1600, 2 * P + N + cols.length * 190), rowH = 128, headH = 96, top = 170, cw = (W - 2 * P - N) / cols.length, rtl = isRtl();
    const H = top + headH + 5 * rowH + 70;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), font = getComputedStyle(document.body).fontFamily, dark = "#1A1A1A", soft = "#77756F";
    const dot = (() => { const x = h("i",{style:"color:" + mc(c.color)}); document.body.append(x); const out = getComputedStyle(x).color; x.remove(); return out; })();
    try{ await document.fonts?.ready; }catch{}
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, W, H);
    g.direction = rtl ? "rtl" : "ltr"; g.textBaseline = "middle";
    const text = (s, x, y, size, weight, fill, max, align) => { g.fillStyle = fill; g.textAlign = align; g.font = weight + " " + size + "px " + font;
      let out = s; while (out.length > 1 && g.measureText(out).width > max) out = out.slice(0, -2).trimEnd() + "…"; g.fillText(out, x, y); };
    const wrap = (s, max, size, weight) => { g.font = weight + " " + size + "px " + font; const out = [""];
      for (const w of s.split(" ")){ const last = out[out.length - 1], n = last ? last + " " + w : w; if (last && g.measureText(n).width > max) out.push(w); else out[out.length - 1] = n; } return out; };
    // V arabštině jde tabulka zprava doleva
    const X = (x, w) => rtl ? W - x - w : x, edge = rtl ? W - P : P;
    g.fillStyle = dot; g.beginPath(); g.arc(rtl ? W - P - 16 : P + 16, 100, 16, 0, 7); g.fill();
    text(c.name, rtl ? edge - 52 : edge + 52, 102, 60, 600, dark, W - 500, rtl ? "right" : "left");
    text("aloiz", rtl ? P : W - P, 102, 44, 600, soft, 300, rtl ? "left" : "right");
    cols.forEach((r, i) => { const cx = X(P + N + i * cw, cw) + cw / 2;
      text(r.n, cx, top + 30, 38, 600, dark, cw, "center");
      g.direction = "ltr"; text(hmText(r.from) + "–" + hmText(r.to), cx, top + 68, 21, 400, soft, cw, "center"); g.direction = rtl ? "rtl" : "ltr"; });
    for (let d = 1; d <= 5; d++){
      const gaps = ttGaps(tt.lessons.filter(l => l.d === d).map(l => ({...tt.hours.find(x => x.n === l.n), s:l.s})), tt.hours);
      const y = top + headH + (d - 1) * rowH;
      text(weekdayLong(new Date(addDays("2027-01-03", d) + "T12:00:00")), edge, y + rowH / 2, 32, 600, dark, N - 14, rtl ? "right" : "left");
      cols.forEach((r, i) => {
        const ls = tt.lessons.filter(l => l.d === d && l.n === r.n), x = X(P + N + i * cw, cw) + 5, w = cw - 10, cx = x + w / 2;
        if (!ls.length){
          // Volná hodina: prázdné políčko jen s okrajem
          if (gaps.some(l => l.n === r.n)){ g.globalAlpha = .35; g.strokeStyle = soft; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x + 1, y + 6, w - 2, rowH - 12, 16); else g.rect(x + 1, y + 6, w - 2, rowH - 12); g.stroke(); g.globalAlpha = 1; }
          return;
        }
        g.globalAlpha = .22; g.fillStyle = dot; g.beginPath(); if (g.roundRect) g.roundRect(x, y + 5, w, rowH - 10, 16); else g.rect(x, y + 5, w, rowH - 10); g.fill(); g.globalAlpha = 1;
        if (ls.some(l => l.w)) ls.forEach((l, k) => { const at = ls.length > 1 ? y + 40 + k * 48 : y + rowH / 2; text(l.s, cx, at - 8, 25, 600, dark, w - 20, "center"); text(t(l.w === 1 ? "tt.odd" : "tt.even"), cx, at + 14, 17, 400, soft, w - 20, "center"); });
        else { const lines = wrap(ls[0].s, w - 12, 26, 600).slice(0, 3), h0 = lines.length * 32; lines.forEach((s, k) => text(s, cx, y + rowH / 2 - h0 / 2 + 17 + k * 32, 26, 600, dark, w - 12, "center")); }
      });
    }
    const blob = await new Promise(r => cv.toBlob(r, "image/png"));
    if (!blob){ toast(t("err.saveShort")); return; }
    const file = new File([blob], "aloiz-" + normName(t("tt.title") + "-" + c.name).replace(/[^\p{L}\p{N}]+/gu, "-") + ".png", {type:"image/png"});
    try{ if (navigator.canShare?.({files:[file]})){ await navigator.share({files:[file]}); return; } }catch(e){ if (e?.name === "AbortError") return; console.warn(e); }
    const a = h("a",{href:URL.createObjectURL(blob),download:file.name}); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  // ---------- Zákaznické karty (28. 12., zdarma pro všechny; tabulka loyalty_cards, supabase/zakaznicke-karty.sql) ----------
  // Kód karty se ukáže u pokladny místo plastové karty. Seznam leží i v telefonu (aloiz-cards), protože v obchodě často není signál.
  // Bez tabulky v databázi se modul nenabízí. Kartu vidí jen její majitel: obchody (Kaufland, Lidl) sdílení karty zakazují.
  let cards = null, cardsUid = "", cardsAsked = "", cardsBusy = false, cardWebOn = false, cardPen = null; // cardPen = načtené kreslení kódů, cardWebOn = databáze zná sloupec web (karty-logo.sql)
  function cardsNow(){
    const uid = session?.user?.id || "";
    if (uid && cardsUid !== uid){
      cardsUid = uid; cards = null;
      try{ const x = JSON.parse(lsGet("aloiz-cards") || "null"); if (x?.uid === uid && Array.isArray(x.list)) cards = x.list; }catch{}
    }
    return uid ? cards : null;
  }
  const cardsOn = () => !ro() && !!cardsNow();
  function keepCards(list){ cards = list; lsSet("aloiz-cards", JSON.stringify({uid:session.user.id, list})); }
  const CARD_COLS = "id,name,code,format";
  const cardPenLoad = async () => cardPen ||= await import("./card-code.js");
  async function loadCards(){
    if (cardsBusy || !session?.access_token || offlineOnly || ro()) return;
    const uid = session.user.id, webWas = cardWebOn, was = cardsOn(), before = JSON.stringify(cardsNow());
    cardsBusy = true;
    try{
      let r = await supabase.from("loyalty_cards").select(CARD_COLS + ",web").limit(500);
      if (!r.error) cardWebOn = true;
      else if (["42703","PGRST204"].includes(r.error.code)) r = await supabase.from("loyalty_cards").select(CARD_COLS).limit(500);
      if (!r.error && session?.user?.id === uid){ keepCards(r.data || []); paintOffer(); }
    }catch(e){ console.warn("cards", e); }
    cardsBusy = false;
    if (session?.user?.id !== uid) return;
    // Kreslení kódů stáhnout předem, ať je u pokladny po ruce i bez signálu
    if (cards?.length) cardPenLoad().catch(() => {});
    if (view.name === "cards" ? before !== JSON.stringify(cards) && document.activeElement?.id !== "kt-q" : view.name === "cardedit" ? webWas !== cardWebOn : !was && cardsOn() && ["today","modules"].includes(view.name)) render();
  }
  // Naposledy použité nahoře (jen v tomhle zařízení), ostatní podle abecedy
  const cardsUsed = () => { try{ return JSON.parse(lsGet("aloiz-cards-used") || "{}") || {}; }catch{ return {}; } };
  const cardNew = () => go({name:"cardedit", id:"", from:{name:"cards"}});
  const cardOpenEdit = c => go({name:"cardedit", id:c.id, from:{name:"cards"}});
  function cardLogo(c){
    const web = cardWeb(c), first = () => h("b",{}, ([...c.name.trim()][0] || "?").toUpperCase());
    return h("span",{class:"ktlogo","aria-hidden":"true"}, web ? h("img",{src:"/api/logo?v=4&d=" + encodeURIComponent(web),alt:"",loading:"lazy",onerror:e=>e.target.replaceWith(first())}) : first());
  }
  function viewCards(){
    const v = view, root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")), titleRow(t("kt.title")));
    if (!cards.length){ root.append(h("p",{class:"empty"}, t("kt.empty"))); return root; }
    const used = cardsUsed(), list = [...cards].sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0) || a.name.localeCompare(b.name, locale()));
    const tile = c => {
      const el = h("button",{type:"button",class:"ktcard",style:"--kt:" + cardColor(c.name),onclick:()=>showCard(c)}, cardLogo(c),
        h("span",{class:"ktname"}, c.name));
      return moduleRowActions(el, c.name, t("rc.edit"), ICON.pen, () => cardOpenEdit(c), () => delCard(c));
    };
    const grid = h("div",{class:"ktgrid"});
    const fill = () => {
      const q = normName(v.q || ""), hit = list.filter(c => normName(c.name).includes(q));
      grid.replaceChildren(...(hit.length ? hit.map(tile) : [h("p",{class:"empty"}, t("kt.none"))]));
    };
    // Hledání až od devíti karet, míň jich je vidět najednou
    if (list.length > 8) root.append(h("div",{class:"ktfind"}, fl(t("kt.find"), h("input",{id:"kt-q",type:"search",value:v.q || "",autocomplete:"off",oninput:e=>{ v.q = e.target.value; fill(); }}))));
    else v.q = "";
    fill(); root.append(grid);
    return root;
  }
  // Kód do prvku; když nakreslit nejde (bez signálu poprvé, špatný druh), zůstane číslo. Vrací, jestli je kód vidět.
  async function paintCode(el, kind, code){
    const mark = el._paint = {};
    let svgText = "", failed = false;
    if (kind && code) try{ svgText = (await cardPenLoad()).cardSvg(kind, code); }catch(e){ console.warn("card draw", e); failed = true; }
    if (el._paint !== mark) return false;
    el.classList.toggle("sq", is2d(kind)); el.hidden = !svgText;
    el.innerHTML = svgText; // SVG skládá jen knihovna z čar, text karty v něm není
    return failed ? null : !!svgText;
  }
  // Karta u pokladny: velký kód na bílém podkladu i v nočním zobrazení, displej mezitím nezhasne
  function showCard(c){
    lsSet("aloiz-cards-used", JSON.stringify({...cardsUsed(), [c.id]: Date.now()}));
    let lock = null, done = false;
    const awake = async () => { if (document.visibilityState !== "visible") return; const l = await krAwake(); if (done) l?.release?.().catch(() => {}); else lock = l; };
    const close = () => {
      done = true; lock?.release?.().catch(() => {});
      document.removeEventListener("visibilitychange", awake); document.removeEventListener("keydown", esc);
      ov.classList.add("out"); setTimeout(() => ov.remove(), 180); if (view.name === "cards") render();
    };
    const esc = e => { if (e.key === "Escape") close(); };
    const code = h("div",{class:"ktcode",role:"img","aria-label":c.name + " " + printedCode(c.code, c.format),hidden:true}), hint = h("p",{class:"note",hidden:true}, t("kt.bright"));
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg ktshow",role:"dialog","aria-modal":"true","aria-label":c.name,style:"--kt:" + cardColor(c.name)},
        h("div",{class:"kthead"}, cardLogo(c), h("b",{}, c.name), h("button",{type:"button",class:"iconbtn bare","aria-label":t("close"),onclick:close}, svg(ICON.close))),
        h("div",{class:"ktwhite"}, code, h("div",{class:"ktnum",dir:"ltr"}, ((x) => x === c.code ? showCode(x) : x)(printedCode(c.code, c.format)))),
        h("div",{class:"ktfoot"}, hint, h("button",{type:"button",class:"btn ghost small",onclick:()=>{ close(); cardOpenEdit(c); }}, svg(ICON.pen), t("rc.edit")))));
    paintCode(code, c.format, c.code).then(ok => { hint.hidden = !ok; });
    document.addEventListener("keydown", esc); document.addEventListener("visibilitychange", awake);
    document.body.append(ov); awake();
    ov.querySelector(".iconbtn").focus({preventScroll:true});
  }
  // Něco vyplněného nebo změněného, co by po Zpět zmizelo (uživatel 29. 12.)
  function cardDirty(v){
    const d = v.d, s = v.id ? (cards || []).find(c => c.id === v.id) : null; if (!d || (v.id && !s)) return false;
    return ["name","code","web"].some(k => String(d[k] || "").trim() !== (s?.[k] || "")) || (!!s && d.format !== s.format);
  }
  function viewCardEdit(v){
    const s = v.id ? cards.find(c => c.id === v.id) : null;
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>leaveEdit(() => go(v.from || {name:"cards"}))}, svg(ICON.back)), h("span"));
    if (v.id && !s) return h("div",{}, top, h("p",{class:"empty"}, t("kt.gone")));
    const d = v.d ||= s ? {name:s.name, code:s.code, format:s.format, web:s.web || "", set:true} : {name:"", code:"", format:"", web:"", set:false};
    // S PDF v accept otevře Android prohlížeč souborů; samotné image/* otevře výběr fotek, který vrací zkrácené soubory
    const pick = cam => h("input",{type:"file",id:cam ? "kt-cam" : "kt-file",accept:cam ? "image/*" : "image/*,application/pdf",...(cam ? {capture:"environment"} : {}),hidden:true,onclick:e=>{ e.target.value = ""; },onchange:e=>cardPhoto(v, e.target.files?.[0])});
    const cam = pick(true), file = pick(false), code = h("div",{class:"ktcode",hidden:true}), bad = h("p",{class:"note",hidden:true}, t("kt.badKind"));
    const paint = () => { const c = cleanCode(d.code); paintCode(code, d.format, c).then(ok => { bad.hidden = ok !== false || !c || !d.format; }); };
    paint();
    // Druh kódu a web se mění rovnou při psaní bez překreslení obrazovky, jinak by první klepnutí na Uložit propadlo
    let kindEl = null;
    const kindField = () => { const el = field(t("kt.kind"), menuField("kt-kind", t("kt.kind"), [...CODE_KINDS, ["", t("kt.numOnly")]], d.format, "", x => { d.format = x; d.set = true; }), true); kindEl?.replaceWith(el); return kindEl = el; };
    // Web se nenabízí u obchodu, jehož logo znám
    const logo = h("span",{}), webBox = !cardWebOn ? null : h("div",{class:"full ktweb"}, logo, h("div",{},
      field(t("kt.web"), h("input",{id:"kt-web",type:"text",inputmode:"url",maxlength:"120",value:d.web,autocomplete:"off",autocapitalize:"off",spellcheck:"false",dir:"ltr",placeholder:t("kt.webPh"),
        oninput:e=>{ d.web = e.target.value; },onchange:()=>paintLogo()})),
      h("p",{class:"note"}, t("kt.webNote"))));
    const paintLogo = () => { if (!webBox) return; webBox.hidden = !d.web && (!d.name.trim() || cardSure(d.name)); logo.replaceChildren(cardLogo({name:d.name, web:cleanWeb(d.web)})); };
    paintLogo();
    // Obchody v roletce (uživatel 29. 12.); název se píše jen po volbě Jiný
    const shops = shopNames(getLang()), listed = shops.includes(d.name), own = !listed && (d.own || !!d.name);
    return h("div",{}, top, h("h1",{class:"h",style:"margin-top:12px"}, t(s ? "kt.edit" : "kt.new")),
      h("div",{class:"ktbtns"},
        h("button",{type:"button",class:"btn ghost",disabled:!!v.busy,onclick:()=>cam.click()}, cam, v.busy === "read" ? h("span",{class:"spin"}) : svg(ICON.cam), t("add.photo")),
        h("button",{type:"button",class:"btn ghost",disabled:!!v.busy,onclick:()=>file.click()}, file, svg(ICON.image), t("add.file"))),
      v.why ? h("p",{class:"ktwhy",role:"alert"}, v.why) : null,
      h("p",{class:"note",style:"margin:10px 0 0"}, t("kt.photoNote")),
      h("div",{class:"fields"},
        field(t("kt.name"), menuField("kt-shop", t("kt.name"), [["+", t("kt.other")], null, ...shops.map(x => [x, x])], own ? "+" : d.name, t(v.shopBusy ? "kt.shopBusy" : "f.choose"), x => {
          d.own = x === "+";
          if (!d.own){ d.name = x; d.web = ""; }
          else { if (listed) d.name = ""; setTimeout(() => document.getElementById("kt-name")?.focus(), 0); }
        }), true),
        own ? field(t("kt.ownName"), h("input",{id:"kt-name",type:"text",maxlength:"60",value:d.name,autocomplete:"off",placeholder:t("kt.namePh"),oninput:e=>{ d.name = e.target.value; d.own = true; paintLogo(); }}), true) : null,
        webBox,
        // Zkrácené číslo jen ke čtení: přepsáním by se ztratil obsah QR kódu, nový se vezme z obrázku
        field(t("kt.code"), h("input",{id:"kt-code",type:"text",maxlength:"500",value:printedCode(d.code, d.format),readonly:printedCode(d.code, d.format) !== d.code,autocomplete:"off",autocapitalize:"off",spellcheck:"false",dir:"ltr",
          oninput:e=>{ d.code = e.target.value; const c = cleanCode(d.code); if (!c) d.set = false; if (!d.set) d.format = c ? guessKind(c) : ""; kindField(); paint(); }}), true),
        kindField()),
      h("div",{class:"ktwhite ktprev"}, code), bad,
      s ? h("button",{class:"btn ghost small",style:"margin-top:18px",onclick:()=>askModDelete(s.name, () => delCard(s))}, svg(ICON.trash), t("rc.del")) : null);
  }
  // Kód z fotky nebo snímku obrazovky se čte přímo v zařízení, fotka nikam neodchází
  // Přečte kód z obrázku přímo v zařízení; vrátí {kind, code}, nebo null
  // Tři čtečky po sobě (zxing, čtečka v telefonu, jsQR), protože na některých telefonech první nefunguje (uživatel 29. 12.).
  // log sbírá kroky, při neúspěchu se ukážou pod hláškou, ať se dá poznat, co selhalo.
  async function cardFromFile(f, log = []){
    const note = x => { log.push(x); }, bmp = await openImage(f, note); note(bmp.width + "x" + bmp.height);
    // Nejdřív ostře, pak menší: rozmazaný nebo zrnitý kód se někdy přečte až zmenšený
    const pics = [2400, 1200, 700].map(max => () => {
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const x = c.getContext("2d", {willReadFrequently:true});
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
      return x.getImageData(0, 0, c.width, c.height);
    });
    const tryAll = async (name, read) => {
      try{ for (const p of pics){ const out = await read(p()); if (out) return out; } note(name + "0"); }
      catch(e){ console.warn("card reader", name, e); note(name + ":" + (e?.name || "?")); }
      return null;
    };
    return await tryAll("z", async d => {
      const {readCard, setup} = await import("./card-read.js");
      setup({locateFile: () => new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href});
      return readCard(d);
    }) || await tryAll("d", async d => (await import("./card-read-plain.js")).readNative(d))
      || await tryAll("j", async d => (await import("./card-read-plain.js")).readQr(d));
  }
  // Snímek karty vložený do Přidat nebo nasdílený z galerie (uživatel 29. 12.): nabídne se uložení mezi karty.
  // Jen nabídka: kód mívá i vstupenka nebo účtenka, ty se čtou dál jako dřív.
  let cardSeen = null; // {file, code, kind}
  async function lookForCard(){
    const f = staged.length === 1 && !isPdf(staged[0].file) ? staged[0].file : null;
    if (!f || !session || ro() || cardSeen?.file === f) return;
    try{
      const out = await cardFromFile(f);
      if (out && cardLike(out)){ cardSeen = {file:f, ...out}; paintOffer(); }
    }catch(e){ console.warn("card look", e); }
  }
  function cardOffer(){
    const hit = cardSeen && staged.length === 1 && staged[0].file === cardSeen.file && cardsOn() ? cardSeen : null;
    if (!hit) return h("div",{id:"kt-offer",hidden:true});
    return h("div",{id:"kt-offer",class:"ktoffer",role:"status"}, h("p",{}, t("kt.offer")),
      h("button",{type:"button",class:"btn primary small",disabled:busy,onclick:()=>{
        const d = {name:cardName(hit.code, stagedNote), code:hit.code, format:hit.kind, web:"", set:true};
        const f = hit.file; cardSeen = null; clearStaged(); go({name:"cardedit", id:"", from:{name:"cards"}, d});
        if (!d.name) cardShopFrom(view, f);
      }}, svg(ICON.card), t("kt.offerBtn")));
  }
  const paintOffer = () => document.getElementById("kt-offer")?.replaceWith(cardOffer());
  const cardNameEl = () => document.getElementById("kt-name") || document.getElementById("kt-shop");
  async function cardPhoto(v, f){
    if (!f || v.busy) return;
    v.busy = "read"; v.why = ""; render();
    const log = []; let out = null, msg = "";
    try{
      out = await cardFromFile(f, log);
      if (!out) msg = log.some(x => /^z:/.test(x)) ? "kt.readFail" : "kt.noCode";
    }catch(e){ console.warn("card photo", e); msg = "kt.readFail"; }
    v.busy = "";
    if (out && v.d) Object.assign(v.d, {code:out.code, format:out.kind, set:true, name:v.d.name || cardName(out.code)});
    if (!out) v.why = t(msg) + " (" + log.join(" ") + ")";
    if (view !== v) return;
    render(); if (out) toast(t("kt.read"));
    if (out && !v.d.name && !v.d.own) cardShopFrom(v, f);
  }
  // Obchod, který neprozradil kód, se pozná z názvu snímku (Android do něj píše aplikaci) nebo z nápisů na obrázku (uživatel 29. 12.), taky přímo v zařízení.
  // Podnik, který neznám, dostane název podle největšího nápisu a člověk ho může přepsat. Co si mezitím vybral, platí.
  async function cardShopFrom(v, f){
    const free = () => view === v && !v.d.name && !v.d.own;
    const hint = shopInFile(f.name);
    if (hint.shop){ if (free()){ v.d.name = hint.shop; render(); } return; }
    v.shopBusy = true; if (free()) render();
    let name = "", guess = "";
    try{
      const [bmp, {readLines, stopOcr}] = await Promise.all([openImage(f), import("./card-ocr.js")]);
      const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const g = c.getContext("2d", {willReadFrequently:true}); g.drawImage(bmp, 0, 0, c.width, c.height);
      // Nejdřív obráceně: bílý nápis na barevné kartě čtečka jinak nevidí (Kaufland), tmavý na bílé přečte i tak
      const plainPic = g.getImageData(0, 0, c.width, c.height), px = new Uint8ClampedArray(plainPic.data);
      for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 255 - Math.min(px[i], px[i + 1], px[i + 2]);
      try{
        g.putImageData(new ImageData(px, c.width, c.height), 0, 0); const lines = await readLines(c); name = shopInText(lines);
        if (!name && free()){ g.putImageData(plainPic, 0, 0); const more = await readLines(c); name = shopInText(more); lines.push(...more); }
        const m = session?.user?.user_metadata || {};
        if (!name) guess = nameInText(lines, {height:c.height, app:hint.app, skip:[m.full_name, m.name, ...state.children.map(k => k.name)]});
      }finally{ stopOcr(); }
    }catch(e){ console.warn("card shop", e); }
    v.shopBusy = false;
    if (!free()) return;
    if (name) v.d.name = name;
    else if (guess){
      v.d.name = guess; v.d.own = true;
      // Web kvůli logu jen tehdy, když aplikace ze jména snímku sedí s nápisem
      if (hint.web && guess.toLowerCase().replace(/[^a-z0-9]/g, "").includes(hint.app)) v.d.web = hint.web;
    }
    render(); if (!name && !guess) cardNameEl()?.focus();
  }
  async function saveCard(){
    const v = view, d = v.d, name = d.name.trim().slice(0, 60), code = cleanCode(d.code);
    if (v.busy) return;
    if (!code){ toast(t("kt.needCode")); document.getElementById("kt-code")?.focus(); return; }
    if (!name){ toast(t("kt.needName")); cardNameEl()?.focus(); return; }
    const web = cleanWeb(d.web);
    if (cardWebOn && d.web.trim() && !web){ toast(t("kt.badWeb")); document.getElementById("kt-web")?.focus(); return; }
    v.busy = "save"; render();
    // Kód, který nejde nakreslit, by u pokladny chyběl
    let drawn = true; if (d.format) try{ drawn = !!(await cardPenLoad()).cardSvg(d.format, code); }catch{}
    let res = null;
    if (drawn) try{
      const row = {name, code, format:d.format, ...(cardWebOn ? {web} : {}), updated_at:new Date().toISOString()}, q = supabase.from("loyalty_cards");
      res = await (v.id ? q.update(row).eq("id", v.id) : q.insert(row)).select(CARD_COLS + (cardWebOn ? ",web" : "")).single();
    }catch(e){ console.warn(e); }
    v.busy = "";
    if (!drawn || !res || res.error){ if (res?.error) console.error("card save failed", res.error.message); toast(t(drawn ? "err.saveShort" : "kt.badKind")); if (view === v) render(); return; }
    keepCards([...cards.filter(c => c.id !== res.data.id), res.data]);
    toast(t("saved")); if (view === v) go(v.from || {name:"cards"});
  }
  async function delCard(c){
    const r = await supabase.from("loyalty_cards").delete().eq("id", c.id);
    if (r.error){ toast(t("err.saveShort")); return; }
    keepCards(cards.filter(x => x.id !== c.id));
    toast(t("kt.deleted")); if (view.name === "cardedit") go({name:"cards"}); else render();
  }
  // ---------- Kapesné a Táta Banka (29. 12., tarif v POCKET_TIER; tabulky pocket_*, supabase/kapesne.sql) ----------
  // Kolik má dítě dostat a co už dostalo. Dítě si může peníze uložit „v bance“ u rodiče, ten mu je úročí. Výpočty jsou v lib/pocket.js.
  // Úroky a vrácené trezory připisuje aplikace při otevření modulu, klíč pohybu hlídá, aby je dva telefony nezapsaly dvakrát.
  let pm = null, pmBusy = false, pmAsked = ""; // {accounts, moves, goals, error} | null = načíst
  const pmOn = () => !ro() && (lojzik ? !!lojzik.pocket : !!session && lsGet("aloiz-pm") === session.user.id);
  const pmAdd = () => !ro() && !!lojzik?.pocketAdd;
  const pmDot = () => pmAdd() && !!pm?.accounts?.some(a => child(a.child_id) && dueDays(a, pmMoves(a.child_id), todayIso()).length);
  const openPocket = () => { pm = null; go({name:"pocket"}); };
  async function pmFetch(){
    const all = async table => { const out = [];
      for (let from = 0; ; from += 1000){
        const r = await supabase.from(table).select("*").order("created_at").order("id").range(from, from + 999);
        if (r.error) throw r.error;
        out.push(...r.data); if (r.data.length < 1000) return out;
      } };
    const [accounts, moves, goals] = await Promise.all(["pocket_accounts","pocket_moves","pocket_goals"].map(all));
    return {accounts, moves, goals};
  }
  // Načte vše a připíše, co je na řadě. Vrací, jestli jsou data čerstvá.
  async function loadPocket(){
    if (pmBusy || !session) return false;
    const first = !pm; // formulář otevřený hned po obnovení stránky na data čeká
    if (offlineOnly){ pm = {error:true}; return false; }
    pmBusy = true; let ok = false;
    try{
      let x = await pmFetch();
      if (pmAdd()){
        let added = false; const td = todayIso();
        for (const a of x.accounts){
          const g = toStash(a, x.moves.filter(m => m.child_id === a.child_id), td);
          if (g){
            if (g.add.length){ const r = await supabase.from("pocket_moves").upsert(g.add.map(m => ({...m, child_id:a.child_id})), {onConflict:"family_id,child_id,key", ignoreDuplicates:true, defaultToNull:false}); if (r.error) throw r.error; }
            const r = await supabase.from("pocket_accounts").update(g.set).eq("id", a.id); if (r.error) throw r.error;
            Object.assign(a, g.set); added = true;
          }
          const p = bankPosts(a, x.moves.filter(m => m.child_id === a.child_id), td);
          if (p.add.length){
            const r = await supabase.from("pocket_moves").upsert(p.add.map(m => ({...m, child_id:a.child_id})), {onConflict:"family_id,child_id,key", ignoreDuplicates:true, defaultToNull:false});
            if (r.error) throw r.error; added = true;
          }
          if (p.int_to > a.int_to){ const r = await supabase.from("pocket_accounts").update({int_to:p.int_to}).eq("id", a.id).lt("int_to", p.int_to); if (r.error) throw r.error; a.int_to = p.int_to; }
        }
        if (added) x = await pmFetch();
      }
      pm = x; ok = true;
    }catch(e){ console.warn("pocket", e?.message || e); if (!pm || pm.error) pm = {error:true}; }
    pmBusy = false;
    if (view.name === "pocket" || (first && ["pocketform","pocketset"].includes(view.name)) || pmDot() && ["today","modules"].includes(view.name)) render();
    return ok;
  }
  // Koruny jen celé (roundCur v lib/pocket.js), v ostatních měnách i setiny
  const pmMoney = (n, cur, round) => exMoney(roundCur(n, cur), cur, round), pmSigned = (n, cur) => exSigned(roundCur(n, cur), cur), pmRead = (x, cur) => roundCur(readAmount(x), cur);
  const pmKids = () => state.children.filter(c => !isAdult(c));
  const pmAcc = id => pm?.accounts?.find(a => a.child_id === id);
  const pmMoves = id => pm.moves.filter(m => m.child_id === id);
  const pmPot = p => t(p === "bank" ? "pm.bankDef" : "pm.stash");
  // Co z trezoru a banky dítě používá
  const pmUse = (a, list = pmMoves(a.child_id)) => { const bal = balance(list), st = stashSum(list); return {bal, st, all:r2(bal + st), bank:a.bank_on || bal > 0 || openVaults(list, a.currency).length > 0, stash:st > 0 || payParts(a).stash > 0}; };
  // „na ruku 50 Kč, do banky 50 Kč“; když jde všechno na jedno místo, stačí jeho jméno
  function pmHow({hand, stash, bank}, cur, one = true){
    const on = [[hand, "pm.cash", "pm.hand"], [stash, "pm.inStash", "pm.mine"], [bank, "pm.inBank", "pm.bank"]].filter(x => x[0] > 0);
    return one && on.length === 1 ? t(on[0][2]) : on.map(x => t(x[1], pmMoney(x[0], cur))).join(", ");
  }
  const pmSeg = (label, opts, cur, fn) => h("div",{class:"seg",role:"group","aria-label":label}, opts.map(([k, name]) => h("button",{type:"button",id:"pm-seg-" + k,"aria-pressed":String(cur === k),onclick:()=>{ if (cur !== k) fn(k); }}, name)));
  const pmDay = s => new Date(s + "T12:00:00").toLocaleDateString(locale(), {weekday:"short", day:"numeric", month:"numeric"});
  // „za 14 týdnů“, „in 2 Jahren“: správné tvary dá prohlížeč
  function pmIn(day){
    const n = daysBetween(todayIso(), day), [x, u] = n < 14 ? [n, "day"] : n < 366 ? [Math.round(n / 7), "week"] : n < 731 ? [Math.round(n / 30.44), "month"] : [Math.round(n / 36.525) / 10, "year"];
    return new Intl.RelativeTimeFormat(locale(), {numeric:"always"}).format(x, u);
  }
  const pmLen = m => new Intl.NumberFormat(locale(), {style:"unit", unit:m % 12 ? "month" : "year", unitDisplay:"long"}).format(m % 12 ? m : m / 12);
  const pmRate = a => t("pm.rate." + a.rate_period, Number(a.rate).toLocaleString(locale()));
  const pmCur0 = () => pm?.accounts?.[0]?.currency || curDef();
  const pmLeave = v => v.home ? go({name:"pocket"}) : pmGo(v.id); // home = otevřeno z přehledu dětí
  const pmGo = (id, more) => go({name:"pocket", id, mode:"kid", ...more});

  function viewPocket(v){
    if (!pm) loadPocket();
    const c = v.id ? child(v.id) : null;
    const back = fn => header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:fn}, svg(ICON.back)), h("span"));
    if (!pm || pm.error){
      const root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")), titleRow(t("pm.title")));
      root.append(pm ? h("p",{class:"empty"}, t("err.load")) : exWait(), pm ? h("button",{class:"btn ghost small",onclick:()=>{ pm = null; render(); }}, t("ex.retry")) : "");
      return root;
    }
    if (c && pmAcc(c.id)) return viewPocketKid(v, c, back);
    const kids = pmKids(), root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")), titleRow(t("pm.title")));
    if (!pmAdd()) root.append(pmPlan());
    if (!kids.length){ root.append(h("p",{class:"empty"}, t("pm.noKids")), h("button",{class:"btn ghost",onclick:()=>go({name:"family", from:{name:"pocket"}})}, svg(ICON.people), t("fam.title"))); return root; }
    if (!kids.some(k => pmAcc(k.id))) root.append(h("p",{class:"exp",style:"margin-top:14px"}, t("mods.pocket")));
    // Vyplatit jde ťuknutím rovnou tady, částka je předvyplněná z nastavení dítěte (uživatel 29. 12.)
    const td = todayIso(), late = pmAdd() ? kids.map(k => pmAcc(k.id)).filter(Boolean).map(a => ({a, days:dueDays(a, pmMoves(a.child_id), td)})).filter(x => x.days.length) : [];
    root.append(h("div",{class:"pmkids"}, kids.map(k => {
      const a = pmAcc(k.id), who = h("span",{class:"pmwho"}, h("i",{class:"dot",style:"background:" + mc(k.color)}), nm(k));
      if (!a) return pmAdd() ? h("button",{class:"card pmkid",onclick:()=>go({name:"pocketset", id:k.id})}, who, h("span",{class:"pmset"}, svg(ICON.plus), t("pm.start"))) : null;
      const list = pmMoves(k.id), u = pmUse(a, list), days = pmAdd() ? openDays(a, list, td) : [], next = Number(a.amount) && !days.length ? nextOpenPay(a, list, td) : "";
      const top = h("button",{type:"button",class:"pmkidtop",onclick:()=>pmGo(k.id)}, who,
        u.bank || u.stash ? h("b",{class:"pmsum"}, pmSigned(u.all, a.currency)) : null,
        u.bal > 0 && u.st > 0 ? h("small",{}, pmPot("stash") + " " + pmMoney(u.st, a.currency) + " · " + pmPot("bank") + " " + pmMoney(u.bal, a.currency)) : null,
        days.length ? null : h("small",{}, next ? t("pm.nextPay", pmDay(next), pmMoney(a.amount, a.currency)) : a.bank_on ? pmRate(a) : ""));
      return h("section",{class:"card pmkid2"}, top, days.length ? pmPayRow(v, a, days, () => days.length > 1 ? pmGo(k.id) : go({name:"pocketform", id:k.id, kind:"pay", day:days[0], home:true})) : null);
    })));
    if (late.length > 1) root.append(h("button",{type:"button",class:"btn primary pmall",disabled:!!v.busy,onclick:()=>pmPay(v, late)},
      t("pm.payAll") + (new Set(late.map(x => x.a.currency)).size > 1 ? "" : " · " + pmMoney(late.reduce((n, x) => n + x.days.length * x.a.amount, 0), late[0].a.currency))));
    return root;
  }
  // Jeden řádek k vyplacení: částka, den a kam peníze půjdou, tužka = jiná částka nebo přeskočit
  function pmPayRow(v, a, days, edit){
    const p = payParts(a), n = days.length, cur = a.currency, day = days.slice(0, 3).map(pmDay).join(", ") + (n > 3 ? " +" + (n - 3) : "");
    const how = pmHow({hand:n * p.hand, stash:n * p.stash, bank:n * p.bank}, cur);
    return h("div",{class:"exrow pmpay"}, h("span",{class:"exmain"}, h("span",{}, h("b",{}, pmMoney(n * a.amount, cur)), " · " + day), h("small",{}, how)),
      h("button",{type:"button",class:"iconbtn bare","aria-label":t("rc.edit") + ": " + day,onclick:edit}, svg(ICON.pen)),
      h("button",{type:"button",class:"btn primary small",disabled:!!v.busy,onclick:()=>pmPay(v, [{a, days}])}, t(p.hand > 0 ? "pm.pay" : "pm.credit")));
  }
  const pmPlan = () => h("div",{}, h("p",{class:"note",style:"margin:16px 0 0"}, t("pm.needPlan")), h("button",{class:"btn ghost docphoto",onclick:()=>go({name:"plans"})}, t("plan.title")));

  // Jedno dítě. v.mode "show" = totéž bez tlačítek pro rodiče, telefon jde podat dítěti.
  function viewPocketKid(v, c, back){
    const a = pmAcc(c.id), list = pmMoves(c.id), td = todayIso(), show = v.mode === "show", can = !show && pmAdd(), cur = a.currency, u = pmUse(a, list), {bal, st} = u, kept = u.bank || u.stash;
    const form = (kind, more) => go({name:"pocketform", id:c.id, kind, ...more});
    const root = h("div",{class:"pm"}, show ? header(h("span"), h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:()=>pmGo(c.id)}, svg(ICON.close))) : back(() => go({name:"pocket"})),
      show ? h("h1",{class:"h",style:"margin-top:12px"}, c.name) : titleRow(titleMenu(nm(c), [], [
        kept ? {icon:svg(ICON.user), label:t("pm.show"), fn:()=>pmGo(c.id, {mode:"show"})} : null,
        can ? {icon:svg(ICON.gear), label:t("pm.set"), fn:()=>go({name:"pocketset", id:c.id})} : null,
        !show ? {icon:svg(ICON.trash), label:t("pm.del"), fn:()=>{ render(); askModDelete(t("pm.title") + " · " + nm(c), () => pmDelete(c)); }} : null])));
    if (!show && !pmAdd()) root.append(pmPlan());
    // Kapesné k vyplacení
    const due = can ? openDays(a, list, td) : [], {hand, bank:bankPart} = payParts(a);
    if (due.length) root.append(h("h2",{class:"subhead"}, t(due[0] <= td ? "pm.due" : "pm.title")), h("section",{class:"card pmbox"}, due.slice(0, 5).map(d => pmPayRow(v, a, [d], () => form("pay", {day:d}))),
      due.length > 1 ? h("button",{type:"button",class:"btn ghost small pmall",disabled:!!v.busy,onclick:()=>pmPay(v, [{a, days:due}])}, t(hand > 0 ? "pm.payAll" : "pm.credit") + " · " + pmMoney(due.length * a.amount, cur)) : null));
    const btns = (pot, n) => can ? h("div",{class:"ktbtns"}, h("button",{type:"button",class:"btn primary small",onclick:()=>form("in", {pot})}, svg(ICON.plus), t("pm.in")),
      h("button",{type:"button",class:"btn ghost small",disabled:n <= 0,onclick:()=>form("out", {pot})}, t("pm.out"))) : null;
    if (u.stash) root.append(h("section",{class:"card pmbank"}, h("small",{}, pmPot("stash")), h("b",{class:"pmbig"}, pmSigned(st, cur)), btns("stash", st)));
    if (u.bank){
      const next = nextInterestDay(a, td), f = forecast(a, list, td, daysBetween(td, next)), plus = r2(f.at(-1).int - f[0].int), earned = interestSum(list);
      root.append(h("section",{class:"card pmbank"}, h("small",{}, pmPot("bank")), h("b",{class:"pmbig"}, pmSigned(bal, cur)),
        a.bank_on ? h("p",{class:"note"}, [pmRate(a), plus > 0 ? t("pm.next", pmDay(next), pmMoney(plus, cur)) : ""].filter(Boolean).join(" · ")) : null,
        earned > 0 ? h("p",{class:"pmearn"}, t("pm.earned", pmMoney(earned, cur))) : null, btns("bank", bal)));
    }
    if (can && !kept) root.append(h("button",{type:"button",class:"btn ghost small pmadd",onclick:()=>form("in", {pot:"stash"})}, svg(ICON.plus), t("pm.in")));
    if (can && u.all > 0) root.append(h("button",{type:"button",class:"btn ghost small pmadd",onclick:()=>form("move")}, svg(ICON.swap), t("pm.move")));
    if (kept) root.append(...pmGoals(v, a, list, can, form), ...pmVaults(a, list, can, form), ...(a.bank_on && (bal > 0 || bankPart > 0 || openVaults(list, cur).length) ? [pmWhat(v, a, list)] : []));
    const nextPay = Number(a.amount) ? nextOpenPay(a, list, td) : "";
    const rows = list.filter(m => !/^mig:/.test(m.key || "")).sort((x, y) => y.day.localeCompare(x.day) || (y.created_at || "").localeCompare(x.created_at || "")), n = v.more || 8;
    root.append(h("h2",{class:"subhead"}, t("pm.moves")));
    if (nextPay && !due.length) root.append(h("p",{class:"note",style:"margin:8px 0 0"}, t("pm.nextPay", pmDay(nextPay), pmMoney(a.amount, cur))));
    if (!rows.length) root.append(h("p",{class:"empty snug"}, t("pm.noMoves")));
    root.append(...rows.slice(0, n).map(m => pmRow(a, list, m, can)));
    if (rows.length > n) root.append(h("button",{class:"chiplink",style:"margin-top:12px",onclick:()=>{ v.more = n + 30; render(); }}, t("ex.more", rows.length - n)));
    return root;
  }
  function pmRow(a, list, m, can){
    const bank = Number(m.amount), stash = Number(m.stash) || 0, cash = Number(m.cash), amt = r2(bank + stash), skip = m.kind === "pay" && !bank && !stash && !cash, move = m.kind === "move";
    const mig = list.find(x => /^mig:/.test(x.key || "")), old = mig && (m.created_at || "") <= (mig.created_at || ""); // zápisy z doby, kdy byl trezor jen druh banky
    const both = !old && list.some(x => Number(x.stash)) && list.some(x => Number(x.amount) && x !== mig);
    const name = t(skip ? "pm.k.skip" : move ? bank > 0 ? "pm.k.toBank" : "pm.k.toStash" : "pm.k." + m.kind);
    const where = m.kind === "pay" ? (amt && (cash || both || bank && stash) ? pmHow({hand:cash, stash:cash || bank ? stash : 0, bank:cash || stash ? bank : 0}, a.currency, false) || pmPot(stash ? "stash" : "bank") : "")
      : ["in","out"].includes(m.kind) && both ? [stash && pmPot("stash"), bank && pmPot("bank")].filter(Boolean).join(", ") : "";
    const now = cash ? t("pm.cash", pmMoney(cash, a.currency)) : "", bold = now && where.startsWith(now) ? now : ""; // co šlo na ruku, tučně (uživatel 29. 12.)
    const el = h("div",{class:"exrow"}, h("span",{class:"exmain"}, h("span",{}, m.note || name), h("small",{}, [rcDate(m.day), m.note ? name : ""].filter(Boolean).join(" · ") + (where ? " · " : ""), bold ? h("b",{class:"pmcash"}, bold) : "", where.slice(bold.length))),
      skip ? "" : move ? h("span",{class:"exnum off",dir:"ltr"}, pmMoney(Math.abs(bank), a.currency)) : amt ? h("span",{class:"exnum" + (amt > 0 ? " in" : ""),dir:"ltr"}, (amt > 0 ? "+" : "−") + pmMoney(amt, a.currency)) : h("span",{class:"exnum off",dir:"ltr"}, pmMoney(cash, a.currency)));
    if (can && ["pay","in","out","move"].includes(m.kind) && m !== mig) moduleRowActions(el, name + " · " + rcDate(m.day), "", null, null, () => pmDelMove(a, m));
    return el;
  }
  function pmGoals(v, a, list, can, form){
    const goals = pm.goals.filter(g => g.child_id === a.child_id).sort((x, y) => x.amount - y.amount), bal = pmUse(a, list).all, td = todayIso(), {bank, stash} = payParts(a), dep = r2(bank + stash), plan = {deposit:bank, toStash:stash, stash:stashSum(list)};
    if (!goals.length && !can) return [];
    return [h("h2",{class:"subhead"}, t("pm.goals")), h("div",{class:"pmlist"}, goals.map(g => {
      const amt = Number(g.amount), got = bal >= amt, w = got ? "" : goalDay(a, list, td, amt, plan), no = got || !w ? "" : goalDay(a, list, td, amt, {...plan, interest:false});
      // Klepnutím na cíl se rozbalí graf do dne, kdy dítě našetří: kolik se vloží a kolik přidají úroky (uživatel 30. 12.)
      const open = w && v.goal === g.id, toggle = () => { v.goal = open ? "" : g.id; render(); };
      const head = [h("b",{}, g.name), h("span",{class:"exnum",dir:"ltr"}, pmMoney(Math.min(bal, amt), a.currency) + " / " + pmMoney(amt, a.currency)), w ? svg(ICON.chev) : null];
      const el = h("section",{class:"card pmgoal" + (w ? " tap" : ""),onclick:w ? toggle : null}, w ? h("button",{type:"button",class:"pmgoalh","aria-expanded":String(!!open)}, head) : h("div",{class:"pmgoalh"}, head),
        h("span",{class:"exbar in",role:"progressbar","aria-label":g.name,"aria-valuemin":"0","aria-valuemax":"100","aria-valuenow":String(Math.floor(Math.min(100, Math.max(0, bal) / amt * 100)))}, h("i",{style:"width:" + Math.min(100, Math.max(0, bal) / amt * 100) + "%"})),
        got ? h("p",{class:"pmearn"}, t("pm.got")) : w ? h("p",{class:"pmeta"}, h("b",{}, t("pm.eta", pmIn(w))), " · " + rcDate(w)) : dep > 0 ? h("p",{class:"pmeta"}, t("pm.long")) : Number(a.amount) ? h("p",{class:"pmeta"}, t("pm.never"))
          : can ? [h("p",{class:"pmeta"}, t("pm.noAmt")), h("button",{type:"button",class:"chiplink",onclick:()=>go({name:"pocketset", id:a.child_id})}, t("pm.start"))] : null, // bez pravidelné částky není z čeho odhadovat
        w && no !== w ? h("p",{class:"note"}, no ? t("pm.etaNo", pmIn(no)) : t("pm.etaNever")) : null,
        // Tažení po grafu nesmí spustit mazání tažením ani zabalit cíl
        open ? h("div",{class:"pmgraph",onpointerdown:e=>e.stopPropagation(),onclick:e=>e.stopPropagation()}, pmChart(a, goalPath(a, list, td, w, plan))) : null,
        got && can ? h("button",{type:"button",class:"btn ghost small",onclick:()=>form("out", {goal:g})}, t("pm.buy")) : null);
      if (can) moduleRowActions(el, g.name, t("rc.edit"), ICON.pen, () => form("goal", {goal:g}), () => pmDrop("pocket_goals", g.id));
      return el;
    })), can ? h("button",{type:"button",class:"btn ghost small pmadd",onclick:()=>form("goal")}, svg(ICON.plus), t("pm.goalNew")) : ""];
  }
  function pmVaults(a, list, can, form){
    const open = openVaults(list, a.currency), more = can && balance(list) > 0 && a.bank_on;
    if (!open.length && !more) return [];
    return [h("h2",{class:"subhead"}, t("pm.vault")), open.length ? h("div",{class:"pmlist"}, open.map(x => h("section",{class:"card pmgoal"},
        h("div",{class:"pmgoalh"}, h("b",{}, svg(ICON.lock), pmMoney(x.amount, a.currency)), h("span",{class:"exnum in",dir:"ltr"}, "+" + pmMoney(r2(x.back - x.amount), a.currency))),
        h("p",{class:"pmeta"}, t("pm.vaultGet", pmMoney(x.back, a.currency), rcDate(x.until)) + " · " + pmIn(x.until)),
        can ? h("button",{type:"button",class:"chiplink",onclick:()=>pmAsk(t("pm.vaultOpenQ"), t("pm.vaultOpen"), () => pmUnlock(a, x))}, t("pm.vaultOpen")) : null))) : h("p",{class:"note",style:"margin:8px 0 0"}, t("pm.vaultNote")),
      more ? h("button",{type:"button",class:"btn ghost small pmadd",onclick:()=>form("lock")}, svg(ICON.lock), t("pm.vaultNew")) : ""];
  }
  // Co kdyby: posuvník s pravidelným vkladem a graf vložených peněz a úroků
  function pmWhat(v, a, list){
    const unit = curUnit(a.currency), top = Math.max(unit * 10, Math.ceil(Number(a.amount) * 2 / unit) * unit), td = todayIso();
    const w = v.what ||= {dep: payParts(a).bank, months: 12}, box = h("div",{});
    const label = h("label",{for:"pm-dep"}), slide = h("input",{id:"pm-dep",type:"range",min:"0",max:String(top),step:String(unit / 2),value:String(w.dep),oninput:e=>{ w.dep = Number(e.target.value); paint(); }});
    const paint = () => {
      label.textContent = t("pm.what." + a.period, pmMoney(w.dep, a.currency));
      box.replaceChildren(...pmChart(a, forecast(a, list, td, daysBetween(td, addMonths(td, w.months)), {deposit:w.dep})));
    };
    paint();
    return h("section",{}, h("h2",{class:"subhead"}, t("pm.whatIf")), h("div",{class:"card pmwhat"}, label, slide,
      h("div",{class:"seg small",role:"group","aria-label":t("pm.vaultLen")}, [3, 12, 36].map(m => h("button",{type:"button","aria-pressed":String(w.months === m),onclick:()=>{ w.months = m; render(); }}, pmLen(m)))), box));
  }
  function pmChart(a, f){
    const W = 320, H = 132, end = f.at(-1), max = Math.max(...f.map(p => p.put + p.int), 1), n = f.length - 1;
    // Bodů stačí kolem stovky
    const pts = f.filter((_, k) => k % Math.max(1, Math.floor(n / 110)) === 0 || k === n), x = p => daysBetween(f[0].day, p.day) / n * W, y = s => H - s / max * (H - 6);
    const line = (get, list = pts) => list.map(p => x(p).toFixed(1) + "," + y(get(p)).toFixed(1)).join(" L");
    const put = p => p.put, all = p => p.put + p.int, area = (hi, lo) => "M" + line(hi) + " L" + (lo ? line(lo, [...pts].reverse()) : W + "," + H + " L0," + H) + " Z";
    const plot = svg(`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="put" d="${area(put)}"/><path class="int" d="${area(all, put)}"/><path class="gap" d="M${line(put)}"/><line class="cur" y1="0" y2="${H}" x1="0" x2="0" visibility="hidden"/></svg>`);
    const when = h("b",{}), vals = [h("span",{}), h("span",{})], sum = h("p",{class:"pmres"}), cursor = plot.querySelector(".cur");
    const tell = p => { when.textContent = rcDate(p.day); vals[0].textContent = pmMoney(p.put, a.currency); vals[1].textContent = pmMoney(p.int, a.currency); };
    sum.append(t("car.total") + " ", h("b",{}, pmMoney(all(end), a.currency))); // rozpis je pod grafem (uživatel 29. 12.)
    tell(end);
    const move = e => { const r = plot.getBoundingClientRect(), p = f[Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * n)];
      tell(p); for (const k of ["x1","x2"]) cursor.setAttribute(k, x(p)); cursor.setAttribute("visibility", "visible"); };
    const off = () => { tell(end); cursor.setAttribute("visibility", "hidden"); };
    return [sum, h("div",{class:"pmplot",dir:"ltr",onpointerdown:move,onpointermove:move,onpointerleave:off,onpointercancel:off}, plot),
      h("div",{class:"pmaxis",dir:"ltr"}, h("span",{dir:"auto"}, t("today")), h("span",{dir:"auto"}, rcDate(end.day))),
      h("div",{class:"pmkey"}, when, h("span",{}, h("i",{class:"put"}), t("pm.put") + " ", vals[0]), h("span",{}, h("i",{class:"int"}), t("pm.int") + " ", vals[1]))];
  }
  function pmAsk(q, yes, fn){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); }, esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }}, h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-label":q}, h("div",{class:"dlgq"}, q),
      h("div",{class:"dlgbtns"}, h("button",{class:"btn primary",onclick:()=>{ close(); fn(); }}, yes), h("button",{class:"btn ghost",onclick:close}, t("cancel")))));
    document.addEventListener("keydown", esc); document.body.append(ov); ov.querySelector(".btn.ghost").focus();
  }

  // ---------- zápisy ----------
  // Před každou změnou peněz se data načtou znovu: druhý rodič mohl mezitím něco zapsat
  async function pmWrite(v, fn){
    if (v.busy) return false;
    v.busy = "save"; render();
    while (pmBusy) await new Promise(r => setTimeout(r, 50));
    let err = "err.saveShort";
    try{ if (await loadPocket()){ err = await fn() || ""; if (!err || err === "gone") await loadPocket(); } }
    catch(e){ console.error("pocket save failed", e?.message || e); err = "err.saveShort"; }
    v.busy = "";
    if (err && err !== "gone") toast(t(err));
    if (view === v) render();
    return !err;
  }
  const pmDo = async q => { const r = await q; if (r.error) throw r.error; return r; };
  const pmInsert = rows => pmDo(supabase.from("pocket_moves").upsert(rows, {onConflict:"family_id,child_id,key", ignoreDuplicates:true, defaultToNull:false}));
  // Do banky poprvé: zapne se s běžným úrokem, v nastavení dítěte jde změnit
  const pmRate0 = a => Number(a.rate) > 0 ? Number(a.rate) : a.rate_period === "month" ? 3 : 1;
  async function pmBankOn(a){
    const now = pmAcc(a.child_id);
    if (now && !now.bank_on) await pmDo(supabase.from("pocket_accounts").update({bank_on:true, rate:pmRate0(now), int_to:todayIso()}).eq("id", now.id));
  }
  // rows = [{a, days}], u jiné částky i parts {hand, stash, bank}. Po zápisu jde pár vteřin vzít zpět.
  async function pmPay(v, rows){
    let done = [];
    const ok = await pmWrite(v, async () => {
      const add = rows.flatMap(({a, days, parts:p = payParts(a)}) => { const have = new Set(pmMoves(a.child_id).map(m => m.key));
        return days.filter(d => !have.has(payKey(d))).map(d => ({child_id:a.child_id, day:todayIso(), kind:"pay", amount:p.bank, stash:p.stash, cash:p.hand, key:payKey(d)})); });
      for (const {a} of rows) if (add.some(m => m.child_id === a.child_id && m.amount > 0)) await pmBankOn(a);
      if (add.length) await pmInsert(add);
      done = add;
    });
    if (!ok) return false;
    const by = rows.map(({a}) => ({a, n:done.filter(m => m.child_id === a.child_id).reduce((n, m) => n + m.amount + m.stash + m.cash, 0)})).filter(x => x.n > 0);
    if (!by.length) toast(t("saved"));
    else toast(t("pm.paid", by.map(({a, n}) => nm(child(a.child_id)) + " " + pmMoney(n, a.currency)).join(", ")), {label:t("undo"), fn:() => pmWrite(view, async () => {
      for (const {a} of by) await pmDo(supabase.from("pocket_moves").delete().eq("child_id", a.child_id).in("key", done.filter(m => m.child_id === a.child_id).map(m => m.key))); })});
    return true;
  }
  async function pmDelMove(a, m){
    if (await pmWrite(view, async () => { const now = pmAcc(a.child_id), list = pmMoves(a.child_id);
      if (!now || !list.some(x => x.id === m.id)) return "gone";
      if (!canDelete(now, list, m)) return "pm.closed";
      await pmDo(supabase.from("pocket_moves").delete().eq("id", m.id)); })) toast(t("pm.deleted"));
  }
  const pmDrop = async (table, id) => { if (await pmWrite(view, async () => { await pmDo(supabase.from(table).delete().eq("id", id)); })) toast(t("pm.deleted")); };
  const pmUnlock = (a, x) => pmWrite(view, async () => { if (openVaults(pmMoves(a.child_id), a.currency).some(y => y.id === x.id)) await pmInsert([{child_id:a.child_id, day:todayIso(), kind:"unlock", amount:x.amount, key:vaultKey(x.id)}]); });
  async function pmDelete(c){
    const ok = await pmWrite(view, async () => { for (const tb of ["pocket_goals","pocket_moves","pocket_accounts"]) await pmDo(supabase.from(tb).delete().eq("child_id", c.id)); });
    if (ok){ toast(t("pm.deleted")); go({name:"pocket"}); }
  }

  // ---------- formuláře ----------
  const pmInp = (d, id, key, extra = {}) => h("input",{id:"pm-" + id, type:"text", autocomplete:"off", value:d[key], oninput:e=>{ d[key] = e.target.value; extra.on?.(); }, ...(extra.text ? {maxlength:extra.text} : {inputmode:"decimal", maxlength:"14", dir:"ltr"}), ...(extra.ph ? {placeholder:extra.ph} : {})});
  // Výběr s popiskem uvnitř pole, ať vypadá stejně jako textová pole (uživatel 29. 12.)
  const pmPick = (lab, el, full) => h("div",{class:full ? "full" : ""}, h("div",{class:"fl pick"}, el, h("label",{class:"f",for:el.dataset.for}, lab)));
  // Tři pole, kam kapesné jde: na ruku, do trezoru, do banky. Součet se ukazuje pod nimi.
  const PM_PARTS = [["hand","pm.hand","pm.handN"],["stash","pm.mine","pm.mineN"],["bank","pm.bank","pm.bankN"]];
  const pmPartsOf = (d, cur) => { const n = k => String(d[k]).trim() ? pmRead(d[k], cur) : 0, p = {hand:n("hand"), stash:n("stash"), bank:n("bank")}; return {...p, all:r2(p.hand + p.stash + p.bank), bad:Object.keys(p).find(k => !(p[k] >= 0 && p[k] <= 1e9))}; };
  const pmStr = n => Number(n) ? String(Number(n)) : "";
  const pmPartStr = p => ({hand:pmStr(p.hand), stash:pmStr(p.stash), bank:pmStr(p.bank)});
  // kind: in = vklad, out = výběr (i nákup cíle), move = přesun mezi trezorem a bankou, pay = kapesné s jinou částkou, lock = termínovaný vklad, goal = cíl
  function viewPocketForm(v){
    const c = child(v.id), a = pmAcc(v.id), top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>pmLeave(v)}, svg(ICON.back)), h("span"));
    if (!pm && !offlineOnly){ loadPocket(); return h("div",{}, top, exWait()); }
    if (!c || !a) return h("div",{}, top, h("p",{class:"empty"}, t("err.load")));
    const s = n => String(n ?? ""), list = pmMoves(v.id), cur = " (" + a.currency + ")", u = pmUse(a, list), have = {bank:u.bal, stash:u.st}, price = Number(v.goal?.amount) || 0;
    // Nákup cíle: z místa, kde na něj peníze stačí, jinak z obou („both“)
    const from = v.pot && (v.kind === "in" || have[v.pot] > 0) ? v.pot : price && have.stash < price && have.bank < price ? "both" : have.stash > 0 && (!price || have.stash >= price) ? "stash" : "bank";
    const d = v.d ||= v.kind === "pay" ? pmPartStr(payParts(a)) : v.kind === "goal" ? {name:v.goal?.name || "", amount:s(v.goal?.amount)}
      : v.kind === "lock" ? {amount:"", months:3, rate:s(vaultRate(a, 3)), own:false} : v.kind === "move" ? {amount:"", pot:have.stash > 0 ? "stash" : "bank"} : {amount:s(v.goal?.amount), note:v.goal?.name || "", pot:from};
    const title = {in:t("pm.in"), out:t("pm.out"), move:t("pm.move"), pay:t("pm.title") + " " + pmDay(v.day || todayIso()), lock:t("pm.vaultNew"), goal:t("pm.goalNew")}[v.kind];
    const got = h("p",{class:"note",style:"margin:10px 0 0"}), live = () => {
      if (v.kind === "pay"){ const p = pmPartsOf(d, a.currency); got.textContent = p.bad ? "" : t("car.total") + " " + pmMoney(p.all, a.currency); return; }
      const n = pmRead(d.amount, a.currency), r = readAmount(d.rate); got.textContent = n > 0 && r >= 0 ? t("pm.vaultGet", pmMoney(r2(n * (1 + r / 100)), a.currency), rcDate(addMonths(todayIso(), d.months))) : ""; };
    if (["lock","pay"].includes(v.kind)) live();
    const pot = k => { d.pot = k; render(); }, out = v.kind === "out", move = v.kind === "move", pots = ["stash","bank"].filter(k => v.kind === "in" || have[k] > 0);
    const seg = !["in","out","move"].includes(v.kind) || pots.length < 2 ? null
      : pmSeg(title, pots.map(k => [k, move ? t(k === "stash" ? "pm.bank" : "pm.mine") : v.kind === "in" ? t(k === "bank" ? "pm.bank" : "pm.mine") : pmPot(k)]), d.pot, pot);
    const left = v.kind === "lock" ? ["bank"] : !out && !move ? [] : d.pot === "both" ? pots : [d.pot], toBank = v.kind === "in" ? d.pot === "bank" : move && d.pot === "stash";
    return h("div",{}, top, h("h1",{class:"h",style:"margin-top:12px"}, v.kind === "goal" && v.goal ? t("rc.edit") : title),
      h("p",{class:"note"}, [nm(c), ...left.map(k => pmPot(k) + ": " + pmMoney(have[k], a.currency)), toBank && !a.bank_on ? t("pm.rate." + a.rate_period, pmRate0(a).toLocaleString(locale())) : "", move && !seg ? t(d.pot === "stash" ? "pm.k.toBank" : "pm.k.toStash") : ""].filter(Boolean).join(" · ")),
      seg ? h("div",{style:"margin-top:14px"}, seg) : null,
      h("div",{class:"fields"},
        v.kind === "goal" ? field(t("pm.goalName"), pmInp(d, "name", "name", {text:"60", ph:t("pm.goalPh")}), true) : null,
        v.kind === "pay" ? PM_PARTS.map(([k, name]) => field(t(name) + cur, pmInp(d, k, k, {on:live}), true))
          : field(t(v.kind === "goal" ? "pm.goalAmt" : "ex.amount") + cur, pmInp(d, "amount", "amount", {on:v.kind === "lock" ? live : null}), true),
        v.kind === "lock" ? [pmPick(t("pm.vaultLen"), menuField("pm-len", t("pm.vaultLen"), VAULT_MONTHS.map(m => [m, pmLen(m)]), d.months, "", m => { d.months = m; if (!d.own) d.rate = s(vaultRate(a, m)); })),
          field(t("pm.vaultRate"), pmInp(d, "rate", "rate", {on:() => { d.own = true; live(); }}))] : null,
        ["in","out"].includes(v.kind) ? field(t(out ? "pm.forWhat" : "rc.note"), pmInp(d, "note", "note", {text:"80"}), true) : null),
      v.kind === "lock" ? [got, h("p",{class:"note",style:"margin:10px 0 0"}, t("pm.vaultNote"))] : null,
      v.kind === "pay" ? [got, h("button",{type:"button",class:"btn ghost small",style:"margin-top:18px",disabled:!!v.busy,onclick:async()=>{ if (await pmPay(v, [{a, days:[v.day], parts:{hand:0, stash:0, bank:0}}]) && view === v) pmLeave(v); }}, t("pm.skip"))] : null);
  }
  async function savePocketForm(){
    const v = view, d = v.d, a = pmAcc(v.id), pay = v.kind === "pay", p = a && pay ? pmPartsOf(d, a.currency) : null, n = !a ? NaN : pay ? p.all : pmRead(d.amount, a.currency), bad = (msg, id) => { toast(t(msg)); document.getElementById("pm-" + id)?.focus(); };
    if (!a || v.busy) return;
    if (v.kind === "goal" && !d.name.trim()) return bad("pm.needName", "name");
    if (p?.bad) return bad("pm.needAmt", p.bad);
    if (!(n > 0) || n > 1e9) return bad("pm.needAmt", pay ? "hand" : "amount");
    let ok = false;
    if (pay) ok = await pmPay(v, [{a, days:[v.day], parts:{hand:p.hand, stash:p.stash, bank:p.bank}}]);
    else {
      const rate = v.kind === "lock" ? readAmount(d.rate) : 0;
      if (!(rate >= 0 && rate <= 500)) return bad("pm.badRate", "rate");
      ok = await pmWrite(v, async () => {
        // Vybrat vše vezme i případné staré haléře, které na obrazovce nejsou vidět
        const {bal, st} = pmUse(pmAcc(v.id) || a), have = {bank:bal, stash:st, both:r2(bal + st)}, src = v.kind === "lock" ? "bank" : d.pot, low = roundCur(have[src] || 0, a.currency) < n, take = n >= roundCur(have[src] || 0, a.currency) ? have[src] : n;
        if (["out","lock","move"].includes(v.kind) && low) return "pm.low";
        const base = {child_id:v.id, day:todayIso()}, note = (d.note || "").trim().slice(0, 80), add = x => pmDo(supabase.from("pocket_moves").insert({...base, ...x}));
        if (v.kind === "goal"){ const row = {name:d.name.trim().slice(0, 60), amount:n}; await pmDo(v.goal ? supabase.from("pocket_goals").update(row).eq("id", v.goal.id) : supabase.from("pocket_goals").insert({child_id:v.id, ...row})); }
        else if (v.kind === "lock") await add({kind:"lock", amount:-take, rate, until:addMonths(todayIso(), d.months)});
        else if (v.kind === "in"){ if (src === "bank") await pmBankOn(a); await add({kind:"in", amount:src === "bank" ? n : 0, stash:src === "bank" ? 0 : n, note}); }
        else if (v.kind === "move"){ if (src === "stash") await pmBankOn(a); await add({kind:"move", amount:src === "stash" ? take : -take, stash:src === "stash" ? -take : take}); }
        else { const s = src === "bank" ? 0 : Math.min(take, st); await add({kind:"out", amount:-r2(take - s) || 0, stash:-s || 0, note}); }
        if (v.kind === "out" && v.goal) await pmDo(supabase.from("pocket_goals").delete().eq("id", v.goal.id));
      });
      if (ok) toast(t("saved"));
    }
    if (ok && view === v) pmLeave(v);
  }
  function viewPocketSet(v){
    const c = child(v.id), a = pmAcc(v.id), top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>a ? pmGo(v.id) : go({name:"pocket"})}, svg(ICON.back)), h("span"));
    if (!pm && !offlineOnly){ loadPocket(); return h("div",{}, top, exWait()); }
    if (!c || !pm || pm.error) return h("div",{}, top, h("p",{class:"empty"}, t("err.load")));
    const d = v.d ||= a ? {...a, ...pmPartStr(payParts(a)), rate:String(pmRate0(a)), cap:pmStr(a.cap)}
      : {currency:pmCur0(), period:"week", pay_day:5, hand:"", stash:"", bank:"", rate:"1", rate_period:"week", cap:""};
    const seg = (key, label, fn) => h("div",{class:"seg",role:"group","aria-label":label}, ["week","month"].map(k => h("button",{type:"button",id:"pm-" + key + "-" + k,"aria-pressed":String(d[key] === k),onclick:()=>{ if (d[key] === k) return; d[key] = k; fn?.(k); render(); }}, t("pm." + k))));
    const days = d.period === "week" ? [1,2,3,4,5,6,7].map(n => [n, weekdayLong(new Date(2027, 0, 3 + n, 12))]) : [...Array.from({length:28}, (_, k) => [k + 1, new Intl.DateTimeFormat(locale(), {day:"numeric"}).format(new Date(2027, 0, k + 1, 12))]), [31, t("pm.lastDay")]];
    // Úrok se ukáže, až když do banky něco jde nebo v ní už něco je
    const keep = !!a && a.bank_on && pmUse(a).bank, bankBox = h("div",{}), sum = h("p",{class:"note",style:"margin:10px 0 0"}), ex = h("p",{class:"note",style:"margin:10px 0 0"}), live = () => {
      const p = pmPartsOf(d, d.currency), r = readAmount(d.rate), n = p.bank;
      sum.textContent = !p.bad && p.all > 0 ? t("car.total") + " " + t("pm.per." + d.period, pmMoney(p.all, d.currency)) : "";
      bankBox.hidden = !(n > 0 || keep);
      ex.textContent = r > 0 && r <= RATE_MAX && n > 0 ? t("pm.year", pmMoney(n, d.currency), pmMoney(afterYear({currency:d.currency, period:d.period, pay_day:d.pay_day, rate:r, rate_period:d.rate_period, cap:d.cap.trim() ? readAmount(d.cap) || null : null}, n, todayIso()), d.currency), d.period === "month") : "";
    };
    const used = a && pmMoves(v.id).length > 0, cur = " (" + d.currency + ")";
    bankBox.append(h("div",{class:"pmevery"}, h("span",{}, t("pm.every")), seg("rate_period", t("pm.every"))),
      h("div",{class:"fields"}, field(t("pm.rateF"), pmInp(d, "rate", "rate", {on:live})), field(t("pm.cap") + cur, pmInp(d, "cap", "cap", {on:live}))), ex);
    live();
    return h("div",{}, top, h("h1",{class:"h",style:"margin-top:12px"}, t("pm.title") + " · " + nm(c)),
      h("div",{style:"margin-top:16px"}, seg("period", t("pm.title"), k => { d.pay_day = k === "week" ? 5 : 1; d.rate_period = k; if (!a) d.rate = k === "week" ? "1" : "3"; })),
      h("div",{class:"fields"}, used ? null : pmPick(t("ex.cur"), curField("pm-cur", d.currency, x => { d.currency = x; live(); })),
        pmPick(t("pm.day"), menuField("pm-day", t("pm.day"), days, d.pay_day, "", x => { d.pay_day = x; live(); }), used)),
      h("p",{class:"pmwhere"}, t("pm.whereQ")),
      h("div",{class:"pmparts"}, PM_PARTS.map(([k, name, note]) => h("div",{}, field(t(name) + cur, pmInp(d, k, k, {on:live}), true), h("small",{}, note === "pm.bankN" ? t("pm.bankDef") + " · " + t(note) : t(note))))),
      sum, bankBox);
  }
  async function savePocketSet(){
    const v = view, d = v.d, bad = (msg, id) => { toast(t(msg)); document.getElementById("pm-" + id)?.focus(); }, old = pmAcc(v.id);
    if (!d || v.busy) return;
    const p = pmPartsOf(d, d.currency), bank_on = p.bank > 0 || !!old?.bank_on && pmUse(old).bank, amount = p.all, rate = bank_on ? readAmount(d.rate) : pmRate0({...d, rate:readAmount(d.rate) <= RATE_MAX ? readAmount(d.rate) : 0}), cap = bank_on && d.cap.trim() ? pmRead(d.cap, d.currency) : 0;
    if (p.bad || amount > 1e9) return bad("pm.needAmt", p.bad || "hand");
    if (!(rate > 0 && rate <= RATE_MAX)) return bad("pm.needRate", "rate");
    if (!(cap >= 0) || cap > 1e9) return bad("pm.needAmt", "cap");
    const row = {currency:d.currency, amount, period:d.period, pay_day:d.pay_day, bank_on, bank:"", to_bank:p.bank, to_stash:p.stash, rate, rate_period:d.rate_period, cap:cap || null, updated_at:new Date().toISOString()};
    const ok = await pmWrite(v, async () => {
      const a = pmAcc(v.id), td = todayIso();
      if (!a){ await pmDo(supabase.from("pocket_accounts").insert({child_id:v.id, ...row, pay_from:td, int_to:td})); return; }
      const list = pmMoves(v.id);
      if (a.period !== row.period || Number(a.pay_day) !== row.pay_day || !Number(a.amount)) row.pay_from = Number(a.amount) ? newPayFrom(a, list, td) : td;
      // Změna úroku: do včerejška se vypořádá podle starého nastavení, nové platí ode dneška
      if (["bank_on","rate_period"].some(k => a[k] !== row[k]) || Number(a.rate) !== rate || (Number(a.cap) || 0) !== cap){
        const {n, rest} = settle(a, list, td);
        if (n > 0) await pmInsert([{child_id:v.id, day:td, kind:"int", amount:n, extra:a.currency === "CZK" ? rest : 0, key:"int:" + td}]);
        row.int_to = td;
      }
      await pmDo(supabase.from("pocket_accounts").update(row).eq("id", a.id));
    });
    if (ok){ toast(t("saved")); if (view === v) pmGo(v.id); }
  }

  // ---------- Hlídač termínů: doklady a zdraví (24. 12., od 29. 12. tarif Zlatá klasika a vyšší; tabulka family_docs, supabase/hlidac-terminu.sql, hlidac-zdravi.sql) ----------
  // Do kdy platí občanky, pasy… Úkol vznikne až s předstihem: hned při uložení, nebo ráno na serveru (lib/hlidac-server.ts).
  let docs = null; // {list, error} | null = načíst
  let docsLoading = false;
  // Vidí ho, kdo na něj má tarif, má v něm něco uložené, nebo dal souhlas se zdravím (musí ho jít odvolat). Přidává a mění jen tarif.
  const docsOn = () => !ro() && ((lojzik ? !!lojzik.docs : !!session && lsGet("aloiz-hl") === session.user.id) || healthYes());
  const docsAdd = () => !ro() && !!lojzik?.docsAdd;
  const docsPlan = () => h("div",{}, h("p",{class:"note",style:"margin:16px 0 0"}, t("hl.needPlan")),
    h("button",{class:"btn ghost docphoto",onclick:()=>go({name:"plans"})}, t("plan.title")));
  async function loadDocs(){
    if (docsLoading || !session) return;
    if (offlineOnly){ docs = {list:[], error:true}; return; }
    docsLoading = true;
    try{
      const r = await supabase.from("family_docs").select("*").order("valid_until").limit(500);
      docs = r.error ? {list:[], error:true, missing:["42P01","PGRST205"].includes(r.error.code)} : {list: r.data || []};
    }catch(e){ console.error(e); docs = {list:[], error:true}; }
    docsLoading = false;
    if (["docs","doc","docplan"].includes(view.name)) render();
  }
  const docName = d => docNamed(d) ? d.title || t("hl.k." + d.kind) : t("hl.k." + d.kind);
  // Zdraví: jen po souhlasu (profiles.health_ok); bez hlidac-zdravi.sql se vůbec nenabízí
  const healthOn = () => !!profile && "health_ok" in profile;
  const healthYes = () => healthOn() && !!profile.health_ok;
  const needConsent = d => isHealth(d) && !healthYes();
  async function setHealthOk(on){
    const at = on ? new Date().toISOString() : null, r = await supabase.from("profiles").update({health_ok: at}).eq("id", profile.id);
    if (r.error){ toast(t("err.saveShort")); return false; }
    profile.health_ok = at; return true;
  }
  const consentCard = () => h("section",{class:"card consentcard"}, h("h2",{class:"kindttl"}, t("hl.h.q")), h("p",{class:"note"}, t("hl.h.text")),
    h("button",{type:"button",id:"hl-consent",class:"btn primary",onclick:async()=>{ if (await setHealthOk(true)) render(); }}, t("hl.h.yes")));
  // Odvolání souhlasu smaže zdravotní termíny, které člověk zadal, i jejich nesplněné úkoly
  function healthOff(){
    askModDelete(t("hl.h.offQ"), async () => {
      const gone = docs.list.filter(d => isHealth(d) && d.user_id === session?.user?.id);
      const r = await supabase.from("family_docs").delete().in("kind", HEALTH_KINDS).eq("user_id", session.user.id);
      if (r.error || !(await setHealthOk(false))){ if (r.error) toast(t("err.saveShort")); docs = null; render(); return; }
      const tids = gone.map(docTaskId).filter(Boolean);
      state.items = state.items.filter(i => i.done || !tids.includes(i.id));
      docs.list = docs.list.filter(d => !gone.includes(d));
      await save(); toast(t("hl.h.offDone")); render();
    });
  }
  // Návrh podle českých pravidel má smysl jen pro Česko, proto jen v češtině
  const planOn = () => healthOn() && getLang() === "cs";
  const openPlan = () => go({name:"docplan", from:{name:"docs"}});
  // Úkol k termínu je hotový, ale další termín ještě není zapsaný
  const docWaits = d => isHealth(d) && docTaskMade(d) && !!state.items.find(i => i.id === docTaskId(d))?.done;
  const docNew = () => go({name:"doc", id:"", from:{name:"docs"}});
  // Než se načtou data, nebo když se nenačetla
  const docsWait = () => docs ? h("p",{class:"empty"}, t(docs.missing ? "hl.off" : "err.load"))
    : h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading"));
  function viewDocs(){
    if (!docs) loadDocs();
    const root = h("div",{}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")), titleRow(titleMenu(t("hl.title"), [], [
      planOn() && docsAdd() ? {icon:svg(ICON.therm), label:t("hl.s.open"), fn:openPlan} : null,
      healthYes() && docs && !docs.error ? {icon:svg(ICON.close), label:t("hl.h.off"), fn:healthOff} : null])));
    const plan = planOn() && docsAdd() ? h("button",{class:"btn ghost docphoto",onclick:openPlan}, svg(ICON.therm), t("hl.s.open")) : null;
    if (!docs || docs.error){ root.append(docsWait()); return root; }
    if (!docsAdd()) root.append(docsPlan());
    if (!docs.list.length){ if (docsAdd()) root.append(h("p",{class:"empty"}, t("hl.empty")), plan || ""); return root; }
    const td = todayIso(), list = [...docs.list].sort((a, b) => a.valid_until.localeCompare(b.valid_until));
    const row = d => {
      const st = docState(d, td), by = docApplyBy(d), c = child(d.child_id), open = () => go({name:"doc", id:d.id, from:{name:"docs"}});
      const wait = docsAdd() && docWaits(d), care = isHealth(d);
      const left = wait ? t("hl.h.ask") : care ? (d.valid_until < td ? t("today.overdue") : st === "ok" ? "" : d.valid_until === td ? t("today") : t("rc.wLeftD", Math.round((Date.parse(d.valid_until) - Date.parse(td)) / 86400000)))
        : d.valid_until < td ? t("hl.over") : st === "ok" ? "" : by ? (by >= td ? t("hl.apply", carDate(by)) : t("hl.now"))
        : d.valid_until === td ? t("today") : t("rc.wLeftD", Math.round((Date.parse(d.valid_until) - Date.parse(td)) / 86400000));
      const el = h("button",{class:"carwatch docrow" + (st === "bad" && !wait ? " bad" : ""),onclick:wait ? () => openHealthNext(d) : open}, carDot(wait ? "" : st),
        h("span",{}, docName(d) + (d.age ? " · " + t("hl.age", d.age) : ""), c ? h("small",{}, h("i",{class:"dot",style:"background:" + mc(c.color)}), nm(c)) : null),
        h("b",{}, care ? monthOf(d.valid_until) : t("hl.by", carDate(d.valid_until)), left ? h("small",{}, left) : null));
      moduleRowActions(el, docName(d), t(docsAdd() ? "rc.edit" : "rc.show"), docsAdd() ? ICON.pen : ICON.file, open, () => delDoc({del:true, from:{name:"docs"}}, d));
      return el;
    };
    for (const [key, part] of [["hl.soon", list.filter(d => docState(d, td) !== "ok")], ["hl.docs", list.filter(d => !isHealth(d) && docState(d, td) === "ok")], ["hl.health", list.filter(d => isHealth(d) && docState(d, td) === "ok")]])
      if (part.length) root.append(h("h2",{class:"subhead"}, t(key)), h("section",{class:"sec rcbox carwatchbox"}, part.map(row)));
    if (plan && !list.some(isHealth)) root.append(plan);
    return root;
  }
  const monthOf = s => new Date(s + "T12:00:00").toLocaleDateString(locale(), {month:"long", year:"numeric"});
  function viewDoc(v){
    if (!docs) loadDocs();
    const s = v.id ? docs?.list.find(x => x.id === v.id) : null;
    const top = v.mk ? null : header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"docs"})}, svg(ICON.back)), h("span"));
    if (!docs || docs.error) return h("div",{}, top, docsWait());
    if (v.id && !s) return h("div",{}, top, h("p",{class:"empty"}, t("hl.gone")));
    // Po konci tarifu: uložený termín jen ke čtení a smazání
    if (!docsAdd()) return h("div",{}, top, s ? [h("h1",{class:"h",style:"margin-top:12px"}, docName(s)),
      h("p",{class:"note"}, [child(s.child_id) ? nm(child(s.child_id)) : "", isHealth(s) ? monthOf(s.valid_until) : t("hl.by", carDate(s.valid_until))].filter(Boolean).join(" · "))] : null, docsPlan(),
      s ? h("button",{class:"btn ghost small",style:"margin-top:18px",onclick:()=>delDoc(v, s)}, svg(ICON.trash), t(v.del ? "rc.delSure" : "rc.del")) : null);
    const d = v.d ||= s ? {...s} : {kind:"id", title:"", child_id: selfId() || state.children[0]?.id || "", valid_until:"", remind_months:DOC_REMIND_DEF, task:""};
    // Napsaný název přenesený z jiného druhu v Nové položce
    if (v.carry){ d.kind = isHealth(d) ? "care" : "other"; d.title = v.carry; v.carry = ""; }
    const file = h("input",{type:"file",id:"hl-file",accept:"image/*",hidden:true,onchange:e=>{ const f = e.target.files?.[0]; e.target.value = ""; docPhoto(v, f); }});
    const care = isHealth(d);
    // Doklad | Zdraví; u hotového záznamu už se nemění
    const swap = on => { if (on === care) return; d.kind = on ? "checkup" : "id"; d.remind_months = on ? HEALTH_REMIND_DEF : DOC_REMIND_DEF; render(); };
    const cat = !s && healthOn() ? h("div",{class:"seg doccat",role:"group","aria-label":t("f.type")},
      h("button",{type:"button",id:"hl-c-doc","aria-pressed":String(!care),onclick:()=>swap(false)}, t("hl.docs")),
      h("button",{type:"button",id:"hl-c-care","aria-pressed":String(care),onclick:()=>swap(true)}, t("hl.health"))) : null;
    const head = v.mk ? null : h("h1",{class:"h",style:"margin-top:12px"}, t(s ? "hl.edit" : "hl.new"));
    if (needConsent(d)) return h("div",{}, top, head, cat, consentCard());
    return h("div",{}, top, head, cat,
      h("div",{class:"chips docchips",role:"group","aria-label":t("hl.kind")}, (care ? HEALTH_KINDS : DOC_KINDS).map(k =>
        h("button",{type:"button",id:"hl-k-" + k,class:"chip","aria-pressed":String(d.kind === k),onclick:()=>{ if (d.kind !== k) d.age = 0; d.kind = k; render(); }}, t("hl.k." + k)))),
      h("div",{class:"fields"},
        docNamed(d) ? field(t(care ? "f.what" : "hl.name"), h("input",{id:"hl-name",type:"text",maxlength:"80",value:d.title,placeholder:t(care ? "hl.h.ph" : "hl.namePh"),oninput:e=>{ d.title = e.target.value; }}), true) : null,
        field(t("f.who"), menuField("hl-who", t("f.who"), meFirst().map(c => [c.id, nm(c)]), d.child_id, t("f.choose"), x => { d.child_id = x; }), true),
        field(t(care ? "hl.h.when" : "hl.until"), h("input",{id:"hl-until",type:"date",value:d.valid_until,onchange:e=>{ d.valid_until = e.target.value; }})),
        field(t("hl.remind"), menuField("hl-remind", t("hl.remind"), DOC_REMIND.map(n => [n, t("hl.m" + n)]), Number(d.remind_months), "", x => { d.remind_months = x; }))),
      care ? null : h("button",{type:"button",class:"btn ghost docphoto",disabled:!!v.busy,onclick:()=>{ if (anon()) openReg("ai"); else file.click(); }}, file,
        v.busy === "read" ? h("span",{class:"spin"}) : svg(ICON.cam), t(v.busy === "read" ? "hl.reading" : "hl.photo")),
      h("p",{class:"note",style:"margin:10px 0 0"}, t(care ? "hl.h.doctor" : "hl.photoNote")),
      s ? h("button",{class:"btn ghost small",style:"margin-top:18px",onclick:()=>delDoc(v, s)}, svg(ICON.trash), t(v.del ? "rc.delSure" : "rc.del")) : null);
  }
  // Fotka se přečte (1 Lojzík) a zahodí, vrátí se jen druh, jméno a datum. Uloží se až tlačítkem Uložit.
  async function docPhoto(v, file){
    if (!file || v.busy) return;
    v.busy = "read"; render();
    try{
      const image = await shrinkImage(file);
      const res = await apiFetch("/api/doklad", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({image})});
      const out = await res.json().catch(() => ({})), d = v.d;
      if (res.ok || out.error === "no_date"){
        if (out.kind) d.kind = out.kind;
        const who = docOwner(out.name, state.children); if (who) d.child_id = who;
        if (out.until) d.valid_until = out.until;
        toast(t(res.ok ? "hl.filled" : "hl.noDate"));
        loadLojzik();
      } else {
        toast(t(out.error === "plan" ? "hl.needPlan" : "aiErr." + (["no_lojzik","not_allowed","login"].includes(out.error) ? out.error : "failed")));
        if (["no_lojzik","plan"].includes(out.error)) loadLojzik();
      }
    }catch(e){ console.warn(e); toast(t("aiErr." + (e?.code === "image_rejected" ? e.code : "failed"))); }
    v.busy = "";
    if (view === v) render();
  }
  // Úkol k dokladu: vrátí novou hodnotu d.task a změnu v úkolech, která se provede až po uložení dokladu
  function docSync(d){
    const td = todayIso(), plan = docTask(d, td), tid = docTaskId(d), old = tid ? state.items.find(i => i.id === tid && !i.done) : null;
    if (!plan) return {task: old ? "" : d.task, run: () => { if (old) state.items = state.items.filter(i => i.id !== tid); }};
    // Úkol patří dospělému, kterému doklad končí; u dítěte tomu, kdo ho zapisuje (stejně na serveru)
    const c = child(d.child_id), who = isAdult(c) ? c.id : selfId() || d.child_id;
    const care = isHealth(d), what = care ? docName(d) : docNamed(d) ? t("hl.t.other", d.title) : t("hl.t." + d.kind);
    const fields = {title: (what + (who === d.child_id ? "" : " (" + c.name + ")")).slice(0, 140), note: t(care ? "hl.h.note" : "hl.t.note", carDate(d.valid_until)), date: plan.date, endDate: plan.date, childId: who};
    if (old) return {task: docTaskKey(tid, d), run: () => { const it = state.items.find(i => i.id === tid); if (it) Object.assign(it, fields); }};
    if (docTaskMade(d)) return {task: d.task, run: () => {}};
    const it = {id:uid(), type:"ukol", time:"", place:"", done:false, source:t("hl.title"), sourceId:"", createdAt:Date.now(), userId:session?.user?.id || "",
      skip:[], repeat:"", until:"", parentId:"", remind:"", kind:"", pay:null, doneDates:[], review:"", also:[], ...fields};
    return {task: docTaskKey(it.id, d), made: true, run: () => { state.items.push(it); }};
  }
  async function saveDoc(){
    const v = view, d = v.d;
    if (!d || !docs || docs.error || needConsent(d) || v.busy === "read" || v.busy === "save") return;
    d.title = docNamed(d) ? d.title.trim().slice(0, 80) : "";
    if (docNamed(d) && !d.title){ toast(t("hl.needName")); document.getElementById("hl-name")?.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.valid_until)){ toast(t("hl.needDate")); document.getElementById("hl-until")?.focus(); return; }
    if (!child(d.child_id)) return;
    v.busy = "save"; render();
    const out = await writeDoc(d, v.id);
    v.busy = "";
    if (!out){ toast(t("err.saveShort")); if (view === v) render(); return; }
    await save();
    toast(t(out.made ? "hl.savedTask" : "saved"));
    if (view === v) go(v.mk ? mkHome(v) : v.from || {name:"docs"});
  }
  // Uloží termín i s jeho úkolem (úkoly pak odešle save). Vrací null, když se uložení nepovedlo.
  async function writeDoc(d, id){
    // Úkol mohl mezitím založit server
    const now = id ? await supabase.from("family_docs").select("task").eq("id", id).maybeSingle() : null;
    if (now?.data) d.task = now.data.task;
    const sync = docSync(d);
    const row = {kind:d.kind, title:d.title, child_id:d.child_id, valid_until:d.valid_until, remind_months:Number(d.remind_months), task:sync.task, ...(isHealth(d) ? {age:Number(d.age) || 0} : {}), updated_at:new Date().toISOString()};
    const q = supabase.from("family_docs"), res = now?.error ? now : await (id ? q.update(row).eq("id", id) : q.insert(row)).select("*").single();
    if (res.error){ console.error("doc save failed", res.error.message); return null; }
    docs.list = [...docs.list.filter(x => x.id !== res.data.id), res.data];
    sync.run();
    return {made: !!sync.made};
  }
  // Po odškrtnutí úkolu z Hlídače: kdy příště? Úkol odškrtnutý z upozornění se dopíše v Hlídači (docWaits).
  async function askHealthNext(b){
    if (!docsAdd() || !allTexts("hl.title").includes(b.source)) return;
    if (!docs) await loadDocs();
    const d = docs?.list.find(x => docTaskId(x) === b.id);
    if (d && docWaits(d)) setTimeout(() => { if (docWaits(d)) openHealthNext(d); }, 350);
  }
  function openHealthNext(d){
    document.querySelector(".dlgwrap.snzdlg")?.remove();
    const c = child(d.child_id), byAge = healthNextAge(d), td = todayIso();
    const close = () => { document.removeEventListener("keydown", esc); ov.classList.add("out"); setTimeout(() => ov.remove(), 180); };
    const esc = e => { if (e.key === "Escape") close(); };
    let busy = false;
    const put = async (date, age) => {
      if (busy) return;
      if (!healthYes()){ close(); go({name:"doc", id:d.id, from:{name:"docs"}}); return; }
      busy = true;
      const out = await writeDoc({...d, valid_until:date, age:age || 0}, d.id);
      busy = false;
      if (!out){ toast(t("err.saveShort")); return; }
      close(); await save(); toast(t("hl.h.set", monthOf(date))); render();
    };
    const opt = (label, date, age) => h("button",{class:"snzopt",onclick:()=>put(date, age)}, h("span",{}, label), h("small",{}, monthOf(date)));
    const day = h("input",{type:"date",min:td,"aria-label":t("f.date")});
    const pick = h("div",{class:"snzpick",hidden:true}, day, h("button",{class:"btn primary small",onclick:()=>{ if (day.value >= td) put(day.value); }}, t("save")));
    const pickRow = h("button",{class:"snzopt","aria-expanded":"false",onclick:()=>{ pick.hidden = !pick.hidden; pickRow.setAttribute("aria-expanded", String(!pick.hidden)); }}, h("span",{}, t("hl.h.pick")), svg(ICON.next));
    const ov = h("div",{class:"dlgwrap snzdlg",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg wkdlg",role:"dialog","aria-modal":"true","aria-label":t("hl.h.nextQ")},
        h("div",{class:"wkhead"},
          h("div",{}, h("div",{class:"quickttl"}, t("hl.h.nextQ")), h("div",{class:"dlgttl"}, docName(d) + (c ? " · " + nm(c) : ""))),
          h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:close}, svg(ICON.close))),
        h("div",{class:"wklist"},
          byAge && byAge.date > td ? opt(t("hl.age", byAge.age), byAge.date, byAge.age) : healthNext(d, isAdult(c)).map(n => opt(t("hl.in" + n), addMonthsIso(td, n))),
          pickRow, pick,
          h("button",{class:"snzopt",onclick:()=>{ close(); delDoc({del:true, from:view}, d); }}, h("span",{}, t("hl.h.stop")), svg(ICON.next)),
          h("p",{class:"note"}, t("hl.h.doctor")))));
    document.addEventListener("keydown", esc); document.body.append(ov);
  }
  // Návrh termínů podle věku (jen česky). Měsíc narození slouží jen k výpočtu a nikam se neukládá.
  function viewDocPlan(v){
    if (!docs) loadDocs();
    const top = [header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"docs"})}, svg(ICON.back)), h("span")), h("h1",{class:"h",style:"margin-top:12px"}, t("hl.s.title"))];
    if (!docs || docs.error) return h("div",{}, top, docsWait());
    if (!docsAdd()) return h("div",{}, top, docsPlan());
    if (!healthYes()) return h("div",{}, top, consentCard());
    const td = todayIso(), who = v.who ||= (state.children.find(c => !isAdult(c)) || state.children[0])?.id || "", c = child(who);
    const kid = c && !isAdult(c), year = Number(td.slice(0, 4)), ready = c && (!kid || (v.month && v.year));
    // Co už člen v Hlídači má, se znovu nenabízí
    const have = new Set(docs.list.filter(d => d.child_id === who).map(d => d.kind));
    const key = ready ? [who, kid ? v.year + "-" + v.month : ""].join("|") : "";
    if (key !== v.key){ v.key = key; v.rows = ready ? healthPlan(kid ? v.year + "-" + v.month : "", td).filter(x => !have.has(x.kind)) : []; }
    const months = Array.from({length:12}, (_, i) => [String(i + 1).padStart(2, "0"), new Date(2026, i, 15).toLocaleDateString(locale(), {month:"long"})]);
    return h("div",{}, top,
      h("div",{class:"fields"},
        field(t("f.who"), menuField("hp-who", t("f.who"), meFirst().map(x => [x.id, nm(x)]), who, t("f.choose"), x => { if (x !== v.who){ v.who = x; v.month = ""; v.year = ""; } }), true),
        kid ? field(t("hl.s.month"), menuField("hp-month", t("hl.s.month"), months, v.month, t("f.choose"), x => { v.month = x; })) : null,
        kid ? field(t("hl.s.year"), menuField("hp-year", t("hl.s.year"), Array.from({length:19}, (_, i) => [String(year - i), String(year - i)]), v.year, t("f.choose"), x => { v.year = x; })) : null),
      kid ? h("p",{class:"note",style:"margin:8px 0 0"}, t("hl.s.birth")) : null,
      ready && !v.rows.length ? h("p",{class:"empty"}, t("hl.s.none")) : null,
      v.rows.length ? h("section",{class:"sec rcbox planbox"}, v.rows.map((x, i) => h("div",{class:"planrow"},
        h("label",{}, h("input",{type:"checkbox",id:"hp-on-" + i,checked:x.on,onchange:e=>{ x.on = e.target.checked; }}),
          h("span",{}, t("hl.k." + x.kind) + (x.age ? " " + t("hl.age", x.age) : ""), h("small",{}, t("hl.s." + x.kind + (kid ? "Kid" + (x.kind === "vaccine" ? x.age : "") : ""))))),
        h("input",{type:"date",id:"hp-d-" + i,min:td,value:x.date,"aria-label":t("hl.h.when"),onchange:e=>{ x.date = e.target.value; }})))) : null,
      v.rows.length ? h("p",{class:"note",style:"margin:10px 0 0"}, t(kid ? "hl.s.note" : "hl.s.noteAdult"), " ", t("hl.h.doctor")) : null);
  }
  async function saveDocPlan(){
    const v = view, pick = v.rows.filter(x => x.on);
    if (v.busy) return;
    if (!pick.length){ toast(t("hl.s.pick")); return; }
    if (pick.some(x => !/^\d{4}-\d{2}-\d{2}$/.test(x.date))){ toast(t("hl.needDate")); return; }
    v.busy = "save"; render();
    let bad = false;
    for (const x of pick){
      if (await writeDoc({kind:x.kind, title:"", child_id:v.who, valid_until:x.date, remind_months:HEALTH_REMIND_DEF, age:x.age, task:""})) v.rows = v.rows.filter(y => y !== x);
      else bad = true;
    }
    v.busy = ""; await save();
    toast(t(bad ? "err.saveShort" : "saved"));
    if (view === v) bad ? render() : go({name:"docs"});
  }
  async function delDoc(v, d){
    if (!v.del){ v.del = true; render(); setTimeout(() => { if (v.del){ v.del = false; if (view === v) render(); } }, 4000); return; }
    const res = await supabase.from("family_docs").delete().eq("id", d.id);
    if (res.error){ toast(t("err.saveShort")); return; }
    const tid = docTaskId(d);
    if (tid && state.items.some(i => i.id === tid && !i.done)){ state.items = state.items.filter(i => i.id !== tid); await save(); }
    docs.list = docs.list.filter(x => x.id !== d.id);
    toast(t("hl.deleted")); go(v.from || {name:"docs"});
  }

  // ---------- předplatné a smlouvy (17. 12., tarif Zlatá klasika a vyšší; tabulka subs, supabase/predplatne-sluzby.sql) ----------
  // AI při čtení faktury nebo e-mailu pozná pravidelnou platbu a uloží ji na serveru (lib/subs-server.ts).
  // Tady je souhrn (kolik to dělá měsíčně a ročně), seznam, detail, ruční přidání a úprava. Na Dnes nic není.
  let subs = null; // {list, error} | null = načíst
  let subsRequest = 0;
  const subsOn = () => lojzik ? !!(lojzik.admin || lojzik.subs) : (() => { try{ return !!session?.user?.id && localStorage.getItem("aloiz-sb") === session.user.id; }catch{ return false; } })();
  // Přidávat smí jen s tarifem (po jeho skončení zůstane seznam ke čtení)
  const subsAdd = () => !ro() && !!(lojzik ? (lojzik.admin || lojzik.subsAdd) : subsOn());
  async function loadSubs(){
    const request = ++subsRequest;
    const r = await supabase.from("subs").select("*").order("name").limit(500);
    if (request !== subsRequest) return;
    subs = r.error ? {list:[], error:true} : {list: r.data || []};
    // Z upozornění rovnou na Zálohy, když jsou nové jen ty
    const fresh = subs.list.filter(s => s.checked === false);
    if (view.auto){ view.auto = false; if (fresh.length && fresh.every(isAdv)) view.tab = "adv"; }
    render(); updateBadge(); finishCheckIfEmpty();
  }
  const sbUnchecked = () => subsOn() && subs && !subs.error ? subs.list.filter(s => s.checked === false) : [];
  function sbSeen(s){
    if (ro()) return;
    if (s.approval_required) { sbApprove(s); return; }
    if (s.checked !== false) return;
    s.checked = true; updateBadge();
    supabase.from("subs").update({checked: true}).eq("id", s.id).then(() => {}, () => {});
  }
  function sbApprove(s){
    approveModule("subs", s);
  }
  function approveModule(table, row){
    if (ro()) return;
    row.checked = true; row.approval_required = false; updateBadge();
    supabase.from(table).update({checked:true, approval_required:false}).eq("id", row.id).then(({error}) => {
      if (!error) return;
      console.error("module approval failed", table, error.message);
      row.checked = false; row.approval_required = true; updateBadge();
      toast(t("err.saveShort")); render();
    });
  }
  function sbLogo(s){
    if (!s.logo) return svg(ICON.subs);
    return h("img",{class:"rclogo",src:"/api/logo?v=4&d=" + encodeURIComponent(s.logo),alt:"",loading:"lazy",onerror:e=>e.target.replaceWith(svg(ICON.subs))});
  }
  const sbCur = s => s.currency || "CZK";
  const sbPrice = s => s.amount == null ? "" : money(Number(s.amount), sbCur(s), locale()) + (s.period ? " " + t("sb.per." + s.period) : "");
  // Příští platba ode dneška (uložená mohla mezitím proběhnout)
  const sbNext = s => advPlan(s).length ? payDays(s, todayIso(), "9999-12-31")[0]?.day || "" : subNextPay(s.next_pay, s.period, todayIso());
  const sbHome = s => isAdv(s) ? {name:"subs", tab:"adv"} : {name:"subs"};
  // Poslední den, kdy jde zrušit / vypovědět (konec smlouvy, jinak příští platba, minus výpovědní lhůta)
  function sbDeadline(s){
    const end = s.contract_until && s.contract_until >= todayIso() ? s.contract_until : s.auto_renew !== false ? sbNext(s) : "";
    if (!end) return "";
    const d = addDays(end, -(Number(s.notice_days) || 0));
    return d >= todayIso() ? d : "";
  }
  // Řazení: co se nejdřív musí rozhodnout nahoře, bez termínu dole
  const sbKey = s => sbDeadline(s) || "9999";
  function sbMatch(s, q){
    if (!q) return true;
    const hay = plain([s.name, s.note, t("sb.cat." + (s.category || "other")), s.amount != null ? String(s.amount) : ""].join(" "));
    return plain(q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
  }
  function viewSubs(v){
    if (!subs) loadSubs();
    const adv = v.tab === "adv", root = h("div",{}, ...exHead(adv ? "adv" : "subs"));
    if (!subs){ root.append(h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading"))); return root; }
    if (subs.error){ root.append(h("p",{class:"empty"}, t("sb.off"))); return root; }
    const mine = subs.list.filter(s => isAdv(s) === adv);
    if (!mine.length){ root.append(h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:14px 0 0"}, t(!subsAdd() ? "sb.emptyRo" : adv ? "adv.empty" : "sb.empty"))); return root; }
    if (adv){ root.append(...advRows(mine)); return root; }
    // Souhrn: měsíčně a ročně, po měnách (většinou jen koruny)
    const sums = {};
    for (const s of mine){ const m = perMonth(s.amount, s.period); if (m != null) sums[sbCur(s)] = (sums[sbCur(s)] || 0) + m; }
    const curs = Object.keys(sums).sort((a, b) => (b === "CZK") - (a === "CZK"));
    if (curs.length) root.append(h("div",{class:"plancur sbsum"},
      ...curs.map(c => h("b",{}, t("sb.sum", money(Math.round(sums[c]), c, locale()), money(Math.round(sums[c] * 12), c, locale()))))));
    const input = h("input",{type:"search",id:"sb-q",value:v.q || "",placeholder:t("sb.ph"),autocomplete:"off",enterkeyhint:"search","aria-label":t("sb.title"),
      oninput:e=>{ v.q = e.target.value; const res = document.getElementById("sb-res"); if (res) fillSubs(res, v); },
      onkeydown:e=>{ if (e.key === "Enter") e.target.blur(); }});
    const res = h("div",{id:"sb-res","aria-live":"polite"});
    fillSubs(res, v);
    if (mine.length > 5) root.append(h("label",{class:"searchbox"}, svg(ICON.search), input));
    root.append(res);
    return root;
  }
  function fillSubs(res, v){
    res.replaceChildren();
    const list = subs.list.filter(s => !isAdv(s) && sbMatch(s, v.q)).sort((a, b) => sbKey(a).localeCompare(sbKey(b)) || String(a.name).localeCompare(String(b.name)));
    if (!list.length){ res.append(h("p",{class:"empty"}, t("rc.none"))); return; }
    // Předplatné (Netflix) a pravidelné platby (energie, telefon) zvlášť, každé se svým součtem (uživatel 22. 12.)
    for (const bill of [false, true]){
      const part = list.filter(s => isBill(s.category || "other") === bill);
      if (part.length) res.append(sbGroup(t(bill ? "sb.bills" : "sb.title"), part, v));
    }
  }
  // Zálohy: co a kdy zaplatit v příštích 12 měsících, po měsících za sebou (uživatel 23. 12.)
  function advRows(list){
    const td = todayIso(), end = addDays(td, 365), out = [], sums = {}, from = {name:"subs", tab:"adv"};
    const days = list.flatMap(s => payDays(s, td, end).map(p => ({s, ...p, paid:!!advTask(state.items, s, p.day)?.done}))).sort((a, b) => a.day.localeCompare(b.day) || String(a.s.name).localeCompare(String(b.s.name)));
    for (const x of days) if (!x.paid) sums[sbCur(x.s)] = (sums[sbCur(x.s)] || 0) + x.amount;
    const curs = Object.keys(sums).sort((a, b) => (b === "CZK") - (a === "CZK"));
    if (curs.length) out.push(h("div",{class:"plancur sbsum"}, h("b",{}, t("adv.sum", curs.map(c => money(Math.round(sums[c]), c, locale())).join(" + ")))));
    const row = (s, when, amount) => {
      const open = () => { sbSeen(s); go({name:"sub", id:s.id, from}); };
      const el = h("button",{class:"srcrow",onclick:open}, h("span",{class:"srcthumb"}, sbLogo(s)),
        h("span",{class:"srcmeta"}, h("b",{}, s.checked === false ? h("i",{class:"revdot"}) : null, s.name || t("sb.untitled")), h("small",{}, when)), amount);
      if (!ro()) moduleRowActions(el, s.name || t("sb.untitled"), t("rc.show"), ICON.file, open, () => delSub({del:true, from}, s));
      return el;
    };
    let month = "", sec = null;
    for (const x of days){
      const d = new Date(x.day + "T12:00:00");
      if (x.day.slice(0, 7) !== month){ month = x.day.slice(0, 7); const name = d.toLocaleDateString(locale(), {month:"long", year:"numeric"});
        out.push(sec = h("section",{class:"sec"}, h("h2",{class:"exday"}, name.charAt(0).toLocaleUpperCase(locale()) + name.slice(1)))); }
      sec.append(row(x.s, [dayLabel(d), x.paid ? t("adv.paid") : ""].filter(Boolean).join(" · "), h("span",{class:"exnum",dir:"ltr"}, money(x.amount, sbCur(x.s), locale()))));
    }
    // Dodavatel bez dalšího termínu: rozpis skončil, další přinese nová faktura
    const rest = list.filter(s => !days.some(x => x.s === s));
    if (rest.length) out.push(h("section",{class:"sec"}, h("h2",{class:"exday"}, t("adv.none")), rest.map(s => row(s, t("adv.wait"), svg(ICON.next)))));
    return out;
  }
  function sbGroup(title, list, v){
    const td = todayIso(), sums = {};
    for (const s of list){ const m = perMonth(s.amount, s.period); if (m != null) sums[sbCur(s)] = (sums[sbCur(s)] || 0) + m; }
    const sum = Object.entries(sums).map(([c, n]) => money(Math.round(n), c, locale())).join(" + ");
    const sec = h("section",{class:"sec"}, h("h2",{class:"subhead sbhead"}, h("span",{}, title), sum ? h("span",{class:"muted"}, sum + " " + t("sb.per.month")) : null));
    list.forEach(s => {
      const dl = sbDeadline(s), soon = dl && dl <= addDays(td, 30);
      const when = s.contract_until && s.contract_until >= td ? t("sb.until", rcDate(s.contract_until)) : sbNext(s) ? t("sb.next", rcDate(sbNext(s))) : "";
      const from = {name:"subs", q:v.q || ""}, open = () => { sbSeen(s); go({name:"sub", id:s.id, from}); };
      const row = h("button",{class:"srcrow",onclick:open},
        h("span",{class:"srcthumb"}, sbLogo(s)),
        h("span",{class:"srcmeta"}, h("b",{}, s.checked === false ? h("i",{class:"revdot"}) : null, s.name || t("sb.untitled")),
          h("small",{}, [sbPrice(s), when].filter(Boolean).join(" · ")),
          soon && s.auto_renew !== false && (!isBill(s.category || "other") || s.contract_until) ? h("small",{style:"color:var(--alert);font-weight:600"}, t("sb.cancelBy", rcDate(dl))) : null),
        svg(ICON.next));
      if (!ro()) moduleRowActions(row, s.name || t("sb.untitled"), t("rc.show"), ICON.file, open, () => delSub({del:true, from}, s));
      sec.append(row);
    });
    return sec;
  }
  function viewSub(v){
    const isNew = !v.id;
    const s = isNew ? null : subs?.list.find(x => x.id === v.id);
    if (!subs) loadSubs();
    const back = () => go(v.from || (s ? sbHome(s) : {name:"subs"}));
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span"));
    if (isNew) return subForm(v, subBlank(v), v.mk ? null : top);
    if (!s) return h("div",{}, top, subs ? h("p",{class:"empty"}, t("sb.gone")) : h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading")));
    if (v.edit) return subForm(v, s, top);
    const row = (lab, val) => val ? h("div",{class:"rcrow"}, h("span",{class:"muted"}, lab), h("b",{}, val)) : null;
    const dl = sbDeadline(s), td = todayIso();
    const task = s.task_id ? state.items.find(i => i.id === s.task_id && !i.done) : null, plan = advPlan(s);
    return h("div",{}, top,
      h("div",{style:"display:flex;align-items:center;gap:12px;margin-top:12px"}, h("span",{class:"srcthumb"}, sbLogo(s)), h("h1",{class:"h",style:"margin:0"}, s.name || t("sb.untitled"))),
      h("section",{class:"sec rcbox"},
        plan.length ? null : row(t(isAdv(s) ? "adv.amount" : "sb.price"), sbPrice(s)),
        row(t("sb.nextPay"), sbNext(s) ? rcDate(sbNext(s)) : ""),
        row(t("sb.contract"), s.contract_until ? (s.contract_until < td ? t("sb.ended", rcDate(s.contract_until)) : rcDate(s.contract_until)) : ""),
        row(t("sb.notice"), Number(s.notice_days) > 0 ? t("sb.days", Number(s.notice_days)) : ""),
        isAdv(s) ? null : row(t("sb.renew"), s.auto_renew !== false ? t("sb.renewYes") : t("sb.renewNo")),
        dl && s.auto_renew !== false && (!isAdv(s) || s.contract_until) ? row(t("sb.deadline"), rcDate(dl)) : null,
        row(t("sb.cat"), t("sb.cat." + (s.category || "other"))),
        // Kdo smí měnit, má níž přepínač; řádek by říkal totéž
        !ro() ? null : row(t("sb.remind"), s.remind ? (task ? t("sb.remindOn", rcDate(task.date)) : t("sb.remindYes")) : t("sb.remindNo")),
        s.note ? row(t("rc.note"), s.note) : null),
      plan.length ? h("section",{class:"sec rcbox"}, h("h2",{class:"subhead"}, t("adv.plan")), plan.map(p => { const paid = !!advTask(state.items, s, p.day)?.done;
        return h("div",{class:"rcrow" + (p.day < td || paid ? " advold" : "")}, h("span",{}, rcDate(p.day) + (paid ? " · " + t("adv.paid") : "")), h("b",{dir:"ltr"}, money(p.amount, sbCur(s), locale()))); })) : null,
      ro() ? null : h("label",{class:"wrow wall",style:"margin-top:12px"}, h("span",{}, t(payRemind(s) ? "adv.remindQ" : "sb.remindQ"), s.remind && task ? h("small",{class:"note",style:"display:block;margin-top:2px"}, t("sb.remindOn", rcDate(task.date))) : null),
        h("input",{type:"checkbox",class:"switch",role:"switch",checked:!!s.remind,onchange:e=>saveSub(v, s, {remind: e.target.checked}, true)})),
      h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:18px"},
        s.cancel_url ? h("a",{class:"btn ghost small",href:s.cancel_url,target:"_blank",rel:"noopener"}, svg(ICON.next), t("sb.manage"))
          : s.logo ? h("a",{class:"btn ghost small",href:"https://" + s.logo,target:"_blank",rel:"noopener"}, svg(ICON.next), t("sb.web")) : null,
        s.source_id ? h("button",{class:"btn ghost small",onclick:()=>go({name:"source", id:s.source_id, from:{name:"sub", id:s.id, from:v.from}})}, svg(ICON.file), t("sb.source")) : null,
        ro() ? null : h("button",{class:"btn ghost small",onclick:()=>{ v.edit = true; render(); }}, svg(ICON.pen), t("rc.edit")),
        ro() ? null : h("button",{class:"btn ghost small",onclick:()=>delSub(v, s)}, svg(ICON.trash), v.del ? t("rc.delSure") : t("rc.del"))));
  }
  const subBlank = v => ({name:"", logo:"", category:v.adv ? "energy" : "other", amount:null, currency:"CZK", period:"month", next_pay:null, contract_until:null,
    notice_days:null, auto_renew:true, cancel_url:"", remind:false, note:"", task_id:""});
  function subForm(v, s, top){
    const inp = (id, val, type="text", extra={}) => h("input",{id, type, value: val ?? "", ...extra});
    const isNew = !s.id, adv = v.adv || isAdv(s);
    const off = (el, k) => { el.classList.add(k); return el; }; // advflat = jen bez rozpisu termínů, advno = u záloh nemá smysl
    return h("div",{class:adv ? "advform" + (advPlan(s).length ? " haveplan" : "") : ""}, top,
      v.mk ? null : h("h1",{class:"h",style:"margin-top:12px"}, t(isNew ? (v.adv ? "adv.new" : "sb.new") : "rc.edit")),
      isNew ? h("p",{class:"note",style:"margin:6px 0 0"}, t("sb.newHint"), " ",
        h("button",{class:"chiplink",onclick:()=>{ addDay = ""; go({name:"add"}); }}, t("sb.photo"))) : null,
      h("div",{class:"fields"},
        field(t("sb.name"), inp("sb-name", s.name, "text", {placeholder:adv ? t("adv.ph") : "Netflix", onchange:e=>{
          // Druh se u nového předvyplní podle názvu, dokud ho člověk nevybere sám
          const sel = document.getElementById("sb-cat"), g = isNew && !v.catSet && guessSub(e.target.value); if (sel && g) sel.value = g; }}), true),
        adv ? advEdit(v, s) : null,
        off(field(t(adv ? "adv.amount" : "sb.price") + " (" + sbCur(s) + ")", inp("sb-amount", s.amount ?? "", "number", {step:"0.01", inputmode:"decimal"})), "advflat"),
        field(t("sb.period"), h("select",{id:"sb-period"}, ["", ...PERIODS].map(p => h("option",{value:p, selected:p === (s.period || "")}, p ? t("sb.p." + p) : t("sb.p.none"))))),
        off(field(t("sb.nextPay"), inp("sb-next", s.next_pay || "", "date")), "advflat"),
        field(t("sb.contract"), inp("sb-until", s.contract_until || "", "date")),
        off(field(t("sb.notice") + " (" + t("sb.inDays") + ")", inp("sb-notice", s.notice_days ?? "", "number", {min:"0", step:"1", inputmode:"numeric"})), "advno"),
        field(t("sb.cat"), h("select",{id:"sb-cat",onchange:()=>{ v.catSet = true; }}, [["sb.title", SUB_PLAIN], ["sb.bills", SUB_BILLS], ["adv.title", SUB_ADV]].map(([key, cats]) =>
          h("optgroup",{label:t(key)}, cats.map(c => h("option",{value:c, selected:c === (s.category || "other")}, t("sb.cat." + c))))))),
        field(t("sb.logo"), inp("sb-logo", s.logo, "text", {placeholder:"netflix.com", inputmode:"url", autocapitalize:"off"}), true),
        off(field(t("sb.cancelUrl"), inp("sb-url", s.cancel_url, "url", {placeholder:"https://", autocapitalize:"off"}), true), "advno"),
        field(t("rc.note"), h("textarea",{id:"sb-note",rows:2}, s.note || ""), true)),
      h("label",{class:"wrow wall advno",style:"margin-top:12px"}, h("span",{}, t("sb.renewQ")),
        h("input",{type:"checkbox",class:"switch",role:"switch",id:"sb-renew",checked:s.auto_renew !== false})),
      v.mk ? null : h("div",{style:"display:flex;gap:8px;margin-top:18px"},
        h("button",{class:"btn primary",onclick:()=>saveSub(v, s)}, t("rc.save")),
        h("button",{class:"btn ghost",onclick:()=>{ if (isNew) go(v.from || {name:"subs"}); else { v.plan = null; v.edit = false; render(); } }}, t("cancel"))));
  }
  // Přesné termíny záloh z faktury: řádky den + částka, jde přidat i ubrat. Bez nich platí částka, období a příští platba níž.
  function advEdit(v, s){
    v.plan ||= advPlan(s).map(a => ({...a}));
    const box = h("div",{class:"full advedit"});
    const fill = () => { box.replaceChildren(h("div",{class:"f"}, t("adv.plan") + " (" + sbCur(s) + ")"),
      ...v.plan.map((a, k) => h("div",{class:"advrow"},
        h("input",{type:"date","aria-label":t("ex.day"),value:a.day,onchange:e=>{ a.day = e.target.value; }}),
        h("input",{type:"text",inputmode:"decimal",autocomplete:"off","aria-label":t("adv.amount"),value:a.amount || "",oninput:e=>{ a.amount = e.target.value; }}),
        h("button",{type:"button",class:"iconbtn bare","aria-label":t("rc.del"),onclick:()=>{ v.plan.splice(k, 1); fill(); }}, svg(ICON.close)))),
      h("button",{type:"button",class:"chiplink",onclick:()=>{ const last = v.plan[v.plan.length - 1]; v.plan.push({day:"", amount:last?.amount || document.getElementById("sb-amount")?.value || ""}); fill(); }}, t("adv.add")));
      box.closest(".advform")?.classList.toggle("haveplan", v.plan.length > 0); };
    fill();
    return box;
  }
  // Úkol „Zrušit, nebo nechat“ podle předplatného (lib/subs.js subTask, stejně jako na serveru)
  function syncSubTask(s){
    // Zálohu, na kterou už je úkol ze stejné faktury (první i s nedoplatkem), připomínka nezdvojí; zaplacenou taky ne
    const same = s.source_id ? state.items.filter(i => i.kind === "pay" && i.date && i.id !== s.task_id && i.sourceId === s.source_id).map(i => i.date) : [];
    const own = s.task_id ? state.items.find(i => i.id === s.task_id && i.done && i.kind === "pay") : null;
    const plan = subTask(s, todayIso(), own ? [...same, own.date] : same);
    const task = s.task_id ? state.items.find(i => i.id === s.task_id) : null;
    const open = task && !task.done ? task : null;
    if (!plan){ if (open) state.items = state.items.filter(i => i !== open); return ""; }
    const pay = plan.amount != null;
    const title = t(pay ? "adv.taskTitle" : "sb.taskTitle", s.name || t("sb.untitled")).slice(0, 140);
    const note = pay ? "" : [plan.repeat ? t("sb.taskBefore") : t("sb.taskBy", rcDate(plan.deadline)), sbPrice(s)].filter(Boolean).join(" · ").slice(0, 240);
    const fields = {title, note, date: plan.date, endDate: plan.repeat ? "" : plan.date, repeat: plan.repeat, until: "", ...(pay ? {kind:"pay", pay:{account:"", vs:"", msg:"", ...(open?.pay || {}), amount:plan.amount, currency:sbCur(s)}} : open?.kind === "pay" ? {kind:"", pay:null} : {})};
    if (open){ Object.assign(open, fields); return open.id; }
    const who = selfId() || state.children[0]?.id || "";
    if (!who) return "";
    const it = {id:uid(), type:"ukol", time:"", place:"", childId:who, done:false, source:SUB_SOURCE, sourceId:s.source_id || "", createdAt:Date.now(),
      skip:[], parentId:"", remind:"", kind:"", pay:null, doneDates:[], review:"", also:[], ...fields};
    state.items.push(it); return it.id;
  }
  async function saveSub(v, s, quick, keepView){
    const isNew = !s.id;
    let patch;
    if (quick) patch = {...quick};
    else {
      const val = id => document.getElementById(id)?.value ?? "";
      const num = x => { const n = String(x).replace(",", ".").trim(); return n === "" || !isFinite(Number(n)) ? null : Number(n); };
      const name = val("sb-name").trim().slice(0, 80);
      if (!name){ toast(t("sb.needName")); document.getElementById("sb-name")?.focus(); return; }
      const url = val("sb-url").trim();
      patch = {name, amount: num(val("sb-amount")), period: val("sb-period"), next_pay: val("sb-next") || null, contract_until: val("sb-until") || null,
        notice_days: num(val("sb-notice")) != null ? Math.max(0, Math.round(num(val("sb-notice")))) : null, category: val("sb-cat") || "other",
        logo: rcDomain(val("sb-logo")), cancel_url: /^https?:\/\/\S+$/.test(url) ? url.slice(0, 300) : "", note: val("sb-note").trim().slice(0, 500),
        auto_renew: !!document.getElementById("sb-renew")?.checked, updated_at: new Date().toISOString()};
      if (v.plan && SUB_ADV.includes(patch.category)){
        const plan = advPlan({advances: v.plan.map(a => ({day:a.day, amount:csvAmount(String(a.amount))}))});
        if (plan.length < v.plan.length){ toast(t("adv.bad")); return; }
        // Sloupec přidá zalohy.sql; prázdný rozpis se neposílá, dokud není
        if (plan.length || "advances" in s) patch.advances = plan;
        const near = plan.find(a => a.day >= todayIso()) || plan[plan.length - 1];
        if (near){ patch.next_pay = near.day; patch.amount = near.amount; }
      }
      if (isNew) patch.remind = isAdv(patch) && (patch.advances || []).length ? true : defaultRemind(patch);
    }
    const next = {...s, ...patch};
    const taskId = syncSubTask(next);
    if (taskId !== (s.task_id || "")) patch.task_id = taskId;
    const res = isNew ? await supabase.from("subs").insert({...patch, task_id: taskId}).select("*").single() : await supabase.from("subs").update(patch).eq("id", s.id);
    if (res.error){ toast(t("err.saveShort")); return; }
    if (isNew){ subs?.list.push(res.data); await save(); toast(t("saved")); if (v.mk){ if (view === v) go(mkHome(v)); return; } go({name:"sub", id:res.data.id, from:v.from || sbHome(res.data)}); return; }
    v.plan = null; Object.assign(s, patch); if (!keepView) v.edit = false;
    await save(); toast(quick ? (!patch.remind ? t("sb.remindOff") : taskId ? t("sb.remindSet") : t("sb.remindNoDate")) : t("saved")); render();
  }
  async function delSub(v, s){
    if (!v.del){ v.del = true; render(); setTimeout(() => { if (v.del){ v.del = false; if (view === v) render(); } }, 4000); return; }
    const res = await supabase.from("subs").delete().eq("id", s.id);
    if (res.error){ toast(t("err.saveShort")); return; }
    // Nesplněná připomínka k němu už nepatří
    const task = s.task_id ? state.items.find(i => i.id === s.task_id && !i.done) : null;
    if (task){ state.items = state.items.filter(i => i !== task); await save(); }
    subs.list = subs.list.filter(x => x.id !== s.id);
    toast(t("sb.deleted"));
    const from = v.from || sbHome(s);
    go(from);
    if (from.name === "check") finishCheckIfEmpty(true);
  }
  // Upozornění „Uložil jsem předplatné“ otevře seznam (/?predplatne=1)
  function openSubsUrl(){
    if (!/[?&]predplatne=1/.test(location.search)) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    subs = null; go({name:"subs", auto:true}); return true;
  }
  // ---------- Kronika (od Zlaté klasiky, uživatel 22. 12.; tabulky chronicles a chronicle_entries, úložiště chronicle, supabase/kronika.sql) ----------
  // Krátké zápisy o tom, co člověk nebo rodina dělala: ke dni text a fotka. Osobní deník vidí jen jeho autor, společnou
  // kroniku vybraní lidé z rodiny; všichni v ní čtou i píšou. Zápisy ve společné upraví a smaže každý dospělý s plným přístupem
  // (uživatel 29. 12.), účet jen se čtením (babička, chůva) jen svoje. Hlídá databáze, supabase/kronika-upravy.sql.
  // Bez AI, tedy bez Lojzíka. Zlatá klasika: osobní a rodinná kronika, 1 fotka u zápisu; Jedu bomby: kronik kolik chce a 5 fotek.
  let chron = null; // {books, list, error, at} | null = načíst
  let krJob = null; // běžící import nebo export {kind, done, total, stop}; pokračuje i po odchodu z obrazovky
  let krRequest = 0, krFilter = "all", krMode = "list", krShown = 30, krRec = null;
  const krUrls = new Map(); // cesta fotky → {url, at}, odkazy platí hodinu
  const chronOn = () => lojzik ? !!lojzik.chronicle : lsGet("aloiz-kr") === (session?.user?.id || "-");
  const krAdd = () => !!(lojzik ? lojzik.chronicleAdd : chronOn());
  const krMore = () => !!lojzik?.chronicleMore;
  const krPhotoMax = () => lojzik?.chroniclePhotos || 1;
  const krMine = x => x.user_id === session?.user?.id;
  const krBook = id => chron?.books.find(b => b.id === id);
  const krCanEdit = e => krMine(e) || (!!krBook(e.chronicle_id)?.shared && !ro());
  // Bez názvu a bez druhu = dřívější Naše rodina z doby před připojením k jiné rodině
  const krBookName = b => b?.name || t(b?.shared ? "kr.family" : "kr.diary") + (b?.shared && !b.kind ? " 2" : "");
  const krBookIcon = b => svg(b?.shared ? ICON.people : ICON.lock);
  function resetChron(){ krRequest++; krLoading = false; if (krJob) krJob.stop = true; krJob = null; chron = null; krFilter = "all"; krUrls.clear(); krRec?.stop(true); }
  // Načte Kroniku, když ještě není a nenačítá se. Stav nepatří do pohledu: ten se po obnovení stránky vrací uložený (keepNow).
  let krLoading = false;
  const krNeed = () => { if (!chron && !krLoading) loadChron(); };
  async function loadChron(){
    const request = ++krRequest;
    krLoading = true;
    const fail = e => { console.error("chronicle load failed", e.message); if (request !== krRequest) return; krLoading = false; if (!chron) chron = {books:[], list:[], error:true, at:Date.now()}; krRefresh(); };
    // Výchozí Naše rodina a Můj deník se založí samy při prvním otevření
    if (krAdd()){ const d = await supabase.rpc("chronicle_defaults"); if (d.error) return fail(d.error); }
    const books = await supabase.from("chronicles").select("id,user_id,name,kind,shared,everyone,viewers").order("created_at");
    if (books.error) return fail(books.error);
    const list = [];
    for (let from = 0; ; from += 1000){
      const r = await supabase.from("chronicle_entries").select("id,user_id,chronicle_id,day,title,body,place,people,item_id,photos,created_at")
        .order("day", {ascending:false}).order("created_at").order("id").range(from, from + 999);
      if (r.error) return fail(r.error);
      list.push(...r.data);
      if (r.data.length < 1000) break;
    }
    if (request !== krRequest) return;
    krLoading = false;
    const rank = b => b.kind === "family" ? 0 : b.kind === "diary" ? 1 : 2;
    chron = {books: books.data.sort((a, b) => rank(a) - rank(b)), list, at: Date.now()};
    if (krFilter !== "all" && !krBook(krFilter)) krFilter = "all";
    krRefresh();
  }
  const krRefresh = () => { if (["chron","chronday","chronedit","chronbook","chronio","calendar"].includes(view.name)) render(); };
  const openChron = () => { loadChron(); krShown = 30; go({name:"chron"}); };
  // Fotky ze soukromého úložiště: odkazy se vyžádají najednou pro všechny právě vykreslené obrázky
  let krQueue = null;
  function krImg(path, alt = ""){
    const img = h("img",{alt, decoding:"async"}), hit = krUrls.get(path);
    if (hit && Date.now() - hit.at < 50 * 60000){ img.src = hit.url; return img; }
    if (!krQueue){ krQueue = new Map(); setTimeout(krFlush, 0); }
    krQueue.set(path, [...(krQueue.get(path) || []), img]);
    return img;
  }
  async function krFlush(){
    const q = krQueue; krQueue = null;
    const paths = [...q.keys()];
    for (let k = 0; k < paths.length; k += 100){
      const r = await supabase.storage.from("chronicle").createSignedUrls(paths.slice(k, k + 100), 3600);
      if (r.error){ console.error("chronicle photos failed", r.error.message); continue; }
      for (const x of r.data) if (x.signedUrl){ krUrls.set(x.path, {url: x.signedUrl, at: Date.now()}); q.get(x.path)?.forEach(img => { img.src = x.signedUrl; }); }
    }
  }
  function krZoom(path){
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const ov = h("div",{class:"dlgwrap krzoom",role:"dialog","aria-modal":"true","aria-label":t("kr.photo"),onclick:close}, krImg(path, t("kr.photo")),
      h("button",{class:"iconbtn","aria-label":t("close")}, svg(ICON.close)));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector("button").focus();
  }
  // Kdo zápis napsal: Já, jinak člen rodiny, který je tím účtem
  function krPerson(uid){
    if (uid === session?.user?.id) return {name: t("me"), color: child(selfId())?.color};
    const m = members.find(x => x.user_id === uid), c = m && child(m.self_child_id);
    return {name: c ? nm(c) : m?.display_name || t("kr.someone"), color: c?.color};
  }
  const krDot = color => h("span",{class:"dot",style:"width:8px;height:8px;background:" + (color || "var(--muted)")});
  const krAuthor = e => { const p = krPerson(e.user_id); return h("span",{class:"krtag"}, krDot(mc(p.color)), p.name); };
  const krBookTag = e => { const b = krBook(e.chronicle_id); return h("span",{class:"krtag"}, krBookIcon(b), krBookName(b)); };
  const krText = e => [e.title, e.body].filter(Boolean).join(". ") || t("kr.photo");
  const krShort = s => { const d = new Date(s + "T12:00:00"); return new Intl.DateTimeFormat(locale(), {day:"numeric", month:"numeric", ...(s.slice(0,4) === todayIso().slice(0,4) ? {} : {year:"numeric"})}).format(d); };
  const krVisible = () => (chron?.list || []).filter(e => krFilter === "all" || e.chronicle_id === krFilter);
  const krOfDay = day => (chron?.list || []).filter(e => e.day === day);
  const krStatus = () => chron?.error ? h("p",{class:"empty"}, t("kr.fail"), " ", h("button",{class:"chiplink",onclick:()=>{ chron = null; render(); }}, t("kr.retry")))
    : h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading"));

  const krEditOpen = (e, from) => go({name:"chronedit", d:{...e, people:[...e.people], photos:[...e.photos], old:e}, from});
  // Podržení prstu na zápisu: stejné rychlé menu jako u ostatních záznamů, navíc Kopírovat (jen text, uživatel 23. 12.).
  // U zápisu, který upravit nesmí, jde jen kopírovat; bez textu se u něj menu neotevře.
  const krHold = (el, e, from) => {
    const text = [e.title, e.body].filter(Boolean).join("\n"), can = krCanEdit(e);
    if (can) swipeDeleteAction(el, () => askModDelete(krText(e).slice(0, 80), () => krDelete(e)));
    if (can || text) moduleHoldMenu(el, krText(e).slice(0, 80), t("rc.edit"), ICON.pen, can ? () => krEditOpen(e, from) : null, can ? () => krDelete(e) : null,
      [text ? {icon:ICON.copy, label:t("parcel.copy"), fn:() => copyText(text, t("pay.copied"))} : null]);
    return el;
  };
  // prev = zápis nad ním: ve stejném dni se datum neopakuje, zápisy jen oddělí kratší linka (uživatel 29. 12.)
  function krRow(e, prev, photo = true){
    const same = prev?.day === e.day;
    const d = new Date(e.day + "T12:00:00"), ph = photo && e.photos[0];
    return krHold(h("button",{class:"krrow" + (same ? " same" : ""),onclick:()=>go({name:"chronday", day:e.day, from:{...view}})},
      h("span",{class:"krday"}, same ? null : [h("b",{}, d.getDate()), h("small",{}, weekdayShort(d))]),
      h("span",{class:"krbody"},
        ph ? h("span",{class:"krphoto"}, krImg(ph.thumb || ph.path), e.photos.length > 1 ? h("i",{}, "+" + (e.photos.length - 1)) : null) : null,
        e.title ? h("b",{class:"krttl"}, e.title) : null,
        e.body ? h("span",{class:"krtext"}, e.body) : null,
        h("span",{class:"krmeta"}, krBookTag(e), krAuthor(e)))), e, {...view});
  }
  // Nabídka pod nadpisem Kronika: která kronika se ukazuje, založit, upravit, import a export
  function krMenu(){
    if (!chron || chron.error) return titleMenu(t("kr.title"), [], []);
    const cur = krBook(krFilter), to = v => () => go({...v, from:{name:"chron"}});
    const pick = (id, icon, label) => ({icon, label, on:krFilter === id, fn:()=>{ krFilter = id; krShown = 30; render(); }});
    return titleMenu(t("kr.title"),
      [pick("all", svg(ICON.book), t("kr.all")), ...chron.books.map(b => pick(b.id, krBookIcon(b), krBookName(b)))],
      [krMore() ? {icon:svg(ICON.plus), label:t("kr.newBook"), fn:to({name:"chronbook"})} : null,
        cur && krCanManage(cur) ? {icon:svg(ICON.pen), label:t("kr.editBook"), fn:to({name:"chronbook", id:cur.id})} : null,
        krAdd() && krWritable().length > 1 ? {icon:svg(ICON.tick), label:t("kr.primary"), fn:()=>{ render(); krPrimaryDlg(); }} : null,
        {icon:svg(ICON.swap), label:t("kr.io"), fn:to({name:"chronio"})}],
      cur ? {icon:krBookIcon(cur), label:krBookName(cur)} : null);
  }
  // Výchozí kronika: kam jde vzpomínka ze zprávy, když v ní není řečeno kam (user_metadata.aloiz_book, na serveru chronicleFor).
  // Bez volby osobní deník, ten nikdo jiný neuvidí.
  function krPrimary(){
    const list = krWritable(), id = session?.user?.user_metadata?.aloiz_book;
    return list.find(b => b.id === id) || list.find(b => !b.shared) || list[0];
  }
  function krPrimaryDlg(){
    let cur = krPrimary(), busy = false;
    const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const list = h("div",{class:"krprim",role:"radiogroup","aria-labelledby":"kp-h"}), see = h("p",{class:"note"});
    const pick = async b => {
      if (busy || b === cur) return;
      const old = cur; cur = b; busy = true; fill();
      const r = await supabase.auth.updateUser({data:{aloiz_book:b.id}}).catch(e => ({error:e}));
      busy = false;
      if (r.error){ console.error("chronicle primary failed", r.error.message); cur = old; fill(); toast(t("err.saveShort")); return; }
      if (r.data?.user) session = {...session, user:r.data.user};
      toast(t("saved"));
    };
    const fill = () => {
      list.replaceChildren(...krWritable().map(b => h("label",{class:"krmember"}, krBookIcon(b), h("span",{}, krBookName(b)),
        h("input",{type:"radio",name:"kr-primary",checked:b === cur,onchange:()=>pick(b)}))));
      see.textContent = krSeeText(cur);
    };
    fill();
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg",role:"dialog","aria-modal":"true","aria-labelledby":"kp-h"},
        h("div",{class:"dlgq",id:"kp-h"}, t("kr.primary")), h("p",{class:"note"}, t("kr.primaryNote")), list, see,
        h("div",{class:"dlgbtns"}, h("button",{class:"btn primary",onclick:close}, t("close")))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
    ov.querySelector("input:checked")?.focus();
  }
  function viewChron(v){
    krNeed();
    const modes = [["list", ICON.list, "kr.list"], ["cal", ICON.cal, "cal.title"]];
    const root = h("div",{class:"kr"}, barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span")),
      h("section",{class:"datehead taskshead"}, krMenu(),
        h("div",{class:"dateright"}, h("div",{class:"seg krmodes",role:"group","aria-label":t("kr.title")},
          modes.map(([m, ic, key]) => h("button",{type:"button","aria-pressed":String(krMode === m),"aria-label":t(key),title:t(key),onclick:()=>{ krMode = m; render(); }}, svg(ic)))), mainMenu())));
    if (!chron || chron.error){ root.append(krStatus()); return root; }
    const list = krVisible();
    if (krMode === "cal") root.append(...krCalendar(v, list)); else root.append(...krList(list));
    return root;
  }
  function krList(list){
    const td = todayIso(), out = [];
    // Dnes před rokem (dvěma, třemi…): připomene nejbližší rok, ve kterém ten den něco je
    const old = list.find(e => e.day < td && e.day.slice(5) === td.slice(5));
    if (old){
      const ph = old.photos[0];
      out.push(h("button",{class:"kryear",onclick:()=>go({name:"chronday", day:old.day, from:{name:"chron"}})}, ph ? krImg(ph.thumb || ph.path) : null,
        h("span",{}, h("span",{class:"subhead"}, t("kr.yearsAgo", Number(td.slice(0,4)) - Number(old.day.slice(0,4)))), h("span",{class:"krtext"}, krText(old)))));
    }
    if (!list.length) return [h("p",{class:"empty"}, t(krAdd() ? "kr.empty" : "kr.emptyRo"))];
    let month = "", sec = null, prev = null;
    for (const e of list.slice(0, krShown)){
      if (e.day.slice(0,7) !== month){
        month = e.day.slice(0,7); sec = h("section",{class:"krsec"});
        out.push(h("h2",{class:"subhead krmonth"}, monthYear(new Date(month + "-01T12:00:00"))), sec);
      }
      sec.append(krRow(e, prev));
      prev = e;
    }
    if (list.length > krShown){
      const more = h("button",{class:"chiplink",onclick:()=>{ krShown += 30; render(); }}, t("kr.more"), svg(ICON.next));
      out.push(h("div",{class:"moredays"}, more));
    }
    return out;
  }
  function krCalendar(v, list){
    const td = todayIso(), month = v.month || td.slice(0,7), first = month + "-01", fd = new Date(first + "T12:00:00");
    const start = addDays(first, -((fd.getDay() + 6) % 7)), days = new Map();
    for (const e of list) days.set(e.day, [...(days.get(e.day) || []), e]);
    const shift = n => { const d = new Date(first + "T12:00:00"); d.setMonth(d.getMonth() + n); v.month = iso(d).slice(0,7); calSlide = n > 0 ? "n" : "p"; render(); };
    const grid = h("div",{class:"month krgrid" + (calSlide ? " slide" + calSlide : "")});
    calSlide = "";
    for (let k = 0; k < 7; k++) grid.append(h("div",{class:"wd"}, weekdayShort(new Date(addDays(start, k) + "T12:00:00"))));
    for (let k = 0; k < 42; k++){
      const ds = addDays(start, k), here = days.get(ds) || [], ph = here.map(e => e.photos[0]).find(Boolean);
      grid.append(h("button",{class:(ds.slice(0,7) !== month ? "out " : "") + (ds === td ? "today " : "") + (ph ? "photo" : here.length ? "text" : ""), disabled: ds > td && !here.length,
        "aria-label":prettyDate(ds) + (here.length ? ", " + t("kr.count", here.length) : ""), onclick:()=>go({name:"chronday", day:ds, from:{name:"chron", month}})},
        h("span",{}, Number(ds.slice(8))), ph ? krImg(ph.thumb || ph.path) : null));
    }
    onSwipe(grid, shift);
    const mine = list.filter(e => e.day.startsWith(month));
    return [h("div",{class:"monthnav"},
        h("button",{class:"iconbtn bare","aria-label":t("cal.prev"),onclick:()=>shift(-1)}, svg(ICON.back)),
        h("h2",{class:"krcalh"}, monthYear(fd)),
        h("button",{class:"iconbtn bare","aria-label":t("cal.next"),onclick:()=>shift(1)}, svg(ICON.next))),
      grid,
      h("h2",{class:"subhead krmonth"}, t("kr.monthCount", mine.length)),
      h("section",{class:"krsec"}, mine.map((e, i) => krRow(e, mine[i - 1], false)))];
  }
  function viewChronDay(v){
    krNeed();
    const d = new Date(v.day + "T12:00:00"), list = krOfDay(v.day);
    const root = h("div",{class:"kr"}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:()=>go(v.from || {name:"chron"})}, svg(ICON.back)), h("span")),
      h("div",{class:"krwd"}, weekdayLong(d)), h("h1",{class:"krbig"}, krShort(v.day)));
    if (!chron || chron.error){ root.append(krStatus()); return root; }
    if (!list.length) root.append(h("p",{class:"empty"}, t("kr.dayEmpty")));
    for (const e of list){
      const people = byMeFirst(e.people).map(child).filter(Boolean);
      root.append(krHold(h("article",{class:"krentry"},
        e.photos.length ? h("div",{class:"krphotos" + (e.photos.length > 1 ? " many" : "")}, e.photos.map(p => h("button",{"aria-label":t("kr.photo"),onclick:()=>krZoom(p.path)}, krImg(p.path)))) : null,
        e.title ? h("h2",{class:"krttl"}, e.title) : null,
        e.body ? h("p",{class:"krfull"}, e.body) : null,
        h("div",{class:"krmeta"}, krBookTag(e), krAuthor(e), e.place ? h("span",{class:"krtag"}, svg(ICON.pin), e.place) : null),
        people.length ? h("div",{class:"krpeople"}, people.map(c => h("span",{class:"chip"}, krDot(mc(c.color)), nm(c)))) : null,
        krCanEdit(e) ? h("div",{class:"kracts"},
          h("button",{class:"btn ghost small",onclick:()=>krEditOpen(e, {...v})}, svg(ICON.pen), t("rc.edit")),
          h("button",{class:"btn ghost small",onclick:()=>askModDelete(krText(e).slice(0, 80), () => krDelete(e))}, svg(ICON.trash), t("rc.del"))) : null), e, {...v}));
    }
    const items = expand(v.day, v.day).filter(i => i.date === v.day).sort(byTime);
    if (items.length){
      const sec = h("section",{class:"sec"}, h("h2",{class:"subhead"}, t("kr.inCal")));
      renderList(sec, items, {showChild: state.children.length > 1});
      root.append(sec);
    }
    return root;
  }
  async function krDelete(e){
    const own = session.user.id + "/", files = e.photos.flatMap(p => [p.path, p.thumb]).filter(Boolean), store = supabase.storage.from("chronicle");
    // Fotky z jiného účtu (druhý rodič, zrušený účet) jde smazat, jen dokud zápis existuje, proto dřív než zápis
    const taken = files.filter(p => !p.startsWith(own));
    if (taken.length){ const r = await store.remove(taken); if (r.error){ toast(t("err.saveShort")); return; } }
    const r = await supabase.from("chronicle_entries").delete().eq("id", e.id).select("id");
    if (r.error || !r.data.length){ toast(t("err.saveShort")); return; }
    const rest = files.filter(p => p.startsWith(own));
    if (rest.length) store.remove(rest).then(x => { if (x.error) console.error("chronicle photo delete failed", x.error.message); });
    if (chron) chron.list = chron.list.filter(x => x.id !== e.id);
    toast(t("deleted")); render();
  }

  // ---------- Kronika: zápis ----------
  // Bez kroniky navíc (Jedu bomby) jde psát do výchozích a do těch, které založil někdo jiný
  const krWritable = keep => chron.books.filter(b => krMore() || b.kind || !krMine(b) || b.id === keep);
  function krDefaultBook(isPrivate){
    const list = krWritable();
    return ((isPrivate && list.find(b => b.kind === "diary")) || list.find(b => b.id === krFilter) || list.find(b => b.id === lsGet("aloiz-kr-last")) || list[0])?.id || "";
  }
  const krDraft = x => ({day: todayIso(), title:"", body:"", place:"", people: selfId() && child(selfId()) ? [selfId()] : [], item_id:"", photos:[], ...x});
  function krNew(day){ go({name:"chronedit", d: krDraft(day && day <= todayIso() ? {day, dayBy:"hand"} : {}), from:{...view}}); }
  // Z rychlého menu: jen dnešní a minulé záznamy; u opakovaných jde o ten jeden den
  const krFromItemOk = it => chronOn() && krAdd() && !isSick(it) && !!it.date && it.date <= todayIso();
  async function krFromItem(it){
    if (!chron || chron.error){ chron = null; await loadChron(); if (!chron || chron.error){ toast(t("kr.fail")); return; } }
    const src = base(it), from = {...view};
    const was = chron.list.find(e => e.item_id === src.id && (!src.repeat || e.day === it.date));
    if (was){ go({name:"chronday", day: was.day, from}); return; }
    const all = state.children.map(c => c.id);
    const people = src.forParents || src.forKids ? all.filter(id => (src.forParents && isAdult(child(id))) || (src.forKids && !isAdult(child(id)))) : whoIds(src).filter(child);
    go({name:"chronedit", d: krDraft({day: it.date, title: src.title.slice(0, 200), place: (src.place || "").slice(0, 200), people, item_id: src.id, isPrivate: !!src.isPrivate, filled: true, dayBy:"hand"}), from});
  }
  function viewChronEdit(v){
    const d = v.d, isNew = !d.old, touch = () => { d.dirty = true; };
    const root = h("div",{class:"kr"}, v.mk ? null : h("div",{class:"krtop"}, h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:()=>go(v.from || {name:"chron"})}, svg(ICON.close)),
      h("h1",{class:"krcalh"}, t(isNew ? "kr.new" : "kr.edit"))));
    krNeed();
    if (!chron || chron.error){ root.append(krStatus()); return root; }
    if (!krBook(d.chronicle_id)) d.chronicle_id = krDefaultBook(d.isPrivate);
    const input = (id, key, max) => h("input",{type:"text",id,value:d[key],maxlength:max,autocomplete:"off",oninput:e=>{ d[key] = e.target.value; touch(); }});
    if (d.filled) root.append(h("p",{class:"krfilled"}, svg(ICON.cal), t("kr.filled")));
    // Den: řádek otevře výběr dne
    root.append(h("label",{class:"krdate"}, svg(ICON.cal), h("span",{}, (d.day === todayIso() ? t("today") + ", " : "") + dayText(d.day)), h("b",{}, t("kr.otherDay")),
      h("input",{type:"date",id:"kr-day",value:d.day,max:todayIso(),"aria-label":t("kr.otherDay"),required:true,
        onchange:e=>{ if (e.target.value && e.target.value <= todayIso()){ d.day = e.target.value; d.dayBy = "hand"; d.photoDay = ""; touch(); } render(); }})));
    if (d.dayBy === "photo") root.append(h("p",{class:"krfilled"}, svg(ICON.image), t("kr.byPhoto")));
    else if (d.photoDay && d.photoDay !== d.day && d.photos.length) root.append(h("button",{type:"button",class:"krfilled krtake",onclick:()=>{ d.day0 = d.day; d.day = d.photoDay; d.dayBy = "photo"; d.photoDay = ""; touch(); render(); }},
      svg(ICON.image), h("span",{}, t("kr.photoFrom", dayText(d.photoDay))), h("b",{}, t("kr.photoUse"))));
    // Název a místo jen u zápisu z kalendáře (nebo když už je má), ať je obyčejný zápis co nejkratší
    if (d.item_id || d.title || d.place || d.full){ d.full = true; root.append(h("div",{class:"fields"}, field(t("kr.name"), input("kr-title", "title", 200), true), field(t("f.place"), input("kr-place", "place", 200), true))); }
    const max = krPhotoMax(), left = Math.max(0, max - d.photos.length);
    const pick = props => h("input",{type:"file",accept:"image/*",hidden:true,...props,onchange:e=>{ krAddPhotos(v, [...e.target.files], !props.capture); }});
    const file = pick({id:"kr-file",multiple:left > 1}), shot = pick({id:"kr-shot",capture:"environment"});
    const addBtn = (input, icon, label) => h("button",{type:"button",class:"kraddphoto",disabled:!!v.busy,onclick:()=>input.click()}, svg(icon), label);
    root.append(h("div",{class:"krpick" + (d.photos.length ? "" : " none")},
      d.photos.map((p, k) => h("div",{}, p.url ? h("img",{src:p.url,alt:t("kr.photo")}) : krImg(p.thumb || p.path, t("kr.photo")),
        h("button",{class:"iconbtn",type:"button","aria-label":t("kr.photoDel"),onclick:()=>{ d.photos.splice(k, 1); touch();
          if (!d.photos.length){ d.photoDay = ""; if (d.dayBy === "photo"){ d.day = d.day0; d.dayBy = d.old || d.day0 !== todayIso() ? "hand" : ""; } }
          render(); }}, svg(ICON.close)))),
      left ? h("div",{class:"kradd",role:"group","aria-label":t(max > 1 ? "kr.addPhotos" : "kr.addPhoto")}, v.busy === "photo" ? h("div",{class:"kraddphoto wait"}, h("span",{class:"spin"}))
        : [addBtn(shot, ICON.cam, t("add.photo")), addBtn(file, ICON.image, t("kr.gallery"))]) : null, shot, file));
    const mic = (voiceAi && canRecord() && !anon()) || SR;
    root.append(h("label",{class:"krlab",for:"kr-body"}, t("kr.what")), h("div",{class:"krwrite"},
      h("textarea",{id:"kr-body",rows:4,maxlength:20000,placeholder:t("kr.ph"),oninput:e=>{ d.body = e.target.value; touch(); }}, d.body),
      mic ? h("button",{type:"button",class:"krmic" + (krRec ? " on" : ""),"aria-label":t("kr.dictate"),"aria-pressed":String(!!krRec),disabled:v.busy === "voice",onclick:()=>krDictate(v)}, v.busy === "voice" ? h("span",{class:"spin"}) : svg(krRec ? ICON.stop : ICON.mic)) : null));
    const books = krWritable(d.old?.chronicle_id), book = krBook(d.chronicle_id);
    // Zápis někoho jiného zůstává ve své kronice, přesunout ho může jen autor
    if (isNew || krMine(d.old)) root.append(h("div",{class:"krlab"}, t("kr.where")), h("div",{class: books.length > 2 ? "krpeople" : "seg krseg",role:"group","aria-label":t("kr.where")},
      books.map(b => h("button",{type:"button",class: books.length > 2 ? "chip" : null,"aria-pressed":String(b.id === d.chronicle_id),onclick:()=>{ d.chronicle_id = b.id; touch(); render(); }}, krBookIcon(b), krBookName(b)))),
      h("p",{class:"note krsee"}, krSeeText(book)));
    root.append(h("div",{class:"krlab"}, t("kr.who")), h("div",{class:"krpeople"}, meFirst().map(c => h("button",{type:"button",class:"chip","aria-pressed":String(d.people.includes(c.id)),
      onclick:()=>{ d.people = d.people.includes(c.id) ? d.people.filter(x => x !== c.id) : [...d.people, c.id]; touch(); render(); }}, krDot(mc(c.color)), nm(c)))));
    return root;
  }
  // Kdo zápis uvidí, vždy vypsaný jmény
  const krViewers = b => partners().filter(m => m.user_id === b.user_id || b.viewers.includes(m.user_id) || (b.everyone && m.role !== "read"));
  function krSeeText(b){
    if (!b) return "";
    if (!b.shared) return t("kr.seeMe");
    const names = krViewers(b).map(m => krPerson(m.user_id).name);
    return names.length ? t("kr.seeShared", new Intl.ListFormat(locale(), {type:"conjunction"}).format([t("kr.you"), ...names])) : t("kr.seeNobody");
  }
  // Fotka do 1600 px (asi 300 kB) a malý náhled do seznamu a kalendáře
  async function krShrink(file){
    const bmp = await openImage(file);
    const make = async (size, q) => {
      const k = Math.min(1, size / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", q));
      if (!blob) throw new Error("image");
      return blob;
    };
    try{ return {full: await make(1600, 0.8), small: await make(720, 0.72)}; }finally{ bmp.close?.(); }
  }
  // Den zápisu podle data první fotky z galerie (uživatel 24. 12.). Den, který člověk sám zvolil (jiný den, zápis z kalendáře,
  // už uložený zápis), se nemění potichu, jen se nabídne.
  function krDayFrom(d, day, first){
    if (day > todayIso()) day = "";
    if (d.dayBy === "hand" || d.old){ if (day && (first || !d.photoDay)) d.photoDay = day; return; }
    if (!day || d.dayBy) return;
    d.day0 = d.day;
    if (day !== d.day){ d.day = day; d.dayBy = "photo"; }
  }
  // Nová fotka i jako text, aby přežila obnovení stránky (keepNow)
  const krPhotoText = p => Promise.all([p.full, p.small].map(b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }))).catch(() => null);
  const krPhotosBack = list => (list || []).flatMap(p => {
    if (p.path) return [p];
    if (!p.keep) return [];
    const [full, small] = p.keep.map(x => new Blob([Uint8Array.from(atob(x.slice(x.indexOf(",") + 1)), c => c.charCodeAt(0))], {type:"image/jpeg"}));
    return [{full, small, keep:p.keep, url:URL.createObjectURL(full)}];
  });
  async function krAddPhotos(v, files, gallery){
    const d = v.d, left = krPhotoMax() - d.photos.length;
    if (!files.length || left <= 0) return;
    if (files.length > left) toast(t("kr.photoMax", krPhotoMax()));
    v.busy = "photo"; render();
    for (const f of files.slice(0, left)){
      try{ const p = await krShrink(f); krDayFrom(d, gallery ? await photoDay(f) : "", !d.photos.length); d.photos.push({...p, keep: await krPhotoText(p), url: URL.createObjectURL(p.full)}); d.dirty = true; }
      catch(e){ console.error("photo failed", e); toast(t("kr.photoFail")); }
    }
    v.busy = ""; if (view === v) render();
  }
  // Nadiktovat: přepis na serveru jako u Přidat, jen se nic nečte přes AI; text se připíše na konec
  async function krDictate(v){
    if (krRec){ krRec.stop(); return; }
    beepPrep();
    const put = said => { if (!said) return; v.d.body = [v.d.body.trim(), said].filter(Boolean).join(" "); v.d.dirty = true; };
    const done = () => { krRec = null; beep(false); };
    if (!(voiceAi && canRecord() && !anon())){
      const r = new SR(); let said = ""; r.lang = speechLang(); r.continuous = true;
      r.onresult = ev => { for (let k = ev.resultIndex; k < ev.results.length; k++) if (ev.results[k].isFinal) said += ev.results[k][0].transcript + " "; };
      r.onerror = ev => { if (["not-allowed","service-not-allowed"].includes(ev.error)) toast(t("mic.allow")); };
      r.onend = () => { done(); put(said.trim()); if (view === v) render(); };
      try{ r.start(); }catch{ toast(t("mic.fail")); return; }
      krRec = {stop: () => r.stop()}; beep(true); render(); return;
    }
    let stream, m;
    try{ stream = await navigator.mediaDevices.getUserMedia({audio:true}); }
    catch(e){ toast(t(e?.name === "NotAllowedError" ? "mic.allow" : "mic.fail")); return; }
    if (view !== v){ stream.getTracks().forEach(x => x.stop()); return; }
    const type = ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"].find(x => MediaRecorder.isTypeSupported?.(x)) || "", chunks = [], at = Date.now();
    try{ m = new MediaRecorder(stream, type ? {mimeType:type, audioBitsPerSecond:32000} : undefined); }
    catch{ stream.getTracks().forEach(x => x.stop()); toast(t("mic.fail")); return; }
    let drop = false;
    m.ondataavailable = ev => { if (ev.data?.size) chunks.push(ev.data); };
    m.onstop = async () => {
      clearTimeout(timer); stream.getTracks().forEach(x => x.stop()); done();
      const blob = new Blob(chunks, {type: m.mimeType || type || "audio/webm"});
      if (drop || Date.now() - at < 700 || blob.size < 1200){ if (view === v) render(); return; }
      v.busy = "voice"; if (view === v) render();
      try{
        const res = await apiFetch("/api/transcribe?lang=" + getLang(), {method:"POST", headers:{"Content-Type": blob.type.split(";")[0] || "audio/webm"}, body: blob});
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error("voice"), {code: out.error});
        const said = String(out.text || "").trim();
        if (said) put(said); else toast(t("voice.empty"));
      }catch(e){ toast(e?.code === "not_configured" ? t("voice.off") : t("aiErr." + (["rate_limited","too_big","not_allowed","login"].includes(e?.code) ? e.code : "failed"))); }
      v.busy = ""; if (view === v) render();
    };
    const timer = setTimeout(() => krRec?.stop(), MAX_REC_MS);
    krRec = {stop: x => { drop = !!x; if (m.state !== "inactive") m.stop(); }};
    m.start(); beep(true); render();
  }
  async function saveChronEntry(){
    const v = view, d = v.d;
    if (v.busy || !d.chronicle_id) return;
    if (!d.body.trim() && !d.title.trim() && !d.photos.length){ toast(t("kr.needText")); document.getElementById("kr-body")?.focus(); return; }
    krRec?.stop(true);
    v.busy = "save"; render();
    const me = session.user.id, id = d.old?.id || crypto.randomUUID(), store = supabase.storage.from("chronicle"), sent = [];
    const fail = async e => {
      console.error("chronicle save failed", e?.message);
      if (sent.length) await store.remove(sent).catch(() => {});
      v.busy = ""; toast(t("kr.saveFail")); if (view === v) render();
    };
    const photos = [];
    for (const p of d.photos){
      if (!p.full){ photos.push(p); continue; }
      const name = me + "/" + id + "/" + crypto.randomUUID(), paths = {path: name + ".jpg", thumb: name + "-s.jpg"};
      for (const [path, blob] of [[paths.path, p.full], [paths.thumb, p.small]]){
        const r = await store.upload(path, blob, {contentType:"image/jpeg", cacheControl:"31536000"}).catch(error => ({error}));
        if (r.error) return fail(r.error);
        sent.push(path);
      }
      photos.push(paths);
    }
    const row = {chronicle_id: d.chronicle_id, day: d.day, title: d.title.trim(), body: d.body.trim(), place: d.place.trim(), people: d.people.filter(child), photos};
    const cols = "id,user_id,chronicle_id,day,title,body,place,people,item_id,photos,created_at";
    const r = await (d.old ? supabase.from("chronicle_entries").update({...row, updated_at: new Date().toISOString()}).eq("id", id) : supabase.from("chronicle_entries").insert({...row, id, item_id: d.item_id})).select(cols).single();
    if (r.error) return fail(r.error);
    // Fotky odebrané při úpravě zmizí i z úložiště
    const gone = (d.old?.photos || []).filter(p => !photos.some(x => x.path === p.path)).flatMap(p => [p.path, p.thumb]).filter(Boolean);
    if (gone.length) store.remove(gone).then(x => { if (x.error) console.error("chronicle photo delete failed", x.error.message); });
    d.photos.forEach(p => { if (p.url) URL.revokeObjectURL(p.url); });
    if (!d.old || krMine(d.old)) lsSet("aloiz-kr-last", d.chronicle_id);
    if (chron) chron.list = [...chron.list.filter(e => e.id !== id), r.data].sort((a, b) => b.day.localeCompare(a.day) || a.created_at.localeCompare(b.created_at));
    v.busy = ""; d.dirty = false;
    toast(t("saved"));
    if (view === v){ const f = v.mk ? mkHome(v) : v.from || {name:"chron"}; go(f.name === "chronday" ? {...f, day: d.day} : f); }
  }

  // ---------- Kronika: založení a nastavení ----------
  const krCanManage = b => b.kind !== "diary" && (krMine(b) || (b.kind === "family" && !ro()));
  function viewChronBook(v){
    const b = v.id ? krBook(v.id) : null;
    if (!v.d) v.d = b ? {name: krBookName(b), shared: b.shared, everyone: b.everyone, viewers: new Set(krViewers(b).map(m => m.user_id))}
      : {name:"", shared: !ro(), everyone: true, viewers: new Set(partners().filter(m => m.role !== "read").map(m => m.user_id))};
    const d = v.d, others = partners(), full = others.filter(m => m.role !== "read");
    const all = d.everyone && others.every(m => d.viewers.has(m.user_id));
    const set = ids => { d.viewers = new Set(ids); d.everyone = full.every(m => d.viewers.has(m.user_id)); render(); };
    const row = (label, note, color, on, toggle) => h("label",{class:"krmember" + (color ? "" : " all")}, color ? krDot(color) : null,
      h("span",{}, label, note ? h("small",{}, note) : null), toggle ? h("input",{type:"checkbox",checked:on,onchange:toggle}) : null);
    const root = h("div",{class:"kr"}, h("div",{class:"krtop"}, h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:()=>go(v.from || {name:"chron"})}, svg(ICON.close)), h("h1",{class:"krcalh"}, t(b ? "kr.editBook" : "kr.newBook"))),
      h("div",{class:"fields"}, field(t("kr.name"), h("input",{type:"text",id:"kr-name",value:d.name,maxlength:80,placeholder:t("kr.namePh"),autocomplete:"off",oninput:e=>{ d.name = e.target.value; }}), true)));
    if (!b && !ro()) root.append(h("div",{class:"krlab"}, t("kr.forWho")), h("div",{class:"seg krseg",role:"group","aria-label":t("kr.forWho")},
      [[false, ICON.lock, "kr.onlyMe"], [true, ICON.people, "kr.shared"]].map(([s, ic, key]) => h("button",{type:"button","aria-pressed":String(d.shared === s),onclick:()=>{ d.shared = s; render(); }}, svg(ic), t(key)))));
    if (!d.shared) root.append(h("div",{class:"card krlock"}, svg(ICON.lock), h("div",{}, h("b",{}, t("kr.personal")), h("p",{}, t("kr.personalNote")))));
    else {
      const linked = new Set(others.map(m => m.self_child_id)), alone = meFirst().filter(c => !isSelf(c) && !linked.has(c.id));
      root.append(h("div",{class:"card krmembers"},
        others.length ? row(t("family"), "", "", all, () => set(all ? [] : others.map(m => m.user_id))) : null,
        others.map(m => { const p = krPerson(m.user_id), on = d.viewers.has(m.user_id);
          return row(p.name, t(m.role === "read" ? "kr.hasRead" : "kr.hasApp"), mc(p.color) || "var(--muted)", on, () => set(on ? [...d.viewers].filter(x => x !== m.user_id) : [...d.viewers, m.user_id])); }),
        alone.map(c => row(nm(c), t("kr.noApp"), mc(c.color), false, null))),
        h("p",{class:"note",style:"margin-top:12px"}, t(others.length ? "kr.rules" : "kr.invite")));
    }
    if (b && krMine(b) && !b.kind) root.append(h("button",{class:"btn ghost small",style:"margin-top:20px",onclick:()=>{
      if (chron.list.some(e => e.chronicle_id === b.id && !krMine(e))){ toast(t("kr.delOthers")); return; }
      askModDelete(krBookName(b), () => krDeleteBook(b)); }}, svg(ICON.trash), t("kr.delBook")));
    return root;
  }
  async function saveChronBook(){
    const v = view, d = v.d, b = v.id ? krBook(v.id) : null, name = (document.getElementById("kr-name")?.value || "").trim();
    if (v.busy) return;
    if (!name){ toast(t("kr.needName")); document.getElementById("kr-name")?.focus(); return; }
    v.busy = "save"; render();
    const access = d.shared ? {everyone: d.everyone, viewers: [...d.viewers]} : {everyone:false, viewers:[]};
    // Nezměněný výchozí název zůstane prázdný, ať se dál ukazuje v jazyce každého člena
    const saveName = b?.kind && !b.name && name === krBookName(b) ? "" : name;
    const q = b ? supabase.from("chronicles").update({name: saveName, ...access}).eq("id", b.id) : supabase.from("chronicles").insert({name, shared: d.shared, ...access});
    const r = await q.select("id,user_id,name,kind,shared,everyone,viewers").single();
    v.busy = "";
    if (r.error){ console.error("chronicle book save failed", r.error.message); toast(t("err.saveShort")); if (view === v) render(); return; }
    if (b) Object.assign(b, r.data); else if (chron) chron.books.push(r.data);
    krFilter = r.data.id; toast(t("saved")); go({name:"chron"});
  }
  async function krDeleteBook(b){
    const files = chron.list.filter(e => e.chronicle_id === b.id).flatMap(e => e.photos.flatMap(p => [p.path, p.thumb])).filter(Boolean);
    const r = await supabase.from("chronicles").delete().eq("id", b.id).select("id");
    if (r.error || !r.data.length){ toast(t("err.saveShort")); return; }
    for (let k = 0; k < files.length; k += 100){ const x = await supabase.storage.from("chronicle").remove(files.slice(k, k + 100)); if (x.error) console.error("chronicle photo delete failed", x.error.message); }
    chron.books = chron.books.filter(x => x !== b); chron.list = chron.list.filter(e => e.chronicle_id !== b.id); krFilter = "all";
    toast(t("deleted")); go({name:"chron"});
  }
  // ---------- Kronika: import a export (uživatel 22. 12.; soubor ZIP ve formátu Day One, lib/chron-io.js) ----------
  // Import i export běží celý v zařízení. Soubor zůstává v pohledu (v.src), běžící práce v krJob.
  function viewChronIo(v){
    const root = h("div",{class:"kr"}, h("div",{class:"krtop"}, h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:()=>go(v.from || {name:"chron"})}, svg(ICON.close)), h("h1",{class:"krcalh"}, t("kr.io"))));
    krNeed();
    if (!chron || chron.error){ root.append(krStatus()); return root; }
    if (krJob){
      root.append(h("div",{class:"card krjob",role:"status"}, h("b",{id:"kr-job"}, krJobText()), h("progress",{id:"kr-bar",max:Math.max(1, krJob.total),value:krJob.done}),
        h("p",{class:"note"}, t(krJob.kind === "import" ? "kr.impKeep" : "kr.expKeep")),
        h("button",{class:"btn ghost small",disabled:krJob.stop,onclick:()=>{ krJob.stop = true; render(); }}, t("kr.impStop"))));
      return root;
    }
    if (v.result) root.append(h("div",{class:"card krjob",role:"status"}, v.result.map((x, k) => h(k ? "p" : "b",{class:k ? "note" : null}, x))));
    if (krAdd() && krWritable().length) root.append(...krImportPart(v));
    if (!v.src && chron.books.length) root.append(...krExportPart(v));
    return root;
  }
  const krJobText = () => t(krJob.kind === "import" ? "kr.impRun" : "kr.expRun", krJob.done, krJob.total);
  // Průběh jen přepíše číslo a proužek, ať se obrazovka nepřekresluje u každé fotky
  function krTick(){
    if (view.name !== "chronio" || !krJob) return;
    const a = document.getElementById("kr-job"), b = document.getElementById("kr-bar");
    if (a) a.textContent = krJobText();
    if (b) b.value = krJob.done;
  }
  const krIoTitle = key => h("h2",{class:"subhead krmonth"}, t(key));
  // Popis a pod ním tlačítko přes celou šířku, stejně u importu i u obou exportů
  const krIoStep = (key, btn) => h("div",{class:"kriostep"}, h("p",{class:"krio"}, t(key)), btn);
  function krImportPart(v){
    const file = h("input",{type:"file",id:"kr-import",accept:".zip,.json,application/zip,application/x-zip-compressed,application/json",hidden:true,onchange:e=>{ if (e.target.files[0]) krReadFile(v, e.target.files[0]); }});
    const out = [krIoTitle("kr.imp"), h("div",{class:"card kriocard"}, krIoStep("kr.impNote",
      h("button",{class:"btn small " + (v.src ? "ghost" : "primary"),disabled:!!v.busy,onclick:()=>file.click()}, v.busy ? h("span",{class:"spin"}) : svg(ICON.file || ICON.swap), t(v.busy ? "kr.impRead" : v.src ? "kr.impOther" : "kr.impPick"))), file)];
    if (!v.src) return out;
    const books = krWritable(), book = krBook(v.book), max = krPhotoMax(), plan = krImportPlan(v);
    if (v.src.books.length > 1) out.push(h("div",{class:"krlab"}, t("kr.impWhich")), h("div",{class:"krpeople"}, v.src.books.map(b => h("button",{type:"button",class:"chip","aria-pressed":String(v.on.has(b)),
      onclick:()=>{ if (v.on.has(b)) v.on.delete(b); else v.on.add(b); render(); }}, b.name + " · " + b.entries.length))));
    out.push(h("div",{class:"krlab"}, t("kr.where")), h("div",{class: books.length > 2 ? "krpeople" : "seg krseg",role:"group","aria-label":t("kr.where")},
      books.map(b => h("button",{type:"button",class: books.length > 2 ? "chip" : null,"aria-pressed":String(b.id === v.book),onclick:()=>{ v.book = b.id; render(); }}, krBookIcon(b), krBookName(b)))),
      h("p",{class:"note krsee"}, krSeeText(book)));
    out.push(h("div",{class:"card krjob"}, h("b",{}, t("kr.impFound", plan.all.length, plan.photos)),
      plan.all.length ? h("p",{class:"note"}, dayText(plan.from) + " – " + dayText(plan.to)) : null,
      plan.have ? h("p",{class:"note"}, t("kr.impHave", plan.have)) : null,
      plan.split ? h("p",{class:"note"}, t("kr.impSplit", max)) : null,
      plan.missing ? h("p",{class:"note"}, t("kr.impMiss", plan.missing)) : null,
      plan.media ? h("p",{class:"note"}, t("kr.impVideo", plan.media)) : null,
      h("button",{class:"btn primary",disabled:!plan.todo.length,onclick:()=>krImport(v, plan)}, t("kr.impGo"))));
    return out;
  }
  // Co se z vybraného souboru opravdu uloží; zápisy, které v kronice už jsou, se přeskočí
  function krImportPlan(v){
    const all = v.src.books.filter(b => v.on.has(b)).flatMap(b => b.entries).sort((a, b) => a.at - b.at), max = krPhotoMax();
    const mine = new Map(chron.list.filter(e => krMine(e) && e.chronicle_id === v.book).map(e => [plainId(e.id), e]));
    const ids = v.ids.get(v.book) || new Map(), seen = e => e.photos.filter(p => v.src.has(p.name)), old = e => mine.get(plainId(e.key)) || mine.get(ids.get(e));
    // Zápis dříve načtený bez fotek (soubor jen s texty) se později o fotky doplní
    const known = new Set(chron.list.map(e => plainId(e.id))); // export z Aloize načtený zpátky, i když je zápis v jiné kronice
    const have = e => { const o = old(e); if (!o && known.has(plainId(e.key))) return true; return !!o && !(seen(e).length && !o.photos.length); }, empty = e => !e.title && !e.body && !seen(e).length;
    const days = all.map(e => e.day).sort(), sum = f => all.reduce((n, e) => n + f(e), 0);
    return {all, from: days[0], to: days.at(-1), photos: sum(e => e.photos.length), missing: sum(e => e.photos.length - seen(e).length), media: sum(e => e.media),
      have: all.filter(have).length, split: all.some(e => !have(e) && seen(e).length > max), todo: all.filter(e => !have(e) && !empty(e)).map(e => ({e, photos: seen(e), old: old(e)}))};
  }
  async function krReadFile(v, f){
    v.busy = "read"; v.result = null; v.src = null; render();
    try{
      const src = await readExport(f), me = session.user.id;
      // Čísla, pod kterými by se zápisy uložily: podle nich se pozná, co už je z dřívějška načtené
      v.ids = new Map();
      for (const b of krWritable()){ const m = new Map(); for (const e of src.books.flatMap(x => x.entries)) m.set(e, plainId((await rowsOf(e, me, b.id, 1, [{}]))[0].id)); v.ids.set(b.id, m); }
      v.src = src; v.on = new Set(src.books);
      v.book = krWritable().find(b => b.kind === "diary")?.id || krDefaultBook();
    }catch(e){ console.error("chronicle import read failed", e); v.result = [t(e?.code === "zero" ? "kr.impZero" : "kr.impBad")]; }
    v.busy = ""; if (view === v) render();
  }
  async function krAwake(){ try{ return await navigator.wakeLock?.request("screen"); }catch{ return null; } }
  async function krImport(v, plan){
    if (krJob) return;
    const job = krJob = {kind:"import", done:0, total:plan.todo.length, stop:false}, me = session.user.id, book = v.book, max = krPhotoMax(), src = v.src;
    const store = supabase.storage.from("chronicle"), awake = krAwake();
    let added = 0, pics = 0, bad = 0, failed = false;
    render();
    const put = async (path, blob) => {
      const r = await store.upload(path, blob, {contentType:"image/jpeg", cacheControl:"31536000", upsert:false}).catch(error => ({error}));
      // Stejná fotka z přerušeného importu už v úložišti je
      if (r.error && !(String(r.error.statusCode) === "409" || /exists/i.test(r.error.message || ""))) throw r.error;
    };
    const one = async ({e, photos, old}) => {
      const small = [];
      for (const p of photos){
        if (job.stop) return;
        try{ small.push(await krShrink(await src.photo(p.name))); }catch(x){ console.error("chronicle import photo skipped", x?.message); bad++; }
      }
      const rows = await rowsOf(e, me, book, max, small);
      if (old){ if (!small.length) return; rows[0].id = old.id; }
      for (const row of rows){
        row.photos = await Promise.all(row.photos.map(async (p, k) => {
          const name = me + "/" + row.id + "/" + k, paths = {path: name + ".jpg", thumb: name + "-s.jpg"};
          await put(paths.path, p.full); await put(paths.thumb, p.small);
          return paths;
        }));
        row.chronicle_id = book; row.people = row.people.filter(child);
      }
      if (!rows.length || job.stop) return;
      if (old){
        const u = await supabase.from("chronicle_entries").update({photos: rows[0].photos, updated_at: new Date().toISOString()}).eq("id", old.id);
        if (u.error) throw u.error;
        pics += rows.shift().photos.length;
        const known = new Set(chron?.list.map(x => x.id));
        for (let k = rows.length - 1; k >= 0; k--) if (known.has(rows[k].id)) rows.splice(k, 1);
        if (!rows.length) return;
      }
      const r = await supabase.from("chronicle_entries").insert(rows);
      if (r.error && r.error.code !== "23505") throw r.error;
      if (!r.error){ added += rows.length; pics += rows.reduce((n, x) => n + x.photos.length, 0); }
    };
    // Tři dny najednou; zápisy téhož dne jdou po sobě, ať drží pořadí
    const days = [...plan.todo.reduce((m, x) => m.set(x.e.day, [...(m.get(x.e.day) || []), x]), new Map()).values()];
    await Promise.all([0, 1, 2].map(async () => {
      while (days.length && !job.stop){
        for (const x of days.shift()){
          if (job.stop) return;
          try{ await one(x); }catch(e){ console.error("chronicle import failed", e?.message); failed = true; job.stop = true; return; }
          job.done++; krTick();
        }
      }
    }));
    (await awake)?.release?.().catch?.(() => {});
    if (krJob !== job) return; // mezitím odhlášení
    krJob = null;
    v.src = null; v.result = [failed ? t("kr.impFail") : t(job.stop ? "kr.impStopped" : "kr.impDone"), t("kr.impAdded", added, pics), bad ? t("kr.impBadPh", bad) : null].filter(Boolean);
    if (view !== v) toast(v.result[0]);
    await loadChron();
    if (view === v) render();
  }
  function krExportPart(v){
    const on = v.exp || "all", pick = (id, ...label) => h("button",{type:"button",class:"chip","aria-pressed":String(on === id),onclick:()=>{ v.exp = id; render(); }}, ...label);
    const list = chron.list.filter(e => on === "all" || e.chronicle_id === on);
    const off = !list.length || !!v.busy;
    return [krIoTitle("kr.exp"), h("div",{class:"card kriocard"},
      h("div",{class:"kriostep"}, h("p",{class:"krio",id:"kr-expwhich"}, t("kr.expWhich")),
        h("div",{class:"krpeople",role:"group","aria-labelledby":"kr-expwhich"}, pick("all", t("kr.all")), chron.books.map(b => pick(b.id, krBookIcon(b), krBookName(b))))),
      krIoStep("kr.pdfNote", h("button",{class:"btn small primary",disabled:off,onclick:()=>krExport(v, on, krPdf)}, svg(ICON.book), t("kr.pdfGo"))),
      krIoStep("kr.expNote", h("button",{class:"btn small ghost",disabled:off,onclick:()=>krExport(v, on, krZip)}, svg(ICON.swap), t("kr.zipGo"))))];
  }
  const krOldest = (a, b) => a.day.localeCompare(b.day) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
  async function krPhotoFile(path){
    const r = await supabase.storage.from("chronicle").download(path);
    if (r.error) throw r.error;
    return r.data;
  }
  // Export celé Kroniky nebo jedné kroniky; make = krPdf (ke čtení a tisku) nebo krZip (Day One), vrátí {blob, ext}
  async function krExport(v, on, make){
    if (krJob) return;
    const books = chron.books.filter(b => on === "all" || b.id === on).map(b => ({b, name: krBookName(b), list: chron.list.filter(e => e.chronicle_id === b.id).sort(krOldest)})).filter(x => x.list.length);
    const job = krJob = {kind:"export", done:0, total: books.reduce((n, x) => n + x.list.length, 0), stop:false}, awake = krAwake();
    const check = () => { if (job.stop) throw Object.assign(new Error("stop"), {code:"stop"}); };
    render();
    try{
      const {blob, ext} = await make(books, check, () => { job.done++; krTick(); check(); });
      const a = h("a",{href:URL.createObjectURL(blob),download:"aloiz-kronika-" + todayIso() + "." + ext});
      if (krJob === job){ document.body.append(a); a.click(); a.remove(); }
      setTimeout(() => URL.revokeObjectURL(a.href), 120000);
      v.result = [t("kr.expDone")];
    }catch(e){ if (e?.code !== "stop") console.error("chronicle export failed", e?.message); v.result = e?.code === "stop" ? null : [t(e?.code === "too_big" ? "kr.expBig" : "kr.expFail")]; }
    (await awake)?.release?.().catch?.(() => {});
    if (krJob !== job) return;
    krJob = null;
    if (view === v) render(); else if (v.result) toast(v.result[0]);
  }
  async function krZip(books, check, tick){
    const zip = zipWriter(), names = new Set(), stored = new Set();
    for (const {name, list} of books){
      const out = [], perDay = new Map();
      for (const e of list){
        check();
        const photos = [];
        for (const p of e.photos){
          const bytes = new Uint8Array(await (await krPhotoFile(p.path)).arrayBuffer()), sum = md5(bytes);
          if (!stored.has(sum)){ stored.add(sum); zip.add("photos/" + sum + ".jpeg", bytes); }
          photos.push({id: plainId(crypto.randomUUID()), md5: sum});
        }
        const n = perDay.get(e.day) || 0; perDay.set(e.day, n + 1);
        out.push(writeEntry(e, photos, n, {author: krPerson(e.user_id).name, people: e.people, people_names: e.people.map(child).filter(Boolean).map(nm)}));
        tick();
      }
      const clean = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, " ").trim() || "Aloiz";
      let file = clean; for (let k = 2; names.has(file.toLowerCase()); k++) file = clean + " " + k;
      names.add(file.toLowerCase());
      zip.add(file + ".json", new TextEncoder().encode(JSON.stringify({metadata:{version:"1.0"}, entries: out}, null, 2)));
    }
    return {blob: zip.done(), ext:"zip"};
  }
  // Všechny vybrané kroniky v jedné knížce po dnech; z které zápis je, stojí pod ním, když jich je víc
  async function krPdf(books, check, tick){
    const list = books.flatMap(x => x.list.map(e => ({e, book: x.name}))).sort((a, b) => krOldest(a.e, b.e)), noon = s => new Date(s + "T12:00:00");
    const long = s => new Intl.DateTimeFormat(locale(), {day:"numeric", month:"long", year:"numeric"}).format(noon(s)), first = list[0].e.day, last = list.at(-1).e.day;
    // Knížku mohou číst i jiní, proto skutečná jména místo „Já“; autor jen když jich je víc
    const real = c => myNames.get(c.id) || c.name, self = child(selfId()), many = new Set(list.map(x => x.e.user_id)).size > 1;
    const author = uid => uid === session?.user?.id && self ? real(self) : krPerson(uid).name;
    const blob = await chroniclePdf({
      title: books.length > 1 ? t("kr.title") : books[0].name, subtitle: [first === last ? long(first) : long(first) + " – " + long(last), t("kr.count", list.length)],
      lang: getLang(), rtl: isRtl(), font: getComputedStyle(document.body).fontFamily,
      entries: list.map(({e, book}) => ({day: e.day, title: e.title || "", body: e.body || "", photos: e.photos.map(p => p.path),
        meta: [books.length > 1 ? book : "", many ? author(e.user_id) : "", e.place, byMeFirst(e.people).map(child).filter(Boolean).map(real).join(", ")].filter(Boolean).join(" · ")})),
      photo: path => { check(); return krPhotoFile(path); },
      month: s => monthYear(noon(s)), date: s => new Intl.DateTimeFormat(locale(), {weekday:"long", day:"numeric", month:"long"}).format(noon(s)), tick,
    });
    return {blob, ext:"pdf"};
  }
  // Karta v Kalendáři pod vybraným dnem
  function krCalCard(day){
    const list = krOfDay(day);
    if (!list.length) return null;
    const e = list.find(x => x.photos.length) || list[0], ph = e.photos[0];
    return h("button",{class:"krcard",onclick:()=>go({name:"chronday", day, from:{...view}})}, ph ? krImg(ph.thumb || ph.path) : h("span",{class:"kric"}, svg(ICON.book)),
      h("span",{}, h("b",{}, t("kr.title") + (list.length > 1 ? " · " + t("kr.count", list.length) : "")), h("span",{}, krText(e))), svg(ICON.next));
  }

  // ---------- Auto (od Zlaté klasiky, uživatel 17. 12.; tabulky cars a car_log, supabase/auto.sql) ----------
  // AI při čtení zprávy pozná doklad ze servisu, STK, pojištění nebo fotku tachometru a zapíše ji do servisní knihy (lib/cars.ts).
  // Tady je obrazovka Auto (Hlídám, Pneumatiky, Servisní kniha, Náklady, Servisy a obchody) a připomínky jako obyčejné úkoly (carSync).
  let cars = null, carAsked = false; // {list, logs, error} | null = načíst
  const carOn = () => lojzik ? !!(lojzik.admin || lojzik.car) : (() => { try{ return !!session?.user?.id && localStorage.getItem("aloiz-car") === session.user.id; }catch{ return false; } })();
  // Nové záznamy od AI ke kontrole (car_log.checked, supabase/auto-kontrola.sql)
  const carUnchecked = () => carOn() && cars && !cars.error ? cars.logs.filter(l => l.checked === false) : [];
  let carRegistryBusy = "";
  const defaultRegistryCountry = () => getLang() === "cs" ? "CZ" : "OTHER";
  // Volby jsou jen Česko a Jiná země; dřívější Slovensko (SK) patří pod Jinou zemi.
  const carCountry = car => { const c = car.registry_country || defaultRegistryCountry(); return c === "CZ" ? "CZ" : "OTHER"; };
  async function refreshCarRegistry(car){
    if (carRegistryBusy) return;
    carRegistryBusy = car.id; render();
    try{
      const res = await apiFetch("/api/car/registry", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({carId:car.id})});
      const out = await res.json().catch(() => ({}));
      if (!res.ok){
        if (out.error !== "not_configured") car.registry_status = "error";
        const key = out.error === "not_configured" ? "car.registrySetup" : out.error === "invalid_vin" ? "car.registryInvalidVin" :
          out.error === "not_found" ? "car.registryNotFound" : out.error === "unsupported_country" ? "car.registryManual" : "car.registryFailed";
        toast(t(key)); return;
      }
      car.registry_status = out.status;
      car.registry_checked_at = out.checkedAt || car.registry_checked_at;
      if (out.stkUntil) car.stk_until = out.stkUntil;
      if (out.model) car.model = out.model;
      if (out.log){
        const existing = cars.logs.find(l => l.id === out.log.id);
        if (existing) Object.assign(existing, out.log); else cars.logs.unshift(out.log);
      }
      await carSync();
      toast(out.status === "not_found" ? t("car.registryNotFound") : out.changed ? t("car.registryUpdated") : t("car.registryChecked"));
    }catch(e){
      console.error("car registry refresh failed", e);
      car.registry_status = "error";
      toast(t("car.registryFailed"));
    }finally{
      carRegistryBusy = ""; render();
    }
  }
  function carSeen(l){
    if (ro()) return;
    if (l.approval_required) { carApprove(l); return; }
    if (l.checked !== false) return;
    l.checked = true; updateBadge();
    supabase.from("car_log").update({checked: true}).eq("id", l.id).then(() => {}, () => {});
  }
  function carApprove(l){ approveModule("car_log", l); }
  // l = jeden zápis, nebo víc najednou (díl koupený vícekrát)
  async function carLogDrop(l, from){
    const ids = [].concat(l).map(x => x.id), r = await supabase.from("car_log").delete().in("id", ids);
    if (r.error){ toast(t("err.saveShort")); return; }
    carLogGone(ids);
    await carSync(); toast(t("car.deleted"));
    if (from?.name === "check"){ go(from); finishCheckIfEmpty(true); }
    else render();
  }
  function carLogGone(ids){
    cars.logs = cars.logs.filter(x => !ids.includes(x.id));
    for (const x of carKmHistories.values()) x.readings = x.readings.filter(y => !ids.includes(y.id));
  }
  // Tažení a podržení u zápisu v kterémkoli oddílu Auta
  const carRow = (el, l, title, open) => ro() ? el : moduleRowActions(el, title, t("rc.edit"), ICON.pen, open, () => carLogDrop(l));
  let carLoading = null;
  const carKmHistories = new Map();
  async function loadCars(force = false){
    if (carLoading){ await carLoading; if (!force) return; }
    if (!force && cars) return;
    const loading = loadCarsNow();
    carLoading = loading;
    try{ await loading; }finally{ if (carLoading === loading) carLoading = null; }
  }
  async function loadCarsNow(){
    const [c, l] = await Promise.all([
      supabase.from("cars").select("*").order("created_at", {ascending:true}),
      supabase.from("car_log").select("*").order("day", {ascending:false, nullsFirst:false}).order("created_at", {ascending:false}).limit(3000)]);
    cars = c.error || l.error ? {list:[], logs:[], error:true} : {list: c.data || [], logs: l.data || []};
    if (!cars.error) await carSync();
    if (["car","receipt","check","today"].includes(view.name)) render();
    updateBadge(); finishCheckIfEmpty();
  }
  async function loadCarKmHistory(carId){
    const current = carKmHistories.get(carId);
    if (current?.loading || current?.loaded) return;
    carKmHistories.set(carId, {loading:true, readings:[]});
    try{
      const readings = [];
      const pageSize = 1000;
      for (let from = 0;; from += pageSize){
        const r = await supabase.from("car_log").select("*").eq("car_id", carId).gt("km", 0)
          .order("day", {ascending:false, nullsFirst:false}).order("created_at", {ascending:false})
          .range(from, from + pageSize - 1);
        if (r.error) throw r.error;
        const page = r.data || [];
        readings.push(...page);
        if (page.length < pageSize) break;
      }
      carKmHistories.set(carId, {loaded:true, readings});
    }catch(e){
      console.error("Could not load car odometer history", e);
      carKmHistories.set(carId, {error:true, readings:[]});
    }
    const activeCar = cars?.list.find(c => c.id === view.id) || cars?.list[0];
    if (view.name === "car" && view.mode === "sec" && view.sec === "km" && activeCar?.id === carId) render();
  }
  const carDate = s => s ? new Date(s + "T12:00:00").toLocaleDateString(locale(), {day:"numeric", month:"numeric", year:"numeric"}) : "";
  // Číslo s jednotkou nebo rozměr drží pořadí i v arabštině (psané zprava doleva)
  const ltr = s => isRtl() ? "\u2066" + s + "\u2069" : s;
  const carNum = n => Number(n).toLocaleString(locale());
  const carMoney = (n, cur) => money(Number(n), cur || "CZK", locale());
  const seasonName = (s, big) => s ? t("car." + (big ? s.charAt(0).toUpperCase() + s.slice(1) : s)) : "";
  // Připomínky jako obyčejné úkoly: STK, olej, přezutí, povinné ručení, dálniční známka, fotka tachometru.
  // Id úkolů jsou u auta (cars.tasks). Nesplněný úkol se posune, splněný zůstane a nový přijde, až se změní termín.
  async function carSync(){
    if (ro() || loading || !cars || cars.error || !state.children.length) return;
    const td = todayIso(), who = selfId() || state.children[0]?.id || "";
    if (!who) return;
    let changed = false;
    for (const car of cars.list){
      const rem = carReminders(car, cars.logs, td), tasks = {...(car.tasks || {})};
      const name = car.name || t("car.defName");
      for (const key of ["stk","oil","swap","km","ins","vig"]){
        const want = rem[key];
        // U auta je „id|termín“: smazaný úkol se znovu nezaloží, dokud se termín nezmění
        const [tid, tdate] = String(tasks[key] || "").split("|");
        const task = tid ? state.items.find(i => i.id === tid) : null;
        if (!want){ if (task && !task.done){ state.items = state.items.filter(i => i !== task); changed = true; } if (tasks[key]){ delete tasks[key]; } continue; }
        if (tid && !task && tdate === want.date) continue;
        const title = key === "swap" ? t("car.t.swap", name, t("car." + want.to)) : ["stk","ins","vig"].includes(key) ? t("car.t." + key, name, carDate(want.until)) : t("car.t." + key, name);
        const note = key === "km" ? t("car.t.kmNote") : key === "oil" && want.km ? t("car.t.oilNote", carNum(want.km)) : "";
        if (task && !task.done){
          if (task.date !== want.date || task.title !== title || (task.note || "") !== note){ Object.assign(task, {date:want.date, endDate:want.date, title, note}); changed = true; }
          tasks[key] = task.id + "|" + want.date;
          continue;
        }
        if (task && task.done && task.date === want.date) continue;
        const it = {id:uid(), type:"ukol", title, date:want.date, endDate:want.date, time:"", place:"", note, childId:who, done:false,
          source:t("car.title"), sourceId:"", createdAt:Date.now(), skip:[], repeat:"", until:"", parentId:"", remind:"", kind:"", pay:null, doneDates:[], review:"", also:[]};
        state.items.push(it); tasks[key] = it.id + "|" + want.date; changed = true;
      }
      if (JSON.stringify(tasks) !== JSON.stringify(car.tasks || {})){
        car.tasks = tasks; supabase.from("cars").update({tasks}).eq("id", car.id).then(() => {}, () => {});
      }
    }
    if (changed) await save();
  }
  // Co ze záznamu platí pro auto samo (stejně jako na serveru, lib/cars.ts applyToCar)
  function carPatchFrom(car, l){
    const p = {}, i = l.info || {};
    if (l.kind === "stk" && i.stkUntil && (!car.stk_until || i.stkUntil > car.stk_until)) p.stk_until = i.stkUntil;
    if (l.kind === "pojisteni" && i.validUntil && (!car.ins_until || i.validUntil > car.ins_until)) p.ins_until = i.validUntil;
    if (l.kind === "znamka" && i.validUntil && (!car.vig_until || i.validUntil > car.vig_until)) p.vig_until = i.validUntil;
    if (l.kind === "pneu" && (l.season === "summer" || l.season === "winter")){
      const tires = {...(car.tires || {})};
      tires[l.season] = {...(tires[l.season] || {}), bought: l.day || "", shop: l.shop || "", ...(i.tireSize ? {size: i.tireSize} : {}), ...(i.tireYear ? {dot: i.tireYear} : {}), depth: null};
      p.tires = tires;
    }
    if (!car.plate && i.plate) p.plate = i.plate;
    if (!car.model && i.model) p.model = i.model;
    if (!car.dash && l.dash) p.dash = l.dash;
    if ("vin" in car && !car.vin && i.vin) p.vin = i.vin;
    if ("made" in car && !car.made && i.carYear) p.made = i.carYear;
    if ("bought" in car && !car.bought && i.carBought) p.bought = i.carBought;
    return p;
  }
  // Záznam, u kterého AI nepoznala auto: rodič jednou vybere, palubní deska se zapamatuje
  async function carAssign(l, car){
    const r = await supabase.from("car_log").update({car_id: car.id}).eq("id", l.id);
    if (r.error){ toast(t("err.saveShort")); return; }
    l.car_id = car.id;
    const p = carPatchFrom(car, l);
    if (Object.keys(p).length){ await supabase.from("cars").update(p).eq("id", car.id); Object.assign(car, p); }
    await carSync(); render();
  }
  // Fotka tachometru přímo z obrazovky Auto: přečte se hned (bez Lojzíka), auto je jasné
  async function carPhoto(car, file){
    if (!file) return;
    toast(t("car.reading"));
    try{
      const image = await shrinkImage(file);
      const eventDate = file.lastModified > 0 ? new Intl.DateTimeFormat("sv-SE", {timeZone:"Europe/Prague"}).format(new Date(file.lastModified)) : "";
      const res = await apiFetch("/api/car/km", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({carId: car.id, image, eventDate})});
      const out = await res.json().catch(() => ({}));
      if (!res.ok){ toast(out.error === "no_km" ? t("car.noKm") : t("err.saveShort")); return; }
      cars.logs.unshift(out.log);
      if (!car.dash && out.log?.dash) car.dash = out.log.dash;
      toast(t("car.kmSaved", carNum(out.km)));
      await carSync(); render();
    }catch(e){ console.warn(e); toast(t("err.saveShort")); }
  }
  const DOT = {ok:"var(--ok, #3DAA6B)", warn:"#F0A23B", bad:"var(--red)"};
  const carDot = st => h("i",{class:"cardot",style:"background:" + (DOT[st] || "var(--line)")});
  function viewCar(v){
    if (!cars) loadCars();
    // Nová položka > Záznam k autu: jen formulář; bez auta nejdřív přidat auto
    if (v.mk) return !cars ? h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("loading"))
      : cars.error ? h("p",{class:"empty"}, t("car.off"))
      : cars.list.length ? carLogForm(v, cars.list[0], null)
      : h("button",{class:"btn ghost",style:"width:100%",onclick:()=>go({name:"car", mode:"new"})}, svg(ICON.plus), t("car.add"));
    const top = barOn() ? h("div",{class:"topgap"}) : header(backBtn(), h("span"));
    if (!cars) return h("div",{}, top, titleRow(t("car.title")), h("div",{class:"status",role:"status",style:"margin-top:16px"}, h("span",{class:"spin"}), t("loading")));
    if (cars.error) return h("div",{}, top, titleRow(t("car.title")), h("p",{class:"empty"}, t("car.off")));
    if (v.mode === "new") return carForm(v, null);
    const car = cars.list.find(c => c.id === v.id) || cars.list[0];
    if (car && v.mode === "edit") return carForm(v, car);
    if (v.mode === "log") return carLogForm(v, car, cars.logs.find(l => l.id === v.logId) || null);
    if (car && v.mode === "part") return carPart(v, car);
    if (car && v.mode === "sec") return carSection(v, car);
    // Pod nadpisem: které auto se ukazuje (když jich je víc), upravit a přidat auto
    const mode = m => () => { v.mode = m; render(); window.scrollTo(0,0); };
    const root = h("div",{}, top, titleRow(titleMenu(t("car.title"),
      cars.list.length > 1 ? cars.list.map(c => ({icon:svg(ICON.car), label:c.name || c.plate || t("car.defName"), on:c === car, fn:()=>{ v.id = c.id; render(); }})) : [],
      car && !ro() ? [{icon:svg(ICON.pen), label:t("car.edit"), fn:mode("edit")}, {icon:svg(ICON.plus), label:t("car.add"), fn:mode("new")}] : [])));
    // Co AI zapsala, ale nepoznala, ke kterému autu to patří
    const lost = cars.logs.filter(l => !l.car_id);
    if (lost.length && cars.list.length && !ro()) root.append(h("section",{class:"sec carask"},
      h("h2",{class:"subhead"}, t("car.which")), h("p",{class:"note",style:"margin:4px 0 8px"}, t("car.whichHint")),
      ...lost.map(l => carRow(h("div",{class:"carlost"}, h("div",{}, h("b",{}, l.title || t("car.k." + l.kind)), h("small",{class:"muted"}, " " + [carDate(l.day), l.km ? ltr(carNum(l.km) + " km") : ""].filter(Boolean).join(" · "))),
        h("div",{class:"carlostbtns"}, ...cars.list.map(c => h("button",{class:"chiplink",onclick:()=>carAssign(l, c)}, c.name || c.plate || t("car.defName"))))), l, l.title || t("car.k." + l.kind),
        () => { carSeen(l); v.mode = "log"; v.logId = l.id; v.from = ""; render(); }))));
    if (!car){
      root.append(h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:14px 0 0"}, t("car.empty")));
      if (!ro()) root.append(h("button",{class:"btn primary",style:"margin-top:16px",onclick:()=>{ v.mode = "new"; render(); }}, svg(ICON.plus), t("car.add")));
      return root;
    }
    const td = todayIso(), logs = cars.logs.filter(l => l.car_id === car.id);
    const km = lastKm(cars.logs, car.id);
    // Hlavička auta: název, SPZ, stav tachometru, fotka tachometru
    const file = h("input",{type:"file",accept:"image/*",capture:"environment",hidden:true,onchange:e=>{ carPhoto(car, e.target.files?.[0]); e.target.value = ""; }});
    root.append(h("section",{class:"sec carhead"},
      h("div",{class:"carname"}, h("b",{}, car.name || t("car.defName")), h("span",{class:"muted"}, [car.plate, car.model].filter(Boolean).join(" · ")),
        car.bought ? h("span",{class:"muted"}, t("car.boughtOn", carDate(car.bought))) : null),
      h("button",{type:"button",class:"rcrow car-km-link",onclick:()=>{ v.mode = "sec"; v.sec = "km"; render(); }},
        h("span",{class:"car-km-label"},
          h("span",{class:"muted"}, t("car.km")),
          km?.day ? h("small",{class:"note"}, t("car.kmAsOf", carDate(km.day))) : null),
        h("span",{class:"car-km-value"}, h("b",{}, km ? ltr(carNum(km.km) + " km") : t("car.kmNone"))),
        svg(ICON.next)),
      ro() ? null : h("div",{class:"carkmbtn"}, file, h("button",{class:"btn ghost small",onclick:()=>file.click()}, svg(ICON.cam), t("car.photo")))));
    // Hlídám: semafor
    const rem = carReminders(car, cars.logs, td), oil = oilDue(car, cars.logs, td), mounted = mountedOf(car, cars.logs);
    const tst = s => tireState(car.tires?.[s], s, td);
    const worst = ["summer","winter"].map(s => [s, tst(s)]).sort((a, b) => ["bad","warn","ok",""].indexOf(a[1]) - ["bad","warn","ok",""].indexOf(b[1]))[0];
    const watch = (st, lab, val, open) => h("button",{class:"carwatch",onclick:open || (()=>{ if (!ro()){ v.mode = "edit"; render(); } })}, carDot(st), h("span",{}, lab), h("b",{}, val));
    const until = d => d < td ? t("car.ended", carDate(d)) : t("car.until", carDate(d));
    root.append(h("h2",{class:"subhead"}, t("car.watch")), h("section",{class:"sec rcbox carwatchbox"},
      // Vše kolem STK (registr, historie, km z protokolu) má vlastní obrazovku (uživatel 22. 12.)
      watch(dateState(car.stk_until, td, 60), t("car.stk"), car.stk_until ? until(car.stk_until) : t("car.fill"), ()=>{ v.mode = "sec"; v.sec = "stk"; render(); }),
      watch(oil?.date ? dateState(oil.date, td, 30) : "", t("car.oil"), oilText(car, oil)),
      watch(rem.swap ? dateState(rem.swap.date, td, 14) : "", t("car.swap"), rem.swap ? (rem.swap.date <= td ? t("car.swapNow", t("car." + rem.swap.to)) : t("car.swapTo", t("car." + rem.swap.to), carDate(rem.swap.date))) : t("car.swapNone")),
      watch(worst[1], t("car.tires"), worst[1] === "bad" ? t("car.tiresNew", t("car." + worst[0])) : worst[1] === "warn" ? t("car.tiresSoon", seasonName(worst[0], true)) : worst[1] ? t("car.tiresOk") : t("car.tiresNone")),
      watch(dateState(car.ins_until, td, 30), t("car.ins"), car.ins_until ? until(car.ins_until) : t("car.fill")),
      watch(dateState(car.vig_until, td, 14), t("car.vig"), car.vig_until ? until(car.vig_until) : t("car.fill"), ()=>{ v.mode = "sec"; v.sec = "vignette"; render(); })));
    // Pneumatiky: letní a zimní sada
    const tireCard = s => {
      const x = car.tires?.[s] || {}, st = tst(s), y = Number(x.dot);
      const row = (lab, val) => val ? h("div",{class:"rcrow"}, h("span",{class:"muted"}, lab), h("b",{}, val)) : null;
      const driven = tireKm(cars.logs, car.id, s);
      return h("div",{class:"tirecard"},
        h("div",{class:"tirehead"}, carDot(st), h("b",{}, seasonName(s, true)), mounted === s ? h("span",{class:"pill"}, t("car.onCar")) : null),
        st === "bad" ? h("p",{class:"tirewarn"}, t("car.newTires")) : null,
        row(t("car.size"), x.size ? ltr(x.size) : ""), row(t("car.dot"), y > 1990 ? y + " · " + t("car.age", Math.max(0, Number(td.slice(0, 4)) - y)) : ""),
        row(t("car.depth"), Number(x.depth) > 0 ? ltr(carNum(x.depth) + " mm") : ""), row(t("car.driven"), driven ? ltr("~ " + carNum(driven) + " km") : ""),
        row(t("car.bought"), [carDate(x.bought), x.shop].filter(Boolean).join(" · ")));
    };
    root.append(h("h2",{class:"subhead"}, t("car.tires")), h("section",{class:"sec tires"}, tireCard("summer"), tireCard("winter")));
    // Další oddíly jako velká tlačítka, každé otevře vlastní obrazovku (uživatel 17. 12.)
    const parts = carParts(logs), book = logs.filter(l => l.kind !== "km" || l.source_id), shops = carShops(logs);
    const yc = carCosts(cars.logs, car.id, td.slice(0, 4) + "-01-01");
    const tile = (sec, icon, lab, sub) => h("button",{class:"cartile",onclick:()=>{ v.mode = "sec"; v.sec = sec; render(); }},
      h("span",{class:"cartileic"}, svg(icon)), h("b",{}, lab), h("small",{}, sub));
    root.append(h("section",{class:"sec cartiles"},
      tile("parts", ICON.bag, t("car.parts"), parts.length ? t("car.nParts", parts.length) : t("car.none")),
      tile("book", ICON.list || ICON.file, t("car.log"), book.length ? t("car.nLogs", book.length) : t("car.none")),
      tile("costs", ICON.chart || ICON.receipt, t("car.costs"), t("car.thisYear") + " " + carMoney(yc.sum)),
      tile("shops", ICON.pin, t("car.shops"), shops.length ? t("car.nShops", shops.length) : t("car.none"))));
    return root;
  }
  // Obrazovka STK: přehled platnosti, poslední prohlídka, tlačítka a historie (uživatel 22. 12.)
  // Prohlídky z registru doplňuje import otevřených dat (scripts/car-stk-open-data.mjs), km jen z fotky protokolu.
  function carStkSection(v, car, top, head, name){
    const td = todayIso();
    const entries = cars.logs.filter(l => l.car_id === car.id && l.kind === "stk" && l.day)
      .sort((a, b) => (b.day || "").localeCompare(a.day || ""));
    const last = entries[0] || null;
    const lastKmAt = entries.find(l => l.km) || null;
    const until = car.stk_until || last?.info?.validUntil || "";
    const st = dateState(until, td, 60);
    const left = until ? Math.round((new Date(until + "T12:00:00") - new Date(td + "T12:00:00")) / 864e5) : null;
    const registryCountry = carCountry(car);
    const registryNote = registryCountry !== "CZ" ? t("car.registryManual") :
      car.registry_status === "not_found" ? t("car.registryNotFound") :
      car.registry_status === "error" ? t("car.registryFailed") :
      car.registry_checked_at ? t("car.registryCheckedAt", carDate(car.registry_checked_at.slice(0, 10))) : t("car.registryPending");
    const RESULT = {A: t("car.stkResA"), B: t("car.stkResB"), C: t("car.stkResC")};
    const row = (lab, val) => val ? h("div",{class:"rcrow"}, h("span",{class:"muted"}, lab), h("b",{}, val)) : null;
    const openEntry = l => {
      if (!ro()){ carSeen(l); v.mode = "log"; v.logId = l.id; v.from = "stk"; render(); }
      else if (l.source_id) go({name:"source", id:l.source_id, from:{name:"car", id:car.id, mode:"sec", sec:"stk"}});
    };
    const big = h("div",{class:"carstkbig"}, carDot(st),
      h("div",{},
        h("b",{}, until ? (until < td ? t("car.ended", carDate(until)) : t("car.until", carDate(until))) : t("car.fill")),
        left != null ? h("small",{class:left <= 60 ? "urg" : "muted"}, left < 0 ? t("car.stkOverdue", -left) : t("car.stkLeft", left)) : null));
    const btns = ro() ? null : h("div",{class:"carviglinks carstkbtns"},
      registryCountry === "CZ" && car.vin ? h("button",{class:"btn ghost small",disabled:carRegistryBusy === car.id,onclick:()=>refreshCarRegistry(car)},
        carRegistryBusy === car.id ? t("working") : t("car.registryRefresh")) : null,
      // Km z STK ministerstvo zveřejňuje jen na kontrolatachometru.cz (ruční hledání, bez API)
      registryCountry === "CZ" && car.vin ? h("a",{class:"btn ghost small",href:"https://www.kontrolatachometru.cz/",target:"_blank",rel:"noopener",
        onclick:()=>{ navigator.clipboard?.writeText(car.vin).catch(()=>{}); toast(t("car.kmCheckCopied")); }}, t("car.kmCheck")) : null,
      h("button",{class:"btn ghost small",onclick:()=>go({name:"add"})}, svg(ICON.cam), t("car.stkPhoto")),
      h("button",{class:"btn ghost small",onclick:()=>{ v.mode = "edit"; render(); }}, svg(ICON.pen), t("car.editShort")));
    return h("div",{}, top, head(t("car.stk")), h("p",{class:"note",style:"margin:4px 0 0"}, name),
      h("section",{class:"sec rcbox carvigbox carstkbox"}, big,
        row(t("car.stkLast"), last ? carDate(last.day) : ""),
        row(t("car.stkResult"), last ? RESULT[last.info?.inspectionState] || "" : ""),
        row(t("car.stkStation"), last?.info?.station || last?.shop || ""),
        row(t("car.stkKm"), lastKmAt ? t("car.kmAt", carNum(lastKmAt.km), carDate(lastKmAt.day)) : t("car.stkKmNone")),
        h("p",{class:"note carstknote"}, registryNote),
        btns,
        ro() ? null : h("p",{class:"note carstknote"}, t("car.kmStkHint"))),
      h("div",{class:"carsechead carvighead"}, h("h2",{class:"subhead"}, t("car.stkHistory"))),
      entries.length ? h("section",{class:"sec rcbox"},
        ...entries.map(l => {
          const res = RESULT[l.info?.inspectionState];
          const title = res ? t("car.stkOn", carDate(l.day)) + " · " + res : l.title || t("car.k.stk");
          const detail = [res ? "" : carDate(l.day), l.info?.validUntil ? t("car.vigUntilDate", carDate(l.info.validUntil)) : "",
            l.km ? ltr(carNum(l.km) + " km") : "", l.info?.station || l.shop || ""].filter(Boolean).join(" · ");
          const content = [h("span",{class:"srcmeta"}, h("b",{}, title), h("small",{}, detail)), !ro() || l.source_id ? svg(ICON.next) : null];
          return !ro() || l.source_id
            ? carRow(h("button",{type:"button",class:"srcrow",onclick:()=>openEntry(l)}, ...content), l, title, () => openEntry(l))
            : h("div",{class:"srcrow"}, ...content);
        })) : h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:6px 0 0"}, t("car.stkHistoryEmpty")));
  }
  // Servisy a obchody z knihy: jméno, web, telefon, adresa, poslední návštěva
  function carShops(logs){
    const shops = new Map();
    for (const l of [...logs].sort((a, b) => (b.day || "").localeCompare(a.day || ""))){
      const k = plain(l.shop || l.web); if (!k) continue;
      const s = shops.get(k) || {name: l.shop || l.web, web: "", phone: "", address: "", last: l.day, log: l};
      if (!s.web && l.web) s.web = l.web; if (!s.phone && l.phone) s.phone = l.phone; if (!s.address && l.address) s.address = l.address;
      shops.set(k, s);
    }
    return [...shops.values()];
  }
  // Obrazovka jednoho oddílu: Díly a příslušenství, Servisní kniha, Náklady, Servisy a obchody
  function carSection(v, car){
    const back = () => { v.mode = ""; render(); };
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span"));
    const td = todayIso(), logs = cars.logs.filter(l => l.car_id === car.id);
    const name = car.name || t("car.defName");
    const head = (title, btn) => h("div",{class:"carsechead",style:"margin-top:12px"}, h("h1",{class:"h"}, title), btn || null);
    const sec = h("section",{class:"sec",style:"margin-top:10px"});
    const empty = txt => h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:6px 0 0"}, txt);
    if (v.sec === "parts"){
      const parts = carParts(logs);
      if (!parts.length) sec.append(empty(t("car.partsNone")));
      parts.forEach(p => { const l = p.list[0], open = () => { v.mode = "part"; v.part = p.key; render(); };
        const title = p.name + (p.list.length > 1 ? " · " + p.list.length + "×" : "");
        const row = h("button",{class:"srcrow",onclick:open},
          h("span",{class:"srcthumb"}, carLogo(l)),
          h("span",{class:"srcmeta"}, h("b",{}, title),
            h("small",{}, t("car.lastBuy", carDate(l.day)), ...(l.shop ? [" · ", h("b",{class:"rcshopname"}, l.shop)] : []), l.price != null ? " · " + carMoney(l.price, l.currency) : "")),
          svg(ICON.next));
        sec.append(ro() ? row : moduleRowActions(row, title, t("rc.show"), ICON.file, open, () => carLogDrop(p.list))); });
      return h("div",{}, top, head(t("car.parts")), h("p",{class:"note",style:"margin:4px 0 0"}, name), sec);
    }
    if (v.sec === "book"){
      const book = logs.filter(l => l.kind !== "km" || l.source_id);
      if (!book.length) sec.append(empty(t("car.logNone")));
      book.forEach(l => {
        const title = l.title || t("car.k." + l.kind);
        const open = () => {
          if (!ro()){ carSeen(l); v.mode = "log"; v.logId = l.id; v.from = "book"; render(); }
          else if (l.source_id) go({name:"source", id:l.source_id, from:{name:"car", id:car.id, mode:"sec", sec:"book"}});
        };
        const row = h("button",{class:"srcrow",onclick:open},
          h("span",{class:"srcthumb"}, carLogo(l)),
          h("span",{class:"srcmeta"}, h("b",{}, title),
            h("small",{}, ...(l.shop ? [h("b",{class:"rcshopname"}, l.shop), " · "] : []), [carDate(l.day), l.km ? ltr(carNum(l.km) + " km") : "", l.price != null ? carMoney(l.price, l.currency) : ""].filter(Boolean).join(" · "))),
          svg(ICON.next));
        sec.append(carRow(row, l, title, open));
      });
      return h("div",{}, top, head(t("car.log"), ro() ? null : h("button",{class:"btn primary small car-log-add",onclick:()=>{ v.mode = "log"; v.logId = ""; v.from = "book"; render(); }}, svg(ICON.plus), t("car.logAdd"))),
        h("p",{class:"note",style:"margin:4px 0 0"}, name), sec);
    }
    if (v.sec === "km"){
      let history = carKmHistories.get(car.id);
      if (!history){
        loadCarKmHistory(car.id);
        history = carKmHistories.get(car.id);
      }
      if (history.loading) sec.append(h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("loading")));
      else if (history.error) sec.append(h("div",{}, empty(t("err.load")),
        h("button",{type:"button",class:"btn ghost small",style:"margin-top:10px",onclick:()=>{ carKmHistories.delete(car.id); loadCarKmHistory(car.id); render(); }}, t("bg.retry"))));
      else if (!history.readings.length) sec.append(empty(t("car.kmNone")));
      const readings = history.readings;
      readings.forEach(l => {
        const open = () => {
          if (!ro()){ carSeen(l); v.mode = "log"; v.logId = l.id; v.from = "km"; render(); }
          else if (l.source_id) go({name:"source", id:l.source_id, from:{name:"car", id:car.id, mode:"sec", sec:"km"}});
        };
        const row = [
          h("span",{class:"srcthumb"}, svg(ICON.car)),
          h("span",{class:"srcmeta"}, h("b",{}, ltr(carNum(l.km) + " km")),
            h("small",{}, [l.day ? carDate(l.day) : "", l.title || (l.kind ? t("car.k." + l.kind) : "")].filter(Boolean).join(" · "))),
          !ro() || l.source_id ? svg(ICON.next) : null,
        ];
        sec.append(!ro() || l.source_id
          ? carRow(h("button",{type:"button",class:"srcrow",onclick:open}, ...row), l, [ltr(carNum(l.km) + " km"), l.day ? carDate(l.day) : "", l.title || (l.kind ? t("car.k." + l.kind) : "")].filter(Boolean).join(" · "), open)
          : h("div",{class:"srcrow"}, ...row));
      });
      return h("div",{}, top, head(t("car.km")), h("p",{class:"note",style:"margin:4px 0 0"}, name), sec);
    }
    if (v.sec === "stk") return carStkSection(v, car, top, head, name);
    if (v.sec === "vignette"){
      const entries = logs.filter(l => l.kind === "znamka" && l.day).sort((a, b) => (b.day || "").localeCompare(a.day || ""));
      const latestValidity = [...entries.map(l => l.info?.validUntil), car.vig_until].filter(Boolean).sort().at(-1) || "";
      const plate = String(car.plate || "").trim();
      const openEntry = l => {
        if (!ro()){ carSeen(l); v.mode = "log"; v.logId = l.id; v.from = "vignette"; render(); }
        else if (l.source_id) go({name:"source", id:l.source_id, from:{name:"car", id:car.id, mode:"sec", sec:"vignette"}});
      };
      return h("div",{}, top, head(t("car.vig")), h("p",{class:"note",style:"margin:4px 0 0"}, name),
        h("section",{class:"sec rcbox carvigbox"},
          h("div",{class:"rcrow"}, h("span",{class:"muted"}, t("car.vigUntil")), h("b",{}, latestValidity ? carDate(latestValidity) : t("car.fill"))),
          plate ? h("div",{class:"carvigplate"},
            h("span",{}, t("car.plate") + ": ", h("b",{}, plate)),
            h("button",{type:"button",class:"chiplink",onclick:()=>copyText(plate, t("car.plateCopied"))}, t("car.plateCopy"))) :
            h("p",{class:"note"}, t("car.plateMissing")),
          h("div",{class:"carviglinks"},
            h("a",{class:"btn ghost small",href:"https://edalnice.cz/",target:"_blank",rel:"noopener"}, t("car.vigBuy")),
            h("a",{class:"btn ghost small",href:"https://edalnice.cz/",target:"_blank",rel:"noopener"}, t("car.vigCheck")))),
        h("div",{class:"carsechead carvighead"}, h("h2",{class:"subhead"}, t("car.vigHistory"))),
        entries.length ? h("section",{class:"sec rcbox"},
          ...entries.map(l => {
            const title = l.title || t("car.vig");
            const detail = [carDate(l.day), l.info?.validUntil ? t("car.vigUntilDate", carDate(l.info.validUntil)) : "", l.price != null ? carMoney(l.price, l.currency) : ""].filter(Boolean).join(" · ");
            const content = [h("span",{class:"srcmeta"}, h("b",{}, title), h("small",{}, detail)), !ro() || l.source_id ? svg(ICON.next) : null];
            return !ro() || l.source_id
              ? carRow(h("button",{type:"button",class:"srcrow",onclick:()=>openEntry(l)}, ...content), l, title, () => openEntry(l))
              : h("div",{class:"srcrow"}, ...content);
          })) : h("p",{class:"muted",style:"font-size:15px;line-height:1.45;margin:6px 0 0"}, t("car.vigHistoryEmpty")));
    }
    if (v.sec === "costs"){
      const y = td.slice(0, 4), yearAgo = addDays(td, -365);
      const now = carCosts(cars.logs, car.id, y + "-01-01");
      const all = carCosts(cars.logs, car.id, ""), year = carCosts(cars.logs, car.id, yearAgo);
      const kmLogs = cars.logs.filter(l => l.car_id === car.id && Number(l.km) > 0 && l.day >= yearAgo).sort((a, b) => a.day.localeCompare(b.day));
      const kmYear = kmLogs.length > 1 ? Number(kmLogs[kmLogs.length - 1].km) - Number(kmLogs[0].km) : 0;
      const expenses = logs.filter(l => l.day && l.price != null && l.kind !== "km" && l.kind !== "doklad" && Number.isFinite(Number(l.price)))
        .sort((a, b) => (b.day || "").localeCompare(a.day || ""));
      const pastByYear = new Map();
      expenses.filter(l => l.day.slice(0, 4) < y).forEach(l => {
        const year = l.day.slice(0, 4);
        if (!pastByYear.has(year)) pastByYear.set(year, []);
        pastByYear.get(year).push(l);
      });
      const pastYears = [...pastByYear.keys()].sort((a, b) => b.localeCompare(a));
      let hiddenPast = false;
      try{ hiddenPast = localStorage.getItem("aloiz-car-cost-history-hidden:" + car.id) === "1"; }catch{}
      const togglePast = () => {
        hiddenPast = !hiddenPast;
        try{ localStorage.setItem("aloiz-car-cost-history-hidden:" + car.id, hiddenPast ? "1" : "0"); }catch{}
        render();
      };
      const row = (lab, val, strong=false) => h("div",{class:"rcrow"}, strong ? h("b",{}, lab) : h("span",{class:"muted"}, lab), h("b",{}, val));
      const expenseRow = l => {
        const rawTitle = String(l.info?.part || l.title || "").trim().replace(/\s+/g, " ");
        const title = (rawTitle || t("car.k." + l.kind)).split(" ").slice(0, 3).join(" ")
          .replace(/\s+(?:a|na|do|z|s|v|k|u)$/i, "") || t("car.k." + l.kind);
        const open = () => {
          if (!ro()){ carSeen(l); v.mode = "log"; v.logId = l.id; v.from = "costs"; render(); }
          else if (l.source_id) go({name:"source", id:l.source_id, from:{name:"car", id:car.id, mode:"sec", sec:"costs"}});
        };
        const content = [
          h("span",{class:"srcmeta"}, h("b",{}, title), h("small",{}, carDate(l.day))),
          h("b",{class:"carcostprice"}, carMoney(l.price, l.currency)),
          !ro() || l.source_id ? svg(ICON.next) : null,
        ];
        return !ro() || l.source_id
          ? carRow(h("button",{type:"button",class:"srcrow carcostitem",onclick:open}, ...content), l, title, open)
          : h("div",{class:"srcrow carcostitem"}, ...content);
      };
      return h("div",{}, top, head(t("car.costs")), h("p",{class:"note",style:"margin:4px 0 0"}, name),
        all.sum > 0 ? h("div",{},
          now.sum > 0 ? h("section",{class:"sec rccostcurrent"},
            row(t("car.thisYear"), carMoney(now.sum), true),
            ...expenses.filter(l => l.day.slice(0, 4) === y).map(expenseRow)) : null,
          pastYears.length ? h("div",{class:"carcosthead"},
            h("h2",{class:"subhead"}, t("car.history")),
            h("button",{type:"button",class:"iconbtn bare eyebtn","aria-label":t(hiddenPast ? "nodate.show" : "nodate.hide"),
              title:t(hiddenPast ? "nodate.show" : "nodate.hide"),"aria-pressed":String(hiddenPast),onclick:togglePast},
              svg(hiddenPast ? ICON.eyeOff : ICON.eye))) : null,
          pastYears.length && !hiddenPast ? h("section",{class:"sec rcbox carcosthistory"},
            ...pastYears.map(yr => {
              const yearLogs = pastByYear.get(yr);
              const sum = yearLogs.reduce((total, l) => total + Number(l.price), 0);
              return h("div",{class:"carcostyear"},
                h("div",{class:"carcostyearhead"}, h("b",{}, yr), h("b",{}, carMoney(sum))),
                ...yearLogs.map(expenseRow));
            })) : null,
          h("section",{class:"sec rcbox"}, row(t("car.total"), carMoney(all.sum), true),
          kmYear > 500 && year.sum > 0 ? row(t("car.perKm"), carMoney(Math.round(year.sum / kmYear * 100) / 100)) : null)) : empty(t("car.costsNone")));
    }
    // Servisy a obchody: kde se co dělalo a koupilo, odkaz na web, telefon, mapa
    const shops = carShops(logs);
    if (!shops.length) sec.append(empty(t("car.shopsNone")));
    shops.forEach(s => sec.append(h("div",{class:"carshop"},
      h("div",{class:"carshophead"}, h("span",{class:"srcthumb"}, carLogo(s.log)), h("span",{class:"srcmeta"}, h("b",{}, s.name), h("small",{}, t("car.lastVisit", carDate(s.last))))),
      h("div",{class:"carbtns"},
        s.web ? h("a",{class:"btn ghost small",href:"https://" + s.web,target:"_blank",rel:"noopener"}, svg(ICON.globe), t("car.order")) : null,
        s.phone ? h("a",{class:"btn ghost small",href:"tel:" + s.phone.replace(/\s/g, "")}, t("car.call")) : null,
        s.address || s.name ? h("a",{class:"btn ghost small",href:"https://mapy.cz/zakladni?q=" + encodeURIComponent([s.name, s.address].filter(Boolean).join(", ")),target:"_blank",rel:"noopener"}, svg(ICON.pin), t("car.nav")) : null))));
    return h("div",{}, top, head(t("car.shops")), h("p",{class:"note",style:"margin:4px 0 0"}, name), sec);
  }
  // Díl nebo věc ze záznamu: název od AI (info.part), u nákupu pneumatik „Pneumatiky“, u ostatních nákupů popis
  const partName = l => String(l.info?.part || (l.kind === "pneu" ? t("car.k.pneu") : l.kind === "jine" ? l.title : "") || "").trim();
  function carParts(logs){
    const by = new Map();
    for (const l of [...logs].sort((a, b) => (b.day || "").localeCompare(a.day || ""))){
      const name = partName(l); if (!name) continue;
      const key = plain(name);
      if (!by.has(key)) by.set(key, {key, name: name.charAt(0).toLocaleUpperCase() + name.slice(1), list: []});
      by.get(key).list.push(l);
    }
    return [...by.values()].sort((a, b) => (b.list[0].day || "").localeCompare(a.list[0].day || ""));
  }
  // Jeden díl: všechny nákupy (nejnovější nahoře), kde a za kolik, Objednat znovu, Navigovat, Doklad
  function carPart(v, car){
    const back = () => { v.mode = "sec"; v.sec = "parts"; render(); };
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span"));
    const p = carParts(cars.logs.filter(l => l.car_id === car.id)).find(x => x.key === v.part);
    if (!p) return h("div",{}, top, h("p",{class:"empty"}, t("rc.gone")));
    const edit = l => { carSeen(l); v.mode = "log"; v.logId = l.id; v.from = "part"; render(); };
    const carPartRow = (l, el) => carRow(el, l, (l.title || p.name) + " · " + carDate(l.day), () => edit(l));
    return h("div",{}, top, h("h1",{class:"h",style:"margin-top:12px"}, p.name),
      h("section",{class:"sec"}, ...p.list.map(l => carPartRow(l, h("div",{class:"carshop"},
        h("div",{class:"carshophead"}, h("span",{class:"srcthumb"}, carLogo(l)),
          h("span",{class:"srcmeta"}, h("b",{style:"white-space:normal"}, l.title || p.name),
            h("small",{}, carDate(l.day), ...(l.shop ? [" · ", h("b",{class:"rcshopname"}, l.shop)] : []), l.price != null ? " · " + carMoney(l.price, l.currency) : ""))),
        h("div",{class:"carbtns"},
          l.web ? h("a",{class:"btn ghost small",href:"https://" + l.web,target:"_blank",rel:"noopener"}, svg(ICON.globe), t("car.order")) : null,
          l.address ? h("a",{class:"btn ghost small",href:"https://mapy.cz/zakladni?q=" + encodeURIComponent([l.shop, l.address].filter(Boolean).join(", ")),target:"_blank",rel:"noopener"}, svg(ICON.pin), t("car.nav")) : null,
          l.source_id ? h("button",{class:"btn ghost small",onclick:()=>go({name:"source", id:l.source_id, from:{name:"car", id:car.id, mode:"part", part:p.key}})}, svg(ICON.file), t("car.doc")) : null,
          ro() ? null : h("button",{class:"btn ghost small",onclick:()=>edit(l)}, svg(ICON.pen), t("rc.edit"))))))));
  }
  // Účtenku za díl do auta jde přidat i ručně z detailu účtenky (starší účtenky, nebo když ji AI do auta nedala)
  async function receiptToCar(r){
    if (!cars) await loadCars();
    if (!cars || cars.error) { toast(t("car.off")); return; }
    const car = cars.list.length === 1 ? cars.list[0] : null;
    const row = {car_id: car?.id || null, source_id: r.source_id || null, kind: "jine", day: r.bought || null, title: (r.product || r.shop || "").slice(0, 140),
      price: r.total ?? null, currency: r.currency || "CZK", shop: r.shop || "", web: r.shop_logo || "", address: r.shop_address || "",
      info: {part: (r.product || "").slice(0, 60), receipt: r.id}};
    const res = await supabase.from("car_log").insert(row).select("*").single();
    if (res.error){ toast(t("err.saveShort")); return; }
    cars.logs.unshift(res.data); ownRecord(res.data.id);
    toast(t("car.saved", 1), {label:t("rc.show"), fn:()=>go({name:"car", ...(car ? {id: car.id} : {})})});
    render();
  }
  const inCar = r => !!cars && !cars.error && cars.logs.some(l => (r.source_id && l.source_id === r.source_id) || l.info?.receipt === r.id);
  // Logo servisu nebo obchodu podle webu (jako u účtenek, /api/logo), jinak ikona auta
  function carLogo(l){
    if (!l.web) return svg(ICON.car);
    return h("img",{class:"rclogo",src:"/api/logo?v=4&d=" + encodeURIComponent(l.web),alt:"",loading:"lazy",onerror:e=>e.target.replaceWith(svg(ICON.car))});
  }
  const carInp = (id, val, type="text", extra={}) => h("input",{id, type, value: val ?? "", ...extra});
  const carVal = id => document.getElementById(id)?.value ?? "";
  const carNumVal = id => { const s = String(carVal(id)).replace(/\s/g, "").replace(",", "."); return s === "" || !isFinite(Number(s)) ? null : Number(s); };
  const carLogDraftKey = (car, l) => `aloiz-car-log-draft:${session?.user?.id || "anonymous"}:${car?.id || ""}:${l?.id || "new"}`;
  function readCarLogDraft(key){
    try{
      const draft = JSON.parse(sessionStorage.getItem(key) || "null");
      return draft && typeof draft === "object" && !Array.isArray(draft) ? draft : {};
    }catch{ return {}; }
  }
  function saveCarLogDraft(key){
    const draft = {};
    for (const id of ["cl-car","cl-kind","cl-day","cl-valid-until","cl-title","cl-part","cl-km","cl-price","cl-season","cl-oil","cl-shop","cl-web","cl-phone","cl-address","cl-note"]){
      const el = document.getElementById(id);
      if (el) draft[id] = id === "cl-oil" ? el.checked : el.value;
    }
    try{ sessionStorage.setItem(key, JSON.stringify(draft)); }catch{}
  }
  function clearCarLogDraft(car, l){
    try{ sessionStorage.removeItem(carLogDraftKey(car, l)); }catch{}
  }
  function carForm(v, car){
    const back = () => { v.mode = ""; v.del = false; render(); };
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span"));
    const c = car || {name:"", plate:"", model:"", oil_km:15000, oil_months:12, mounted:"", tires:{}, registry_country:defaultRegistryCountry()};
    const registryCountry = carCountry(c);
    const registryNote = h("p",{class:"note full",style:"margin:0"}, registryCountry === "CZ" ? t("car.registryCzech") : t("car.registryManual"));
    const registryCheckButton = h("button",{type:"button",class:"btn primary small",hidden:true,onclick:()=>saveCar(v, car)}, t("car.registrySaveCheck"));
    const updateRegistryControls = () => {
      const country = document.getElementById("car-registry-country")?.value;
      const vin = document.getElementById("car-vin")?.value.trim();
      registryNote.textContent = country === "CZ" ? t("car.registryCzech") : t("car.registryManual");
      registryCheckButton.hidden = country !== "CZ" || !vin;
    };
    const registryCountrySelect = h("select",{id:"car-registry-country",onchange:updateRegistryControls},
      [["CZ", t("car.countryCZ")], ["OTHER", t("car.countryOther")]]
        .map(([value, label]) => h("option",{value, selected:registryCountry === value}, label)));
    const vinInput = () => carInp("car-vin", c.vin || "", "text", {
      autocapitalize:"characters", maxlength:17, oninput:updateRegistryControls,
    });
    let mounted = car ? mountedOf(c, cars.logs) : "";
    const mountedInput = h("input",{type:"hidden",id:"car-mounted",value:mounted});
    const seasonButtons = {};
    const seasonToggle = s => seasonButtons[s] = h("button",{
      type:"button",class:"car-season-toggle","aria-pressed":String(mounted === s),
      "aria-label":seasonName(s, true) + " " + t("car.onCar"),
      onclick:() => {
        mounted = s;
        mountedInput.value = s;
        for (const season of ["summer","winter"]) seasonButtons[season].setAttribute("aria-pressed", String(mounted === season));
      },
    }, h("span",{},t("car.onCar")), h("span",{class:"car-season-switch","aria-hidden":"true"}, h("i")));
    const carDateField = (label, id, value) => h("div",{class:"car-date-field"},
      h("label",{for:id},label), carInp(id, value, "date", {"aria-label":label}));
    // Olej se hlídá jen podle jednoho údaje (uživatel 22. 12.). Starší auto má oba: nabídne se km, když je z čeho počítat, jinak měsíce
    const kmWorks = () => !car || !!oilDue({...c, oil_months:0}, cars.logs, todayIso())?.km;
    let oilUnit = c.oil_months > 0 && (!c.oil_km || !kmWorks()) ? "months" : "km";
    const oilValues = {km:c.oil_km || 15000, months:c.oil_months || 12};
    const oilValue = carInp("car-oil-value", oilValues[oilUnit], "number", {inputmode:"numeric", min:1});
    const oilUnitInput = h("input",{type:"hidden",id:"car-oil-unit",value:oilUnit});
    const oilUnitButtons = {};
    const setOilUnit = unit => {
      oilValues[oilUnit] = carNumVal("car-oil-value") || oilValues[oilUnit];
      oilUnit = unit;
      oilUnitInput.value = unit;
      oilValue.value = oilValues[unit];
      for (const key of ["km","months"]) oilUnitButtons[key].setAttribute("aria-pressed", String(key === unit));
    };
    const oilUnitButton = (unit, label) => oilUnitButtons[unit] = h("button",{
      type:"button","aria-pressed":String(oilUnit === unit),onclick:()=>setOilUnit(unit),
    },label);
    const oilField = h("div",{class:"full car-oil-field"},
      h("label",{for:"car-oil-value"},t("car.oilInterval")),
      h("div",{class:"car-oil-control"},oilValue,
        h("div",{class:"car-oil-units","role":"group","aria-label":t("car.oilInterval")},
          oilUnitButton("km","km"),oilUnitButton("months",t("car.oilMonthsShort")))),oilUnitInput);
    const tire = (s) => h("div",{class:"fields"},
      h("div",{class:"full car-tire-head"}, h("div",{class:"subhead"},seasonName(s, true)), seasonToggle(s)),
      field(t("car.size"), carInp("car-" + s + "-size", c.tires?.[s]?.size || "", "text", {placeholder:"205/55 R16"})),
      field(t("car.dot"), carInp("car-" + s + "-dot", c.tires?.[s]?.dot || "", "number", {inputmode:"numeric", min:1990, max:2100})),
      field(t("car.depth"), carInp("car-" + s + "-depth", c.tires?.[s]?.depth ?? "", "number", {inputmode:"decimal", step:"0.5"})),
      carDateField(t("car.bought"), "car-" + s + "-bought", c.tires?.[s]?.bought || ""));
    return h("div",{class:"car-form"}, top,
      h("h1",{class:"h",style:"margin-top:12px"}, car ? t("car.edit") : t("car.new")),
      h("div",{class:"fields"},
        field(t("car.name"), carInp("car-name", c.name, "text", {placeholder:"Octavia"}), true),
        field(t("car.plate"), carInp("car-plate", c.plate, "text", {autocapitalize:"characters"})),
        field(t("car.model"), carInp("car-model", c.model)),
        field(t("car.registryCountry"), registryCountrySelect, true),
        registryNote,
        // VIN, rok výroby, koupeno: jen se spuštěným auto-vin.sql (u nového auta podle toho, jestli to mají ostatní)
        vinOn(c) ? field(t("car.vin"), vinInput(), true) : null,
        vinOn(c) ? h("div",{class:"full car-registry-action"}, registryCheckButton) : null,
        vinOn(c) ? field(t("car.made"), carInp("car-made", c.made || "", "number", {inputmode:"numeric", min:1950, max:2100})) : null,
        vinOn(c) ? carDateField(t("car.boughtCar"), "car-bought", c.bought || "") : null,
        carDateField(t("car.stkUntil"), "car-stk", c.stk_until || ""),
        carDateField(t("car.insUntil"), "car-ins", c.ins_until || ""),
        carDateField(t("car.vigUntil"), "car-vig", c.vig_until || ""),
        mountedInput,
        oilField),
      tire("summer"), tire("winter"),
      h("div",{class:"car-form-actions"},
        h("div",{class:"car-form-main-actions"},
          h("button",{class:"btn primary",onclick:()=>saveCar(v, car)}, t("car.save")),
          h("button",{class:"btn ghost",onclick:back}, t("cancel"))),
        car ? h("button",{class:"btn ghost car-delete",onclick:()=>delCar(v, car)}, svg(ICON.trash), v.del ? t("car.delCarSure") : t("car.delCar")) : null));
  }
  // Kdy na olej: podle měsíců datum, jen podle km stav tachometru a odhad, kdy na něj auto dojede
  function oilText(car, oil){
    if (!oil) return t("car.oilNone");
    if (Number(car.oil_months ?? 12) > 0 && oil.date) return t("car.oilDue", carDate(oil.date), oil.km ? carNum(oil.km) : "");
    return oil.km ? t("car.oilAtKm", carNum(oil.km), oil.date ? carDate(oil.date) : "") : t("car.oilKmMissing");
  }
  const vinOn = c => "vin" in c || cars.list.some(x => "vin" in x);
  async function saveCar(v, car){
    const tires = {...(car?.tires || {})};
    for (const s of ["summer","winter"]){
      const x = {...(tires[s] || {}), size: carVal("car-" + s + "-size").trim().slice(0, 30), dot: carNumVal("car-" + s + "-dot"), depth: carNumVal("car-" + s + "-depth"), bought: carVal("car-" + s + "-bought") || ""};
      tires[s] = x;
    }
    const mounted = carVal("car-mounted");
    const oilUnit = carVal("car-oil-unit"), oilValue = Math.round(carNumVal("car-oil-value") || 0);
    if (oilValue < 1){ toast(t("car.oilNeed")); document.getElementById("car-oil-value")?.focus(); return; }
    const patch = {name: carVal("car-name").trim().slice(0, 60), plate: carVal("car-plate").trim().toUpperCase().slice(0, 20), model: carVal("car-model").trim().slice(0, 60),
      stk_until: carVal("car-stk") || null, ins_until: carVal("car-ins") || null, vig_until: carVal("car-vig") || null,
      registry_country: carVal("car-registry-country") || defaultRegistryCountry(),
      oil_km: oilUnit === "km" ? oilValue : 0, oil_months: oilUnit === "months" ? oilValue : 0, tires,
      ...(document.getElementById("car-vin") ? {vin: carVal("car-vin").replace(/\s/g, "").toUpperCase().slice(0, 17), made: carNumVal("car-made") ? Math.round(carNumVal("car-made")) : null, bought: carVal("car-bought") || null} : {})};
    // Co je na autě: jen když to rodič změnil, jinak platí servisní kniha
    if (!car || mounted !== mountedOf(car, cars.logs)){ patch.mounted = mounted; patch.mounted_day = todayIso(); }
    let savedCar = car;
    if (car){
      const r = await supabase.from("cars").update(patch).eq("id", car.id);
      if (r.error){ toast(t("err.saveShort")); return; }
      Object.assign(car, patch);
    } else {
      if (!patch.name) patch.name = patch.model || patch.plate || t("car.defName");
      const r = await supabase.from("cars").insert(patch).select("*").single();
      if (r.error){ toast(t("err.saveShort")); return; }
      cars.list.push(r.data); v.id = r.data.id;
      savedCar = r.data;
      // Záznamy, které čekaly na auto, a je teď jediné: patří jemu
      if (cars.list.length === 1) for (const l of cars.logs.filter(x => !x.car_id)) await carAssign(l, r.data);
    }
    v.mode = ""; await carSync(); toast(t("saved")); render();
    if (savedCar?.registry_country === "CZ" && savedCar.vin) await refreshCarRegistry(savedCar);
  }
  async function delCar(v, car){
    if (!v.del){ v.del = true; render(); setTimeout(() => { if (v.del){ v.del = false; if (view === v) render(); } }, 4000); return; }
    const r = await supabase.from("cars").delete().eq("id", car.id);
    if (r.error){ toast(t("err.saveShort")); return; }
    // Nesplněné připomínky auta pryč
    const ids = Object.values(car.tasks || {}).map(x => String(x).split("|")[0]);
    const before = state.items.length;
    state.items = state.items.filter(i => !(ids.includes(i.id) && !i.done));
    if (state.items.length !== before) await save();
    cars.list = cars.list.filter(c => c !== car); cars.logs = cars.logs.filter(l => l.car_id !== car.id);
    v.mode = ""; v.del = false; v.id = cars.list[0]?.id || ""; toast(t("car.deleted")); render();
  }
  // Po uložení nebo zpět: tam, odkud se záznam otevřel (Servisní kniha, náklady, historie km, díl)
  const carBackFromLog = (v, car, l) => { if (car || l) clearCarLogDraft(car, l); v.del = false; if (v.from === "check"){ v.from = ""; view = {name:"check"}; return; } if (v.from === "book" || v.from === "km" || v.from === "costs" || v.from === "vignette" || v.from === "stk"){ if (v.from === "km" && car) carKmHistories.delete(car.id); v.mode = "sec"; v.sec = v.from; } else if (v.from === "part") v.mode = "part"; else v.mode = ""; v.from = ""; };
  function carLogForm(v, car, l){
    const back = () => { carBackFromLog(v, car, l); render(); };
    const top = header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span"));
    const base = l || {kind:v.from === "km" ? "km" : v.from === "vignette" ? "znamka" : "servis", oil:false, day:"", km:null, title:"", price:null, currency:"CZK", shop:"", web:"", phone:"", address:"", season:"", note:""};
    const draftKey = carLogDraftKey(car, l), draft = readCarLogDraft(draftKey);
    if (v.mk && v.carry !== undefined) draft["cl-title"] = v.carry;
    const value = (id, fallback) => draft[id] ?? fallback;
    const changeLogForm = e => {
      saveCarLogDraft(draftKey);
      if (v.mk) v.carry = document.getElementById("cl-title")?.value;
      if (e.target?.id === "cl-kind"){
        const validityField = document.getElementById("cl-vig-validity");
        if (validityField) validityField.hidden = e.target.value !== "znamka";
      }
    };
    return h("div",{}, v.mk ? null : top,
      v.mk ? null : h("h1",{class:"h",style:"margin-top:12px"}, l ? (l.title || t("car.k." + l.kind)) : (v.from === "km" ? t("car.kmAdd") : v.from === "vignette" ? t("car.vigAdd") : t("car.logAdd"))),
      h("div",{class:"fields",oninput:()=>{ saveCarLogDraft(draftKey); if (v.mk) v.carry = document.getElementById("cl-title")?.value; },onchange:changeLogForm},
        cars.list.length > 1 ? field(t("car.title"), h("select",{id:"cl-car"}, cars.list.map(c => h("option",{value:c.id, selected:value("cl-car", l?.car_id || car?.id) === c.id}, c.name || c.plate || t("car.defName")))), true) : null,
        field(t("car.kind"), h("select",{id:"cl-kind"}, CAR_KINDS.map(k => h("option",{value:k, selected:value("cl-kind", base.kind) === k}, t("car.k." + k))))),
        field(t("car.date"), carInp("cl-day", value("cl-day", base.day || ""), "date")),
        h("div",{class:"full",id:"cl-vig-validity",hidden:value("cl-kind",base.kind) !== "znamka"},
          field(t("car.vigUntil"), carInp("cl-valid-until", value("cl-valid-until", base.info?.validUntil || ""), "date"), true)),
        field(t("car.what"), carInp("cl-title", value("cl-title", base.title)), true),
        field(t("car.part"), carInp("cl-part", value("cl-part", base.info?.part || ""), "text", {placeholder:t("car.partPh")}), true),
        field(t("car.kmF"), carInp("cl-km", value("cl-km", base.km ?? ""), "number", {inputmode:"numeric"})),
        field(t("car.price"), carInp("cl-price", value("cl-price", base.price ?? ""), "number", {inputmode:"decimal", step:"0.01"})),
        field(t("car.season"), h("select",{id:"cl-season"}, ["", "summer", "winter"].map(s => h("option",{value:s, selected:value("cl-season", base.season) === s}, s ? t("car." + s) : "–")))),
        h("label",{class:"full rclinechk"}, h("input",{type:"checkbox",id:"cl-oil",checked:!!value("cl-oil", base.oil)}), h("span",{}, t("car.oilChk"))),
        field(t("car.shop"), carInp("cl-shop", value("cl-shop", base.shop)), true),
        field(t("car.web"), carInp("cl-web", value("cl-web", base.web), "text", {placeholder:"autoservis.cz", inputmode:"url", autocapitalize:"off"})),
        field(t("car.phone"), carInp("cl-phone", value("cl-phone", base.phone), "tel")),
        field(t("car.address"), carInp("cl-address", value("cl-address", base.address)), true),
        field(t("car.note"), h("textarea",{id:"cl-note",rows:2}, value("cl-note", base.note || "")), true)),
      v.mk ? null : h("div",{style:"display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"},
        h("button",{class:"btn primary",onclick:()=>saveCarLog(v, car, l)}, t("car.save")),
        h("button",{class:"btn ghost",onclick:back}, t("cancel")),
        l?.source_id ? h("button",{class:"btn ghost",onclick:()=>go({name:"source", id:l.source_id, from:{name:"car", id:car?.id || ""}})}, svg(ICON.file), t("car.doc")) : null,
        l ? h("button",{class:"btn ghost",onclick:()=>delCarLog(v, car, l)}, svg(ICON.trash), v.del ? t("car.delSure") : t("car.del")) : null));
  }
  async function saveCarLog(v, car, l){
    const carId = carVal("cl-car") || car?.id || null;
    if (!carId){ toast(t("car.add")); return; }
    const patch = {car_id: carId, kind: carVal("cl-kind") || "servis", day: carVal("cl-day") || null, title: carVal("cl-title").trim().slice(0, 140),
      km: carNumVal("cl-km") != null ? Math.round(carNumVal("cl-km")) : null, price: carNumVal("cl-price"), season: carVal("cl-season"),
      oil: !!document.getElementById("cl-oil")?.checked, shop: carVal("cl-shop").trim().slice(0, 80), web: rcDomain(carVal("cl-web")),
      phone: carVal("cl-phone").trim().slice(0, 20), address: carVal("cl-address").trim().slice(0, 200), note: carVal("cl-note").trim().slice(0, 500),
      info: {...(l?.info || {}), part: carVal("cl-part").trim().slice(0, 60)}};
    const validUntil = document.getElementById("cl-valid-until")?.value || "";
    if (patch.kind === "znamka"){
      if (validUntil) patch.info.validUntil = validUntil;
      else delete patch.info.validUntil;
    }
    if (l?.checked === false && !l.approval_required) patch.checked = true;
    let savedLog = l;
    if (l){
      const r = await supabase.from("car_log").update(patch).eq("id", l.id);
      if (r.error){ toast(t("err.saveShort")); return; }
      Object.assign(l, patch); savedLog = l;
    } else {
      const r = await supabase.from("car_log").insert(patch).select("*").single();
      if (r.error){ toast(t("err.saveShort")); return; }
      cars.logs.unshift(r.data); savedLog = r.data;
    }
    let carSaveFailed = false;
    if (car && savedLog?.kind === "znamka"){
      const carPatch = carPatchFrom(car, savedLog);
      if (Object.keys(carPatch).length){
        const r = await supabase.from("cars").update(carPatch).eq("id", car.id);
        if (r.error){ console.warn(r.error); carSaveFailed = true; }
        else Object.assign(car, carPatch);
      }
    }
    if (v.mk){ clearCarLogDraft(cars.list[0], null); await carSync(); toast(t(carSaveFailed ? "err.saveShort" : "saved")); if (view === v) go(mkHome(v)); return; }
    carBackFromLog(v, car, l); await carSync(); toast(carSaveFailed ? t("err.saveShort") : t("saved")); render();
  }
  async function delCarLog(v, car, l){
    if (!v.del){ v.del = true; render(); setTimeout(() => { if (v.del){ v.del = false; if (view === v) render(); } }, 4000); return; }
    const r = await supabase.from("car_log").delete().eq("id", l.id);
    if (r.error){ toast(t("err.saveShort")); return; }
    carLogGone([l.id]);
    carBackFromLog(v, car, l); await carSync(); toast(t("car.deleted")); render();
  }
  // Upozornění „Zapsal jsem to do auta“ otevře Auto (/?auto=1)
  function openCarUrl(){
    if (!/[?&]auto=1/.test(location.search)) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    cars = null; go({name:"car"}); return true;
  }

  // „Zapsal jsem to do Kroniky / do Výdajů“: den v Kronice (/?kronika=RRRR-MM-DD) a měsíc ve Výdajích (/?vydaje=RRRR-MM)
  function openChronUrl(){
    const m = /[?&]kronika=([\d-]+)/.exec(location.search); if (!m) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    if (/^\d{4}-\d{2}-\d{2}$/.test(m[1])){ loadChron(); go({name:"chronday", day:m[1], from:{name:"chron"}}); } else openChron();
    return true;
  }
  function openExpUrl(){
    const m = /[?&]vydaje=([\d-]+)/.exec(location.search); if (!m) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    exData = null; go({name:"exp", tab:"list", ...(/^\d{4}-\d{2}$/.test(m[1]) ? {month:m[1]} : {})}); return true;
  }

  // Klávesnice překryje spodek obrazovky, aniž by se stránka zmenšila: hlavní tlačítko (Uložit…) vyjede nad ni (uživatel 29. 12.).
  // Spodní lišta a „+ Přidat“ u seznamů zůstávají dole, jinak by při hledání zakrývaly výsledky.
  const vv = window.visualViewport;
  let kbOn = false, kbTick = 0, kbTimers = [];
  function kbPlace(){
    const root = document.documentElement, on = !!vv && Math.abs(vv.scale - 1) < .05 && window.innerHeight - vv.height > 120, first = fabEl.querySelector(".btn.primary")?.firstChild;
    root.classList.toggle("kb", on); root.classList.toggle("kbup", on && !!first && first.nodeName.toLowerCase() !== "svg" && !fabEl.classList.contains("hasbar"));
    root.style.setProperty("--kb", (on ? Math.max(0, Math.round(window.innerHeight - vv.offsetTop - vv.height)) : 0) + "px");
    root.style.setProperty("--kbtop", (on ? Math.max(0, Math.round(vv.offsetTop)) : 0) + "px"); // okna (.dlgwrap) se srovnají do místa nad klávesnicí
    kbOn = on;
  }
  // Pole, do kterého se píše, i poznámka hned pod ním nesmí zůstat pod tlačítkem
  function kbShow(){
    const el = document.activeElement, root = document.documentElement;
    if (kbOn && el?.matches?.("input,textarea") && el.closest(".dlg")){ el.scrollIntoView({block:"nearest"}); return; }
    if (!root.classList.contains("kbup") || !el?.matches?.("input,textarea") || !appEl.contains(el)) return;
    const r = el.getBoundingClientRect(), over = r.bottom - (fabEl.getBoundingClientRect().top - 44), room = r.top - vv.offsetTop - 12;
    if (over > 0 && room > 0) window.scrollBy(0, Math.min(over, room));
  }
  if (vv){
    const later = () => { cancelAnimationFrame(kbTick); kbTick = requestAnimationFrame(kbPlace); };
    // Klávesnice vyjíždí postupně a prohlížeč mezitím posouvá stránku sám: pole se srovná, až se to ustálí
    const settle = () => { kbTimers.forEach(clearTimeout); kbTimers = [120, 450].map(ms => setTimeout(() => { kbPlace(); kbShow(); }, ms)); };
    vv.addEventListener("resize", () => { later(); settle(); }, {signal}); vv.addEventListener("scroll", later, {signal});
    document.addEventListener("focusin", () => { if (kbOn) settle(); }, {signal});
  }

  // Okno s rozepsaným textem se klepnutím vedle, Esc ani systémovým Zpět (closeLayer) nezavře bez ptaní (uživatel 30. 12.).
  // Platí samo pro každé .dlgwrap s textovým polem a hlavním tlačítkem; data-live = okno, které zapisuje rovnou při psaní.
  const dlgOrig = new WeakMap();
  const dlgText = el => el?.matches?.("textarea,input:not([type=search],[type=checkbox],[type=radio],[type=file],[type=date],[type=time])");
  const dlgDirty = ov => !ov.dataset.live && !!ov.querySelector(".dlgbtns .btn.primary") && [...(dlgOrig.get(ov) || [])].some(([el, val]) => el.value.trim() !== val.trim());
  let dlgAsk = null; // otevřená otázka „Uložit změny?“ nad oknem
  function askDlgLeave(ov){
    const close = () => { dlgAsk = null; q.classList.add("out"); setTimeout(() => q.remove(), 180); };
    const q = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === q) close(); }},
      h("div",{class:"dlg",role:"alertdialog","aria-modal":"true","aria-labelledby":"dl-h"},
        h("div",{class:"dlgico"}, svg(ICON.pen)),
        h("div",{class:"dlgq",id:"dl-h"}, t("edit.leaveQ")),
        h("div",{class:"dlgbtns"},
          h("button",{class:"btn primary",onclick:()=>{ close(); ov.querySelector(".dlgbtns .btn.primary")?.click(); }}, t("save")),
          h("button",{class:"btn ghost",onclick:()=>{ close(); dlgOrig.delete(ov); ov.click(); }}, t("edit.leaveNo")))));
    dlgAsk = {close};
    document.body.append(q);
    q.querySelector(".btn.primary").focus();
  }
  document.addEventListener("focusin", e => { const ov = dlgText(e.target) && e.target.closest(".dlgwrap"); if (!ov) return;
    if (!dlgOrig.has(ov)) dlgOrig.set(ov, new Map());
    const m = dlgOrig.get(ov); if (!m.has(e.target)) m.set(e.target, e.target.value); }, {signal});
  window.addEventListener("click", e => { const ov = e.target;
    if (ov.matches?.(".dlgwrap:not(.out)") && dlgDirty(ov)){ e.stopImmediatePropagation(); askDlgLeave(ov); } }, {capture:true, signal});
  window.addEventListener("keydown", e => { if (e.key !== "Escape" || pickOpen()) return;
    if (dlgAsk){ e.stopImmediatePropagation(); dlgAsk.close(); return; }
    const ov = [...document.querySelectorAll(".dlgwrap:not(.out)")].pop();
    if (ov && dlgDirty(ov)){ e.stopImmediatePropagation(); askDlgLeave(ov); } }, {capture:true, signal});

  function fab(){
    if (gest && barOn()){ fabWait = true; return; }
    fabEl.replaceChildren();
    const bar = barOn(), drawer = bar && drawerKeys().length > 0;
    if (!drawer) drawerOpen = false;
    fabEl.classList.toggle("open", drawerOpen);
    fabEl.classList.toggle("hasbar", bar); document.documentElement.classList.toggle("hasbar", bar);
    if (!session || loading) return;
    if (bar){ fabEl.append(...(drawer ? drawerEls() : []), tabBar()); return; }
    if (view.name === "welcome"){
      const done = (to) => { const n = document.getElementById("w-name"); const me = state.children.find(isSelf);
        if (n && me){ me.name = n.value.trim() || myName(); save(); } go(to); };
      fabEl.append(h("button",{class:"btn ghost",onclick:()=>done({name:"today"})},t("skip")),
        h("button",{class:"btn primary",style:"flex:1;max-width:220px",onclick:()=>{ done({name:"family"}); setTimeout(openAddMember, 50); }}, t("continue"), svg(ICON.next)));
      return;
    }
    if (view.name === "tour"){
      const last = tourIdx >= tourSlides().length - 1;
      fabEl.append(h("button",{class:"btn primary",style:"flex:1;max-width:300px",onclick:()=>tourStep(1)},
        last ? t("tour.start") : t("tour.next"), last ? null : svg(ICON.next)));
      return;
    }
    if (view.name === "join"){
      if (busy) return;
      fabEl.append(h("button",{class:"btn ghost",onclick:async()=>{ dropInvite();
          const fresh = await ensureSelf(); await syncMember();
          if (fresh){ tourIdx = 0; tourDir = 1; go({name:"tour"}); } else go({name:"today"}); }},t("join.no")),
        h("button",{class:"btn primary",style:"flex:1;max-width:300px",onclick:acceptInvite},t("join.yes")));
      return;
    }
    // Kronika: psát smí každý, kdo ji vidí, i kdo má v rodině jen čtení
    const wide = (label, fn) => h("button",{class:"btn primary",style:"flex:1;max-width:340px",disabled:!!view.busy,onclick:fn}, view.busy === "save" ? t("working") + "…" : label);
    if (view.name === "chronedit"){ if (chron && !chron.error) fabEl.append(wide(t("kr.save"), saveChronEntry)); return; }
    if (["chronio","expio","expask","expcats"].includes(view.name)) return;
    if (view.name === "explimit"){ if (exReady()) fabEl.append(wide(t("save"), saveExpLimit)); return; }
    if (view.name === "expone"){ if (exReady() && (!view.id || exData.list.some(m => m.id === view.id))) fabEl.append(wide(t("save"), saveExp)); return; }
    if (view.name === "exp"){ if (exReady()) fabEl.append(h("button",{class:"btn primary",onclick:exNew}, svg(ICON.plus), t("add"))); return; }
    if (view.name === "chronbook"){ fabEl.append(wide(t(view.id ? "save" : "kr.create"), saveChronBook)); return; }
    if (["chron","chronday"].includes(view.name)){
      if (chron && !chron.error && krAdd() && !(view.day > todayIso())) fabEl.append(h("button",{class:"btn primary",onclick:()=>krNew(view.day)}, svg(ICON.plus), t(view.name === "chronday" && krOfDay(view.day).length ? "kr.addToDay" : "kr.new")));
      return;
    }
    if (ro()) return; // jen ke čtení: nic nepřidává ani neukládá
    if (view.mk && ["sub","car","doc"].includes(view.name)){ if (view.name === "doc" ? view.d && !needConsent(view.d) : view.name !== "car" || cars?.list.length) fabEl.append(wide(t("save"), saveNewForm)); return; }
    if (view.name === "edit"){
      fabEl.append(h("button",{class:"btn primary",style:"flex:1;max-width:340px",onclick:saveEdit},t("save")));
    } else if (view.name === "buyedit"){
      fabEl.append(h("button",{class:"btn primary",style:"flex:1;max-width:340px",onclick:saveBuyEdit},t("save")));
    } else if (view.name === "car" && view.mode === "sec" && view.sec === "vignette"){
      fabEl.append(h("button",{class:"btn primary",onclick:()=>{ addDay = ""; go({name:"add", from:view}); }}, svg(ICON.plus), t("add")));
    } else if (view.name === "doc"){
      if (docs && !docs.error && docsAdd() && view.d && !needConsent(view.d)) fabEl.append(wide(t("save"), saveDoc));
    } else if (view.name === "ttedit"){
      fabEl.append(wide(t("save"), saveTt));
    } else if (view.name === "ttbring"){
      if (view.bring) fabEl.append(wide(t("save"), saveTtBring));
    } else if (view.name === "cardedit"){
      if (view.d) fabEl.append(wide(t("save"), saveCard));
    } else if (view.name === "pocketform"){
      if (view.d && pmAdd()) fabEl.append(wide(t("save"), savePocketForm));
    } else if (view.name === "pocketset"){
      if (view.d && pmAdd()) fabEl.append(wide(t("save"), savePocketSet));
    } else if (view.name === "day"){
      if (view.d && (!view.id || isAnn(state.items.find(i => i.id === view.id)))) fabEl.append(wide(t("save"), saveDay));
    } else if (view.name === "daygroup"){
      if (view.d) fabEl.append(wide(t("save"), saveDayGroup));
    } else if (view.name === "dayimport"){
      if (view.rows?.length) fabEl.append(wide(t("an.addN", view.rows.filter(x => x.on).length), saveDayImport));
    } else if (view.name === "days"){
      if (view.sel){ if (view.sel.size) fabEl.append(wide(t("an.toGroup") + " (" + view.sel.size + ")", () => annAskGroup([...view.sel], view)),
        extraOn && privateOn ? h("button",{class:"btn ghost giftbtn","aria-label":t("gf.on"),title:t("gf.on"),onclick:()=>giftAsk([...view.sel], view)}, svg(ICON.gift)) : ""); }
      else fabEl.append(h("button",{class:"btn primary",onclick:()=>go({name:"day", id:"", from:view})}, svg(ICON.plus), t("add")));
    } else if (view.name === "free"){
      if (view.pick) fabEl.append(wide(t("free.vote") + " (" + view.pick.length + ")", () => { if (view.pick.length < 2){ toast(t("poll.need2")); return; }
        go({name:"pollnew", pick:view.pick, who:view.q.who, title:"", from:view}); }));
    } else if (view.name === "pollnew"){
      fabEl.append(wide(t("poll.create"), savePoll));
    } else if (view.name === "poll"){
      const p = polls.find(x => x.id === view.id);
      if (p && !p.picked) fabEl.append(h("button",{class:"btn primary",onclick:()=>shareLinkDialog(p, pollLink(p), t("poll.msg", p.title))}, svg(ICON.share), t("poll.send")));
    } else if (view.name === "gifts"){
      fabEl.append(h("button",{class:"btn primary",onclick:()=>giftNew()}, svg(ICON.plus), t("gf.idea")));
    } else if (view.name === "cards"){
      if (cardsOn()) fabEl.append(h("button",{class:"btn primary",onclick:cardNew}, svg(ICON.plus), t("add")));
    } else if (view.name === "docplan"){
      if (docs && !docs.error && docsAdd() && view.rows?.length && healthYes()) fabEl.append(wide(t("hl.s.add"), saveDocPlan));
    } else if (view.name === "docs"){
      if (docs && !docs.error && docsAdd() && state.children.length) fabEl.append(h("button",{class:"btn primary",onclick:docNew}, svg(ICON.plus), t("add")));
    } else if (view.name === "subs" && state.children.length && subsAdd()){
      // Předplatné: ruční přidání (fakturu stačí poslat přes Přidat, AI ji přečte sama)
      fabEl.append(h("button",{class:"btn primary",onclick:()=>go({name:"sub", id:"", edit:true, ...(view.tab === "adv" ? {adv:true, from:{name:"subs", tab:"adv"}} : {from:{name:"subs"}})})}, svg(ICON.plus), t("add")));
    } else if (view.name === "receipts" && state.children.length){
      // Účtenky: stejná obrazovka Přidat (fotka, PDF, text), AI účtenku pozná sama
      fabEl.append(h("button",{class:"btn primary",onclick:()=>{ addDay = ""; go({name:"add", from:view}); }}, svg(ICON.plus), t("add")));
    } else if (["today","child","calendar","tasks"].includes(view.name) && state.children.length){
      fabEl.append(h("button",{class:"btn primary",onclick:()=>{ addDay = view.name === "calendar" ? calSel : ""; go({name:"add", from:view}); }}, svg(ICON.plus),
        view.name==="child" ? (isSelf(child(view.id)) ? t("addForMe") : t("addFor", child(view.id) ? nm(child(view.id)) : "")) : t("add")));
    }
  }

  var lastScreen = "";
  function render(){
    let node;
    lockSync();
    if (view.name !== "review" && editShown){ editShown = ""; document.body.style.overflow = ""; }
    if (loading) node = h("div",{class:"login boot"}, svg(LOGO), h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("loading")));
    else if (!session && wantTrial()){ node = h("div",{class:"login boot"}, svg(LOGO), h("div",{class:"status",role:"status"}, h("span",{class:"spin"}), t("loading"))); setTimeout(autoTrial, 0); }
    else if (!session) node = viewLogin();
    else if (view.name === "register") node = viewRegister();
    else if (ro() && ["add","review","family","pack","shop","buy","buyedit"].includes(view.name)) node = viewToday();
    else if (view.name === "add") node = viewAdd();
    else if (view.name === "ask") node = viewAsk();
    else if (view.name === "ask-history") node = viewAskHistory();
    else if (view.name === "review") node = viewReview();
    else if (view.name === "child") node = viewChild(view.id);
    else if (view.name === "settings") node = viewSettings();
    else if (view.name === "edit") node = viewEdit(view);
    else if (view.name === "calendar") node = viewCalendar(view);
    else if (view.name === "free") node = freeOn() ? viewFree(view) : viewToday();
    else if (view.name === "poll") node = ro() ? viewToday() : viewPoll(view);
    else if (view.name === "pollnew") node = ro() ? viewToday() : viewPollNew(view);
    else if (view.name === "days") node = ro() ? viewToday() : viewDays(view);
    else if (view.name === "day") node = ro() ? viewToday() : viewDay(view);
    else if (view.name === "gifts") node = ro() ? viewToday() : viewGifts(view);
    else if (view.name === "gift") node = ro() ? viewToday() : viewGift(view);
    else if (view.name === "daygroup") node = ro() ? viewToday() : viewDayGroup(view);
    else if (view.name === "dayimport") node = ro() ? viewToday() : viewDayImport(view);
    else if (view.name === "done") node = viewDone(view);
    else if (view.name === "welcome") node = viewWelcome();
    else if (view.name === "tour") node = viewTour();
    else if (view.name === "family") node = viewFamily();
    else if (view.name === "join") node = viewJoin();
    else if (view.name === "source") node = viewSource(view);
    else if (view.name === "pack") node = viewPack(view);
    else if (view.name === "shop") node = viewShop(view);
    else if (view.name === "buy") node = viewBuy(view);
    else if (view.name === "buyedit") node = viewBuyEdit(view);
    else if (view.name === "tasks") node = viewTasks();
    else if (view.name === "lunch") node = ro() ? viewToday() : viewLunch(view);
    else if (view.name === "check") node = ro() ? viewToday() : viewCheck();
    else if (view.name === "search") node = viewSearch(view);
    else if (view.name === "trash") node = viewTrash();
    else if (view.name === "lojzik") node = viewLojzik();
    else if (view.name === "plans") node = viewPlans();
    else if (view.name === "receipts") node = viewReceipts(view);
    else if (view.name === "receipt") node = viewReceipt(view);
    else if (view.name === "subs") node = viewSubs(view);
    else if (view.name === "sub") node = viewSub(view);
    else if (view.name === "car") node = viewCar(view);
    else if (view.name === "tt") node = ttOn() ? viewTt(view) : viewToday();
    else if (view.name === "ttedit") node = ttOn() && !ro() ? viewTtEdit(view) : viewToday();
    else if (view.name === "ttbring") node = ttOn() && !ro() ? viewTtBring(view) : viewToday();
    else if (view.name === "cards") node = cardsOn() ? viewCards() : viewToday();
    else if (view.name === "cardedit") node = cardsOn() ? viewCardEdit(view) : viewToday();
    else if (view.name === "pocket") node = pmOn() ? viewPocket(view) : viewToday();
    else if (view.name === "pocketform") node = pmAdd() ? viewPocketForm(view) : viewToday();
    else if (view.name === "pocketset") node = pmAdd() ? viewPocketSet(view) : viewToday();
    else if (view.name === "docs") node = docsOn() ? viewDocs() : viewToday();
    else if (view.name === "docplan") node = docsOn() ? viewDocPlan(view) : viewToday();
    else if (view.name === "doc") node = docsOn() ? viewDoc(view) : viewToday();
    else if (view.name === "chron") node = viewChron(view);
    else if (view.name === "chronday") node = viewChronDay(view);
    else if (view.name === "chronedit") node = viewChronEdit(view);
    else if (view.name === "chronbook") node = viewChronBook(view);
    else if (view.name === "chronio") node = viewChronIo(view);
    else if (EX_VIEWS.includes(view.name)) node = !exOn() ? viewToday() : view.name === "explimit" ? viewExpLimit(view) : view.name === "expask" ? viewExpAsk(view) : view.name === "expcats" ? viewExpCats(view) : view.name === "expyear" ? viewExpYear(view) : view.name === "exp" ? viewExp(view) : view.name === "expone" ? viewExpOne(view) : viewExpIo(view);
    else if (view.name === "modules") node = viewModules();
    else if (view.name === "contact") node = viewContact();
    else if (view.name === "copy") node = h("div",{}, header(h("button",{class:"iconbtn bare","aria-label":t("back"),onclick:back}, svg(ICON.back)), h("span")),
      h("h1",{class:"h",style:"margin-top:12px"},t("copy.title")), h("p",{class:"note"},t("copy.hint")),
      h("textarea",{id:"copytext",readonly:true,style:"min-height:260px"}, view.text));
    else node = viewToday();
    if (view.mk && session && !loading){ formKeep(view); if (view.name !== "edit") node = newWrap(view, node); formFill(view, node); }
    if (session && !loading && anon() && view.name !== "register" && !["tour","welcome"].includes(view.name)) node.prepend(trialBar());
    else if (session && !loading && lojOut() && !ro()) node.prepend(lojzikBar());
    if (offline && session && !loading){
      // Když síť jde a jen se nedaří načíst data, ozvat se až po dvou marných pokusech
      if (netGone || offTries > 1) node.prepend(offlineBar());
      retrySoon();
    }
    if (view.name !== "today" || !session || loading) todayStickyEl.replaceChildren();
    const active = document.activeElement && document.activeElement.id;
    domKeep(); appEl.replaceChildren(node); domFill(); fab(); kbPlace(); bgPlace();
    // Při přechodu mezi apkou a přihlašovací stránkou (odhlášení, přihlášení) začni nahoře,
    // jinak by zůstala pozice posunutí z předchozí obrazovky
    const screen = loading ? "boot" : session ? "app" : "login";
    if (screen !== lastScreen){ if (lastScreen) window.scrollTo(0, 0); lastScreen = screen; }
    syncTodaySticky();
    if (active){ const el = document.getElementById(active); if (el) el.focus(); }
    syncLayer();
    if (testPending()){ clearTimeout(testTimer); testTimer = setTimeout(testDlg, 600); }
  }

  // ---------- start ----------
  // Bez signálu (nebo když se dlouho načítá) ukážeme uložený stav posledního účtu
  function showSnapshot(){
    if (!loading) return false;
    const x = restoreSnapshot(session?.user?.id);
    if (!x) return false;
    if (!session){ session = {user:{id:x.uid, user_metadata:x.meta}}; offlineOnly = true; }
    offline = true; netGone = noSignal(); loading = false; render(); restoreKept(); updateBadge(); takeShortcut();
    // Sdílení (Sdílet > Aloiz): když přihlášení po startu trvá déle, dál se už takeShared nezavolá – vyzvednout hned
    takeShared();
    return true;
  }
  function startLock(s){
    if (!s?.user?.id || s.user.id === lockUid) return;
    const uid = lockUid = s.user.id;
    setupLock(supabase, uid).then(ok => { if (!ok){ lockUid = ""; return 0; } return migrateSources(supabase, uid); }).then(n => { if (n){ archive = null; sourceCache.clear(); } }).catch(() => {});
  }
  // Počítadlo aktivních uživatelů pro správce (/admin): jen „kdo a v kterou hodinu apku otevřel“, nejvýš jednou za hodinu.
  // Bez SQL aktivni-uzivatele.sql funkce app_seen neexistuje: chyba se potichu ignoruje.
  let seenOff = false;
  function markSeen(){
    if (seenOff || !session?.user?.id || !navigator.onLine) return;
    const mark = session.user.id + "|" + new Date().toISOString().slice(0, 13);
    if (lsGet("aloiz-seen") === mark) return;
    lsSet("aloiz-seen", mark);
    supabase.rpc("app_seen").then(({ error }) => { if (error){ lsSet("aloiz-seen", ""); if (/app_seen|PGRST202|404/i.test(error.code + " " + error.message)) seenOff = true; } }, () => lsSet("aloiz-seen", ""));
  }
  async function onSession(s, err){
    // Zkouška bez registrace starší než 24 hodin: nic neukazovat, smazat a vrátit na úvodní obrazovku
    if (s && trialExpired(s.user)){ await expireTrial(s); return; }
    if (trialExpiring) return;
    const netDown = !navigator.onLine || (!!err && /fetch|network|retryable/i.test(String(err.name || "") + " " + String(err.message || "")));
    if (!s && netDown && (offlineOnly || showSnapshot())) return;
    if (s && offlineOnly && s.user.id === session?.user?.id){ offlineOnly = false; session = s; startLock(s); reconnect(); return; }
    offlineOnly = false;
    const changedUser = (s?.user?.id || null) !== (session?.user?.id || null);
    if (changedUser){
      resetChron(); exData = null; exRequest++;
      askHistoryRequest++; askHistoryLoading = false; askHistoryReady = false; askHistoryFailed = false;
      askChats = []; askLog = []; askDraft = ""; askThreadId = "";
    }
    // Zkouška bez registrace → registrace (stejný účet, už ne anonymní): vše vyzkoušené zůstává
    const upgraded = !changedUser && !!s && !!session?.user?.is_anonymous && !s.user?.is_anonymous;
    session = s;
    if (s && !s.user?.is_anonymous) lsSet("aloiz-had-account", "1");
    if (upgraded){ afterUpgrade(); return; }
    // Návrat z propojení s Googlem, který už má vlastní účet v Aloizovi: přihlásit do něj (vyzkoušené se nepřenese)
    if (s?.user?.is_anonymous && linkErr && lsGet("aloiz-link")){
      lsSet("aloiz-link", ""); lsSet("aloiz-had-account", "1"); toast(t("trial.googleExists"));
      setTimeout(() => supabase.auth.signInWithOAuth({provider:"google", options:{redirectTo: location.origin}}), 1500);
    }
    listenNews();
    if (changedUser){ clearTimeout(newRecordsTimer); newRecordsDialog?.close(); }
    markSeen();
    // Klíč zdrojů v tomto zařízení; staré nezašifrované zdroje se potichu zašifrují (lib/source-lock.js)
    startLock(s);
    if (!s){ loading = false; stateUid = ""; state = {children:[], items:[]}; inbox = []; profile = null; view = {name:"today"}; render(); return; }
    if (changedUser){ school = null; loading = true; render(); initializeNewRecordsCursor(s?.user?.id); await load();
      // Pozvánka do rodiny má přednost: kdo se připojuje, nezakládá si nejdřív vlastní rodinu
      let tok = ""; try{ tok = localStorage.getItem("aloiz-invite") || ""; }catch{}
      if (tok && familyOn){ loading = false; refreshPush().then(render); if (await checkInvite()) return; }
      const fresh = await ensureSelf(); await syncMember(); loading = false;
      if (fresh){ tourIdx = 0; tourDir = 1; go({name:"tour"}); }
      else if (!(openWeekUrl() || openSnoozeUrl() || openPack() || openItemUrl() || openCheckUrl() || openTodayUrl() || openReceiptsUrl() || openSubsUrl() || openCarUrl() || openChronUrl() || openExpUrl())){ render(); restoreKept(); }
      refreshPush().then(render);
      if (!fresh){ takeShared(); takeShortcut(); }
      if (!fresh) checkNewRecords();
    }
  }
  // Nové záznamy z e-mailu, WhatsAppu a školy: server pošle signál (lib/news.ts) a otevřená aplikace se sama obnoví.
  // Po obnovení dat ukáže okno Nové záznamy (checkNewRecords), i když rodič aplikaci zrovna používá.
  const NEWS_HOLD = ["edit","buyedit","chronedit","chronbook","chronio","expone","expio","explimit","expask","expcats","review","join","tour","doc","docplan","ttedit","ttbring","cardedit","pocketform","pocketset","day","daygroup","dayimport","gift","free","poll","pollnew"];
  const newsHold = v => !!v.mk || NEWS_HOLD.includes(v.name);
  // Okno Nové záznamy: po otevření, po návratu z pozadí i za provozu (uživatel 22. 12.); push na nové záznamy nechodí.
  let newRecordsScan = Promise.resolve(), newRecordsDialog = null, newRecordsTimer = 0;
  // Co už bylo v okně: čas posledního záznamu zvlášť pro každý druh (podle času serveru, ne telefonu)
  const newRecordsKey = uid => "aloiz-new-records-seen:" + uid;
  function readNewRecordsCursor(uid){
    const raw = lsGet(newRecordsKey(uid));
    if (Number(raw)) return {base:Number(raw)}; // starší verze: jeden čas pro všechno
    try{ return JSON.parse(raw) || null; }catch{ return null; }
  }
  function initializeNewRecordsCursor(uid){
    if (!uid) return;
    if (readNewRecordsCursor(uid)) return;
    let at = 0;
    try{
      const snapshot = JSON.parse(localStorage.getItem(SNAP) || "{}");
      if (snapshot.uid === uid) at = Number(snapshot.at) || 0;
    }catch{}
    lsSet(newRecordsKey(uid), JSON.stringify({base: at || Date.now()}));
  }
  // Záznam, který do modulu přidal rodič sám z dokladu, se jako nový nehlásí
  function ownRecord(id){
    const uid = session?.user?.id, cur = uid && readNewRecordsCursor(uid);
    if (cur) lsSet(newRecordsKey(uid), JSON.stringify({...cur, own:[...(cur.own || []), id].slice(-30)}));
  }
  // Přidal to Aloiz? Ručně zadané ne; úkoly založené k účtence, předplatnému nebo autu jsou součást toho záznamu
  let manualSources = null;
  function fromAloiz(it){
    manualSources ||= new Set(["", SUB_SOURCE, "Účtenka", ...OLD_SRC.manual, ...["src.manual","rc.title","car.title","hl.title"].flatMap(allTexts)]);
    return !manualSources.has(it.source || "");
  }
  function listenNews(){
    const uid = session?.user?.id || "";
    if (uid === newsUid) return;
    if (newsCh){ supabase.removeChannel(newsCh).catch(()=>{}); newsCh = null; }
    newsUid = uid; newsWait = null;
    if (!uid) return;
    ttResume(uid);
    try{ newsCh = supabase.channel("aloiz-news-" + uid).on("broadcast", {event:"news"}, m => onNews(m?.payload || {})).subscribe(); }
    catch(e){ console.error(e); }
  }
  async function onNews(p){
    if (p.tt){ ttPoll(); return; } // rozvrh z fotky dočtený na pozadí
    if (p.st){ exStDone(p.st, bgJobs.find(j => j.st)); return; } // výpis z banky dočtený na pozadí
    // Výsledek čtení na pozadí z Přidat: řádek nahoře se změní hned, data se načtou (při rozdělané úpravě až po ní)
    if (p.bg){
      if (busy || newsHold(view)){ newsWait = {n: 0, seen: p.share === "added"}; bgResult(p); return; }
      await saving; await load(); render();
      // Aplikace se mezitím zavřela a znovu otevřela: řádek čtení už neběží, výsledek se ukáže i tak
      if (!bgResult(p)){
        const rz = p.rz && ttAdd();
        if (rz) toast(t("tt.found"), {label:t("bg.show"), fn:openTt});
        if (p.share === "added") checkNewRecords();
        else if (!rz && !newsOwn(p).length) toast(t("sharein." + (["same","none","noLojzik"].includes(p.share) ? p.share : "fail")));
        if (newsOwn(p).length){ newsModules(p); toast(newsOwn(p).join(" · "), newsFix(p)); }
      }
      return;
    }
    // Rozdělanou úpravu nepřepisujeme: novinky se načtou, až se rodič vrátí
    // Uloženo do modulů: seznam se načte znovu (tečka a řádek „ke kontrole“ na Dnes)
    newsModules(p);
    if (busy || newsHold(view)){ newsWait = p; return; }
    newsWait = null;
    await saving; await load(); render();
    if (p.seen) markSeen();
    // Výsledek nasdílené fotky: jen jeden řádek dole
    if (p.share){
      const own = newsOwn(p);
      if (p.share === "added" && await checkNewRecords()){ if (own.length) toast(own.join(" · "), newsFix(p)); return; }
      const n = Number(p.n) || 0;
      const show = {label:t("news.show"), fn:()=>openFromPush(p.url || "/?dnes=1")};
      const total = n + (Number(p.rc) || 0) + (Number(p.sb) || 0) + (Number(p.car) || 0);
      if (total){ toast([t("news.saved", total), ...own, !n && p.duplicate ? t("sharein.same") : ""].filter(Boolean).join(" · "), show); return; }
      if (own.length){ toast(own.join(" · "), p.kr || p.ex ? show : newsFix(p)); return; }
      toast(p.share === "added" ? t("sharein.added", n) : t("sharein." + (["same","none","noLojzik"].includes(p.share) ? p.share : "fail")));
      return;
    }
    if (bgJobs.some(j => j.sent && !j.st)) return; // hned přijde výsledek čtení na pozadí s vlastní hláškou
    updateBadge();
    checkNewRecords();
  }
  // Nové řádky modulu, které zapsal Aloiz: {count, pending, last}
  async function countRecent(table, after, own){
    const load = cols => supabase.from(table).select(cols).gt("created_at", after).order("created_at").limit(1000);
    let r = await load("id,created_at,source_id,checked,approval_required");
    if (["42703","PGRST204"].includes(r.error?.code)) r = await load("id,created_at,source_id");
    if (r.error){
      if (["42P01","PGRST205"].includes(r.error.code)) return {count:0, pending:false, last:""};
      throw r.error;
    }
    const pending = x => x.checked === false || !!x.approval_required;
    const rows = (r.data || []).filter(x => (x.source_id || pending(x)) && !own.includes(x.id));
    return {count:rows.length, pending:rows.some(pending), last:rows[rows.length - 1]?.created_at || ""};
  }
  function addNewRecordGroup(groups, key, count, pending){
    if (!count) return;
    const group = groups.get(key);
    if (group){ group.count += count; group.pending ||= !!pending; return; }
    const defs = {
      events:{label:t("auto.ev"), icon:ICON.cal, open:()=>go({name:"calendar"})},
      tasks:{label:t("auto.task"), icon:ICON.tasks, open:()=>go({name:"tasks"})},
      receipts:{label:t("rc.title"), icon:ICON.receipt, open:()=>{ invalidateReceipts(); go({name:"receipts"}); }},
      subs:{label:t("sb.bills"), icon:ICON.subs, open:()=>{ subs = null; go({name:"subs", auto:true}); }},
      cars:{label:t("car.title"), icon:ICON.car, open:()=>{ cars = null; go({name:"car"}); }},
    };
    groups.set(key, {...defs[key], key, count, pending:!!pending});
  }
  function showNewRecordsDialog(groups){
    if (!groups.size) return;
    // Okno už je otevřené a mezitím něco přibylo: jen přepočítat
    if (newRecordsDialog){
      for (const g of groups.values()) addNewRecordGroup(newRecordsDialog.groups, g.key, g.count, g.pending);
      newRecordsDialog.paint(); return;
    }
    const close = () => {
      if (newRecordsDialog !== dialog) return;
      newRecordsDialog = null;
      document.removeEventListener("keydown", esc);
      ov.classList.add("out"); setTimeout(() => ov.remove(), 180);
    };
    const esc = e => { if (e.key === "Escape") close(); };
    const openGroup = group => {
      close();
      if (group.pending && !ro()){
        checkRefreshing = true; go({name:"check"});
        refreshCheckData().catch(e => {
          console.error("approval refresh failed", e);
          checkRefreshing = false; render(); toast(t("err.load"));
        });
      } else group.open();
    };
    const box = h("div",{class:"dlg quickdlg",role:"dialog","aria-modal":"true","aria-labelledby":"new-records-title"});
    const ov = h("div",{class:"dlgwrap",onclick:e=>{ if (e.target === ov) close(); }}, box);
    const paint = () => {
      const list = [...groups.values()];
      box.replaceChildren(
        h("h2",{id:"new-records-title",style:"font-size:21px;font-weight:500;margin:0"}, t("news.title")),
        h("div",{class:"dlgttl"}, t("news.arrived", list.reduce((n, g) => n + g.count, 0))),
        h("div",{class:"qlist",style:"margin-top:16px"}, ...list.map(g => h("button",{class:"qrow" + (g.pending && !ro() ? " pending" : ""),onclick:()=>openGroup(g)},
          svg(g.icon), h("span",{style:"flex:1;text-align:start"}, g.label),
          g.pending && !ro() ? h("small",{style:"font-weight:400"}, t("check.title")) : null,
          h("b",{style:"font-variant-numeric:tabular-nums"}, String(g.count))))),
        h("button",{class:"btn small",style:"background:transparent;margin-top:12px",onclick:close}, t("close")));
    };
    const dialog = newRecordsDialog = {groups, paint, close};
    paint();
    document.addEventListener("keydown", esc);
    document.body.append(ov);
  }
  // Do rozdělané práce okno neskočí: počká, až skončí úprava, jiné okno nebo psaní
  function newRecordsBlocked(){
    const el = document.activeElement;
    const typing = !!el && (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["checkbox","radio","button"].includes(el.type))) && !!el.value;
    return busy || shareFlow || typing || newsHold(view)
      || (!newRecordsDialog && !!document.querySelector(".dlgwrap:not(.out)"));
  }
  // Spočítá, co Aloiz přidal od minula, a ukáže okno. Vrací true, když se okno ukázalo.
  function checkNewRecords(){
    const run = newRecordsScan.then(scanNewRecords).catch(e => { console.error("new records check failed", e); return false; });
    newRecordsScan = run;
    return run;
  }
  async function scanNewRecords(){
    const uid = session?.user?.id;
    if (!uid || loading || offline || stateUid !== uid) return false;
    clearTimeout(newRecordsTimer);
    if (newRecordsBlocked()){ newRecordsTimer = setTimeout(checkNewRecords, 1500); return false; }
    const cur = readNewRecordsCursor(uid);
    if (!cur){ initializeNewRecordsCursor(uid); return false; }
    const own = cur.own || [], since = k => cur[k] || cur.base || 0;
    const after = k => typeof since(k) === "string" ? since(k) : new Date(since(k)).toISOString();
    const [receiptsNew, subsNew, carsNew] = await Promise.all([
      countRecent("receipts", after("receipts"), own),
      countRecent("subs", after("subs"), own),
      countRecent("car_log", after("cars"), own),
    ]);
    if (session?.user?.id !== uid || stateUid !== uid || offline) return false;
    // Během dotazu mohl rodič něco otevřít
    if (newRecordsBlocked()){ newRecordsTimer = setTimeout(checkNewRecords, 1500); return false; }
    const groups = new Map(), next = {...cur};
    for (const item of state.items){
      const at = Number(item.createdAt) || 0;
      if (at <= since("items") || !fromAloiz(item) || own.includes(item.id)) continue;
      next.items = Math.max(next.items || 0, at);
      addNewRecordGroup(groups, item.type === "udalost" ? "events" : "tasks", 1, inCheck(item));
    }
    for (const batch of inbox){
      const at = Date.parse(batch.created_at || "") || 0;
      if (at <= since("inbox")) continue;
      next.inbox = Math.max(next.inbox || 0, at);
      for (const item of (batch.items || []).filter(x => x && notHoliday(x))) addNewRecordGroup(groups, item.type === "udalost" ? "events" : "tasks", 1, true);
    }
    for (const [key, found] of [["receipts", receiptsNew], ["subs", subsNew], ["cars", carsNew]]){
      if (found.last) next[key] = found.last;
      addNewRecordGroup(groups, key, found.count, found.pending);
    }
    if (!groups.size) return false;
    lsSet(newRecordsKey(uid), JSON.stringify(next));
    showNewRecordsDialog(groups);
    return true;
  }
  // Cíl odkazu vybere server podle záznamů, které byly nově uloženy.
  function openCheckUrl(){
    if (!/[?&]kontrola=1/.test(location.search)) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    if (ro()) return false;
    checkRefreshing = true; markSeen(); go({name:"check"});
    refreshCheckData().catch(e => {
      console.error("approval refresh failed", e);
      checkRefreshing = false; render(); toast(t("err.load"));
    });
    return true;
  }
  async function refreshCheckData(){
    await saving;
    invalidateReceipts(); subs = null; cars = null; docs = null;
    await load();
    await loadLojzik();
    await Promise.all([
      receiptsOn() ? loadReceipts() : null,
      subsOn() ? loadSubs() : null,
      carOn() ? loadCars(true) : null,
    ]);
    checkRefreshing = false;
    render();
  }
  function openItemUrl(){
    const id = new URLSearchParams(location.search).get("polozka");
    if (!id) return false;
    try{ history.replaceState(history.state, "", location.pathname); }catch{}
    const item = state.items.find(i => i.id === id);
    if (item) openEdit(item);
    else go({name:"today"});
    return true;
  }
  function openTodayUrl(){
    if (!/[?&]dnes=1/.test(location.search)) return false;
    try{ history.replaceState(history.state, "", location.pathname); }catch{}
    if (view.name !== "today") go({name:"today"});
    else render();
    return true;
  }
  // Večerní upozornění „Co zabalit“ otevře rovnou seznam (/?zabalit=1)
  function openPack(){
    if (!/[?&]zabalit=1/.test(location.search)) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    go({name:"pack"}); return true;
  }
  // Nedělní upozornění „Tvůj týden“ otevře okno s přehledem týdne (/?tyden=<pondělí>)
  function openWeekUrl(){
    const m = /[?&]tyden=(\d{4}-\d{2}-\d{2})/.exec(location.search);
    if (!m) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    if (view.name !== "today") go({name:"today"}); else render();
    setTimeout(() => openWeek(m[1]), 0);
    return true;
  }
  // Připomínka záznamu (/?odlozit=<id>&den=<termín>): okno s Hotovo a odložením.
  // hlidani=1 je večerní „ještě chybí“ den před akcí, to má smysl odložit jen v rámci dneška.
  function openSnoozeUrl(){
    const q = new URLSearchParams(location.search), id = q.get("odlozit"), occ = q.get("den") || "";
    if (!id) return false;
    try{ history.replaceState(null, "", location.pathname); }catch{}
    if (view.name !== "today") go({name:"today"}); else render();
    const item = state.items.find(i => i.id === id);
    if (item && /^\d{4}-\d{2}-\d{2}$/.test(occ)) setTimeout(() => openSnooze(expand(occ, occ).find(i => base(i).id === id) || item, occ, q.get("hlidani") === "1"), 0);
    return true;
  }
  function openSnooze(it, occ, pending){
    document.querySelector(".dlgwrap.snzdlg")?.remove();
    const now = new Date(), td = todayIso(), event = !isTask(it);
    const hm = d => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    const at = (day, time) => new Date(day + "T" + time + ":00");
    const inMin = n => new Date(now.getTime() + n * 60000);
    // U akce s časem nabízíme jen připomenutí, které přijde nejpozději na její začátek
    const last = pending ? at(td, "23:59") : event && it.date ? at(it.date, it.time || "23:59") : null;
    const eve = at(td, profile?.evening_time || "19:00");
    const opts = [
      event && !pending && it.time ? ["snz.m15", inMin(15)] : null,
      ["snz.hour", inMin(60)],
      eve - now > 30 * 60000 ? ["snz.eve", eve] : null,
      ["snz.morn", at(addDays(td, 1), profile?.morning_time || "07:00")],
    ].filter(o => o && (!last || o[1] <= last));
    const close = () => { document.removeEventListener("keydown", esc); ov.classList.add("out"); setTimeout(() => ov.remove(), 180); };
    const esc = e => { if (e.key === "Escape") close(); };
    let sending = false;
    const snooze = async d => {
      if (sending) return;
      if (!(d > new Date())){ toast(t("snz.past")); return; }
      sending = true;
      try{
        const r = await apiFetch("/api/push/act", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({item: base(it).id, occ, kind: pending ? "p" : "i", at: d.getTime()})});
        if (!r.ok) throw new Error("http " + r.status);
        close();
        const day = [d.getFullYear(), String(d.getMonth()+1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
        toast(t("snz.ok", (day === td ? "" : prettyDate(day) + " ") + hm(d)));
      }catch(e){ console.warn("snooze", e); sending = false; toast(t("snz.fail")); }
    };
    const dayIn = h("input",{type:"date",required:true,value:td,min:td,"aria-label":t("f.date")});
    const timeIn = h("input",{type:"time",required:true,value:hm(inMin(120)),"aria-label":t("f.time")});
    if (inMin(120).getDate() !== now.getDate()) dayIn.value = addDays(td, 1);
    const pick = h("div",{class:"snzpick",hidden:true}, dayIn, timeIn,
      h("button",{class:"btn primary",onclick:()=>{ if (dayIn.value && timeIn.value) snooze(at(dayIn.value, timeIn.value)); }}, t("snz.btn")));
    const pickRow = h("button",{class:"snzopt","aria-expanded":"false",onclick:()=>{ pick.hidden = !pick.hidden; btns.hidden = !pick.hidden; pickRow.setAttribute("aria-expanded", String(!pick.hidden)); }},
      h("span",{}, t("snz.pick")), svg(ICON.next));
    // Hotovo nesmí vypadat jako potvrzení odložení: jasný popisek, bez výplně, a při výběru času zmizí (uživatel 25. 12.)
    const done = isTask(it) && !it.done && !ro() ? h("button",{class:"btn ghost",onclick:()=>{ close(); toggleDone(it); save(); render();
      toast(t(base(it).repeat ? "row.doneOcc" : "row.movedDone"), {label:t("undo"), fn:()=>{ toggleDone(it); save(); render(); }}); }}, t("snz.done")) : null;
    const btns = h("div",{class:"dlgbtns"}, done,
      h("button",{class:"btn ghost",onclick:()=>{ close(); openEdit(it); }}, t("snz.open")));
    const ov = h("div",{class:"dlgwrap snzdlg",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg wkdlg",role:"dialog","aria-modal":"true","aria-label":t("snz.q")},
        h("div",{class:"wkhead"},
          h("div",{},
            h("div",{class:"quickttl"}, it.title),
            it.date ? h("div",{class:"dlgttl"}, prettyDate(it.date) + (it.time ? " " + it.time : "")) : null),
          h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:close}, svg(ICON.close))),
        h("div",{class:"wklist"},
          h("div",{class:"wkday"}, t("snz.q")),
          ...opts.map(([k, d]) => h("button",{class:"snzopt",onclick:()=>snooze(d)}, h("span",{}, t(k)), h("small",{}, hm(d)))),
          pending ? null : pickRow, pending ? null : pick,
          h("p",{class:"note"}, t("snz.note")),
          btns)));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
  }
  // Odkaz z upozornění, když už je apka otevřená (service worker pošle zprávu místo nového načtení)
  function openFromPush(url){
    try{ const u = new URL(url, location.origin); history.replaceState(history.state, "", u.pathname + u.search); }catch{ return; }
    if (!session || loading) return; // ještě se načítá: odkaz zpracuje start aplikace
    closeLayer();
    if (!openWeekUrl() && !openSnoozeUrl() && !openPack() && !openItemUrl() && !openCheckUrl() && !openTodayUrl() && !openReceiptsUrl() && !openSubsUrl() && !openCarUrl() && !openChronUrl() && !openExpUrl()){ takeShortcut(); try{ history.replaceState(history.state, "", location.pathname); }catch{} }
  }
  // Okno s přehledem týdne: po dnech od pondělí do neděle, klepnutí na položku otevře úpravu
  // a po návratu z úpravy se okno ukáže znovu
  let weekBack = "";
  function openWeek(from){
    document.querySelector(".dlgwrap.weekdlg")?.remove();
    const to = addDays(from, 6);
    const list = oncePerSpan(expand(from, to).filter(i => !doneTask(i)).sort((a,b) => a.date.localeCompare(b.date) || byTime(a,b)));
    const close = () => { document.removeEventListener("keydown", esc); ov.classList.add("out"); setTimeout(() => ov.remove(), 180); };
    const esc = e => { if (e.key === "Escape") close(); };
    const days = [];
    for (let k = 0; k < 7; k++){
      const d = addDays(from, k), mine = list.filter(i => i.date === d);
      if (!mine.length) continue;
      days.push(h("div",{class:"wkday"}, dayLabel(new Date(d+"T12:00:00"))));
      for (const it of mine){
        const c = child(it.childId), who = groupLabel(it) || (c && !isSelf(c) ? nm(c) : "");
        const amt = amountText(it);
        const row = h("button",{class:"wkitem","aria-label":t("editAria", it.title),onclick:()=>{
            close(); weekBack = from; openEdit(it); }},
          h("span",{class:"wktime"}, it.time || ""),
          h("span",{class:"wkbody"},
            h("span",{class:"wkttl"}, ...ttlOf(it)),
            h("span",{class:"wksub"},
              who ? h("span",{class:"dot",style:"width:6px;height:6px;background:"+(groupLabel(it) || !c ? "var(--muted)" : mc(c.color))}) : null,
              [who, t("typeLow." + (isTask(it) && it.kind === "pay" ? "pay" : it.type)), amt].filter(Boolean).join(" · "))),
          svg(ICON.next));
        if (!ro()) swipeDeleteAction(row, () => askDelete(it, () => { render(); openWeek(from); }));
        days.push(row);
      }
    }
    const ov = h("div",{class:"dlgwrap weekdlg",onclick:e=>{ if (e.target === ov) close(); }},
      h("div",{class:"dlg wkdlg",role:"dialog","aria-modal":"true","aria-label":t("week.title")},
        h("div",{class:"wkhead"},
          h("div",{},
            h("div",{class:"dlgq"}, t("week.title")),
            h("div",{class:"dlgttl"}, [from, to].map(d => Number(d.slice(8)) + ". " + Number(d.slice(5,7)) + ".").join(" – "))),
          h("button",{class:"iconbtn bare","aria-label":t("close"),onclick:close}, svg(ICON.close))),
        h("div",{class:"wklist"}, ...(days.length ? days : [h("p",{class:"muted",style:"margin:16px 0 4px"}, t("week.empty"))]))));
    document.addEventListener("keydown", esc);
    document.body.append(ov);
  }
  // Gmail a jiné aplikace občas pošlou PDF bez typu (application/octet-stream) a bez přípony v názvu:
  // typ poznáme podle prvních bajtů souboru (PDF začíná „%PDF“), jinak by se soubor potichu zahodil.
  async function fixShared(blob, name, type){
    name = String(name || "soubor");
    if (type === "application/pdf" || /^image\//.test(type)) return new File([blob], name, {type});
    let head = [];
    try{ head = [...new Uint8Array(await blob.slice(0, 1024).arrayBuffer())]; }catch{}
    const at = (sig, i = 0) => sig.every((b, k) => head[i + k] === b);
    const pdfAt = head.findIndex((b, i) => b === 0x25 && at([0x25,0x50,0x44,0x46], i));
    let t2 = "";
    if (pdfAt >= 0 || /\.pdf$/i.test(name)) t2 = "application/pdf";
    else if (at([0xFF,0xD8,0xFF])) t2 = "image/jpeg";
    else if (at([0x89,0x50,0x4E,0x47])) t2 = "image/png";
    else if (at([0x47,0x49,0x46,0x38])) t2 = "image/gif";
    else if (at([0x52,0x49,0x46,0x46]) && at([0x57,0x45,0x42,0x50], 8)) t2 = "image/webp";
    if (t2 === "application/pdf" && !/\.pdf$/i.test(name)) name = (name === "soubor" ? "dokument" : name) + ".pdf";
    return new File([blob], name, {type: t2 || type});
  }
  // Něco nasdílené z jiné aplikace (Sdílet > Aloiz): service worker to uložil do cache.
  async function takeShared(){
    if (!/[?&]share=1/.test(location.search)) return;
    shareDbg("takeShared");
    try{ history.replaceState(null, "", location.pathname); }catch{}
    if (!("caches" in window)) return;
    try{
      const cache = await caches.open("aloiz-share");
      const m = await cache.match("/share-meta"); if (!m){ shareDbg("bez meta"); go({name:"add"}); return; }
      const meta = await m.json(), files = [];
      for (const f of meta.files || []){ const r = await cache.match(f.key); if (r) files.push(await fixShared(await r.blob(), f.name, f.type || r.headers.get("Content-Type") || "")); }
      await caches.delete("aloiz-share");
      if (meta.text && !files.length) setDraft(meta.text);
      else if (meta.text) stagedNote = meta.text;
      shareDbg("soubory " + files.map(f => f.name + " | " + (f.type || "bez typu") + " | " + f.size).join(", ") + " text " + String(meta.text || "").length + " busy " + busy);
      if (!files.length){ go({name:"add"}); return; }
      // Nic čitelného (neznámý typ souboru): aspoň otevřít Přidat s hláškou, ať to nevypadá, že se nic nestalo
      if (!files.some(f => isPdf(f) || /^image\//.test(f.type))){ go({name:"add"}); toast(t("files.badType")); return; }
      // Když start aplikace ještě něco dokončuje, chvíli počkat (handleFiles by soubor během „busy“ zahodil)
      for (let i = 0; busy && i < 50; i++) await new Promise(r => setTimeout(r, 200));
      shareFlow = true; handleFiles(files);
    }catch(e){ shareDbg("chyba " + (e?.message || e)); console.error(e); go({name:"add"}); }
  }
  checkVoice();
  if ("serviceWorker" in navigator){
    navigator.serviceWorker.register("/sw.js").catch(()=>{});
    navigator.serviceWorker.addEventListener("message", e => { if (e.data?.type === "aloiz-open" && e.data.url) openFromPush(e.data.url); if (e.data?.type === "aloiz-refresh") onVisible(); });
    // Skripty načtené ještě před spuštěním service workeru mu předáme, ať je má i bez signálu
    navigator.serviceWorker.ready.then(reg => {
      const urls = performance.getEntriesByType("resource").map(e => e.name)
        .filter(u => u.startsWith(location.origin + "/_next/static/") || /fonts\.(googleapis|gstatic)\.com/.test(u));
      reg.active?.postMessage({type:"precache", urls});
    }).catch(()=>{});
  }
  render();
  supabase.auth.getSession().then(({data, error}) => onSession(data.session, error));
  // Slabý nebo žádný signál: po chvíli (bez sítě hned) ukázat uložený stav, čerstvá data ho pak nahradí
  const bootTimer = setTimeout(showSnapshot, navigator.onLine ? 4000 : 0);
  const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setTimeout(() => onSession(s), 0); });
  // Po návratu do aplikace načíst novinky (např. e-mail přeposlaný mezitím)
  const onVisible = async () => {
    if (document.visibilityState !== "visible" || !session) return;
    // Apka ležela v pozadí přes konec zkoušky: smazat a vrátit na úvod (i uprostřed úpravy)
    if (trialExpired(session.user)){ await expireTrial(session); return; }
    markSeen();
    if (Object.values(ttReads).some(r => !r.out)) ttPoll(); // rozvrh se mezitím mohl dočíst
    // Rozdělaná úprava: novinky se načtou, až skončí
    if (busy || ["edit","review","join"].includes(view.name)){ newsWait ||= {n: 0}; return; }
    // Zkouška: registrace mohla proběhnout v jiném prohlížeči (odkaz z e-mailu), obnova tokenu to pozná
    if (anon()){ try{ await supabase.auth.refreshSession(); }catch{} if (!anon()) return; }
    if (offlineOnly){ await reconnect(); return; } // přihlášení ještě není ověřené
    await saving; await load(); render();
    checkNewRecords();
  };
  document.addEventListener("visibilitychange", onVisible);
  return () => { gestOff.abort(); closePick(); clearTimeout(retryTimer); clearTimeout(bootTimer); clearTimeout(newRecordsTimer); newRecordsDialog?.close(); offlineCheckId++; clearTimeout(offlineCheckTimer); window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline);
    sub?.subscription?.unsubscribe(); if (newsCh) supabase.removeChannel(newsCh).catch(()=>{}); document.removeEventListener("visibilitychange", onVisible); document.removeEventListener("keydown", onTourKey); window.removeEventListener("popstate", onPop); window.removeEventListener("pagehide", keepNow); window.removeEventListener("scroll", onFeatScroll); window.removeEventListener("scroll", onTodayScroll); window.removeEventListener("scroll", onMenuScroll); document.removeEventListener("click", onMenuOutside, true); if (todayScrollFrame) cancelAnimationFrame(todayScrollFrame); document.documentElement.classList.remove("today-sticky-on"); todayStickyEl.replaceChildren(); todayStickyEl.setAttribute("aria-hidden","true"); };
}
