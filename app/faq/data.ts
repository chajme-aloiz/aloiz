// Časté otázky (FAQ) – česky; překlady v i18n/<jazyk>.ts (stejná id), výběr ve faq-lang.ts. Změnu otázek dělat ve všech jazycích.
// Odpověď = řádky; „- “ na začátku = odrážka, **tučně**. Id otázky = kotva (/faq#lojzici).
// SE SPUŠTĚNÍM PLATEB přepsat otázky v kategorii „Co je zdarma a co se platí“ (teď: „plánujeme spustit koncem prosince“).
export type FaqItem = { id: string; q: string; a: string[] };
export type FaqCat = { id: string; title: string; items: FaqItem[] };

export const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Co je Aloiz a co umí",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Co je Aloiz?",
    "a": [
     "Aloiz je pomocník pro školní a rodinný život. Pošleš mu fotku lístečku, screenshot, e-mail ze školy, zprávu nebo hlasovku a on z toho vytáhne, co se kdy koná, kdo kam má jít a co je potřeba zařídit. Všechno zapíše do kalendáře a seznamu úkolů pro celou rodinu."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Pro koho je?",
    "a": [
     "Pro rodiče dětí ve školce i ve škole a pro všechny, kdo pomáhají: partnera, babičku, dědu nebo chůvu. Zvládne i střídavou péči."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Jaké záznamy Aloiz vytváří?",
    "a": [
     "Jen dva druhy, ať je to jednoduché:",
     "- **Událost** = co se koná, kdo kde a kdy má být (plavání, besídka, schůzka). Bez času platí na celý den, může trvat i víc dní.",
     "- **Úkol** = co je potřeba zařídit (podepsat, zaplatit, donést, koupit, odvézt). Má buď konkrétní den („V den“), nebo lhůtu („Nejpozději do“), nebo je bez termínu.",
     "Příklad: „v pondělí v 5 odvézt Kubíka na plavání“ = událost Plavání u Kubíka + úkol Odvézt u tebe."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Co dalšího umí?",
    "a": [
     "- Najde v pozvánce platbu a připraví **QR kód** pro bankovní aplikaci.",
     "- Pozná **vyzvednutí zásilky** a uloží přepravce, číslo zásilky a heslo.",
     "- Hlídá **duplicity, změny, zrušení a kolize** (dvě věci ve stejnou dobu).",
     "- **Nemocné dítě**: jedním klepnutím zapíše nemoc, připraví omluvenku ke zkopírování a u připojené jídelny zruší obědy.",
     "- **Prázdniny a státní svátky** podle okresu tvého dítěte.",
     "- **Zeptej se Aloize**: „Kdy má Ema příště plavání?“, „Co mám tento týden zaplatit?“ (i hlasem nebo přes WhatsApp).",
     "- Funguje **i bez signálu** (ukáže poslední stav, změny odešle později).",
     "- Umí 15 jazyků."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Musím si něco instalovat?",
    "a": [
     "Nemusíš. Aloiz běží v prohlížeči na aloiz.vercel.app. Na telefonu si ho přidáš na plochu (v Safari Sdílet > Přidat na plochu, v Chrome menu > Přidat na plochu) a pak se chová jako aplikace. Pro Android bude brzy i v Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Funguje na iPhonu i Androidu? A na počítači?",
    "a": [
     "Ano, na všem s moderním prohlížečem. Na iPhonu fungují upozornění jen tehdy, když Aloize otevíráš z ikony na ploše."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Přidávání záznamů",
  "items": [
   {
    "id": "pridani",
    "q": "Jak přidám záznam?",
    "a": [
     "Klepni na **Přidat** a vyber:",
     "- **Vyfotit** – lísteček, nástěnku, sešit (najednou až 3 fotky),",
     "- **Nahrát** – obrázek, screenshot, PDF nebo Word (.docx),",
     "- **Vlastní text** – vložíš zkopírovanou zprávu,",
     "- **Hlasovka** – klepneš na mikrofon a řekneš to („Kuba má ve středu v deset zubaře“),",
     "- **Zadat ručně** – vyplníš formulář sám, bez AI.",
     "Stačí jedna věta: „babička má 14. března narozeniny“, „Ema má horečku, do pátku je doma“, „občanka mi platí do května“, „Kuba by chtěl lego“, „Ema dostala 50 Kč“ nebo „přihlášku jsem odevzdal“. Po přidání ti nahoře ukážu, **do kterého modulu** jsem to zapsal, a klepnutím ho otevřeš."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Co je pole „Další kontext“?",
    "a": [
     "Nepovinná poznámka pro Aloize, např. „Týká se jen Emy“ nebo „Peníze už jsme dali“. Má přednost před tím, co je ve zprávě."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Musím každý záznam schvalovat?",
    "a": [
     "Ne. V **Nastavení** si pro každý typ zvlášť zvolíš, jestli ho Aloiz přidá bez tečky, označí tečkou do prvního otevření, nebo počká na schválení. Stávající nastavení zůstane zachované. Položky ze školních systémů vždy čekají na schválení."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Jak Aloiz pozná, pro koho to je?",
    "a": [
     "Podle jmen, přezdívek, třídy a školy, které vyplníš u členů rodiny. Když to nepozná, dá záznam tobě („Já“) a ty ho můžeš přesunout."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Můžu sdílet fotku přímo z galerie nebo z Messengeru?",
    "a": [
     "Ano. V galerii nebo jiné aplikaci klepni na **Sdílet > Aloiz**, případně připiš kontext a odešli. Aloiz to přečte na pozadí a dá vědět, kolik položek přidal. (Na Androidu, kde je Aloiz přidaný na plochu nebo z Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Můžu poslat zprávu e-mailem nebo přes WhatsApp?",
    "a": [
     "Ano, viz část F (E-mail a WhatsApp)."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Jak dlouhou zprávu Aloiz přečte?",
    "a": [
     "Najednou nejvýš 3 fotky, PDF do 5 stran a 3 MB, nebo text do 8 000 znaků. U delších věcí pošli jen část s termíny."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Co znamená „X dní předem“ ve zprávě?",
    "a": [
     "Když škola napíše třeba „přihlášky odevzdejte 3 dny předem“, Aloiz dá úkolu termín o 3 dny dřív než akci."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Pozná Aloiz opakované akce?",
    "a": [
     "Ano: každý den, týden, 2 týdny, měsíc (třeba každé první úterý nebo poslední pátek) a rok. Opakování jde nastavit i ručně, včetně „Opakovat do“."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Úprava, mazání, vyřízení",
  "items": [
   {
    "id": "uprava",
    "q": "Jak upravím záznam?",
    "a": [
     "Klepni kamkoli na řádek záznamu. Otevře se úprava, kde změníš název, typ, pro koho, datum, čas, místo, opakování, připomínku a poznámku. Pak **Uložit**."
    ]
   },
   {
    "id": "mazani",
    "q": "Jak záznam smažu?",
    "a": [
     "Dvě možnosti:",
     "- **Posuň řádek prstem do strany** (doleva nebo doprava) a potvrď smazání.",
     "- Nebo záznam otevři a dole klepni na **Smazat položku**.",
     "Hned po smazání můžeš klepnout na **Vrátit**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Smazal jsem omylem. Jde to vrátit?",
    "a": [
     "Ano. Smazané záznamy jsou 30 dní v **Koši** (menu ≡ > Koš). Klepni na **Obnovit**. Po 30 dnech samy zmizí."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Jak smažu jen jeden termín opakované akce?",
    "a": [
     "Při mazání opakované akce se Aloiz zeptá, jestli smazat jen tento den, nebo celou opakovanou akci."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Jak označím úkol jako hotový?",
    "a": [
     "Klepni na kolečko u úkolu. Úkol se přesune do **Hotovo** (s možností Vrátit). V úpravě úkolu je také přepínač **Vyřízeno**. U opakovaného úkolu se vyřídí jen daný termín."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Kde najdu hotové úkoly a jak je vrátím?",
    "a": [
     "Na obrazovce **Úkoly** dole klepni na **Hotovo** (nebo na kartě člena rodiny). Klepnutím na kolečko úkol vrátíš zpátky. Tlačítkem **Vyčistit hotové** je smažeš."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Kde vidím, z čeho záznam vznikl?",
    "a": [
     "V úpravě záznamu klepni vpravo nahoře na **Zdroj**. Uvidíš původní fotku, e-mail nebo text a všechno, co z něj vzniklo. Když Aloiz něco přečetl špatně, klepni na **Přečíst znovu**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Proč u zdroje vidím „Zdroj je zašifrovaný“?",
    "a": [
     "Původní zprávy a fotky jsou zašifrované klíčem, který je jen v zařízení, kde jsi je nahrál (viz část J). Na jiném telefonu nebo prohlížeči je proto neotevřeš. Samotné záznamy (události a úkoly) vidíš všude."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Jak smažu člena rodiny?",
    "a": [
     "Nastavení > Rodina > klepni na člena > smazat. Smažou se i jeho záznamy. Když je někdo v rodině dvakrát, použij **Spojit s…** a záznamy se přesunou na jednoho."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Seznamy a obrazovky",
  "items": [
   {
    "id": "seznamy",
    "q": "Jaké seznamy a pohledy Aloiz má?",
    "a": [
     "- **Dnes** – co je dnes, karta **Zítra tě čeká**, úkoly s blížící se lhůtou (3 dny a méně) a pod tím plynule **Další dny** po dnech. Posouváním dolů se načítají další týdny.",
     "- **Kalendář** – měsíční přehled. Klepnutím na den vidíš, co v něm je, a můžeš na něj přidat záznam.",
     "- **Úkoly** – všechny nevyřízené úkoly: na konkrétní den, s lhůtou „Do termínu“ a **Bez termínu**. Nahoře vybereš člena rodiny.",
     "- **Nákup** – nákupní seznam, najdeš ho ve spodní liště, nebo když lištu vytáhneš nahoru. Úkoly typu „Koupit plavky“ se sem samy sběhnou, další věci připíšeš ručně.",
     "- **Zítra tě čeká / Doplnit** – co je potřeba zabalit nebo nachystat na zítřek. Zaškrtáváš, co je vyřešené.",
     "- **Hotovo** – vyřízené úkoly.",
     "- **Ke kontrole** – záznamy s tečkou, které jsi ještě nezkontroloval.",
     "- **Karta člena rodiny** – co ho čeká tento týden a v příštích 3 týdnech a jeho úkoly. Přehled jde zkopírovat a poslat druhému rodiči.",
     "- **Obědy** – kdo má na který den objednaný oběd (když připojíš jídelnu).",
     "- **Archiv** – všechny fotky, soubory a e-maily, ze kterých Aloiz četl, po měsících.",
     "- **Koš** – smazané záznamy za posledních 30 dní.",
     "- **Hledat** – lupa dole: hledá v záznamech i v nahraných zprávách."
    ]
   },
   {
    "id": "kronika",
    "q": "Co je Kronika?",
    "a": [
     "Rodinný nebo osobní deník po dnech. Ke dni si uložíš fotku a pár slov, ke kterým se dá později vracet. Najdeš ji ve spodní liště, nebo když lištu vytáhneš nahoru.",
     "Osobní deník vidíš jen ty, rodinný ti, které k němu vybereš. Zápisy z aplikace Day One si můžeš načíst a celou Kroniku zase stáhnout.",
     "Od Zlaté klasiky máš jeden osobní a jeden rodinný deník a u zápisu jednu fotku. V tarifu Jedu bomby je deníků, kolik chceš, a u zápisu až 5 fotek."
    ]
   },
   {
    "id": "vydaje",
    "q": "Co umí Výdaje, Účtenky a Předplatné?",
    "a": [
     "Na obrazovce Dnes klepni dole ještě jednou na **Dnes** a v zásuvce otevři **Výdaje**. Na jednom místě vidíš, kolik do rodiny přišlo, kolik odešlo a za co. Výpis z banky nahraješ v CSV nebo PDF, k bance se nic nepřipojuje.",
     "- **Účtenky**: účtenku vyfotíš nebo přepošleš, Aloiz ji přečte (1 Lojzík), uloží a před koncem záruky ti připomene.",
     "- **Předplatné**: kolik platíš, kdy je další platba a kdy smlouvu zrušit. Patří sem i zálohy na energie.",
     "**Účtenky** má každý placený tarif, **Výdaje** a **Předplatné** jsou od Zlaté klasiky."
    ]
   },
   {
    "id": "auto",
    "q": "Co umí modul Auto?",
    "a": [
     "Zapamatuje si servis, STK, olej i pneumatiky, pohlídá termíny a spočítá, kolik tě auto stojí. Stačí vyfotit účet ze servisu nebo protokol z STK, nebo všechno zapsat ručně. Najdeš ho ve spodní liště, nebo když lištu vytáhneš nahoru. Patří k tarifům od Zlaté klasiky.",
     "V oddílu **Spotřeba** zapíšeš tankování nebo nabíjení, nebo pošleš účtenku z pumpy. Ze dvou tankování do plna a stavu km spočítám spotřebu a cenu paliva na 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Jak dostanu do Aloize rozvrh dětí?",
    "a": [
     "Na obrazovce Dnes klepni dole ještě jednou na **Dnes** a v zásuvce otevři **Rozvrh** a vyber dítě. Rozvrh stáhnu z připojených Bakalářů, EduPage nebo Školy OnLine (bez Lojzíka, i se suplováním a odpadlými hodinami), přečtu ho z fotky nebo PDF (1 Lojzík), nebo ho zadáš ručně.",
     "Uvidíš, kdy kdo začíná a končí a co má teď. K předmětům si napíšeš, co se nosí, a večer předem to připomenu. Když se na dnešek nebo zítřek změní začátek nebo konec, dám vědět (jen u rozvrhu staženého ze školy). Dítěti ho pošleš jako obrázek.",
     "Písemku nebo domácí úkol přidáš i přes **+**: vlož snímek, fotku nebo zprávu a já ji zapíšu do Rozvrhu ke správnému předmětu (1 Lojzík).",
     "**Rozvrh** patří k tarifům od Zlaté klasiky."
    ]
   },
   {
    "id": "navyky",
    "q": "Jak fungují Návyky?",
    "a": [
     "Na obrazovce Dnes klepni dole ještě jednou na **Dnes** a v zásuvce otevři **Návyky**. Přes **+** přidáš nový: **Splnit** (cvičit, číst si), **Množství** (8 sklenic vody) nebo **Omezit** (sladké nejvýš dvakrát týdně). Vybereš dny nebo kolikrát týdně, a když chceš, i čas připomínky. V upozornění stačí klepnout na Hotovo. Přes **Nedělat** si hlídáš, co nějakou dobu dělat nechceš, třeba měsíc nekupovat sladké, a zapíšeš jen den, kdy to nevyjde.",
     "Každý den jen odškrtneš. V návyku uvidíš úspěšnost, nejdelší řadu a měsíc po dnech, v nabídce **≡** i roční přehled. Dny nemoci se nepočítají a dovolenou vynecháš přes **Nepočítat dny**. Můžeš taky napsat do **+** nebo na WhatsApp „dnes jsem cvičil“ a já to zapíšu (1 Lojzík). Stejně založíš i nový, třeba „návyk cvičit třikrát týdně“.",
     "Návyky můžeš vést i dětem a v Kapesném jim za splněný týden přidat odměnu (Kapesné je od Zlaté klasiky). Na Dnes je jen krátká zmínka, že na dnešek nějaké návyky jsou. **Návyky** patří ke každému placenému tarifu, už od Pohodindy."
    ]
   },
   {
    "id": "kapesne",
    "q": "Jak funguje Kapesné a Táta Banka?",
    "a": [
     "Na obrazovce Dnes klepni dole ještě jednou na **Dnes** a v zásuvce otevři **Kapesné** a u dítěte nastav, kolik a kdy dostává. V den výplaty to ráno připomenu a ty jen klepneš na Vyplatit. Vybereš, kde peníze budou. **Na ruku**: dítě si je vezme. **Do trezoru**: máš je u sebe a zapisuješ, za co je vydáš. **Do banky** (Táta Banka): máš je u sebe a navíc je úročíš. Úrok určíš ty, počítá se každý den ze zůstatku, připisuje se týdně nebo měsíčně a dál se úročí. U přání, na které dítě šetří, ukážu, za jak dlouho na něj bude mít.",
     "V bance jde peníze na čas zamknout za vyšší úrok (Termínovaný vklad). Přes **Ukázat dítěti** se skryjí tlačítka pro rodiče a telefon můžeš dítěti podat. Peníze jsou jen zapsané, opravdové zůstávají u tebe. **Kapesné** patří k tarifům od Zlaté klasiky.",
     "Můžeš přidat i **Odměnu za práci**. Dítě práci udělá, ty klepneš na Hotovo a odměna se přidá k příštímu kapesnému, nebo ji vyplatíš hned. A přes **Odkaz pro dítě** se dítě podívá na svoje úspory, cíle a práce na svém telefonu, bez účtu. Odkaz můžeš kdykoli zrušit."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Můžu mít v Aloizovi zákaznické karty z obchodů?",
    "a": [
     "Ano. Otevři **Nákup** a nahoře přepni na **Zákaznické karty**, vyfoť kartičku nebo nahraj snímek obrazovky z aplikace obchodu a já z něj vezmu čárový nebo QR kód. Číslo můžeš i opsat. U pokladny kartu otevřeš a necháš kód načíst, funguje to i bez signálu.",
     "Karet může být, kolik chceš, a jsou zdarma. Vidíš je jen ty, rodina ne. Pokud obchod kód ve své aplikaci pravidelně mění, uložená karta u něj fungovat nebude."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Co umí Hlídač termínů?",
    "a": [
     "Na obrazovce Dnes klepni dole ještě jednou na **Dnes** a v zásuvce otevři **Hlídač termínů** a zapiš, do kdy platí občanka, pas nebo řidičák, případně kdy je čas na prohlídku, zubaře nebo očkování. Jde to u dětí i u dospělých. Včas ti z toho připravím úkol. Datum umím přečíst i z fotky dokladu (1 Lojzík), fotku ani číslo dokladu neuložím.",
     "Zdravotní termíny ukládám jen s tvým souhlasem, který můžeš kdykoli odvolat. Chůva a babička s přístupem ke čtení Hlídač nevidí. **Hlídač termínů** patří k tarifům od Zlaté klasiky.",
     "Pohlídám i termíny domácnosti: pojištění domu, servis kotle, kominíka a revize. Když úkol odškrtneš, zeptám se na další termín."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Jak přidám narozeniny a výročí?",
    "a": [
     "Otevři **Kalendář**, klepni na menu ≡ a vyber **Narozeniny**. Klepnutím na jméno záznam upravíš, a v menu ≡ na obrazovce Narozeniny a výročí najdeš **Narozeniny z kontaktů** a načteš je ze souboru s kontakty. Každý rok je připomenu, a když vyplníš rok, ukážu i počet let. Dny můžeš dát do skupin a u skupiny vybrat, jestli ji uvidí rodina, nebo jen ty. Je to zdarma. U každého můžeš zapnout **Připomenout dárek** a pár dní předem ti založím úkol, nápady na dárek si k němu zapisuj během roku. Dětem doplň datum narození v **Nastavení > Rodina**. Nápad zapíšeš nejrychleji v **Přidat > Dárek**, i k člověku, jehož narozeniny neznáš."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Jak vidím jen věci jednoho dítěte?",
    "a": [
     "Na Dnes, v Kalendáři i v Úkolech vyber člena rodiny v nabídce nahoře."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Pro koho může být úkol?",
    "a": [
     "Pro konkrétního člena, pro **Rodiče** (vidí ho všichni dospělí), pro **Děti** nebo pro **Celou rodinu**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Jak skryju, co nechci vidět?",
    "a": [
     "U „Bez termínu“, „Do termínu“, karty „Zítra tě čeká“ i u jednotlivých měsíců je ikonka oka, která část schová."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Dá se zobrazení zhustit nebo přepnout na tmavé?",
    "a": [
     "Ano. Nastavení > Zobrazení: **Vzdušné / Kompaktní / Úsporné** a **Den / Noc**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Připojení školních systémů",
  "items": [
   {
    "id": "skoly",
    "q": "Které školní systémy umíš připojit?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** a pro školky **Twigsee**. Další (např. Edookit) připravujeme."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Jak školní systém připojím?",
    "a": [
     "Menu ≡ > Nastavení > **Školní systémy** > Připojit. Vyber systém, najdi školu (u Bakalářů podle města) a zadej stejné přihlašovací jméno a heslo jako do školní aplikace. U Twigsee je to e-mail a heslo."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Co Aloiz ze školy stahuje?",
    "a": [
     "Zprávy od školy a akce ze školního kalendáře (u Twigsee příspěvky z nástěnky a akce školky). Známky nestahuje. Domácí úkoly z Bakalářů a EduPage, u EduPage i písemky, ukazuje u hodin v modulu **Rozvrh**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Jak často?",
    "a": [
     "Sám několikrát denně (zhruba každé 4 hodiny). Kdykoli můžeš klepnout na **Stáhnout teď**."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Uloží se to samo?",
    "a": [
     "Ne. Co Aloiz ve škole najde, ti nejdřív ukáže ke schválení. Každou položku uložíš, upravíš nebo smažeš."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Je moje heslo do školy v bezpečí?",
    "a": [
     "U Bakalářů si Aloiz heslo neukládá: použije ho jen k přihlášení a dál drží jen zašifrovaný přístupový klíč. Kde systém trvalé přihlášení neumí, uloží Aloiz heslo zašifrované jen na serveru. Odpojením se všechno smaže. Podrobně v Ochraně soukromí."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Co když změním heslo do školy?",
    "a": [
     "Aloiz ti dá vědět upozorněním a v Nastavení > Školní systémy uvidíš **Přihlásit znovu**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Stojí stahování Lojzíky?",
    "a": [
     "Jedno stažení stojí nejvýš jednoho Lojzíka, a jen když v něm Aloiz něco nového najde."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Jak připojení zruším?",
    "a": [
     "Nastavení > Školní systémy > **Odpojit**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Připojení jídelny, e-mailu, WhatsAppu a kalendáře",
  "items": [
   {
    "id": "obedy",
    "q": "Které jídelny umíš?",
    "a": [
     "**Strava.cz, iCanteen a MobilKredit**."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Co v Obědech můžu dělat?",
    "a": [
     "Vidíš, kdo má na který den oběd, jídelníček a stav konta. Obědy můžeš **objednat, zrušit nebo vyměnit**. Po uzávěrce jídelny to nejde."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Jak jídelnu připojím?",
    "a": [
     "Na Dnes klepni na **Obědy** > Připojit jídelnu. Vyber systém, zadej číslo nebo adresu jídelny, přihlašovací jméno a heslo a vyber, čí je to účet. Jídelen může být víc."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Zruší Aloiz obědy, když je dítě nemocné?",
    "a": [
     "Ano. Při zapsání nemoci zaškrtni **Zrušit obědy na tyto dny**. Upozorní tě, když je na některý den už po uzávěrce nebo když oběd nepůjde vrátit."
    ]
   },
   {
    "id": "email",
    "q": "Jak pošlu Aloizovi e-mail?",
    "a": [
     "Přepošli ho na **aloiz@aloiz.eu** z adresy, kterou máš v Aloizovi. Další svoje adresy přidáš v Nastavení > Přeposílání e-mailů. Každou potvrdíš odkazem, který na ni Aloiz pošle. Za chvilku se záznamy objeví v apce. Osobní věci z přeposlaného e-mailu patří tomu, komu byl původně určený."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Jak připojím WhatsApp?",
    "a": [
     "Nastavení > **WhatsApp** > Připojit. Otevře se WhatsApp s připravenou zprávou s kódem, stačí ji odeslat (kód platí hodinu). Pak Aloizovi posíláš fotky, dokumenty, text, hlasovky, nebo se ho rovnou ptáš. Přeposlaná zpráva a text, který k ní připíšeš, se čtou spolu. Odpojit jde v Nastavení."
    ]
   },
   {
    "id": "telegram",
    "q": "Jak připojím Telegram?",
    "a": [
     "Nastavení > **WhatsApp, Messenger a Telegram** > Připojit Telegram. Otevře se Telegram s botem Aloiz, stačí klepnout na Start (odkaz platí hodinu). Pak Aloizovi posíláš nebo přeposíláš fotky, dokumenty, text, hlasovky, nebo se ho rovnou ptáš. Přeposlaná zpráva a text, který k ní připíšeš, se čtou spolu. Odpojit jde v Nastavení."
    ]
   },
   {
    "id": "kalendar",
    "q": "Jak dostanu záznamy do svého kalendáře (Google, iPhone, Outlook)?",
    "a": [
     "Nastavení > **Kalendář v telefonu**. Vyber, co chceš: **Vše, jen Události, nebo jen Úkoly** (úkoly mají v názvu ☐). Pak:",
     "- **iPhone a Mac**: klepni na iPhone a Mac a potvrď Odebírat.",
     "- **Google kalendář**: odběr jde přidat jen v prohlížeči (nejlépe na počítači). Aloiz zkopíruje adresu, ty ji vložíš do „URL kalendáře“. Pak se kalendář ukáže i v mobilu.",
     "Tip: přidej Události a Úkoly zvlášť a nastav každému jinou barvu.",
     "Pod tím si vybereš, co ještě posílat: třeba záruční lhůty nebo narozeniny vypneš, návyky nebo nemoc zapneš. Platí to i pro kalendář, který už odebíráš."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Proč se změna v Google kalendáři neukázala hned?",
    "a": [
     "Google obnovuje odebírané kalendáře jen jednou za pár hodin. V Aloizovi je změna hned."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Můžu záznamy upravovat přímo v Google kalendáři?",
    "a": [
     "Zatím ne, kalendář je jen pro čtení. Úpravy dělej v Aloizovi."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Můžu si stáhnout kalendář jako soubor?",
    "a": [
     "Ano: Nastavení > Moje data > Stáhnout kalendář (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Rodina a sdílení",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Jak přidám členy rodiny?",
    "a": [
     "Menu ≡ > **Rodina** > Přidat. Vyber barvu, Dospělý nebo Dítě, jméno, přezdívky (jak dítěti říkají ve škole) a u dětí třídu a školu. Čím víc vyplníš, tím přesněji Aloiz pozná, komu co patří."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Jak pozvu partnera?",
    "a": [
     "Nastavení > Sdílet rodinu > **Pozvat do rodiny** > Partnera nebo dalšího rodiče. Pošli mu odkaz nebo QR kód. Odkaz platí 7 dní a jde použít jen jednou. Partner vidí a upravuje všechno a může zvát další."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Můžu pozvat babičku nebo chůvu, aby jen viděla?",
    "a": [
     "Ano, zvol **Chůvu, babičku nebo dědu**. Má přístup **jen ke čtení** a vidí jen děti, které vybereš."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Jak funguje střídavá péče?",
    "a": [
     "Pozvi **druhého rodiče z jiné domácnosti** a vyber společné děti. Uvidíte a budete upravovat jen záznamy těchto dětí, svoje ostatní věci má každý zvlášť. Sdílení jde kdykoli ukončit, oba si nechají kopii toho, co už bylo zapsané."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Musí mít každý člen rodiny účet?",
    "a": [
     "Nemusí. Děti jsou v Aloizovi jako členové rodiny bez účtu. Účet potřebuje jen ten, koho pozveš."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Jak pošlu akci rodičům, kteří Aloize nemají?",
    "a": [
     "Otevři událost > **Sdílet odkazem**. Kdo má odkaz, vidí název, termín, místo, poznámku a co s sebou, ale ne jména dětí. Může si akci přidat do kalendáře. Odkaz jde zrušit."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Jak z rodiny odejdu nebo někoho odeberu?",
    "a": [
     "Nastavení > Sdílet rodinu > Odejít z rodiny, nebo u člena **Odebrat z rodiny**. Co přidal, zůstane."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Upozornění a připomínky",
  "items": [
   {
    "id": "upozorneni",
    "q": "Jaká upozornění mi Aloiz pošle?",
    "a": [
     "- **Ráno** (7:00): co je dnes na programu.",
     "- **Večer** (19:00): co tě čeká zítra a co zabalit.",
     "- **Den před akcí** (18:00): co k ní ještě není vyřízené.",
     "- **V neděli** (18:00): přehled celého týdne.",
     "- **Připomínky** u jednotlivých záznamů. Každou jde odložit na později a úkol rovnou označit jako hotový.",
     "Každé jde zapnout nebo vypnout v Nastavení > Upozornění.",
     "Na **nové záznamy** upozornění nechodí. Kolik jich Aloiz přidal, ukáže okno přímo v aplikaci."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Jak upozornění zapnu?",
    "a": [
     "Nastavení > Upozornění > **Zapnout upozornění** a povol je v prohlížeči. Zapni to na každém zařízení, kde je chceš. Tlačítkem **Poslat zkoušku** ověříš, že chodí."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Upozornění mi nechodí. Co s tím?",
    "a": [
     "V Nastavení > Upozornění klepni na **Nic nevyskočilo?** Aloiz ti ukáže kroky přesně pro tvůj telefon nebo počítač. Na iPhonu musí být Aloiz otevřený z ikony na ploše."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Jak nastavím připomínku u konkrétní věci?",
    "a": [
     "V úpravě záznamu vyber **Připomínka**: v čase začátku, X minut/hodin předem, večer předem, týden předem, jen v ranním souhrnu, nebo vlastní.",
     "Samostatnou připomínku u záznamu dostane jen účet, který ji nastavil; ranní a večerní souhrny se dál řídí nastavením každého člena rodiny."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Zeptej se Aloize a hledání",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Na co se můžu Aloize zeptat?",
    "a": [
     "Na cokoli z kalendáře a úkolů: „Kdy má Ema příště plavání?“, „Co mám tento týden zaplatit?“. Jde to psát, mluvit i přes WhatsApp. Každá odpověď stojí jednoho Lojzíka."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Jak najdu starý záznam nebo zprávu?",
    "a": [
     "Klepni na lupu dole. Hledá v nadcházejících i proběhlých záznamech a v nahraných zprávách a fotkách."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Data a soukromí",
  "items": [
   {
    "id": "data",
    "q": "Kdo vidí moje data?",
    "a": [
     "Jen ty a ti, které do rodiny pozveš (babička a chůva jen děti, které jim vybereš)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Kde jsou data uložená?",
    "a": [
     "Na serverech v EU (Frankfurt, služba Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Čte moje zprávy umělá inteligence? Učí se na nich?",
    "a": [
     "Fotku, PDF, text nebo e-mail přečte AI (Claude od Anthropicu) jen ve chvíli čtení, aby z nich vytáhla termíny a úkoly. Anthropic tvůj obsah nepoužívá k trénování svých modelů."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Jsou moje fotky a e-maily zašifrované?",
    "a": [
     "Ano. Původní text e-mailů a zpráv, tvoje poznámky, fotky a PDF ukládáme jen zašifrované klíčem, který vznikne ve tvém zařízení a nikdy ho neopustí. Neotevře je nikdo jiný, ani my. Události a úkoly zašifrované nejsou, aby šly sdílet s rodinou, posílat v upozorněních a do kalendáře.",
     "Výjimka: doklady v modulech Účtenky, Předplatné a Auto klíčem v zařízení nešifrujeme a necháváme je uložené, dokud je nesmažeš, aby je mohla otevřít i rodina.",
     "Pozor: když vymažeš data prohlížeče nebo změníš telefon, staré zdroje už neotevřeš. Záznamy z nich zůstanou."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Jak dlouho fotky a e-maily uchováváte?",
    "a": [
     "Jen dokud jsou potřeba. Zdroj se sám smaže den po skončení poslední akce, která z něj vznikla, a u úkolů po jejich splnění. Zdroj, ze kterého nic nezůstalo, se smaže po 30 dnech. Přeposlané e-maily si navíc služba Postmark (přijímá e-maily) nechává 45 dní kvůli ochraně proti spamu."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Můžu si stáhnout svoje data?",
    "a": [
     "Ano: Nastavení > **Moje data** > Stáhnout vše (JSON) nebo kalendář (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Jak zruším účet?",
    "a": [
     "Nastavení > Účet > **Zrušit účet**. Smaže se všechno (rodina, záznamy, fotky, e-maily, nastavení) a nejde to vrátit.",
     "**Pozor:** zrušení účtu nezruší předplatné v Google Play. Pokud máš placený tarif, zruš ho nejdřív v Google Play > Platby a předplatné, jinak se bude dál platit."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Kde najdu celé zásady?",
    "a": [
     "Na stránkách **Ochrana soukromí** (aloiz.eu/soukromi) a **Podmínky používání** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Co je zdarma a co se platí",
  "items": [
   {
    "id": "zdarma",
    "q": "Je Aloiz zdarma?",
    "a": [
     "Ano. Zdarma je kalendář, úkoly, seznamy, rodina a sdílení, upozornění, připojení škol, jídelen, e-mailu, WhatsAppu a kalendáře, ruční zadávání. Omezené je jen používání umělé inteligence (Lojzíci).",
     "Do placených tarifů patří moduly **Účtenky a Návyky** (každý tarif) a **Výdaje, Předplatné, Auto, Kronika, Kapesné, Rozvrh a Hlídač termínů** (od Zlaté klasiky).",
     "Zdarma jsou i **Zákaznické karty** a **narozeniny a výročí**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Proč mám teď všechny moduly zdarma?",
    "a": [
     "Aloize teď testujeme, a proto má každý **do 5. 1. 2027** zdarma všechny moduly, i placené. Potom platí tarify. Co si uložíš, ti zůstane ke čtení i bez placení. Počet Lojzíků se tím nemění."
    ]
   },
   {
    "id": "lojzici",
    "q": "Co jsou Lojzíci?",
    "a": [
     "Lojzík je jedno použití AI: přečtení fotky, dokumentu, textu, hlasovky či e-mailu, nebo odpověď na dotaz. Zdarma dostaneš **4 Lojzíky každý měsíc**. Nevyužité měsíční Lojzíky na konci měsíce propadají. Kolik ti zbývá a na čem AI pracovala, vidíš v Nastavení > Tarify a Lojzíci."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Co se nepočítá jako Lojzík?",
    "a": [
     "Ruční zadání a úpravy, stažení ze školy, ve kterém Aloiz nic nenašel, a rozpoznání, jestli jde o dotaz nebo novou věc."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Co se stane, když mi Lojzíci dojdou?",
    "a": [
     "Aloiz běží dál bez AI: všechno ostatní funguje, jen nové záznamy přidáváš ručně. Přeposlané e-maily se uloží do Archivu bez přečtení a školní zprávy počkají. Noví Lojzíci přijdou na začátku dalšího měsíce. Můžeš si je také dokoupit nebo přejít na vyšší tarif v **Nastavení > Tarify a Lojzíci** (v aplikaci Aloiz z Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Jaké jsou placené tarify?",
    "a": [
     "Tarify si koupíš v aplikaci Aloiz z Google Play v **Nastavení > Tarify a Lojzíci**. Tarif pak platí všude, kde se přihlásíš stejným účtem, i na webu a na iPhonu.",
     "- **Zdarma**: 0 Kč, 4 Lojzíky měsíčně",
     "- **Pohodinda**: 49 Kč měsíčně nebo 490 Kč ročně, 25 Lojzíků měsíčně (jen pro tebe)",
     "- **Zlatá klasika**: 89 Kč měsíčně nebo 890 Kč ročně, 50 Lojzíků měsíčně (pro celou rodinu)",
     "- **Jedu bomby**: 199 Kč měsíčně nebo 1 990 Kč ročně, 500 Lojzíků měsíčně (pro celou rodinu, s pojistkou férového používání nejvýš 20 Lojzíků denně)",
     "**Úvodní akce:** kdo si předplatné objedná do **30. 6. 2027**, má první měsíc za čtvrtinu ceny: Pohodinda 12 Kč, Zlatá klasika 22 Kč, Jedu bomby 50 Kč. Platí pro měsíční předplatné, jednou pro každého nového předplatitele. Od druhého měsíce platíš běžnou cenu.",
     "Ceny jsou včetně DPH. Roční platba = 2 měsíce zdarma. Lojzíci z tarifu se obnovují každý měsíc a nevyužití na konci měsíce propadají. U Jedu bomby hlídá pojistka férového používání, aby AI nikdo nezneužíval: za jeden den může rodina použít nejvýš 20 Lojzíků, další den je to zase 20, dokud nevyčerpáte 500 Lojzíků za měsíc. Při běžném rodinném používání na ni nenarazíš.",
     "**Bonus ke každému placenému tarifu: Účtenky a hlídání záruk.** Vyfoť nebo přepošli účtenku a Aloiz ji uloží, sečte útratu a měsíc před koncem záruky ti připomene, že končí. Přečtení účtenky stojí jednoho Lojzíka. U Zlaté klasiky a Jedu bomby má Účtenky celá rodina. Když tarif skončí, uložené účtenky si dál přečteš, jen nové už Aloiz nečte.",
     "**Návyky ke každému placenému tarifu.** Cvičit, číst nebo pít víc vody: Aloiz ti to připomene, ty odškrtneš a vidíš, jak se ti daří. Odškrtnutí Lojzíka nestojí.",
     "**Od Zlaté klasiky celé Výdaje.** Na jednom místě vidíš, kolik do rodiny přišlo, kolik odešlo a za co. Předplatné (Netflix) a pravidelné platby (energie, telefon) mají každé svůj součet. Výdaje se berou z účtenek a zaplacených úkolů, zbytek připíšeš ručně nebo nahraješ výpis z banky v CSV nebo PDF. K hotovým kategoriím si přidáš vlastní. Jeden výpis může mít u Zlaté klasiky až 500 pohybů a 60 stran, u Jedu bomby až 1 500 pohybů a 100 stran."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Sdílí se Lojzíci s rodinou?",
    "a": [
     "U tarifu Pohodinda jsou Lojzíci jen pro účet, který platí. U Zlaté klasiky a Jedu bomby mají všichni dospělí s plným přístupem v rodině jednu společnou zásobu. Babička a chůva (jen ke čtení) AI nepoužívají. Druhá domácnost ve střídavé péči má svůj vlastní tarif."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Můžu si Lojzíky dokoupit bez předplatného?",
    "a": [
     "Ano, **10 Lojzíků za 39 Kč** jednorázově v aplikaci Aloiz z Google Play. Dokoupení Lojzíci **nepropadají**. Aloiz nejdřív spotřebuje měsíční Lojzíky a teprve potom dokoupené."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Jak se platí a jak předplatné zruším?",
    "a": [
     "Přes Google Play. Předplatné se **samo obnovuje** (měsíční každý měsíc, roční každý rok), dokud ho nezrušíš. Zrušit jde kdykoli v Google Play > Platby a předplatné. Tarif ti pak platí do konce zaplaceného období, potom přejdeš na Zdarma a o data nepřijdeš. Přejít na jiný tarif jde v **Nastavení > Tarify a Lojzíci**, zbytek už zaplaceného období se započítá."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Můžu dostat peníze zpět?",
    "a": [
     "Vrácení peněz za nákup v Google Play řeší Google podle svých pravidel. Do 48 hodin od nákupu o ně můžeš požádat přímo v Google Play (play.google.com > Historie objednávek). Později nám napiš (v menu ≡ obálka Kontaktuj mě) a každou žádost posoudíme."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Co když ten, kdo tarif platí, z rodiny odejde nebo zruší účet?",
    "a": [
     "Ostatní v rodině se vrátí na Zdarma (4 Lojzíky měsíčně) a o data nepřijdou. Předplatné v Google Play ale běží dál, dokud ho ten, kdo platí, sám nezruší v Google Play > Platby a předplatné."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Přijdu o data, když přestanu platit?",
    "a": [
     "Ne. Data zůstanou, jen se vrátíš na 4 Lojzíky měsíčně. Dokoupení Lojzíci ti zůstanou."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Zkouška bez registrace",
  "items": [
   {
    "id": "zkouska",
    "q": "Můžu Aloize vyzkoušet bez registrace?",
    "a": [
     "Ano. Stačí otevřít aloiz.vercel.app a jsi rovnou v apce. Prohlédneš si všechno a **jednou ti Aloiz zdarma přečte fotku nebo zprávu**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Co na zkoušku jde a co ne?",
    "a": [
     "Na zkoušku jde menší zpráva: 1 fotka, PDF do 1,5 MB nebo text do 4 000 znaků. Upozornění, rodina, škola, obědy, WhatsApp a další funkce fungují až po registraci."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Co se stane s tím, co jsem si vyzkoušel?",
    "a": [
     "Po registraci ti všechno zůstane. Bez registrace se vyzkoušené do 24 hodin od začátku zkoušky samo smaže, i s nahranými obrázky a dokumenty. Zkoušku můžeš ukončit a smazat hned v Nastavení."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Jak se zaregistruju?",
    "a": [
     "Klepni na **Registrovat** (nebo Zaregistrovat se zdarma) a pokračuj přes Google nebo e-mail. Registrace je zdarma a dostaneš 4 Lojzíky měsíčně."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Už mám účet. Přenese se do něj zkouška?",
    "a": [
     "Ne. Když se při zkoušce přihlásíš do existujícího účtu, vyzkoušené se do něj nepřenese."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Účet a přihlášení",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Jak se přihlásím?",
    "a": [
     "Přes Google, nebo e-mailem: napíšeš adresu a klepneš na odkaz, který ti přijde. Žádné heslo si nepamatuješ."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Odkaz mi nepřišel.",
    "a": [
     "Podívej se do spamu nebo hromadné pošty. Nový odkaz jde poslat po minutě."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Jak změním jazyk?",
    "a": [
     "Dole v menu ≡ (zeměkoule) nebo v Nastavení > Jazyk. Ve zvoleném jazyce budou i nově přečtené záznamy a upozornění."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Jak nahlásím chybu nebo pošlu nápad?",
    "a": [
     "V menu ≡ dole klepni na obálku **Kontaktuj mě**, nebo napiš na support@aloiz.eu. Každou zprávu čteme."
    ]
   }
  ]
 }
];
