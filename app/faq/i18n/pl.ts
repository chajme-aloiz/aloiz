// Časté otázky – pl (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Czym jest Aloiz i co potrafi",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Czym jest Aloiz?",
    "a": [
     "Aloiz to pomocnik w życiu szkolnym i rodzinnym. Wysyłasz mu zdjęcie karteczki, zrzut ekranu, e-mail ze szkoły, wiadomość lub głosówkę, a on wyciąga z tego, co się kiedy dzieje, kto gdzie ma iść i co trzeba załatwić. Wszystko zapisuje w kalendarzu i na liście zadań dla całej rodziny."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Dla kogo jest?",
    "a": [
     "Dla rodziców dzieci w przedszkolu i w szkole oraz dla wszystkich, którzy pomagają: partnera, babci, dziadka czy niani. Poradzi sobie też z opieką naprzemienną."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Jakie wpisy tworzy Aloiz?",
    "a": [
     "Tylko dwa rodzaje, żeby było prosto:",
     "- **Wydarzenie** = co się dzieje, kto ma być gdzie i kiedy (basen, przedstawienie, zebranie). Bez godziny trwa cały dzień, może też trwać kilka dni.",
     "- **Zadanie** = co trzeba załatwić (podpisać, zapłacić, przynieść, kupić, zawieźć). Ma konkretny dzień („W dniu”), termin („Najpóźniej do”) albo jest bez terminu.",
     "Przykład: „w poniedziałek o 17 zawieźć Kubę na basen” = wydarzenie Basen u Kuby + zadanie Zawieźć u ciebie."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Co jeszcze potrafi?",
    "a": [
     "- Znajduje w zaproszeniu płatność i przygotowuje **kod QR** do aplikacji bankowej (Czechy i Słowacja).",
     "- Rozpoznaje **odbiór przesyłki** i zapisuje przewoźnika, numer przesyłki i kod.",
     "- Pilnuje **duplikatów, zmian, odwołań i kolizji** (dwie rzeczy w tym samym czasie).",
     "- **Chore dziecko**: jednym stuknięciem zapisuje chorobę, przygotowuje usprawiedliwienie do skopiowania i odwołuje obiady w połączonej stołówce.",
     "- **Ferie i święta państwowe** według powiatu twojego dziecka (Czechy i Słowacja).",
     "- **Zapytaj Aloiza**: „Kiedy Ema ma następny basen?”, „Co mam zapłacić w tym tygodniu?” (także głosem lub przez WhatsApp).",
     "- Działa **nawet bez zasięgu** (pokazuje ostatni stan, zmiany wyśle później).",
     "- Zna 15 języków."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Czy muszę coś instalować?",
    "a": [
     "Nie. Aloiz działa w przeglądarce na aloiz.vercel.app. W telefonie dodaj go do ekranu głównego (w Safari Udostępnij > Do ekranu początkowego, w Chrome menu > Dodaj do ekranu głównego), a wtedy zachowuje się jak aplikacja. Na Androida wkrótce będzie też w Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Czy działa na iPhonie i Androidzie? A na komputerze?",
    "a": [
     "Tak, na wszystkim z nowoczesną przeglądarką. Na iPhonie powiadomienia działają tylko wtedy, gdy otwierasz Aloiza z ikony na ekranie głównym."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Dodawanie wpisów",
  "items": [
   {
    "id": "pridani",
    "q": "Jak dodać wpis?",
    "a": [
     "Stuknij **Dodaj** i wybierz:",
     "- **Zrób zdjęcie** – karteczkę, tablicę ogłoszeń, zeszyt (do 3 zdjęć naraz),",
     "- **Prześlij** – obraz, zrzut ekranu, PDF lub Word (.docx),",
     "- **Własny tekst** – wklejasz skopiowaną wiadomość,",
     "- **Głosówka** – stukasz w mikrofon i mówisz („Kuba ma w środę o dziesiątej dentystę”),",
     "- **Wpisz ręcznie** – sam wypełniasz formularz, bez AI.",
     "Wystarczy jedno zdanie: „babcia ma urodziny 14 marca”, „Ema ma gorączkę, do piątku jest w domu”, „mój dowód jest ważny do maja”, „Kuba chciałby lego”, „Ema dostała 20 zł” albo „oddałem zgłoszenie”. Po dodaniu pokażę u góry, **do którego modułu** to zapisałem, a dotknięciem go otworzysz."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Czym jest pole „Dodatkowy kontekst”?",
    "a": [
     "To opcjonalna notatka dla Aloiza, np. „Dotyczy tylko Emy” albo „Pieniądze już daliśmy”. Ma pierwszeństwo przed tym, co jest w wiadomości."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Czy muszę zatwierdzać każdy wpis?",
    "a": [
     "Nie. To, co Aloiz przeczyta, od razu zapisuje i oznacza **kropką „niesprawdzone”**. Rzucasz okiem, czy się zgadza, a kropka znika, gdy wpis potwierdzisz lub poprawisz. Wszystko niesprawdzone znajdziesz na ekranie **Do sprawdzenia**. Wyjątkiem są wiadomości z systemów szkolnych: te Aloiz najpierw pokazuje ci do zatwierdzenia."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Skąd Aloiz wie, dla kogo to jest?",
    "a": [
     "Z imion, przezwisk, klasy i szkoły, które wpiszesz przy członkach rodziny. Jeśli nie rozpozna, przypisze wpis tobie („Ja”), a ty możesz go przenieść."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Czy mogę udostępnić zdjęcie prosto z galerii albo z Messengera?",
    "a": [
     "Tak. W galerii lub innej aplikacji stuknij **Udostępnij > Aloiz**, ewentualnie dopisz kontekst i wyślij. Aloiz przeczyta to w tle i da znać, ile pozycji dodał. (Na Androidzie, gdzie Aloiz jest dodany do ekranu głównego lub zainstalowany z Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Czy mogę wysłać wiadomość e-mailem lub przez WhatsApp?",
    "a": [
     "Tak, zobacz część o łączeniu stołówki, e-maila, WhatsAppa i kalendarza."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Jak długą wiadomość Aloiz przeczyta?",
    "a": [
     "Naraz najwyżej 3 zdjęcia, PDF do 5 stron i 3 MB albo tekst do 8000 znaków. Przy dłuższych rzeczach wyślij tylko część z terminami."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Co oznacza „X dni wcześniej” w wiadomości?",
    "a": [
     "Gdy szkoła napisze np. „zgłoszenia oddajcie 3 dni wcześniej”, Aloiz ustawi zadaniu termin 3 dni przed wydarzeniem."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Czy Aloiz rozpoznaje wydarzenia cykliczne?",
    "a": [
     "Tak: co dzień, co tydzień, co 2 tygodnie, co miesiąc (np. w każdy pierwszy wtorek albo ostatni piątek) i co rok. Powtarzanie można ustawić też ręcznie, łącznie z „Powtarzaj do”."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Edycja, usuwanie, załatwianie",
  "items": [
   {
    "id": "uprava",
    "q": "Jak edytować wpis?",
    "a": [
     "Stuknij w dowolne miejsce wiersza wpisu. Otworzy się edycja, w której zmienisz nazwę, typ, dla kogo, datę, godzinę, miejsce, powtarzanie, przypomnienie i notatkę. Potem **Zapisz**."
    ]
   },
   {
    "id": "mazani",
    "q": "Jak usunąć wpis?",
    "a": [
     "Dwa sposoby:",
     "- **Przesuń wiersz palcem w bok** (w lewo lub w prawo) i potwierdź usunięcie.",
     "- Albo otwórz wpis i na dole stuknij **Usuń pozycję**.",
     "Zaraz po usunięciu możesz stuknąć **Cofnij**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Usunąłem coś przez pomyłkę. Da się to przywrócić?",
    "a": [
     "Tak. Usunięte wpisy są przez 30 dni w **Koszu** (menu ≡ > Kosz). Stuknij **Przywróć**. Po 30 dniach same znikną."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Jak usunąć tylko jeden termin wydarzenia cyklicznego?",
    "a": [
     "Przy usuwaniu wydarzenia cyklicznego Aloiz zapyta, czy usunąć tylko ten dzień, czy całe powtarzające się wydarzenie."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Jak oznaczyć zadanie jako zrobione?",
    "a": [
     "Stuknij w kółko przy zadaniu. Zadanie przeniesie się do **Zrobione** (z możliwością Cofnij). W edycji zadania jest też przełącznik **Załatwione**. Przy zadaniu cyklicznym załatwia się tylko dany termin."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Gdzie znajdę zrobione zadania i jak je przywrócić?",
    "a": [
     "Na ekranie **Zadania** na dole stuknij **Zrobione** (albo na karcie członka rodziny). Stuknięciem w kółko przywrócisz zadanie. Przyciskiem **Wyczyść zrobione** je usuniesz."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Gdzie widzę, z czego powstał wpis?",
    "a": [
     "W edycji wpisu stuknij w prawym górnym rogu **Źródło**. Zobaczysz oryginalne zdjęcie, e-mail lub tekst i wszystko, co z niego powstało. Jeśli Aloiz coś źle przeczytał, stuknij **Przeczytaj ponownie**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Dlaczego przy źródle widzę „Źródło jest zaszyfrowane”?",
    "a": [
     "Oryginalne wiadomości i zdjęcia są zaszyfrowane kluczem, który jest tylko na urządzeniu, na którym je wgrałeś (zobacz część o danych i prywatności). Na innym telefonie lub w innej przeglądarce ich więc nie otworzysz. Same wpisy (wydarzenia i zadania) widzisz wszędzie."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Jak usunąć członka rodziny?",
    "a": [
     "Ustawienia > Rodzina > stuknij członka > usuń. Usuną się też jego wpisy. Jeśli ktoś jest w rodzinie dwa razy, użyj **Połącz z…**, a wpisy przeniosą się na jedną osobę."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Listy i ekrany",
  "items": [
   {
    "id": "seznamy",
    "q": "Jakie listy i widoki ma Aloiz?",
    "a": [
     "- **Dziś** – co jest dzisiaj, karta **Jutro czeka cię**, zadania ze zbliżającym się terminem (3 dni i mniej), a pod spodem płynnie **Kolejne dni**, dzień po dniu. Przewijając w dół, wczytujesz kolejne tygodnie.",
     "- **Kalendarz** – przegląd miesiąca. Stuknięciem w dzień widzisz, co w nim jest, i możesz dodać do niego wpis.",
     "- **Zadania** – wszystkie niezałatwione zadania: na konkretny dzień, z terminem („Z terminem”) i **Bez terminu**. Na górze wybierasz członka rodziny.",
     "- **Zakupy** – lista zakupów, znajdziesz ją na dolnym pasku albo po pociągnięciu paska w górę. Zadania typu „Kupić strój kąpielowy” zbierają się tu same, inne rzeczy dopiszesz ręcznie.",
     "- **Jutro czeka cię / Do uzupełnienia** – co trzeba spakować lub przygotować na jutro. Odhaczasz to, co załatwione.",
     "- **Zrobione** – załatwione zadania.",
     "- **Do sprawdzenia** – wpisy z kropką, których jeszcze nie sprawdziłeś.",
     "- **Karta członka rodziny** – co go czeka w tym tygodniu i w kolejnych 3 tygodniach oraz jego zadania. Przegląd można skopiować i wysłać drugiemu rodzicowi.",
     "- **Obiady** – kto ma na który dzień zamówiony obiad (gdy połączysz stołówkę).",
     "- **Archiwum** – wszystkie zdjęcia, pliki i e-maile, z których Aloiz czytał, według miesięcy.",
     "- **Kosz** – wpisy usunięte w ciągu ostatnich 30 dni.",
     "- **Szukaj** – lupa na dole: szuka we wpisach i we wgranych wiadomościach."
    ]
   },
   {
    "id": "kronika",
    "q": "Czym jest Kronika?",
    "a": [
     "To rodzinny lub osobisty dziennik dzień po dniu. Przy dniu zapisujesz zdjęcie i kilka słów, do których można później wracać. Znajdziesz ją na dolnym pasku albo po pociągnięciu paska w górę.",
     "Osobisty dziennik widzisz tylko ty, rodzinny widzą osoby, które wybierzesz. Możesz wczytać wpisy z aplikacji Day One i pobrać całą Kronikę.",
     "Od planu Rodzina masz jeden osobisty i jeden rodzinny dziennik oraz jedno zdjęcie przy wpisie. W planie Rodzina+ masz tyle dzienników, ile chcesz, i do 5 zdjęć przy wpisie."
    ]
   },
   {
    "id": "vydaje",
    "q": "Co potrafią Wydatki, Paragony i Subskrypcje?",
    "a": [
     "Na ekranie Dziś stuknij na dole jeszcze raz **Dziś** i w szufladzie otwórz **Wydatki**. W jednym miejscu widzisz, ile do rodziny przyszło, ile wyszło i na co. Wyciąg z banku wgrywasz w CSV lub PDF, z bankiem nic się nie łączy.",
     "- **Paragony**: zrób zdjęcie paragonu lub prześlij go dalej, a Aloiz go odczyta (1 Lojzík), zapisze i przypomni przed końcem gwarancji.",
     "- **Subskrypcje**: ile płacisz, kiedy następna płatność i kiedy zrezygnować. Należą tu też zaliczki za energię.",
     "**Paragony** są w każdym płatnym planie, **Wydatki** i **Subskrypcje** od planu Rodzina."
    ]
   },
   {
    "id": "auto",
    "q": "Co potrafi moduł Samochód?",
    "a": [
     "Pamięta serwis, przegląd, olej i opony, pilnuje terminów i liczy, ile kosztuje cię samochód. Wystarczy zrobić zdjęcie rachunku z warsztatu lub protokołu z przeglądu albo wpisać wszystko ręcznie. Znajdziesz go na dolnym pasku albo po pociągnięciu paska w górę. Należy do planów od Rodziny wzwyż.",
     "W części **Zużycie** wpiszesz tankowanie lub ładowanie albo wyślesz paragon ze stacji. Z dwóch tankowań do pełna i przebiegu policzę zużycie i koszt paliwa na 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Jak dodać do Aloiza plan lekcji dzieci?",
    "a": [
     "Na ekranie Dziś stuknij na dole jeszcze raz **Dziś** i w szufladzie otwórz **Plan lekcji** i wybierz dziecko. Pobiorę plan z połączonego systemu Bakaláři, EduPage lub Škola OnLine (bez Lojzíka, razem z zastępstwami i odwołanymi lekcjami), odczytam go ze zdjęcia lub PDF (1 Lojzík) albo wpiszesz go ręcznie.",
     "Zobaczysz, kiedy kto zaczyna i kończy i co ma teraz. Przy przedmiocie zapiszesz, co zabrać, a ja przypomnę wieczorem dzień wcześniej. Gdy na dziś lub jutro zmieni się początek albo koniec lekcji, dam znać (tylko przy planie pobranym ze szkoły). Dziecku wyślesz go jako obraz.",
     "Sprawdzian lub pracę domową dodasz też przez **+**: wklej zrzut ekranu, zdjęcie lub wiadomość, a ja wpiszę to do Planu lekcji przy właściwym przedmiocie (1 Lojzík).",
     "**Plan lekcji** jest dostępny od planu Rodzina."
    ]
   },
   {
    "id": "navyky",
    "q": "Jak działają Nawyki?",
    "a": [
     "Na ekranie Dziś stuknij na dole jeszcze raz **Dziś** i w szufladzie otwórz **Nawyki**. Przez **+** dodasz nowy: **Wykonać** (ćwiczyć, czytać), **Ilość** (8 szklanek wody) albo **Ograniczyć** (słodycze najwyżej dwa razy w tygodniu). Wybierasz dni albo ile razy w tygodniu, a jeśli chcesz, także godzinę przypomnienia. W powiadomieniu wystarczy stuknąć Zrobione. Przez **Unikać** pilnujesz tego, czego przez jakiś czas nie chcesz robić, na przykład miesiąc bez kupowania słodyczy, i zapisujesz tylko dzień, w którym się nie uda.",
     "Codziennie tylko odhaczasz. W nawyku zobaczysz skuteczność, najdłuższą serię i miesiąc dzień po dniu, a w menu **≡** także przegląd roku. Dni choroby się nie liczą, a urlop pominiesz przez **Nie licz dni**. Możesz też napisać w **+** albo na WhatsAppie „dziś był trening”, a ja to zapiszę (1 Lojzík). Tak samo założysz nowy, na przykład „nawyk: ćwiczyć trzy razy w tygodniu”.",
     "Nawyki możesz prowadzić także dzieciom i w Kieszonkowym dodać im nagrodę za zaliczony tydzień (Kieszonkowe jest od planu Rodzina). Na Dziś jest tylko krótka wzmianka, że na ten dzień są jakieś nawyki. **Nawyki** należą do każdego płatnego planu, już od planu Standard."
    ]
   },
   {
    "id": "kapesne",
    "q": "Jak działają Kieszonkowe i Bank Taty?",
    "a": [
     "Na ekranie Dziś stuknij na dole jeszcze raz **Dziś** i w szufladzie otwórz **Kieszonkowe** i ustaw, ile i kiedy dziecko dostaje. W dniu wypłaty rano ci o tym przypomnę, a ty tylko stukniesz Wypłać. Wybierasz, gdzie będą pieniądze. **Do ręki**: dziecko je zabiera. **Do sejfu**: trzymasz je i zapisujesz, na co je wydajesz. **Do banku** (Bank Taty): trzymasz je i dodatkowo doliczasz odsetki. Odsetki ustalasz ty: liczą się codziennie od salda, dopisują co tydzień lub co miesiąc i dalej procentują. Przy każdym celu pokażę, za ile czasu dziecko na niego uzbiera.",
     "W banku można zamknąć pieniądze na jakiś czas na wyższy procent (Lokata). **Pokaż dziecku** ukrywa przyciski dla rodziców, więc możesz podać mu telefon. Pieniądze są tylko zapisane, prawdziwe zostają u ciebie. **Kieszonkowe** jest dostępne od planu Rodzina.",
     "Możesz też dodać **Nagrodę za pracę**. Dziecko wykona pracę, ty klikniesz Gotowe, a nagroda doda się do następnego kieszonkowego albo wypłacisz ją od razu. Przez **Link dla dziecka** dziecko sprawdzi oszczędności, cele i prace na swoim telefonie, bez konta. Link możesz w każdej chwili usunąć."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Czy mogę mieć w Aloizie karty lojalnościowe ze sklepów?",
    "a": [
     "Tak. Otwórz **Zakupy** i u góry przełącz na **Karty lojalnościowe**, zrób zdjęcie karty albo dodaj zrzut ekranu z aplikacji sklepu, a ja odczytam z niego kod kreskowy lub QR. Numer możesz też przepisać. Przy kasie otwierasz kartę i dajesz kod do zeskanowania, działa to także bez zasięgu.",
     "Kart może być dowolnie dużo i są za darmo. Widzisz je tylko ty, rodzina nie. Jeśli sklep regularnie zmienia kod w swojej aplikacji, zapisana karta nie będzie tam działać."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Co potrafi Strażnik terminów?",
    "a": [
     "Na ekranie Dziś stuknij na dole jeszcze raz **Dziś** i w szufladzie otwórz **Strażnik terminów** i wpisz, do kiedy ważny jest dowód, paszport lub prawo jazdy albo kiedy pora na badania, dentystę lub szczepienie. Działa to dla dzieci i dorosłych. W porę przygotuję z tego zadanie. Datę mogę też odczytać ze zdjęcia dokumentu (1 Lojzík), nie zapisuję zdjęcia ani numeru dokumentu.",
     "Terminy zdrowotne zapisuję tylko za twoją zgodą, którą możesz wycofać w każdej chwili. Opiekunka i babcia z dostępem tylko do odczytu nie widzą Strażnika. **Strażnik terminów** należy do planów od planu Rodzina.",
     "Pilnuję też terminów domowych: ubezpieczenia domu, serwisu kotła, kominiarza i przeglądów. Gdy odhaczysz zadanie, zapytam o następny termin."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Jak dodać urodziny i rocznice?",
    "a": [
     "Otwórz **Kalendarz**, stuknij menu ≡ i wybierz **Urodziny**. Stuknij imię, żeby je edytować, albo stuknij menu ≡ na ekranie Urodziny i rocznice i wybierz **Urodziny z kontaktów**, żeby wczytać je z pliku z kontaktami. Przypomnę o nich co roku, a jeśli podasz rok, pokażę też liczbę lat. Dni możesz łączyć w grupy i wybrać, czy grupę widzi rodzina, czy tylko ty. To nic nie kosztuje. Przy każdej osobie możesz włączyć **Przypomnij o prezencie**, a kilka dni wcześniej utworzę zadanie; pomysły na prezent zapisuj przez cały rok. Dzieciom dodaj datę urodzenia w ustawieniach rodziny. Pomysł najszybciej zapiszesz na ekranie dodawania ikoną **Prezent**, także dla osoby, której urodzin nie znasz."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Jak zobaczyć tylko rzeczy jednego dziecka?",
    "a": [
     "Na ekranie Dziś, w Kalendarzu i w Zadaniach wybierz członka rodziny w menu na górze."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Dla kogo może być zadanie?",
    "a": [
     "Dla konkretnego członka, dla **Rodziców** (widzą je wszyscy dorośli), dla **Dzieci** albo dla **Całej rodziny**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Jak ukryć to, czego nie chcę widzieć?",
    "a": [
     "Przy „Bez terminu”, „Z terminem”, karcie „Jutro czeka cię” i przy poszczególnych miesiącach jest ikona oka, która chowa daną część."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Czy widok można zagęścić albo przełączyć na ciemny?",
    "a": [
     "Tak. Ustawienia > Widok: **Przestronny / Kompaktowy** oraz **Dzień / Noc**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Łączenie systemów szkolnych",
  "items": [
   {
    "id": "skoly",
    "q": "Które systemy szkolne umiesz połączyć?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine**, a dla przedszkoli **Twigsee**. Przygotowujemy kolejne (np. Edookit). Na razie są to systemy używane w Czechach i na Słowacji."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Jak połączyć system szkolny?",
    "a": [
     "Menu ≡ > Ustawienia > **Systemy szkolne** > Połącz. Wybierz system, znajdź szkołę (w Bakaláři według miasta) i wpisz ten sam login i hasło co w aplikacji szkolnej. W Twigsee to e-mail i hasło."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Co Aloiz pobiera ze szkoły?",
    "a": [
     "Wiadomości od szkoły i wydarzenia ze szkolnego kalendarza (w Twigsee wpisy z tablicy i wydarzenia przedszkola). Ocen nie pobiera. Prace domowe z Bakaláři i EduPage, a z EduPage także sprawdziany, pokazuje przy lekcjach w module **Plan lekcji**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Jak często?",
    "a": [
     "Sam kilka razy dziennie (mniej więcej co 4 godziny). W każdej chwili możesz stuknąć **Pobierz teraz**."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Czy zapisze się to samo?",
    "a": [
     "Nie. To, co Aloiz znajdzie w szkole, najpierw pokaże ci do zatwierdzenia. Każdą pozycję zapiszesz, poprawisz lub usuniesz."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Czy moje hasło do szkoły jest bezpieczne?",
    "a": [
     "W Bakaláři Aloiz nie zapisuje hasła: używa go tylko do zalogowania i potem trzyma tylko zaszyfrowany klucz dostępu. Tam, gdzie system nie umożliwia trwałego logowania, Aloiz zapisuje hasło zaszyfrowane tylko na serwerze. Rozłączenie wszystko usuwa. Szczegóły w Ochronie prywatności."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Co jeśli zmienię hasło do szkoły?",
    "a": [
     "Aloiz da ci znać powiadomieniem, a w Ustawieniach > Systemy szkolne zobaczysz **Zaloguj ponownie**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Czy pobieranie kosztuje Lojzíki?",
    "a": [
     "Jedno pobranie kosztuje najwyżej jednego Lojzíka i tylko wtedy, gdy Aloiz znajdzie w nim coś nowego."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Jak anulować połączenie?",
    "a": [
     "Ustawienia > Systemy szkolne > **Rozłącz**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Łączenie stołówki, e-maila, WhatsAppa i kalendarza",
  "items": [
   {
    "id": "obedy",
    "q": "Z którymi stołówkami współpracujesz?",
    "a": [
     "**Strava.cz, iCanteen i MobilKredit** (systemy stołówek szkolnych w Czechach i na Słowacji)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Co mogę robić w Obiadach?",
    "a": [
     "Widzisz, kto ma na który dzień obiad, jadłospis i stan konta. Obiady możesz **zamówić, odwołać lub wymienić**. Po terminie zamknięcia stołówki to niemożliwe."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Jak połączyć stołówkę?",
    "a": [
     "Na ekranie Dziś stuknij **Obiady** > Połącz stołówkę. Wybierz system, wpisz numer lub adres stołówki, login i hasło i wybierz, czyje to konto. Stołówek może być kilka."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Czy Aloiz odwoła obiady, gdy dziecko jest chore?",
    "a": [
     "Tak. Przy zapisywaniu choroby zaznacz **Odwołaj obiady na te dni**. Uprzedzi cię, jeśli na któryś dzień termin już minął albo obiadu nie da się zwrócić."
    ]
   },
   {
    "id": "email",
    "q": "Jak wysłać Aloizowi e-mail?",
    "a": [
     "Prześlij go na **aloiz@aloiz.eu** z adresu, który masz w Aloizie. Inne swoje adresy dodasz w Ustawieniach > Przesyłanie e-maili. Każdy potwierdzasz linkiem, który Aloiz na niego wyśle. Po chwili wpisy pojawią się w aplikacji. Osobiste sprawy z przesłanego e-maila należą do osoby, do której był pierwotnie skierowany."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Jak połączyć WhatsApp?",
    "a": [
     "Ustawienia > **WhatsApp** > Połącz. Otworzy się WhatsApp z przygotowaną wiadomością z kodem, wystarczy ją wysłać (kod jest ważny godzinę). Potem wysyłasz Aloizowi zdjęcia, dokumenty, tekst, głosówki albo od razu zadajesz pytania. Przesłana wiadomość i tekst, który do niej dopiszesz, są czytane razem. Rozłączyć można w Ustawieniach."
    ]
   },
   {
    "id": "telegram",
    "q": "Jak połączyć Telegram?",
    "a": [
     "Ustawienia > **WhatsApp, Messenger i Telegram** > Połącz Telegram. Otworzy się Telegram z botem Aloiz, wystarczy stuknąć Start (link jest ważny godzinę). Potem wysyłasz lub przesyłasz Aloizowi zdjęcia, dokumenty, tekst, wiadomości głosowe albo po prostu zadajesz pytania. Przesłana wiadomość i tekst, który do niej dopiszesz, są czytane razem. Odłączyć można w Ustawieniach."
    ]
   },
   {
    "id": "kalendar",
    "q": "Jak dostać wpisy do swojego kalendarza (Google, iPhone, Outlook)?",
    "a": [
     "Ustawienia > **Kalendarz w telefonie**. Wybierz, co chcesz: **Wszystko, tylko Wydarzenia albo tylko Zadania** (zadania mają w nazwie ☐). Potem:",
     "- **iPhone i Mac**: stuknij iPhone i Mac i potwierdź Subskrybuj.",
     "- **Kalendarz Google**: subskrypcję można dodać tylko w przeglądarce (najlepiej na komputerze). Aloiz skopiuje adres, a ty wkleisz go w „Z adresu URL”. Potem kalendarz pokaże się też w telefonie.",
     "Wskazówka: dodaj Wydarzenia i Zadania osobno i ustaw każdemu inny kolor.",
     "Poniżej wybierzesz, co jeszcze wysyłać: na przykład wyłączysz okresy gwarancji albo urodziny, a włączysz nawyki albo chorobę. Dotyczy to też kalendarza, który już subskrybujesz."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Dlaczego zmiana w kalendarzu Google nie pokazała się od razu?",
    "a": [
     "Google odświeża subskrybowane kalendarze tylko raz na kilka godzin. W Aloizie zmiana jest od razu."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Czy mogę edytować wpisy bezpośrednio w kalendarzu Google?",
    "a": [
     "Jeszcze nie, kalendarz jest tylko do odczytu. Zmiany rób w Aloizie."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Czy mogę pobrać kalendarz jako plik?",
    "a": [
     "Tak: Ustawienia > Moje dane > Pobierz kalendarz (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Rodzina i udostępnianie",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Jak dodać członków rodziny?",
    "a": [
     "Menu ≡ > **Rodzina** > Dodaj. Wybierz kolor, Dorosły lub Dziecko, imię, przezwiska (jak mówią na dziecko w szkole), a przy dzieciach klasę i szkołę. Im więcej wypełnisz, tym dokładniej Aloiz rozpozna, co do kogo należy."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Jak zaprosić partnera?",
    "a": [
     "Ustawienia > Udostępnij rodzinę > **Zaproś do rodziny** > Partnera lub drugiego rodzica. Wyślij mu link lub kod QR. Link jest ważny 7 dni i można go użyć tylko raz. Partner widzi i edytuje wszystko i może zapraszać kolejne osoby."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Czy mogę zaprosić babcię albo nianię tylko do podglądu?",
    "a": [
     "Tak, wybierz **Nianię, babcię lub dziadka**. Ma dostęp **tylko do odczytu** i widzi tylko dzieci, które wybierzesz."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Jak działa opieka naprzemienna?",
    "a": [
     "Zaproś **drugiego rodzica z innego domu** i wybierz wspólne dzieci. Będziecie widzieć i edytować tylko wpisy tych dzieci, pozostałe rzeczy każdy ma osobno. Udostępnianie można w każdej chwili zakończyć, oboje zachowacie kopię tego, co już zostało zapisane."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Czy każdy członek rodziny musi mieć konto?",
    "a": [
     "Nie. Dzieci są w Aloizie jako członkowie rodziny bez konta. Konto potrzebuje tylko ten, kogo zaprosisz."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Jak wysłać wydarzenie rodzicom, którzy nie mają Aloiza?",
    "a": [
     "Otwórz wydarzenie > **Udostępnij linkiem**. Kto ma link, widzi nazwę, termin, miejsce, notatkę i co zabrać, ale nie imiona dzieci. Może dodać wydarzenie do swojego kalendarza. Link można anulować."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Jak opuścić rodzinę albo kogoś usunąć?",
    "a": [
     "Ustawienia > Udostępnij rodzinę > Opuść rodzinę albo przy członku **Usuń z rodziny**. To, co dodał, zostaje."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Powiadomienia i przypomnienia",
  "items": [
   {
    "id": "upozorneni",
    "q": "Jakie powiadomienia wyśle mi Aloiz?",
    "a": [
     "- **Rano** (7:00): co jest dziś w planie.",
     "- **Wieczorem** (19:00): co czeka cię jutro i co spakować.",
     "- **Dzień przed wydarzeniem** (18:00): co jeszcze nie jest załatwione.",
     "- **W niedzielę** (18:00): przegląd całego tygodnia.",
     "- **Przypomnienia** przy poszczególnych wpisach. Każde można odłożyć na później, a zadanie od razu oznaczyć jako zrobione.",
     "- **Nowe wpisy** z e-maila, WhatsAppa i szkoły.",
     "Każde można włączyć lub wyłączyć w Ustawieniach > Powiadomienia."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Jak włączyć powiadomienia?",
    "a": [
     "Ustawienia > Powiadomienia > **Włącz powiadomienia** i zezwól na nie w przeglądarce. Włącz to na każdym urządzeniu, na którym chcesz je dostawać. Przyciskiem **Wyślij test** sprawdzisz, że przychodzą."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Powiadomienia nie przychodzą. Co zrobić?",
    "a": [
     "W Ustawieniach > Powiadomienia stuknij **Nic się nie pojawiło?** Aloiz pokaże ci kroki dokładnie dla twojego telefonu lub komputera. Na iPhonie Aloiz musi być otwarty z ikony na ekranie głównym."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Jak ustawić przypomnienie dla konkretnej rzeczy?",
    "a": [
     "W edycji wpisu wybierz **Przypomnienie**: o godzinie rozpoczęcia, X minut/godzin wcześniej, wieczorem dzień wcześniej, tydzień wcześniej, tylko w porannym podsumowaniu albo własne.",
     "Osobne przypomnienie dotyczące wpisu otrzymuje tylko konto, które je ustawiło; poranne i wieczorne podsumowania nadal zależą od ustawień każdego członka rodziny."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Zapytaj Aloiza i wyszukiwanie",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "O co mogę zapytać Aloiza?",
    "a": [
     "O wszystko z kalendarza i zadań: „Kiedy Ema ma następny basen?”, „Co mam zapłacić w tym tygodniu?”. Można pisać, mówić, a także przez WhatsApp. Każda odpowiedź kosztuje jednego Lojzíka."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Jak znaleźć stary wpis albo wiadomość?",
    "a": [
     "Stuknij lupę na dole. Szuka w nadchodzących i minionych wpisach oraz we wgranych wiadomościach i zdjęciach."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Dane i prywatność",
  "items": [
   {
    "id": "data",
    "q": "Kto widzi moje dane?",
    "a": [
     "Tylko ty i ci, których zaprosisz do rodziny (babcia i niania tylko dzieci, które im wybierzesz)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Gdzie są przechowywane dane?",
    "a": [
     "Na serwerach w UE (Frankfurt, usługa Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Czy sztuczna inteligencja czyta moje wiadomości? Czy się na nich uczy?",
    "a": [
     "Zdjęcie, PDF, tekst lub e-mail czyta AI (Claude od Anthropic) tylko w chwili czytania, aby wyciągnąć z nich terminy i zadania. Anthropic nie wykorzystuje twoich treści do trenowania swoich modeli."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Czy moje zdjęcia i e-maile są zaszyfrowane?",
    "a": [
     "Tak. Oryginalny tekst e-maili i wiadomości, twoje notatki, zdjęcia i PDF-y przechowujemy tylko zaszyfrowane kluczem, który powstaje na twoim urządzeniu i nigdy go nie opuszcza. Nikt inny ich nie otworzy, nawet my. Wydarzenia i zadania nie są zaszyfrowane, aby można je było udostępniać rodzinie, wysyłać w powiadomieniach i do kalendarza.",
     "Wyjątek: dokumentów w modułach Paragony, Subskrypcje i Samochód nie szyfrujemy kluczem z urządzenia i przechowujemy je, dopóki ich nie usuniesz, żeby mogła je otworzyć także rodzina.",
     "Uwaga: jeśli wyczyścisz dane przeglądarki albo zmienisz telefon, starych źródeł już nie otworzysz. Wpisy z nich zostaną."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Jak długo przechowujecie zdjęcia i e-maile?",
    "a": [
     "Tylko tak długo, jak są potrzebne. Źródło usuwa się samo dzień po zakończeniu ostatniego wydarzenia, które z niego powstało, a przy zadaniach po ich wykonaniu. Źródło, z którego nic nie zostało, usuwa się po 30 dniach. Przesłane e-maile dodatkowo przechowuje przez 45 dni usługa Postmark (odbiera e-maile) w ramach ochrony przed spamem."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Czy mogę pobrać swoje dane?",
    "a": [
     "Tak: Ustawienia > **Moje dane** > Pobierz wszystko (JSON) lub kalendarz (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Jak usunąć konto?",
    "a": [
     "Ustawienia > Konto > **Usuń konto**. Usunie się wszystko (rodzina, wpisy, zdjęcia, e-maile, ustawienia) i nie da się tego cofnąć.",
     "**Uwaga:** usunięcie konta nie anuluje subskrypcji w Google Play. Jeśli masz płatny plan, najpierw anuluj go w Google Play > Płatności i subskrypcje, inaczej opłaty będą pobierane dalej."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Gdzie znajdę pełne zasady?",
    "a": [
     "Na stronach **Ochrona prywatności** (aloiz.eu/soukromi) i **Warunki korzystania** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Co jest za darmo, a za co się płaci",
  "items": [
   {
    "id": "zdarma",
    "q": "Czy Aloiz jest za darmo?",
    "a": [
     "Tak. Za darmo są: kalendarz, zadania, listy, rodzina i udostępnianie, powiadomienia, łączenie szkół, stołówek, e-maila, WhatsAppa i kalendarza, ręczne wpisywanie. Ograniczone jest tylko korzystanie ze sztucznej inteligencji (Lojzíki).",
     "Do płatnych planów należą moduły **Paragony i Nawyki** (każdy plan) oraz **Wydatki, Subskrypcje, Samochód, Kronika, Kieszonkowe, Plan lekcji i Strażnik terminów** (od planu Rodzina).",
     "Za darmo są też **Karty lojalnościowe** oraz **urodziny i rocznice**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Dlaczego mam teraz wszystkie moduły za darmo?",
    "a": [
     "Teraz testujemy Aloiza, dlatego **do 5.01.2027** każdy ma za darmo wszystkie moduły, także płatne. Potem obowiązują plany. To, co zapiszesz, możesz dalej czytać także bez płacenia. Liczba Lojzíków się przez to nie zmienia."
    ]
   },
   {
    "id": "lojzici",
    "q": "Czym są Lojzíki?",
    "a": [
     "Lojzík to jedno użycie AI: przeczytanie zdjęcia, dokumentu, tekstu, głosówki lub e-maila albo odpowiedź na pytanie. Za darmo dostajesz **4 Lojzíki co miesiąc**. Niewykorzystane miesięczne Lojzíki przepadają na koniec miesiąca. Ile ci zostało i nad czym pracowała AI, widzisz w Ustawieniach > Plany i Lojzíki."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Co nie liczy się jako Lojzík?",
    "a": [
     "Ręczne wpisy i poprawki, pobranie ze szkoły, w którym Aloiz nic nie znalazł, oraz rozpoznanie, czy chodzi o pytanie, czy o nową rzecz."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Co się stanie, gdy skończą mi się Lojzíki?",
    "a": [
     "Aloiz działa dalej bez AI: wszystko inne działa, tylko nowe wpisy dodajesz ręcznie. Przekazane e-maile zapiszą się w Archiwum bez odczytania, a wiadomości ze szkoły poczekają. Nowe Lojzíki przyjdą na początku kolejnego miesiąca. Możesz też dokupić Lojzíki albo przejść na wyższy plan w **Ustawieniach > Plany i Lojzíki** (w aplikacji Aloiz z Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Jakie są płatne plany?",
    "a": [
     "Plany kupisz w aplikacji Aloiz z Google Play w **Ustawieniach > Plany i Lojzíki**. Plan obowiązuje potem wszędzie, gdzie zalogujesz się tym samym kontem, także w przeglądarce i na iPhonie.",
     "- **Za darmo**: 0 CZK, 4 Lojzíki miesięcznie",
     "- **Standard**: 49 CZK miesięcznie lub 490 CZK rocznie, 25 Lojzíków miesięcznie (tylko dla ciebie)",
     "- **Rodzina**: 89 CZK miesięcznie lub 890 CZK rocznie, 50 Lojzíków miesięcznie (dla całej rodziny)",
     "- **Rodzina+**: 199 CZK miesięcznie lub 1990 CZK rocznie, 500 Lojzíków miesięcznie (dla całej rodziny, z zabezpieczeniem uczciwego korzystania: najwyżej 20 Lojzíków dziennie)",
     "**Oferta na start:** kto zamówi subskrypcję do **30.06.2027**, płaci za pierwszy miesiąc ćwierć ceny: Standard 12 CZK, Rodzina 22 CZK, Rodzina+ 50 CZK. Dotyczy subskrypcji miesięcznej, raz dla każdego nowego subskrybenta. Od drugiego miesiąca płacisz zwykłą cenę.",
     "Ceny zawierają VAT. Płatność roczna = 2 miesiące gratis. Lojzíki z planu odnawiają się co miesiąc, a niewykorzystane przepadają na koniec miesiąca. W planie Rodzina+ zabezpieczenie uczciwego korzystania pilnuje, żeby nikt nie nadużywał AI: w ciągu jednego dnia rodzina może wykorzystać najwyżej 20 Lojzíków, następnego dnia znowu 20, dopóki nie wyczerpiecie 500 Lojzíków w miesiącu. Przy zwykłym rodzinnym korzystaniu na nie nie trafisz.",
     "**Bonus do każdego płatnego planu: Paragony i pilnowanie gwarancji.** Zrób zdjęcie paragonu albo go prześlij, a Aloiz go zapisze, podliczy wydatki i miesiąc przed końcem gwarancji przypomni, że się kończy. Przeczytanie paragonu kosztuje jednego Lojzíka. W planach Rodzina i Rodzina+ Paragony ma cała rodzina. Gdy plan się skończy, zapisane paragony nadal przeczytasz, tylko nowych Aloiz już nie czyta.",
     "**Nawyki w każdym płatnym planie.** Ćwiczyć, czytać albo pić więcej wody: Aloiz ci przypomni, ty odhaczysz i widzisz, jak ci idzie. Odhaczenie nie kosztuje Lojzíka.",
     "**Od planu Rodzina pełne Wydatki.** W jednym miejscu widzisz, ile do rodziny przyszło, ile wyszło i na co. Subskrypcje (Netflix) i stałe opłaty (energia, telefon) mają osobne sumy. Wydatki pochodzą z paragonów i opłaconych zadań, resztę dopiszesz ręcznie albo wgrasz wyciąg z banku w CSV lub PDF. Do gotowych kategorii dodasz własne. Jeden wyciąg może mieć w planie Rodzina do 500 transakcji i 60 stron, a w planie Rodzina+ do 1500 transakcji i 100 stron."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Czy Lojzíki są wspólne dla rodziny?",
    "a": [
     "W planie Standard Lojzíki są tylko dla konta, które płaci. W planach Rodzina i Rodzina+ wszyscy dorośli z pełnym dostępem w rodzinie mają jedną wspólną pulę. Babcia i niania (tylko do odczytu) nie korzystają z AI. Drugi dom w opiece naprzemiennej ma własny plan."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Czy mogę dokupić Lojzíki bez subskrypcji?",
    "a": [
     "Tak, **10 Lojzíków za 39 CZK** jednorazowo w aplikacji Aloiz z Google Play. Dokupione Lojzíki **nie przepadają**. Aloiz najpierw zużywa miesięczne Lojzíki, a dopiero potem dokupione."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Jak się płaci i jak anulować subskrypcję?",
    "a": [
     "Przez Google Play. Subskrypcja **odnawia się automatycznie** (miesięczna co miesiąc, roczna co rok), dopóki jej nie anulujesz. Anulować możesz w każdej chwili w Google Play > Płatności i subskrypcje. Plan obowiązuje wtedy do końca opłaconego okresu, potem przechodzisz na plan Za darmo i nie tracisz danych. Na inny plan przejdziesz w **Ustawieniach > Plany i Lojzíki**, reszta już opłaconego okresu zostanie zaliczona."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Czy mogę dostać zwrot pieniędzy?",
    "a": [
     "Zwroty za zakupy w Google Play obsługuje Google według własnych zasad. W ciągu 48 godzin od zakupu możesz poprosić o zwrot bezpośrednio w Google Play (play.google.com > Historia zamówień). Później napisz do nas (w menu ≡ koperta Napisz do mnie) i rozpatrzymy każdą prośbę."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Co, jeśli osoba, która płaci za plan, odejdzie z rodziny lub usunie konto?",
    "a": [
     "Pozostali w rodzinie wracają na plan Za darmo (4 Lojzíki miesięcznie) i nie tracą danych. Subskrypcja w Google Play działa jednak dalej, dopóki osoba, która płaci, sama jej nie anuluje w Google Play > Płatności i subskrypcje."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Czy stracę dane, gdy przestanę płacić?",
    "a": [
     "Nie. Dane zostaną, wrócisz tylko do 4 Lojzíków miesięcznie. Dokupione Lojzíki ci zostaną."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Próba bez rejestracji",
  "items": [
   {
    "id": "zkouska",
    "q": "Czy mogę wypróbować Aloiza bez rejestracji?",
    "a": [
     "Tak. Wystarczy otworzyć aloiz.vercel.app i od razu jesteś w aplikacji. Obejrzysz wszystko, a **raz Aloiz za darmo przeczyta ci zdjęcie lub wiadomość**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Co działa na próbę, a co nie?",
    "a": [
     "Na próbę można wysłać mniejszą wiadomość: 1 zdjęcie, PDF do 1,5 MB albo tekst do 4000 znaków. Powiadomienia, rodzina, szkoła, obiady, WhatsApp i inne funkcje działają dopiero po rejestracji."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Co się stanie z tym, co wypróbowałem?",
    "a": [
     "Po rejestracji wszystko ci zostanie. Bez rejestracji to, co wypróbujesz, samo usunie się w ciągu 24 godzin od rozpoczęcia próby, łącznie z wgranymi obrazami i dokumentami. Próbę możesz zakończyć i usunąć od razu w Ustawieniach."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Jak się zarejestrować?",
    "a": [
     "Stuknij **Zarejestruj się** (albo Zarejestruj się za darmo) i kontynuuj przez Google lub e-mail. Rejestracja jest darmowa i dostajesz 4 Lojzíki miesięcznie."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Mam już konto. Czy próba się do niego przeniesie?",
    "a": [
     "Nie. Jeśli podczas próby zalogujesz się do istniejącego konta, to, co wypróbowałeś, się do niego nie przeniesie."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Konto i logowanie",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Jak się zalogować?",
    "a": [
     "Przez Google albo e-mailem: wpisujesz adres i stukasz w link, który przyjdzie. Nie musisz pamiętać żadnego hasła."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Link nie przyszedł.",
    "a": [
     "Zajrzyj do spamu albo do zakładki z ofertami. Nowy link można wysłać po minucie."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Jak zmienić język?",
    "a": [
     "Na dole menu ≡ (globus) albo w Ustawieniach > Język. W wybranym języku będą też nowo przeczytane wpisy i powiadomienia."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Jak zgłosić błąd albo wysłać pomysł?",
    "a": [
     "Na dole menu ≡ stuknij kopertę **Napisz do mnie** albo napisz na support@aloiz.eu. Czytamy każdą wiadomość."
    ]
   }
  ]
 }
];
export default FAQ;
