// Časté otázky – sk (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Čo je Aloiz a čo vie",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Čo je Aloiz?",
    "a": [
     "Aloiz je pomocník pre školský a rodinný život. Pošleš mu fotku lístočka, screenshot, e-mail zo školy, správu alebo hlasovku a on z toho vytiahne, čo sa kedy koná, kto kam má ísť a čo treba vybaviť. Všetko zapíše do kalendára a zoznamu úloh pre celú rodinu."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Pre koho je?",
    "a": [
     "Pre rodičov detí v škôlke aj v škole a pre všetkých, ktorí pomáhajú: partnera, babku, dedka alebo opatrovateľku. Zvládne aj striedavú starostlivosť."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Aké záznamy Aloiz vytvára?",
    "a": [
     "Len dva druhy, nech je to jednoduché:",
     "- **Udalosť** = čo sa koná, kto kde a kedy má byť (plávanie, besiedka, stretnutie). Bez času platí na celý deň, môže trvať aj viac dní.",
     "- **Úloha** = čo treba vybaviť (podpísať, zaplatiť, doniesť, kúpiť, odviezť). Má buď konkrétny deň („V deň“), alebo lehotu („Najneskôr do“), alebo je bez termínu.",
     "Príklad: „v pondelok o piatej odviezť Kubka na plávanie“ = udalosť Plávanie u Kubka + úloha Odviezť u teba."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Čo ďalšie vie?",
    "a": [
     "- Nájde v pozvánke platbu a pripraví **QR kód** pre bankovú aplikáciu.",
     "- Spozná **vyzdvihnutie zásielky** a uloží prepravcu, číslo zásielky a heslo.",
     "- Stráži **duplicity, zmeny, zrušenia a kolízie** (dve veci v rovnakom čase).",
     "- **Choré dieťa**: jedným ťuknutím zapíše chorobu, pripraví ospravedlnenku na skopírovanie a pri pripojenej jedálni zruší obedy.",
     "- **Prázdniny a štátne sviatky** podľa okresu tvojho dieťaťa.",
     "- **Opýtaj sa Aloiza**: „Kedy má Ema najbližšie plávanie?“, „Čo mám tento týždeň zaplatiť?“ (aj hlasom alebo cez WhatsApp).",
     "- Funguje **aj bez signálu** (ukáže posledný stav, zmeny odošle neskôr).",
     "- Vie 15 jazykov."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Musím si niečo inštalovať?",
    "a": [
     "Nemusíš. Aloiz beží v prehliadači na aloiz.vercel.app. Na telefóne si ho pridáš na plochu (v Safari Zdieľať > Pridať na plochu, v Chrome ponuka > Pridať na plochu) a potom sa správa ako aplikácia. Pre Android bude čoskoro aj v Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Funguje na iPhone aj Androide? A na počítači?",
    "a": [
     "Áno, na všetkom s moderným prehliadačom. Na iPhone fungujú upozornenia len vtedy, keď Aloiza otváraš z ikony na ploche."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Pridávanie záznamov",
  "items": [
   {
    "id": "pridani",
    "q": "Ako pridám záznam?",
    "a": [
     "Ťukni na **Pridať** a vyber:",
     "- **Odfotiť** – lístoček, nástenku, zošit (naraz až 3 fotky),",
     "- **Nahrať** – obrázok, screenshot, PDF alebo Word (.docx),",
     "- **Vlastný text** – vložíš skopírovanú správu,",
     "- **Hlasovka** – ťukneš na mikrofón a povieš to („Kubo má v stredu o desiatej zubára“),",
     "- **Zadať ručne** – vyplníš formulár sám, bez AI.",
     "Stačí jedna veta: „babka má 14. marca narodeniny“, „Ema má horúčku, do piatka je doma“, „občiansky mi platí do mája“, „Kubo by chcel lego“, „Ema dostala 5 eur“ alebo „prihlášku som odovzdal“. Po pridaní ti hore ukážem, **do ktorého modulu** som to zapísal, a ťuknutím ho otvoríš."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Čo je pole „Ďalší kontext“?",
    "a": [
     "Nepovinná poznámka pre Aloiza, napr. „Týka sa len Emy“ alebo „Peniaze sme už dali“. Má prednosť pred tým, čo je v správe."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Musím každý záznam schvaľovať?",
    "a": [
     "Nie. Čo Aloiz prečíta, uloží hneď a označí **bodkou „neskontrolované“**. Mrkneš, či to sedí, a bodka zmizne, keď záznam potvrdíš alebo upravíš. Všetko neoverené nájdeš na obrazovke **Na kontrolu**. Výnimkou sú správy zo školských systémov: tie ti Aloiz najprv ukáže na schválenie."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Ako Aloiz spozná, pre koho to je?",
    "a": [
     "Podľa mien, prezývok, triedy a školy, ktoré vyplníš pri členoch rodiny. Keď to nespozná, dá záznam tebe („Ja“) a ty ho môžeš presunúť."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Môžem zdieľať fotku priamo z galérie alebo z Messengera?",
    "a": [
     "Áno. V galérii alebo inej aplikácii ťukni na **Zdieľať > Aloiz**, prípadne pripíš kontext a odošli. Aloiz to prečíta na pozadí a dá vedieť, koľko položiek pridal. (Na Androide, kde je Aloiz pridaný na plochu alebo z Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Môžem poslať správu e-mailom alebo cez WhatsApp?",
    "a": [
     "Áno, pozri časť o pripojení jedálne, e-mailu, WhatsAppu a kalendára."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Ako dlhú správu Aloiz prečíta?",
    "a": [
     "Naraz najviac 3 fotky, PDF do 5 strán a 3 MB, alebo text do 8 000 znakov. Pri dlhších veciach pošli len časť s termínmi."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Čo znamená „X dní vopred“ v správe?",
    "a": [
     "Keď škola napíše napríklad „prihlášky odovzdajte 3 dni vopred“, Aloiz dá úlohe termín o 3 dni skôr ako akcii."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Spozná Aloiz opakované akcie?",
    "a": [
     "Áno: každý deň, týždeň, 2 týždne, mesiac (napríklad každý prvý utorok alebo posledný piatok) a rok. Opakovanie sa dá nastaviť aj ručne, vrátane „Opakovať do“."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Úprava, mazanie, vybavenie",
  "items": [
   {
    "id": "uprava",
    "q": "Ako upravím záznam?",
    "a": [
     "Ťukni kamkoľvek na riadok záznamu. Otvorí sa úprava, kde zmeníš názov, typ, pre koho, dátum, čas, miesto, opakovanie, pripomienku a poznámku. Potom **Uložiť**."
    ]
   },
   {
    "id": "mazani",
    "q": "Ako záznam zmažem?",
    "a": [
     "Dve možnosti:",
     "- **Posuň riadok prstom do strany** (doľava alebo doprava) a potvrď zmazanie.",
     "- Alebo záznam otvor a dole ťukni na **Zmazať položku**.",
     "Hneď po zmazaní môžeš ťuknúť na **Vrátiť**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Zmazal som niečo omylom. Dá sa to vrátiť?",
    "a": [
     "Áno. Zmazané záznamy sú 30 dní v **Koši** (ponuka ≡ > Kôš). Ťukni na **Obnoviť**. Po 30 dňoch samy zmiznú."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Ako zmažem len jeden termín opakovanej akcie?",
    "a": [
     "Pri mazaní opakovanej akcie sa Aloiz opýta, či zmazať len tento deň, alebo celú opakovanú akciu."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Ako označím úlohu ako hotovú?",
    "a": [
     "Ťukni na krúžok pri úlohe. Úloha sa presunie do **Hotovo** (s možnosťou Vrátiť). V úprave úlohy je aj prepínač **Vybavené**. Pri opakovanej úlohe sa vybaví len daný termín."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Kde nájdem hotové úlohy a ako ich vrátim?",
    "a": [
     "Na obrazovke **Úlohy** dole ťukni na **Hotovo** (alebo na karte člena rodiny). Ťuknutím na krúžok úlohu vrátiš späť. Tlačidlom **Vyčistiť hotové** ich zmažeš."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Kde vidím, z čoho záznam vznikol?",
    "a": [
     "V úprave záznamu ťukni vpravo hore na **Zdroj**. Uvidíš pôvodnú fotku, e-mail alebo text a všetko, čo z neho vzniklo. Keď Aloiz niečo prečítal zle, ťukni na **Prečítať znova**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Prečo pri zdroji vidím „Zdroj je zašifrovaný“?",
    "a": [
     "Pôvodné správy a fotky sú zašifrované kľúčom, ktorý je len v zariadení, kde si ich nahral (pozri časť o dátach a súkromí). Na inom telefóne alebo prehliadači ich preto neotvoríš. Samotné záznamy (udalosti a úlohy) vidíš všade."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Ako zmažem člena rodiny?",
    "a": [
     "Nastavenia > Rodina > ťukni na člena > zmazať. Zmažú sa aj jeho záznamy. Keď je niekto v rodine dvakrát, použi **Spojiť s…** a záznamy sa presunú na jedného."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Zoznamy a obrazovky",
  "items": [
   {
    "id": "seznamy",
    "q": "Aké zoznamy a pohľady Aloiz má?",
    "a": [
     "- **Dnes** – čo je dnes, karta **Zajtra ťa čaká**, úlohy s blížiacou sa lehotou (3 dni a menej) a pod tým plynulo **Ďalšie dni** po dňoch. Posúvaním nadol sa načítavajú ďalšie týždne.",
     "- **Kalendár** – mesačný prehľad. Ťuknutím na deň vidíš, čo v ňom je, a môžeš naň pridať záznam.",
     "- **Úlohy** – všetky nevybavené úlohy: na konkrétny deň, s lehotou „Do termínu“ a **Bez termínu**. Hore vyberieš člena rodiny.",
     "- **Nákup** – nákupný zoznam, nájdeš ho v spodnej lište alebo keď lištu potiahneš nahor. Úlohy typu „Kúpiť plavky“ sa sem samy zbehnú, ďalšie veci pripíšeš ručne.",
     "- **Zajtra ťa čaká / Doplniť** – čo treba zbaliť alebo nachystať na zajtra. Zaškrtávaš, čo je vyriešené.",
     "- **Hotovo** – vybavené úlohy.",
     "- **Na kontrolu** – záznamy s bodkou, ktoré si ešte neskontroloval.",
     "- **Karta člena rodiny** – čo ho čaká tento týždeň a v nasledujúcich 3 týždňoch a jeho úlohy. Prehľad sa dá skopírovať a poslať druhému rodičovi.",
     "- **Obedy** – kto má na ktorý deň objednaný obed (keď pripojíš jedáleň).",
     "- **Archív** – všetky fotky, súbory a e-maily, z ktorých Aloiz čítal, po mesiacoch.",
     "- **Kôš** – zmazané záznamy za posledných 30 dní.",
     "- **Hľadať** – lupa dole: hľadá v záznamoch aj v nahraných správach."
    ]
   },
   {
    "id": "kronika",
    "q": "Čo je Kronika?",
    "a": [
     "Rodinný alebo osobný denník po dňoch. Ku dňu si uložíš fotku a pár slov, ku ktorým sa dá neskôr vracať. Nájdeš ju v spodnej lište alebo keď lištu potiahneš nahor.",
     "Osobný denník vidíš len ty, rodinný tí, ktorých k nemu vyberieš. Zápisy z aplikácie Day One si môžeš načítať a celú Kroniku zase stiahnuť.",
     "Od Zlatej klasiky máš jeden osobný a jeden rodinný denník a pri zápise jednu fotku. V tarife Jedu bomby je denníkov, koľko chceš, a pri zápise až 5 fotiek."
    ]
   },
   {
    "id": "vydaje",
    "q": "Čo vedia Výdavky, Bločky a Predplatné?",
    "a": [
     "Na obrazovke Dnes ťukni dole ešte raz na **Dnes** a v zásuvke otvor **Výdavky**. Na jednom mieste vidíš, koľko do rodiny prišlo, koľko odišlo a za čo. Výpis z banky nahráš v CSV alebo PDF, k banke sa nič nepripája.",
     "- **Bločky**: bloček odfotíš alebo prepošleš, Aloiz ho prečíta (1 Lojzík), uloží a pred koncom záruky ti pripomenie.",
     "- **Predplatné**: koľko platíš, kedy je ďalšia platba a kedy zmluvu zrušiť. Patria sem aj zálohy na energie.",
     "**Bločky** má každý platený tarif, **Výdavky** a **Predplatné** sú od Zlatej klasiky."
    ]
   },
   {
    "id": "auto",
    "q": "Čo vie modul Auto?",
    "a": [
     "Zapamätá si servis, STK, olej aj pneumatiky, postráži termíny a spočíta, koľko ťa auto stojí. Stačí odfotiť účet zo servisu alebo protokol z STK, alebo všetko zapísať ručne. Nájdeš ho v spodnej lište alebo keď lištu potiahneš nahor. Patrí k tarifom od Zlatej klasiky.",
     "V časti **Spotreba** zapíšeš tankovanie alebo nabíjanie, alebo pošleš bloček z pumpy. Z dvoch tankovaní doplna a stavu km spočítam spotrebu a cenu paliva na 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Ako dostanem do Aloiza rozvrh detí?",
    "a": [
     "Na obrazovke Dnes ťukni dole ešte raz na **Dnes** a v zásuvke otvor **Rozvrh** a vyber dieťa. Rozvrh stiahnem z pripojených Bakalárov, EduPage alebo Školy OnLine (bez Lojzíka, aj so suplovaním a odpadnutými hodinami), prečítam ho z fotky alebo PDF (1 Lojzík), alebo ho zadáš ručne.",
     "Uvidíš, kedy kto začína a končí a čo má teraz. K predmetom si napíšeš, čo sa nosí, a večer vopred to pripomeniem. Keď sa na dnes alebo zajtra zmení začiatok alebo koniec, dám vedieť (len pri rozvrhu stiahnutom zo školy). Dieťaťu ho pošleš ako obrázok.",
     "Písomku alebo domácu úlohu pridáš aj cez **+**: vlož snímku, fotku alebo správu a ja ju zapíšem do Rozvrhu k správnemu predmetu (1 Lojzík).",
     "**Rozvrh** patrí k tarifom od Zlatej klasiky."
    ]
   },
   {
    "id": "navyky",
    "q": "Ako fungujú Návyky?",
    "a": [
     "Na obrazovke Dnes ťukni dole ešte raz na **Dnes** a v zásuvke otvor **Návyky**. Cez **+** pridáš nový: **Splniť** (cvičiť, čítať si), **Množstvo** (8 pohárov vody) alebo **Obmedziť** (sladké najviac dvakrát týždenne). Vyberieš dni alebo koľkokrát týždenne, a ak chceš, aj čas pripomienky. V upozornení stačí ťuknúť na Hotovo. Cez **Nerobiť** si strážiš, čo nejaký čas robiť nechceš, napríklad mesiac nekupovať sladké, a zapíšeš len deň, keď to nevyjde.",
     "Každý deň len odškrtneš. V návyku uvidíš úspešnosť, najdlhší rad a mesiac po dňoch, v ponuke **≡** aj ročný prehľad. Dni choroby sa nepočítajú a dovolenku vynecháš cez **Nepočítať dni**. Môžeš aj napísať do **+** alebo na WhatsApp „dnes som cvičil“ a ja to zapíšem (1 Lojzík). Rovnako založíš aj nový, napríklad „návyk cvičiť trikrát týždenne“.",
     "Návyky môžeš viesť aj deťom a vo Vreckovom im za splnený týždeň pridať odmenu (Vreckové je od Zlatej klasiky). Na Dnes je len krátka zmienka, že na dnes nejaké návyky sú. **Návyky** patria ku každému platenému tarifu, už od Pohodindy."
    ]
   },
   {
    "id": "kapesne",
    "q": "Ako funguje Vreckové a Tato Banka?",
    "a": [
     "Na obrazovke Dnes ťukni dole ešte raz na **Dnes** a v zásuvke otvor **Vreckové** a pri dieťati nastav, koľko a kedy dostáva. V deň výplaty to ráno pripomeniem a ty len ťukneš na Vyplatiť. Vyberieš, kde peniaze budú. **Na ruku**: dieťa si ich vezme. **Do trezoru**: máš ich u seba a zapisuješ, za čo ich vydáš. **Do banky** (Tato Banka): máš ich u seba a navyše ich úročíš. Úrok určíš ty, počíta sa každý deň zo zostatku, pripisuje sa týždenne alebo mesačne a ďalej sa úročí. Pri želaní, na ktoré dieťa šetrí, ukážem, za ako dlho naň bude mať.",
     "V banke sa dajú peniaze na čas zamknúť za vyšší úrok (Termínovaný vklad). Cez **Ukázať dieťaťu** sa skryjú tlačidlá pre rodičov a telefón môžeš dieťaťu podať. Peniaze sú len zapísané, skutočné zostávajú u teba. **Vreckové** patrí k tarifám od Zlatej klasiky.",
     "Môžeš pridať aj **Odmenu za prácu**. Dieťa prácu urobí, ty klepneš na Hotovo a odmena sa pridá k najbližšiemu vreckovému, alebo ju vyplatíš hneď. A cez **Odkaz pre dieťa** si dieťa pozrie svoje úspory, ciele a prácu na svojom telefóne, bez účtu. Odkaz môžeš kedykoľvek zrušiť."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Môžem mať v Aloizovi zákaznícke karty z obchodov?",
    "a": [
     "Áno. Otvor **Nákup** a hore prepni na **Zákaznícke karty**, odfoť kartičku alebo nahraj snímku obrazovky z aplikácie obchodu a ja z nej vezmem čiarový alebo QR kód. Číslo môžeš aj odpísať. Pri pokladni kartu otvoríš a necháš kód načítať, funguje to aj bez signálu.",
     "Kariet môže byť, koľko chceš, a sú zadarmo. Vidíš ich len ty, rodina nie. Ak obchod kód vo svojej aplikácii pravidelne mení, uložená karta uňho fungovať nebude."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Čo vie Strážca termínov?",
    "a": [
     "Na obrazovke Dnes ťukni dole ešte raz na **Dnes** a v zásuvke otvor **Strážca termínov** a zapíš, dokedy platí občiansky preukaz, pas alebo vodičák, prípadne kedy je čas na prehliadku, zubára alebo očkovanie. Ide to pri deťoch aj dospelých. Včas ti z toho pripravím úlohu. Dátum viem prečítať aj z fotky dokladu (1 Lojzík), fotku ani číslo dokladu neuložím.",
     "Zdravotné termíny ukladám len s tvojím súhlasom, ktorý môžeš kedykoľvek odvolať. Opatrovateľka a babička s prístupom na čítanie Strážcu nevidia. **Strážca termínov** patrí k tarifom od Zlatej klasiky.",
     "Postrážim aj termíny domácnosti: poistenie domu, servis kotla, kominára a revízie. Keď úlohu odškrtneš, opýtam sa na ďalší termín."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Ako pridám narodeniny a výročia?",
    "a": [
     "Otvor **Kalendár**, ťukni na menu ≡ a vyber **Narodeniny**. Ťuknutím na meno záznam upravíš, a v menu ≡ na obrazovke Narodeniny a výročia nájdeš **Narodeniny z kontaktov** a načítaš ich zo súboru s kontaktmi. Každý rok ich pripomeniem, a keď vyplníš rok, ukážem aj počet rokov. Dni môžeš dať do skupín a pri skupine vybrať, či ju uvidí rodina, alebo len ty. Je to zadarmo. Pri každom môžeš zapnúť **Pripomenúť darček** a pár dní vopred ti založím úlohu, nápady na darček si k nemu zapisuj počas roka. Deťom doplň dátum narodenia v **Nastavenia > Rodina**. Nápad zapíšeš najrýchlejšie v **Pridať > Darček**, aj k človeku, ktorého narodeniny nepoznáš."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Ako vidím len veci jedného dieťaťa?",
    "a": [
     "Na Dnes, v Kalendári aj v Úlohách vyber člena rodiny v ponuke hore."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Pre koho môže byť úloha?",
    "a": [
     "Pre konkrétneho člena, pre **Rodičov** (vidia ju všetci dospelí), pre **Deti** alebo pre **Celú rodinu**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Ako skryjem, čo nechcem vidieť?",
    "a": [
     "Pri „Bez termínu“, „Do termínu“, karte „Zajtra ťa čaká“ aj pri jednotlivých mesiacoch je ikonka oka, ktorá časť schová."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Dá sa zobrazenie zhustiť alebo prepnúť na tmavé?",
    "a": [
     "Áno. Nastavenia > Zobrazenie: **Vzdušné / Kompaktné / Úsporné** a **Deň / Noc**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Pripojenie školských systémov",
  "items": [
   {
    "id": "skoly",
    "q": "Ktoré školské systémy vieš pripojiť?",
    "a": [
     "**Bakalárov, EduPage, Školu OnLine** a pre škôlky **Twigsee**. Ďalšie (napr. Edookit) pripravujeme."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Ako školský systém pripojím?",
    "a": [
     "Ponuka ≡ > Nastavenia > **Školské systémy** > Pripojiť. Vyber systém, nájdi školu (pri Bakalároch podľa mesta) a zadaj rovnaké prihlasovacie meno a heslo ako do školskej aplikácie. Pri Twigsee je to e-mail a heslo."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Čo Aloiz zo školy sťahuje?",
    "a": [
     "Správy od školy a akcie zo školského kalendára (pri Twigsee príspevky z nástenky a akcie škôlky). Známky nesťahuje. Domáce úlohy z Bakalárov a EduPage, pri EduPage aj písomky, ukazuje pri hodinách v module **Rozvrh**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Ako často?",
    "a": [
     "Sám niekoľkokrát denne (zhruba každé 4 hodiny). Kedykoľvek môžeš ťuknúť na **Stiahnuť teraz**."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Uloží sa to samo?",
    "a": [
     "Nie. Čo Aloiz v škole nájde, ti najprv ukáže na schválenie. Každú položku uložíš, upravíš alebo zmažeš."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Je moje heslo do školy v bezpečí?",
    "a": [
     "Pri Bakalároch si Aloiz heslo neukladá: použije ho len na prihlásenie a ďalej drží len zašifrovaný prístupový kľúč. Kde systém trvalé prihlásenie nevie, uloží Aloiz heslo zašifrované len na serveri. Odpojením sa všetko zmaže. Podrobne v Ochrane súkromia."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Čo keď zmením heslo do školy?",
    "a": [
     "Aloiz ti dá vedieť upozornením a v Nastaveniach > Školské systémy uvidíš **Prihlásiť znova**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Stojí sťahovanie Lojzíkov?",
    "a": [
     "Jedno stiahnutie stojí najviac jedného Lojzíka, a len keď v ňom Aloiz nájde niečo nové."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Ako pripojenie zruším?",
    "a": [
     "Nastavenia > Školské systémy > **Odpojiť**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Pripojenie jedálne, e-mailu, WhatsAppu a kalendára",
  "items": [
   {
    "id": "obedy",
    "q": "Ktoré jedálne vieš?",
    "a": [
     "**Strava.cz, iCanteen a MobilKredit**."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Čo môžem v Obedoch robiť?",
    "a": [
     "Vidíš, kto má na ktorý deň obed, jedálny lístok a stav konta. Obedy môžeš **objednať, zrušiť alebo vymeniť**. Po uzávierke jedálne to nejde."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Ako jedáleň pripojím?",
    "a": [
     "Na Dnes ťukni na **Obedy** > Pripojiť jedáleň. Vyber systém, zadaj číslo alebo adresu jedálne, prihlasovacie meno a heslo a vyber, čí je to účet. Jedální môže byť viac."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Zruší Aloiz obedy, keď je dieťa choré?",
    "a": [
     "Áno. Pri zapísaní choroby zaškrtni **Zrušiť obedy na tieto dni**. Upozorní ťa, keď je na niektorý deň už po uzávierke alebo keď obed nepôjde vrátiť."
    ]
   },
   {
    "id": "email",
    "q": "Ako pošlem Aloizovi e-mail?",
    "a": [
     "Prepošli ho na **aloiz@aloiz.eu** z adresy, ktorú máš v Aloizovi. Ďalšie svoje adresy pridáš v Nastaveniach > Preposielanie e-mailov. Každú potvrdíš odkazom, ktorý na ňu Aloiz pošle. O chvíľku sa záznamy objavia v apke. Osobné veci z preposlaného e-mailu patria tomu, komu bol pôvodne určený."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Ako pripojím WhatsApp?",
    "a": [
     "Nastavenia > **WhatsApp** > Pripojiť. Otvorí sa WhatsApp s pripravenou správou s kódom, stačí ju odoslať (kód platí hodinu). Potom Aloizovi posielaš fotky, dokumenty, text, hlasovky, alebo sa ho rovno pýtaš. Preposlaná správa a text, ktorý k nej pripíšeš, sa čítajú spolu. Odpojiť sa dá v Nastaveniach."
    ]
   },
   {
    "id": "telegram",
    "q": "Ako pripojím Telegram?",
    "a": [
     "Nastavenia > **WhatsApp, Messenger a Telegram** > Pripojiť Telegram. Otvorí sa Telegram s botom Aloiz, stačí ťuknúť na Start (odkaz platí hodinu). Potom Aloizovi posielaš alebo preposielaš fotky, dokumenty, text, hlasovky, alebo sa ho rovno pýtaš. Preposlaná správa a text, ktorý k nej pripíšeš, sa čítajú spolu. Odpojiť sa dá v Nastaveniach."
    ]
   },
   {
    "id": "kalendar",
    "q": "Ako dostanem záznamy do svojho kalendára (Google, iPhone, Outlook)?",
    "a": [
     "Nastavenia > **Kalendár v telefóne**. Vyber, čo chceš: **Všetko, len Udalosti, alebo len Úlohy** (úlohy majú v názve ☐). Potom:",
     "- **iPhone a Mac**: ťukni na iPhone a Mac a potvrď Odoberať.",
     "- **Google kalendár**: odber sa dá pridať len v prehliadači (najlepšie na počítači). Aloiz skopíruje adresu, ty ju vložíš do „URL kalendára“. Potom sa kalendár ukáže aj v mobile.",
     "Tip: pridaj Udalosti a Úlohy zvlášť a nastav každému inú farbu.",
     "Pod tým si vyberieš, čo ešte posielať: napríklad záručné lehoty alebo narodeniny vypneš, návyky alebo chorobu zapneš. Platí to aj pre kalendár, ktorý už odoberáš."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Prečo sa zmena v Google kalendári neukázala hneď?",
    "a": [
     "Google obnovuje odoberané kalendáre len raz za pár hodín. V Aloizovi je zmena hneď."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Môžem záznamy upravovať priamo v Google kalendári?",
    "a": [
     "Zatiaľ nie, kalendár je len na čítanie. Úpravy rob v Aloizovi."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Môžem si stiahnuť kalendár ako súbor?",
    "a": [
     "Áno: Nastavenia > Moje dáta > Stiahnuť kalendár (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Rodina a zdieľanie",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Ako pridám členov rodiny?",
    "a": [
     "Ponuka ≡ > **Rodina** > Pridať. Vyber farbu, Dospelý alebo Dieťa, meno, prezývky (ako dieťaťu hovoria v škole) a pri deťoch triedu a školu. Čím viac vyplníš, tým presnejšie Aloiz spozná, komu čo patrí."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Ako pozvem partnera?",
    "a": [
     "Nastavenia > Zdieľať rodinu > **Pozvať do rodiny** > Partnera alebo ďalšieho rodiča. Pošli mu odkaz alebo QR kód. Odkaz platí 7 dní a dá sa použiť len raz. Partner vidí a upravuje všetko a môže pozývať ďalších."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Môžem pozvať babku alebo opatrovateľku, aby len videla?",
    "a": [
     "Áno, zvoľ **Opatrovateľku, babku alebo dedka**. Má prístup **len na čítanie** a vidí len deti, ktoré vyberieš."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Ako funguje striedavá starostlivosť?",
    "a": [
     "Pozvi **druhého rodiča z inej domácnosti** a vyber spoločné deti. Uvidíte a budete upravovať len záznamy týchto detí, svoje ostatné veci má každý zvlášť. Zdieľanie sa dá kedykoľvek ukončiť, obaja si nechajú kópiu toho, čo už bolo zapísané."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Musí mať každý člen rodiny účet?",
    "a": [
     "Nemusí. Deti sú v Aloizovi ako členovia rodiny bez účtu. Účet potrebuje len ten, koho pozveš."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Ako pošlem akciu rodičom, ktorí Aloiza nemajú?",
    "a": [
     "Otvor udalosť > **Zdieľať odkazom**. Kto má odkaz, vidí názov, termín, miesto, poznámku a čo so sebou, ale nie mená detí. Môže si akciu pridať do kalendára. Odkaz sa dá zrušiť."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Ako z rodiny odídem alebo niekoho odoberiem?",
    "a": [
     "Nastavenia > Zdieľať rodinu > Odísť z rodiny, alebo pri členovi **Odobrať z rodiny**. Čo pridal, zostane."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Upozornenia a pripomienky",
  "items": [
   {
    "id": "upozorneni",
    "q": "Aké upozornenia mi Aloiz pošle?",
    "a": [
     "- **Ráno** (7:00): čo je dnes na programe.",
     "- **Večer** (19:00): čo ťa čaká zajtra a čo zbaliť.",
     "- **Deň pred akciou** (18:00): čo k nej ešte nie je vybavené.",
     "- **V nedeľu** (18:00): prehľad celého týždňa.",
     "- **Pripomienky** pri jednotlivých záznamoch. Každú sa dá odložiť na neskôr a úlohu rovno označiť ako hotovú.",
     "- **Nové záznamy** z e-mailu, WhatsAppu a školy.",
     "Každé sa dá zapnúť alebo vypnúť v Nastaveniach > Upozornenia."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Ako upozornenia zapnem?",
    "a": [
     "Nastavenia > Upozornenia > **Zapnúť upozornenia** a povoľ ich v prehliadači. Zapni to na každom zariadení, kde ich chceš. Tlačidlom **Poslať skúšku** overíš, že chodia."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Upozornenia mi nechodia. Čo s tým?",
    "a": [
     "V Nastaveniach > Upozornenia ťukni na **Nič nevyskočilo?** Aloiz ti ukáže kroky presne pre tvoj telefón alebo počítač. Na iPhone musí byť Aloiz otvorený z ikony na ploche."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Ako nastavím pripomienku pri konkrétnej veci?",
    "a": [
     "V úprave záznamu vyber **Pripomienka**: v čase začiatku, X minút/hodín vopred, večer vopred, týždeň vopred, len v rannom súhrne, alebo vlastnú.",
     "Samostatnú pripomienku pri zázname dostane iba účet, ktorý ju nastavil; ranné a večerné súhrny sa naďalej riadia nastavením každého člena rodiny."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Opýtaj sa Aloiza a hľadanie",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Na čo sa môžem Aloiza opýtať?",
    "a": [
     "Na čokoľvek z kalendára a úloh: „Kedy má Ema najbližšie plávanie?“, „Čo mám tento týždeň zaplatiť?“. Dá sa to písať, hovoriť aj cez WhatsApp. Každá odpoveď stojí jedného Lojzíka."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Ako nájdem starý záznam alebo správu?",
    "a": [
     "Ťukni na lupu dole. Hľadá v nadchádzajúcich aj minulých záznamoch a v nahraných správach a fotkách."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Dáta a súkromie",
  "items": [
   {
    "id": "data",
    "q": "Kto vidí moje dáta?",
    "a": [
     "Len ty a tí, ktorých do rodiny pozveš (babka a opatrovateľka len deti, ktoré im vyberieš)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Kde sú dáta uložené?",
    "a": [
     "Na serveroch v EÚ (Frankfurt, služba Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Číta moje správy umelá inteligencia? Učí sa na nich?",
    "a": [
     "Fotku, PDF, text alebo e-mail prečíta AI (Claude od Anthropicu) len vo chvíli čítania, aby z nich vytiahla termíny a úlohy. Anthropic tvoj obsah nepoužíva na trénovanie svojich modelov."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Sú moje fotky a e-maily zašifrované?",
    "a": [
     "Áno. Pôvodný text e-mailov a správ, tvoje poznámky, fotky a PDF ukladáme len zašifrované kľúčom, ktorý vznikne v tvojom zariadení a nikdy ho neopustí. Neotvorí ich nikto iný, ani my. Udalosti a úlohy zašifrované nie sú, aby sa dali zdieľať s rodinou, posielať v upozorneniach a do kalendára.",
     "Výnimka: doklady v moduloch Bločky, Predplatné a Auto kľúčom v zariadení nešifrujeme a nechávame ich uložené, kým ich nezmažeš, aby ich mohla otvoriť aj rodina.",
     "Pozor: keď vymažeš dáta prehliadača alebo zmeníš telefón, staré zdroje už neotvoríš. Záznamy z nich zostanú."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Ako dlho fotky a e-maily uchovávate?",
    "a": [
     "Len kým sú potrebné. Zdroj sa sám zmaže deň po skončení poslednej akcie, ktorá z neho vznikla, a pri úlohách po ich splnení. Zdroj, z ktorého nič nezostalo, sa zmaže po 30 dňoch. Preposlané e-maily si navyše služba Postmark (prijíma e-maily) necháva 45 dní kvôli ochrane proti spamu."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Môžem si stiahnuť svoje dáta?",
    "a": [
     "Áno: Nastavenia > **Moje dáta** > Stiahnuť všetko (JSON) alebo kalendár (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Ako zruším účet?",
    "a": [
     "Nastavenia > Účet > **Zrušiť účet**. Zmaže sa všetko (rodina, záznamy, fotky, e-maily, nastavenia) a nedá sa to vrátiť.",
     "**Pozor:** zrušenie účtu nezruší predplatné v Google Play. Ak máš platený tarif, zruš ho najprv v Google Play > Platby a predplatné, inak sa bude ďalej platiť."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Kde nájdem celé zásady?",
    "a": [
     "Na stránkach **Ochrana súkromia** (aloiz.eu/soukromi) a **Podmienky používania** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Čo je zadarmo a čo sa platí",
  "items": [
   {
    "id": "zdarma",
    "q": "Je Aloiz zadarmo?",
    "a": [
     "Áno. Zadarmo je kalendár, úlohy, zoznamy, rodina a zdieľanie, upozornenia, pripojenie škôl, jedální, e-mailu, WhatsAppu a kalendára, ručné zadávanie. Obmedzené je len používanie umelej inteligencie (Lojzíci).",
     "Do platených tarifov patria moduly **Bločky a Návyky** (každý tarif) a **Výdavky, Predplatné, Auto, Kronika, Vreckové, Rozvrh a Strážca termínov** (od Zlatej klasiky).",
     "Zadarmo sú aj **Zákaznícke karty** a **narodeniny a výročia**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Prečo mám teraz všetky moduly zadarmo?",
    "a": [
     "Aloiza teraz testujeme, a preto má každý **do 5. 1. 2027** zadarmo všetky moduly, aj platené. Potom platia tarify. Čo si uložíš, ti zostane na čítanie aj bez platenia. Počet Lojzíkov sa tým nemení."
    ]
   },
   {
    "id": "lojzici",
    "q": "Čo sú Lojzíci?",
    "a": [
     "Lojzík je jedno použitie AI: prečítanie fotky, dokumentu, textu, hlasovky či e-mailu, alebo odpoveď na otázku. Zadarmo dostaneš **4 Lojzíkov každý mesiac**. Nevyužití mesační Lojzíci na konci mesiaca prepadajú. Koľko ti zostáva a na čom AI pracovala, vidíš v Nastaveniach > Tarify a Lojzíci."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Čo sa nepočíta ako Lojzík?",
    "a": [
     "Ručné zadanie a úpravy, stiahnutie zo školy, v ktorom Aloiz nič nenašiel, a rozpoznanie, či ide o otázku alebo novú vec."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Čo sa stane, keď mi Lojzíci dôjdu?",
    "a": [
     "Aloiz beží ďalej bez AI: všetko ostatné funguje, len nové záznamy pridávaš ručne. Preposlané e-maily sa uložia do Archívu bez prečítania a školské správy počkajú. Noví Lojzíci prídu na začiatku ďalšieho mesiaca. Môžeš si ich aj dokúpiť alebo prejsť na vyšší tarif v **Nastaveniach > Tarify a Lojzíci** (v aplikácii Aloiz z Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Aké sú platené tarify?",
    "a": [
     "Tarify si kúpiš v aplikácii Aloiz z Google Play v **Nastaveniach > Tarify a Lojzíci**. Tarif potom platí všade, kde sa prihlásiš rovnakým účtom, aj na webe a na iPhone.",
     "- **Zadarmo**: 0 Kč, 4 Lojzíci mesačne",
     "- **Pohodinda**: 49 Kč mesačne alebo 490 Kč ročne, 25 Lojzíkov mesačne (len pre teba)",
     "- **Zlatá klasika**: 89 Kč mesačne alebo 890 Kč ročne, 50 Lojzíkov mesačne (pre celú rodinu)",
     "- **Jedu bomby**: 199 Kč mesačne alebo 1 990 Kč ročne, 500 Lojzíkov mesačne (pre celú rodinu, s poistkou férového používania najviac 20 Lojzíkov denne)",
     "**Zavádzacia akcia:** kto si predplatné objedná do **30. 6. 2027**, má prvý mesiac za štvrtinu ceny: Pohodinda 12 Kč, Zlatá klasika 22 Kč, Jedu bomby 50 Kč. Platí pre mesačné predplatné, raz pre každého nového predplatiteľa. Od druhého mesiaca platíš bežnú cenu.",
     "Ceny sú vrátane DPH. Ročná platba = 2 mesiace zadarmo. Lojzíci z tarifu sa obnovujú každý mesiac a nevyužití na konci mesiaca prepadajú. Pri Jedu bomby stráži poistka férového používania, aby AI nikto nezneužíval: za jeden deň môže rodina použiť najviac 20 Lojzíkov, ďalší deň je to zase 20, kým nevyčerpáte 500 Lojzíkov za mesiac. Pri bežnom rodinnom používaní na ňu nenarazíš.",
     "**Bonus ku každému platenému tarifu: Účtenky a stráženie záruk.** Odfoť alebo prepošli účtenku a Aloiz ju uloží, spočíta útratu a mesiac pred koncom záruky ti pripomenie, že končí. Prečítanie účtenky stojí jedného Lojzíka. Pri Zlatej klasike a Jedu bomby má Účtenky celá rodina. Keď tarif skončí, uložené účtenky si ďalej prečítaš, len nové už Aloiz nečíta.",
     "**Návyky ku každému platenému tarifu.** Cvičiť, čítať alebo piť viac vody: Aloiz ti to pripomenie, ty odškrtneš a vidíš, ako sa ti darí. Odškrtnutie Lojzíka nestojí.",
     "**Od Zlatej klasiky celé Výdavky.** Na jednom mieste vidíš, koľko do rodiny prišlo, koľko odišlo a za čo. Predplatné (Netflix) a pravidelné platby (energie, telefón) majú každé svoj súčet. Výdavky sa berú z bločkov a zaplatených úloh, zvyšok pripíšeš ručne alebo nahráš výpis z banky v CSV alebo PDF. K hotovým kategóriám si pridáš vlastné. Jeden výpis môže mať pri Zlatej klasike až 500 pohybov a 60 strán, pri Jedu bomby až 1 500 pohybov a 100 strán."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Zdieľajú sa Lojzíci s rodinou?",
    "a": [
     "Pri tarife Pohodinda sú Lojzíci len pre účet, ktorý platí. Pri Zlatej klasike a Jedu bomby majú všetci dospelí s plným prístupom v rodine jednu spoločnú zásobu. Babka a opatrovateľka (len na čítanie) AI nepoužívajú. Druhá domácnosť pri striedavej starostlivosti má svoj vlastný tarif."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Môžem si Lojzíkov dokúpiť bez predplatného?",
    "a": [
     "Áno, **10 Lojzíkov za 39 Kč** jednorazovo v aplikácii Aloiz z Google Play. Dokúpení Lojzíci **neprepadajú**. Aloiz najprv spotrebuje mesačných Lojzíkov a až potom dokúpených."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Ako sa platí a ako predplatné zruším?",
    "a": [
     "Cez Google Play. Predplatné sa **samo obnovuje** (mesačné každý mesiac, ročné každý rok), kým ho nezrušíš. Zrušiť sa dá kedykoľvek v Google Play > Platby a predplatné. Tarif ti potom platí do konca zaplateného obdobia, potom prejdeš na Zadarmo a o dáta neprídeš. Prejsť na iný tarif sa dá v **Nastaveniach > Tarify a Lojzíci**, zvyšok už zaplateného obdobia sa započíta."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Môžem dostať peniaze späť?",
    "a": [
     "Vrátenie peňazí za nákup v Google Play rieši Google podľa svojich pravidiel. Do 48 hodín od nákupu oň môžeš požiadať priamo v Google Play (play.google.com > História objednávok). Neskôr nám napíš (v menu ≡ obálka Kontaktuj ma) a každú žiadosť posúdime."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Čo ak ten, kto tarif platí, z rodiny odíde alebo zruší účet?",
    "a": [
     "Ostatní v rodine sa vrátia na Zadarmo (4 Lojzíci mesačne) a o dáta neprídu. Predplatné v Google Play však beží ďalej, kým ho ten, kto platí, sám nezruší v Google Play > Platby a predplatné."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Prídem o dáta, keď prestanem platiť?",
    "a": [
     "Nie. Dáta zostanú, len sa vrátiš na 4 Lojzíkov mesačne. Dokúpení Lojzíci ti zostanú."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Skúška bez registrácie",
  "items": [
   {
    "id": "zkouska",
    "q": "Môžem Aloiza vyskúšať bez registrácie?",
    "a": [
     "Áno. Stačí otvoriť aloiz.vercel.app a si rovno v apke. Prezrieš si všetko a **raz ti Aloiz zadarmo prečíta fotku alebo správu**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Čo na skúšku ide a čo nie?",
    "a": [
     "Na skúšku ide menšia správa: 1 fotka, PDF do 1,5 MB alebo text do 4 000 znakov. Upozornenia, rodina, škola, obedy, WhatsApp a ďalšie funkcie fungujú až po registrácii."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Čo sa stane s tým, čo som si vyskúšal?",
    "a": [
     "Po registrácii ti všetko zostane. Bez registrácie sa vyskúšané do 24 hodín od začiatku skúšky samo zmaže, aj s nahranými obrázkami a dokumentmi. Skúšku môžeš ukončiť a zmazať hneď v Nastaveniach."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Ako sa zaregistrujem?",
    "a": [
     "Ťukni na **Registrovať** (alebo Zaregistrovať sa zadarmo) a pokračuj cez Google alebo e-mail. Registrácia je zadarmo a dostaneš 4 Lojzíkov mesačne."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Už mám účet. Prenesie sa doň skúška?",
    "a": [
     "Nie. Keď sa pri skúške prihlásiš do existujúceho účtu, vyskúšané sa doň neprenesie."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Účet a prihlásenie",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Ako sa prihlásim?",
    "a": [
     "Cez Google, alebo e-mailom: napíšeš adresu a ťukneš na odkaz, ktorý ti príde. Žiadne heslo si nepamätáš."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Odkaz mi neprišiel.",
    "a": [
     "Pozri sa do spamu alebo hromadnej pošty. Nový odkaz sa dá poslať po minúte."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Ako zmením jazyk?",
    "a": [
     "Dole v ponuke ≡ (zemeguľa) alebo v Nastaveniach > Jazyk. Vo zvolenom jazyku budú aj novo prečítané záznamy a upozornenia."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Ako nahlásim chybu alebo pošlem nápad?",
    "a": [
     "V ponuke ≡ dole ťukni na obálku **Kontaktuj ma**, alebo napíš na support@aloiz.eu. Každú správu čítame."
    ]
   }
  ]
 }
];
export default FAQ;
