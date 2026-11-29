# Widget na ploše telefonu (návrh)

Aloiz je zatím webová aplikace přidaná na plochu (PWA). Ta widget na ploše vytvořit neumí,
widgety umí jen aplikace z obchodu (Android i iPhone).

## Co funguje už teď (bez aplikace z obchodu)

- **Widget kalendáře:** rodič si v Nastavení > Kalendář v telefonu přidá odběr Aloizu do Google
  Kalendáře nebo Kalendáře v iPhonu a na plochu dá widget Plán / Další události. Návod je v
  Nastavení > Aloiz na ploše.
- **Zkratky z ikony (Android):** podržení ikony nabídne Přidat, Hledat, Agenda (`shortcuts` v manifestu,
  odkazy `/?go=add|search|agenda`).
- **Číslo na ikoně:** počet věcí na dnešek a nesplněných úkolů po termínu (Badging API, kde ho
  telefon podporuje).
- **Bez signálu:** dnešek se ukáže z paměti telefonu, změny se odešlou po připojení.

## Vlastní widget: doporučený postup

1. **Obal pro Android přes Capacitor** (nebo TWA přes Bubblewrap). Aplikace dál běží z
   https://aloiz.vercel.app, obal přidá nativní části. Účet Google Play Console: jednorázově 25 USD.
2. **Data pro widget:** nový endpoint `GET /api/today/<feed_token>` vrátí JSON na dnešek a zítřek
   (stejné zabezpečení tajným odkazem jako `/api/calendar/<feed_token>.ics`, stejná logika rodiny
   přes `scopeOf` a `kidsAsSeenBy`).
3. **Widget v Kotlinu (Jetpack Glance):** malý (dnešní počet + první věc) a střední (seznam dneška,
   tečka v barvě člena, odškrtnutí úkolu). Obnova přes WorkManager každých 30 min a po push upozornění.
   Klepnutí otevře aplikaci na dané položce.
4. **iPhone později:** obal Capacitor pro iOS + WidgetKit (Swift), účet Apple Developer 99 USD/rok.

Odhad: Android obal + widget 2 až 3 dny práce, iPhone další 2 dny.
