# Aloiz

Aplikace pro celou rodinu: kalendář, úkoly a všechno kolem nich na jednom místě. Pošleš fotku lístečku, PDF, zprávu, hlasovku nebo e-mail, AI z toho vyčte, co, kdy a pro koho z rodiny, a Aloiz to zapíše. Nově vyčtené označí tečkou, dokud to někdo nezkontroluje; položky ze školních systémů nejdřív nabídne ke schválení.

K tomu moduly, které si každý zapne podle sebe: Kronika, Návyky, Jídelna, Rozvrh, Nákup, Kapesné, Výdaje (s účtenkami a předplatným), Auto, Hlídač termínů, zákaznické karty a narozeniny. Apka mluví 15 jazyky, běží v prohlížeči i jako aplikace pro Android (Google Play) a kalendář jde odebírat v telefonu.

## Z čeho se skládá

| Část | Služba | Cena v testovací fázi |
|---|---|---|
| Kód | GitHub | zdarma |
| Běh aplikace | Vercel (adresa `aloiz.vercel.app`) | zdarma |
| Přihlášení a data | Supabase | zdarma |
| Čtení zpráv | Claude API (Anthropic) | platí se za použití, řádově desetníky za zprávu |
| Přeposílání e-mailů | Postmark Inbound | zdarma do 100 e-mailů měsíčně |
| WhatsApp | WhatsApp Business Cloud API (Meta) | zdarma: odpovědi na zprávy rodičů se neplatí, testovací číslo až pro 5 telefonů |
| Bakaláři (školní systém) | rozhraní mobilní aplikace Bakaláři OnLine | zdarma (platí se jen čtení přes Claude) |
| Upozornění a ranní souhrn | Web Push v prohlížeči + plánovač pg_cron v Supabase | zdarma |

## Nastavení krok za krokem

1. **Supabase**: nový projekt (region Frankfurt). V *SQL Editor* spusťte celý soubor `supabase/schema.sql` a potom `supabase/ask-history.sql` (zapne automatické mazání historie dotazů po 90 dnech). Na již běžícím projektu spusťte `supabase/ask-history.sql` před nasazením změn. V *Authentication > URL Configuration* nastavte Site URL na adresu aplikace na Vercelu. V *Authentication > Providers* zapněte Email, případně Google.
   Na již běžícím projektu spusťte `supabase/schvalovani-typu.sql` po `schema.sql` a po SQL souborech zapnutých modulů (účtenky, předplatná, auto); přidá sloupce pro samostatné nastavení přidání, tečky a schválení.
2. **Claude API**: na console.anthropic.com vytvořte API klíč a nastavte měsíční limit útraty.
3. **Vercel**: *Add New Project* z GitHub repozitáře `aloiz`, v *Environment Variables* vyplňte hodnoty podle `.env.example`.
4. **Postmark** (přeposílání e-mailů): server, záložka *Inbound*, webhook `https://<adresa-aplikace>/api/inbound?key=<INBOUND_SECRET>`. Rodiče přeposílají na `aloiz@aloiz.eu`: tato schránka má u poskytovatele domény nastavené automatické přeposílání na inbound adresu Postmarku (`xxxx@inbound.postmarkapp.com`). Do `NEXT_PUBLIC_INBOUND_ADDRESS` patří `aloiz@aloiz.eu` (adresa, kterou rodiče vidí v aplikaci). Pokud schránka při přeposílání přepíše odesílatele na sebe, `/api/inbound` vezme původního odesílatele z `Reply-To` nebo `X-Original-From`.

5. **Upozornění**: v Supabase spusťte `supabase/upozorneni.sql`. Otevřete `https://<adresa-aplikace>/admin` > Nastavení služeb > Upozornění (jen účet z `ADMIN_EMAILS`), tři hodnoty vložte do Vercelu (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET), udělejte Redeploy a příkaz ze stránky spusťte v Supabase SQL Editoru. V Aloizovi pak *Nastavení > Upozornění > Zapnout*. Na iPhonu jen z ikony na ploše (Safari > Sdílet > Přidat na plochu).
6. **Jazyky**: v Supabase spusťte `supabase/jazyk.sql`. Aplikace je ve 12 jazycích (cs, en, sk, pl, de, es, fr, it, pt, tr, ar, hi), výchozí podle zařízení, přepínač na přihlášení a v *Nastavení > Jazyk*. Texty jsou v `lib/i18n/`, serverové (upozornění, kalendář, e-maily) v `lib/i18n-server.ts`.
7. **WhatsApp**: v Supabase spusťte `supabase/whatsapp.sql`. Na developers.facebook.com vytvořte aplikaci typu *Business* s produktem *WhatsApp*. V *WhatsApp > API Setup* je testovací číslo, jeho *Phone number ID* a seznam až 5 ověřených telefonů, kterým smí odpovídat. V *Configuration > Webhook* zadejte `https://<adresa-aplikace>/api/whatsapp`, *Verify token* = `WHATSAPP_VERIFY_TOKEN` a odebírejte pole `messages`. Trvalý token vyrobte v Business Settings > System users (oprávnění `whatsapp_business_messaging`, `whatsapp_business_management`). Do Vercelu: `NEXT_PUBLIC_WHATSAPP_NUMBER`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`. Rodič pak v *Nastavení > WhatsApp* klepne na *Propojit* a odešle připravenou zprávu s kódem.
8. **Hlasovky a dotazy**: na console.groq.com si založte účet (zdarma, bez karty) a v *API Keys* vytvořte klíč. Do Vercelu ho vložte jako `TRANSCRIBE_API_KEY` (Secret) a udělejte Redeploy. Pak Aloiz přepíše hlasovku z WhatsAppu i nahrávku z tlačítka mikrofonu v aplikaci (Whisper, zvládne češtinu i ostatní jazyky). Dotazy typu „Kdy má Ema příště tělocvik?“ fungují bez dalšího nastavení: v aplikaci přes ikonu bubliny vedle Nastavení nebo prostým napsáním či namluvením otázky, na WhatsAppu stačí otázku poslat. Historie v aplikaci se ukládá k účtu, lze v ní pokračovat na jiném zařízení a automaticky se maže po 90 dnech.
8. **Společná rodina**: v Supabase spusťte `supabase/rodina.sql` (jde spustit i opakovaně). Každý účet pak patří do rodiny, členové rodiny, události, úkoly a zdroje vidí všichni její dospělí. V *Nastavení > Sdílet rodinu* se vytvoří pozvánka (odkaz platí 7 dní, jednou). Každý si může členy pojmenovat po svém (tabulka `member_names`). Přidělení položky jinému dospělému mu pošle upozornění (`/api/push/assign`).
9. **Bakaláři**: v Supabase spusťte `supabase/skola.sql`. Otevřete `/admin` > Nastavení služeb > Školní systémy, vygenerovaný klíč vložte do Vercelu jako `SCHOOL_SECRET` (typ Secret) a udělejte Redeploy. V Aloizovi se pak v *Nastavení* objeví *Školní systémy*: rodič najde školu podle obce, zadá jméno a heslo do Bakalářů a vybere člena rodiny. Heslo se nikam neukládá, jen zašifrovaný obnovovací klíč. Stahuje se samo každé 4 hodiny (přes plánovač upozornění, takže musí být hotový krok 5), nebo tlačítkem *Stáhnout teď*. Klíč `SCHOOL_SECRET` už neměňte, jinak se všechna propojení musí přihlásit znovu.
10. **Spolupráce v rodině**: v Supabase spusťte `supabase/spoluprace.sql`. Pozvánka může být pro chůvu nebo babičku jen ke čtení a jen k vybraným dětem, a událost jde sdílet odkazem `/akce/<kód>` i lidem bez účtu.

9. **Důvěra a provoz**: v Supabase spusťte `supabase/zpetna-vazba.sql`. Ve Vercelu volitelně vyplňte `OPERATOR_INFO` (údaje provozovatele na stránkách `/soukromi` a `/podminky`), `CONTACT_EMAIL` (výchozí `support@aloiz.eu`) a `ADMIN_EMAILS` (komu přijde upozornění o nové zprávě). Zprávy z *Nastavení > Nahlásit chybu / nápad* najdete v Supabase > *Table Editor* > `feedback` (sloupec `done` si zaškrtněte, až je vyřešíte). Rodič si v *Nastavení > Moje data* stáhne všechna data (`/api/export`, JSON) a kalendář (.ics). *Účet > Zrušit účet* smaže vše včetně souborů (`/api/account`).
11. **Do kdy (konec akce)**: v Supabase spusťte `supabase/do-kdy.sql` (jde spustit i opakovaně). U událostí se pak v úpravě i při kontrole objeví *Do kdy* (poslední den) a *Čas konce*. AI konec vyčte ze zprávy (škola v přírodě, výlet, „od 9 do 11“). Vícedenní akce je v každém dni rozsahu v Dnes a v Kalendáři, v odběru kalendáře (.ics) jako jeden rozsah a kolize počítají se skutečným koncem (`lib/span.js`, `lib/clash.js`). Bez spuštěného SQL aplikace funguje po staru a vícedenní akce z e-mailu nebo WhatsAppu čekají na kontrolu.
12. **Střídavá péče**: v Supabase spusťte `supabase/stridava-pece.sql` (jde spustit i opakovaně, potřebuje `rodina.sql` a `spoluprace.sql`). V *Nastavení > Sdílet rodinu > Pozvat* je volba *Druhého rodiče z jiné domácnosti*: rodič vybere společné děti a pošle odkaz. Druhý rodič zůstane ve své rodině, jen k ní přibudou společné děti (tabulka `child_shares`); jejich události a úkoly vidí a mění obě domácnosti, ostatní členové a úkoly zůstanou každému zvlášť. V *Rodině* u dítěte jde sdílení ukončit: obě domácnosti si nechají všechno, co je u dítěte do té doby zapsané (druhá domácnost dostane kopii dítěte se všemi zápisy, domovská rodina kopie zápisů druhé domácnosti).
13. **Soukromé položky**: na běžící databázi spusťte `supabase/soukrome-polozky.sql` po `schema.sql` a po SQL souborech pro rodinu a sdílení, pokud je používáte. Vytvoří přepínač *Soukromé* v editoru úkolu/události a omezí přístup v databázi i v oznámeních, odběrech a odkazech.

12. **Prázdniny a svátky**: v Supabase spusťte `supabase/prazdniny.sql` (jde spustit i opakovaně). V *Nastavení > Prázdniny a svátky* si rodič vybere okres školy (v Praze městskou část), podle něj se doplní jarní prázdniny. Státní svátky a ostatní prázdniny se ukazují všem v Dnes, v Kalendáři i v odběru kalendáře (.ics). Termíny prázdnin vydává MŠMT na každý školní rok, nový rok se doplní do `SCHOOL_YEARS` v `lib/holidays.js`. Bez spuštěného SQL se ukazují prázdniny bez jarních. Okres u každého dítěte zvlášť (děti v různých okresech) přidá `supabase/prazdniny-deti.sql`.

### Zálohy

Bezplatný plán Supabase automatické zálohy nedělá. Než do Aloize pustíte víc rodin, zvažte plán Pro (denní zálohy na 7 dní). Do té doby je zálohou export, který si každý rodič stáhne v *Nastavení > Moje data*. Ruční záloha celé databáze: Supabase > *Database > Backups* (u placeného plánu), nebo na počítači `pg_dump` s adresou z *Project Settings > Database*. Záloha obsahuje osobní data, nikdy ji nedávejte do GitHubu.

## Vývoj na počítači

```bash
npm install
cp .env.example .env.local   # a doplnit hodnoty
npm run dev
```

## Jak to funguje

- `lib/aloiz-app.js`: celé rozhraní (obrazovky Dnes, Přidat, Kontrola, Dítě, Kalendář, Nastavení).
- `app/api/extract`: přijme text, fotky nebo PDF a pošle je Claude (`lib/extract.ts`).
- `app/api/inbound`: přijme přeposlaný e-mail z Postmarku, rodiče pozná podle adresy odesílatele a návrhy uloží ke kontrole.
- `app/api/whatsapp`: webhook WhatsAppu. Rodiče pozná podle propojeného čísla, fotku, PDF nebo text přečte (společná cesta s e-maily v `lib/ingest.ts`), uloží a odpoví, co našel. Hlasovky zatím neumí (Claude neposlouchá zvuk), poradí psaní nebo diktování.
- `app/api/school`: propojení s Bakaláři (`lib/bakalari.ts`). Přihlásí se heslem jen jednou, obnovovací klíč uloží zašifrovaný (`lib/secret-box.ts`, AES-256-GCM, klíč `SCHOOL_SECRET`). Stahování (`lib/school-sync.ts`) bere nové zprávy Komens, domácí úkoly a akce a pouští je stejnou cestou jako e-maily (`lib/ingest.ts`). Co už přečetl, si pamatuje v tabulce `school_seen`. Běží z `/api/push/cron`. Rozhraní Bakalářů není pro cizí aplikace oficiálně podporované, může se změnit.
- `app/api/ask`: historie konverzací „Zeptej se Aloize“ v Supabase (`ask_history`), oddělená podle účtu a automaticky mazaná po 90 dnech (`supabase/ask-history.sql`).
- `lib/car-registry.ts`: technické údaje a platnost STK českých aut se načítají podle VIN z Registru silničních vozidel. Datum a kilometry jednotlivých kontrol doplňuje měsíční streamovaný import otevřených dat Ministerstva dopravy (`scripts/car-stk-open-data.mjs`); stahuje se pouze aktuální CSV a do databáze se ukládají jen záznamy aut Aloizu. Po registraci API klíče na [dataovozidlech.cz](https://dataovozidlech.cz/registraceApi) jej nastavte ve Vercelu jako `DATAOVOZIDLECH_API_KEY` (Secret) a spusťte `supabase/auto-registry.sql` po `auto.sql` a `auto-vin.sql` (u již běžící instalace tento SQL soubor spusťte znovu). Pro import nastavte v GitHubu v *Settings > Secrets and variables > Actions* tajné hodnoty `SUPABASE_URL` a `SUPABASE_SERVICE_ROLE_KEY`; jednorázově spusťte workflow *Import STK z otevřených dat* (volba `force` znovu načte aktuální soubory). Další aktualizace běží měsíčně. Slovenská a ostatní auta lze zatím doplňovat ručně.
- `app/api/calendar/[token]`: tajný odkaz na kalendář pro Google, Apple a Outlook, s připomínkami.
- `app/api/push/cron`: každých 5 minut (volá ho pg_cron v Supabase) pošle ranní a večerní souhrn a připomínky (`lib/notify.ts`, `lib/push.ts`, `public/sw.js`).
- `supabase/kontrola-pristupu.sql`: zpřísnění přístupu (jen čtení nemění účtenky, předplatné, auta a Koš; e-mail v profilu mění jen server). Spouští se i v novém projektu, až po SQL modulů.
- `supabase/hlidac-terminu.sql`: doklady v Hlídači termínů (`lib/hlidac.js`, denní úkoly `lib/hlidac-server.ts`, čtení fotky `app/api/doklad`). Spouští se i v novém projektu po `schema.sql`.
- `supabase/hlidac-zdravi.sql`: zdraví v Hlídači termínů (souhlas `profiles.health_ok`), spouští se po `hlidac-terminu.sql`.
- `supabase/zakaznicke-karty.sql` (a `karty-logo.sql` = sloupec web kvůli logu): modul Zákaznické karty (`lib/cards.js`, kreslení kódu `lib/card-code.js`, čtení z fotky v zařízení `lib/card-read.js`, testy `scripts/cards.test.mjs`). Spouští se i v novém projektu po `schema.sql`.
- `supabase/kapesne.sql`: modul Kapesné a Táta Banka (výpočty a tarif `lib/pocket.js`, server `lib/pocket-server.ts`, testy `scripts/pocket.test.mjs`). Spouští se i v novém projektu po `schema.sql`; bez něj se modul v aplikaci neukáže.
- `supabase/rozvrh.sql`: modul Rozvrh (pravidla `lib/timetable.js`, stažení ze školy a upozornění `lib/timetable-server.ts`, zápis `app/api/timetable`). Spouští se i v novém projektu po `schema.sql`; bez něj se modul v aplikaci neukáže.
- `supabase/zmeny-rodiny.sql` a `supabase/soubeh-a-email.sql`: odchod, připojení a zrušení účtu bez ztráty dat, souběžné úpravy, návrat změny od AI a ověření dalších e-mailových adres (testy `scripts/merge-row.test.mjs`, `scripts/mail-auth.test.mjs`). Spouští se **jako poslední**, i v novém projektu a po každém opakovaném spuštění starších souborů pro rodinu.
- `supabase/rychlost-a-prava.sql`: rychlejší pravidla přístupu (podmínky jednou za dotaz, indexy), zákaz zápisu do `ai_usage` z aplikace a Auto jen ke čtení po konci tarifu (`module_access`). Spouští se až za dvěma předchozími, jde spustit opakovaně.
- Testy: `.github/workflows/testy.yml` při každé změně pustí `scripts/*.test.mjs`, typy, sestavení a zkoušku rodiny na čisté databázi (`scripts/db/zkouska.sh`, pořadí SQL v `scripts/db/poradi.txt`; nový SQL soubor tam připište). Jestli ostrá databáze odpovídá kódu, ukáže `scripts/db/kontrola-stavu.sql` vložená do SQL Editoru (jen čte); po změně SQL ji obnoví `ZAPSAT=1 scripts/db/zkouska.sh`.
- `REVIEW_CODE` (Vercel, Secret): kód k účtu recenzenta Google Play (`REVIEW_EMAILS`). Bez něj se účet otevře jen zadáním e-mailu; stejný kód patří do Play Console > Přístup k aplikaci.
- `supabase/schema.sql`: tabulky a pravidla, aby každý viděl jen data své rodiny.
- `supabase/rodina.sql`: společná rodina pro víc účtů, pozvánky, vlastní pojmenování členů. V novém projektu už je obsažené ve `schema.sql`.
- `supabase/stridava-pece.sql`: střídavá péče, společné děti dvou rodin. V novém projektu už je obsažené ve `schema.sql`.
- `supabase/spoluprace.sql`: přístup jen ke čtení (role a vybrané děti), sdílení jedné akce odkazem. V novém projektu už je obsažené ve `schema.sql`.
- `supabase/jazyk.sql`: sloupec `lang` v profilu (jazyk upozornění, kalendáře a přeposlaných e-mailů). V novém projektu už je obsažené ve `schema.sql`.
- `supabase/zdroje-a-nastaveni.sql`: doplnění pro už běžící databázi (zdroje s fotkami, úkoly u událostí, ukládání bez kontroly). V novém projektu už je obsažené ve `schema.sql`.

Hlas: aplikace používá rozpoznávání řeči v prohlížeči (Chrome, Safari, Edge). Kde není, zobrazí tip na diktování klávesnicí.
