// Texty stránky Podmínky používání ve všech jazycích aplikace.
// Jde o jednoduché podmínky pro zkušební provoz, ne o právní posouzení.
import type { Lang } from "@/lib/i18n-server";

export type TermsText = { title: string; back: string; valid: string; intro: string; parts: [string, string][]; privacy: string };

export const TERMS: Record<Lang, TermsText> = {
  cs: {
    title: "Podmínky používání", back: "← Zpět do Aloizu", valid: "Platí od 29. listopadu 2026.",
    intro: "Díky, že používáš Aloiz. Tady je pár jednoduchých pravidel, na kterých se spolu domlouváme.",
    parts: [
      ["Co je Aloiz", "Aloiz pomáhá rodinám mít přehled o událostech a úkolech. Je ve zkušebním provozu a zatím je zdarma. Funkce se můžou měnit a provoz může být i ukončen. O podstatných změnách dáme vědět v aplikaci předem."],
      ["Tvůj účet", "Účet je určený dospělým. Odpovídáš za to, co do Aloizu nahraješ a komu pošleš pozvánku do rodiny. Nahrávej jen to, k čemu máš právo, a údaje o jiných lidech jen v rozsahu, který pro přehled potřebuješ."],
      ["Čtení pomocí AI", "Fotky, dokumenty, e-maily a zprávy čte umělá inteligence. Ta se může splést, třeba v datu nebo čase. Proto si důležité termíny vždy zkontroluj. Aloiz je pomocník, za zmeškanou akci nebo úkol neručí."],
      ["Co nedělat", "Nepoužívej Aloiz k ničemu nezákonnému, nenahrávej obsah, který porušuje práva jiných, a nesnaž se narušit provoz nebo se dostat k cizím datům."],
      ["Zrušení", "Účet můžeš kdykoli zrušit v Nastavení > Účet, data se smažou hned. Při vážném porušení těchto podmínek může provozovatel účet zrušit."],
      ["Odpovědnost", "Aloiz poskytujeme tak, jak je, bez záruky nepřetržitého provozu. V rozsahu, který zákon dovoluje, provozovatel neodpovídá za škody vzniklé jeho používáním. Tvoje práva spotřebitele tím nejsou dotčena."],
      ["Změny podmínek", "Podmínky můžeme upravit. O podstatných změnách dáme vědět v aplikaci. Když s nimi nebudeš souhlasit, můžeš účet zrušit."],
    ],
    privacy: "Jak chráníme tvoje údaje, najdeš v Ochraně soukromí.",
  },
  en: {
    title: "Terms of use", back: "← Back to Aloiz", valid: "Effective from 29 November 2026.",
    intro: "Thank you for using Aloiz. Here are a few simple rules we agree on together.",
    parts: [
      ["What Aloiz is", "Aloiz helps families keep track of events and tasks. It is in a trial phase and free for now. Features may change and the service may also be discontinued. We will announce significant changes in the app in advance."],
      ["Your account", "Accounts are meant for adults. You are responsible for what you upload to Aloiz and whom you invite to your family. Only upload what you have the right to, and data about other people only to the extent you need for your overview."],
      ["Reading with AI", "Photos, documents, emails and messages are read by artificial intelligence. It can make mistakes, for example in a date or time, so always check important dates. Aloiz is a helper and is not liable for a missed event or task."],
      ["What not to do", "Don’t use Aloiz for anything illegal, don’t upload content that infringes other people’s rights, and don’t try to disrupt the service or access other people’s data."],
      ["Deleting your account", "You can delete your account at any time in Settings > Account; your data is deleted immediately. In case of a serious breach of these terms, the operator may delete the account."],
      ["Liability", "We provide Aloiz as is, without a guarantee of uninterrupted operation. To the extent permitted by law, the operator is not liable for damages arising from its use. This does not affect your rights as a consumer."],
      ["Changes to the terms", "We may update these terms. We will announce significant changes in the app. If you don’t agree with them, you can delete your account."],
    ],
    privacy: "How we protect your data is described in Privacy.",
  },
  sk: {
    title: "Podmienky používania", back: "← Späť do Aloizu", valid: "Platí od 29. novembra 2026.",
    intro: "Vďaka, že používaš Aloiz. Tu je pár jednoduchých pravidiel, na ktorých sa spolu dohadujeme.",
    parts: [
      ["Čo je Aloiz", "Aloiz pomáha rodinám mať prehľad o udalostiach a úlohách. Je v skúšobnej prevádzke a zatiaľ je zadarmo. Funkcie sa môžu meniť a prevádzka môže byť aj ukončená. O podstatných zmenách dáme vedieť v aplikácii vopred."],
      ["Tvoj účet", "Účet je určený dospelým. Zodpovedáš za to, čo do Aloizu nahráš a komu pošleš pozvánku do rodiny. Nahrávaj len to, na čo máš právo, a údaje o iných ľuďoch len v rozsahu, ktorý na prehľad potrebuješ."],
      ["Čítanie pomocou AI", "Fotky, dokumenty, e-maily a správy číta umelá inteligencia. Tá sa môže pomýliť, napríklad v dátume alebo čase. Preto si dôležité termíny vždy skontroluj. Aloiz je pomocník, za zmeškanú akciu alebo úlohu neručí."],
      ["Čo nerobiť", "Nepoužívaj Aloiz na nič nezákonné, nenahrávaj obsah, ktorý porušuje práva iných, a nesnaž sa narušiť prevádzku alebo sa dostať k cudzím dátam."],
      ["Zrušenie", "Účet môžeš kedykoľvek zrušiť v Nastaveniach > Účet, dáta sa zmažú hneď. Pri vážnom porušení týchto podmienok môže prevádzkovateľ účet zrušiť."],
      ["Zodpovednosť", "Aloiz poskytujeme tak, ako je, bez záruky nepretržitej prevádzky. V rozsahu, ktorý zákon dovoľuje, prevádzkovateľ nezodpovedá za škody vzniknuté jeho používaním. Tvoje práva spotrebiteľa tým nie sú dotknuté."],
      ["Zmeny podmienok", "Podmienky môžeme upraviť. O podstatných zmenách dáme vedieť v aplikácii. Ak s nimi nebudeš súhlasiť, môžeš účet zrušiť."],
    ],
    privacy: "Ako chránime tvoje údaje, nájdeš v Ochrane súkromia.",
  },
  pl: {
    title: "Warunki korzystania", back: "← Wróć do Aloiza", valid: "Obowiązują od 29 listopada 2026 r.",
    intro: "Dziękujemy, że korzystasz z Aloiza. Oto kilka prostych zasad, na które się razem umawiamy.",
    parts: [
      ["Czym jest Aloiz", "Aloiz pomaga rodzinom mieć przegląd wydarzeń i zadań. Jest w fazie testów i na razie jest bezpłatny. Funkcje mogą się zmieniać, a usługa może też zostać zakończona. O istotnych zmianach poinformujemy w aplikacji z wyprzedzeniem."],
      ["Twoje konto", "Konto jest przeznaczone dla dorosłych. Odpowiadasz za to, co przesyłasz do Aloiza i kogo zapraszasz do rodziny. Przesyłaj tylko to, do czego masz prawo, a dane innych osób tylko w zakresie potrzebnym do przeglądu."],
      ["Odczyt przez AI", "Zdjęcia, dokumenty, e-maile i wiadomości odczytuje sztuczna inteligencja. Może się pomylić, na przykład w dacie lub godzinie, więc zawsze sprawdzaj ważne terminy. Aloiz jest pomocnikiem i nie odpowiada za przegapione wydarzenie ani zadanie."],
      ["Czego nie robić", "Nie używaj Aloiza do niczego niezgodnego z prawem, nie przesyłaj treści naruszających prawa innych i nie próbuj zakłócać działania usługi ani uzyskać dostępu do cudzych danych."],
      ["Usunięcie konta", "Konto możesz w każdej chwili usunąć w Ustawieniach > Konto, dane zostaną usunięte od razu. W razie poważnego naruszenia tych warunków operator może usunąć konto."],
      ["Odpowiedzialność", "Udostępniamy Aloiza w obecnym stanie, bez gwarancji nieprzerwanego działania. W zakresie dozwolonym przez prawo operator nie odpowiada za szkody wynikające z korzystania z niego. Nie narusza to twoich praw jako konsumenta."],
      ["Zmiany warunków", "Możemy zmieniać te warunki. O istotnych zmianach poinformujemy w aplikacji. Jeśli się z nimi nie zgadzasz, możesz usunąć konto."],
    ],
    privacy: "Jak chronimy twoje dane, opisujemy w zakładce Prywatność.",
  },
  de: {
    title: "Nutzungsbedingungen", back: "← Zurück zu Aloiz", valid: "Gültig ab 29. November 2026.",
    intro: "Danke, dass du Aloiz nutzt. Hier sind ein paar einfache Regeln, auf die wir uns gemeinsam einigen.",
    parts: [
      ["Was Aloiz ist", "Aloiz hilft Familien, den Überblick über Termine und Aufgaben zu behalten. Es ist in der Testphase und vorerst kostenlos. Funktionen können sich ändern, und der Dienst kann auch eingestellt werden. Wesentliche Änderungen kündigen wir vorher in der App an."],
      ["Dein Konto", "Konten sind für Erwachsene gedacht. Du bist verantwortlich für das, was du in Aloiz hochlädst, und dafür, wen du in deine Familie einlädst. Lade nur hoch, wozu du berechtigt bist, und Daten anderer Personen nur, soweit du sie für den Überblick brauchst."],
      ["Lesen mit KI", "Fotos, Dokumente, E-Mails und Nachrichten werden von künstlicher Intelligenz gelesen. Sie kann sich irren, zum Beispiel bei Datum oder Uhrzeit. Prüfe wichtige Termine deshalb immer selbst. Aloiz ist ein Helfer und haftet nicht für verpasste Termine oder Aufgaben."],
      ["Was du nicht tun solltest", "Nutze Aloiz für nichts Rechtswidriges, lade keine Inhalte hoch, die Rechte anderer verletzen, und versuche nicht, den Dienst zu stören oder auf fremde Daten zuzugreifen."],
      ["Konto löschen", "Du kannst dein Konto jederzeit unter Einstellungen > Konto löschen, deine Daten werden sofort gelöscht. Bei schweren Verstößen gegen diese Bedingungen kann der Betreiber das Konto löschen."],
      ["Haftung", "Wir stellen Aloiz so bereit, wie es ist, ohne Garantie für einen unterbrechungsfreien Betrieb. Soweit gesetzlich zulässig, haftet der Betreiber nicht für Schäden aus der Nutzung. Deine Rechte als Verbraucher bleiben davon unberührt."],
      ["Änderungen der Bedingungen", "Wir können diese Bedingungen anpassen. Wesentliche Änderungen kündigen wir in der App an. Wenn du nicht einverstanden bist, kannst du dein Konto löschen."],
    ],
    privacy: "Wie wir deine Daten schützen, steht unter Datenschutz.",
  },
  es: {
    title: "Condiciones de uso", back: "← Volver a Aloiz", valid: "Vigentes desde el 29 de noviembre de 2026.",
    intro: "Gracias por usar Aloiz. Aquí tienes unas reglas sencillas que acordamos entre todos.",
    parts: [
      ["Qué es Aloiz", "Aloiz ayuda a las familias a tener controlados los eventos y las tareas. Está en fase de prueba y de momento es gratis. Las funciones pueden cambiar y el servicio también puede terminar. Avisaremos en la app con antelación de los cambios importantes."],
      ["Tu cuenta", "Las cuentas son para adultos. Eres responsable de lo que subes a Aloiz y de a quién invitas a tu familia. Sube solo aquello sobre lo que tienes derecho, y datos de otras personas solo en la medida en que los necesites."],
      ["Lectura con IA", "Las fotos, documentos, correos y mensajes los lee una inteligencia artificial. Puede equivocarse, por ejemplo en una fecha o una hora, así que revisa siempre las fechas importantes. Aloiz es una ayuda y no responde de un evento o una tarea que se te pase."],
      ["Qué no hacer", "No uses Aloiz para nada ilegal, no subas contenido que vulnere los derechos de otros y no intentes alterar el servicio ni acceder a datos ajenos."],
      ["Eliminar la cuenta", "Puedes eliminar tu cuenta cuando quieras en Ajustes > Cuenta; tus datos se borran al momento. Si se incumplen gravemente estas condiciones, el responsable puede eliminar la cuenta."],
      ["Responsabilidad", "Ofrecemos Aloiz tal cual, sin garantía de funcionamiento ininterrumpido. En la medida en que lo permita la ley, el responsable no responde de los daños derivados de su uso. Esto no afecta a tus derechos como consumidor."],
      ["Cambios en las condiciones", "Podemos modificar estas condiciones. Avisaremos en la app de los cambios importantes. Si no estás de acuerdo, puedes eliminar tu cuenta."],
    ],
    privacy: "Cómo protegemos tus datos lo encontrarás en Privacidad.",
  },
  fr: {
    title: "Conditions d’utilisation", back: "← Retour à Aloiz", valid: "En vigueur depuis le 29 novembre 2026.",
    intro: "Merci d’utiliser Aloiz. Voici quelques règles simples sur lesquelles nous nous mettons d’accord.",
    parts: [
      ["Ce qu’est Aloiz", "Aloiz aide les familles à garder une vue d’ensemble des événements et des tâches. Il est en phase de test et gratuit pour l’instant. Les fonctions peuvent changer et le service peut aussi s’arrêter. Nous annoncerons à l’avance les changements importants dans l’app."],
      ["Ton compte", "Les comptes sont destinés aux adultes. Tu es responsable de ce que tu envoies dans Aloiz et des personnes que tu invites dans ta famille. N’envoie que ce que tu as le droit d’envoyer, et des données sur d’autres personnes seulement dans la mesure nécessaire."],
      ["Lecture par l’IA", "Les photos, documents, e-mails et messages sont lus par une intelligence artificielle. Elle peut se tromper, par exemple sur une date ou une heure : vérifie donc toujours les dates importantes. Aloiz est une aide et n’est pas responsable d’un événement ou d’une tâche manqués."],
      ["Ce qu’il ne faut pas faire", "N’utilise pas Aloiz pour quoi que ce soit d’illégal, n’envoie pas de contenu qui porte atteinte aux droits d’autrui et n’essaie pas de perturber le service ni d’accéder aux données des autres."],
      ["Supprimer le compte", "Tu peux supprimer ton compte à tout moment dans Réglages > Compte ; tes données sont supprimées immédiatement. En cas de manquement grave à ces conditions, l’exploitant peut supprimer le compte."],
      ["Responsabilité", "Nous fournissons Aloiz en l’état, sans garantie de fonctionnement ininterrompu. Dans la mesure permise par la loi, l’exploitant n’est pas responsable des dommages liés à son utilisation. Cela n’affecte pas tes droits de consommateur."],
      ["Modification des conditions", "Nous pouvons modifier ces conditions. Nous annoncerons les changements importants dans l’app. Si tu n’es pas d’accord, tu peux supprimer ton compte."],
    ],
    privacy: "La façon dont nous protégeons tes données est décrite dans Confidentialité.",
  },
  zh: {
    title: "使用条款", back: "← 返回 Aloiz", valid: "自 2026 年 11 月 29 日起生效。",
    intro: "感谢你使用 Aloiz。以下是我们共同约定的几条简单规则。",
    parts: [
      ["Aloiz 是什么", "Aloiz 帮助家庭掌握活动和任务。它目前处于试运行阶段，暂时免费。功能可能会变化，服务也可能终止。重大变更我们会提前在应用中通知。"],
      ["你的账户", "账户面向成年人。你需要对上传到 Aloiz 的内容以及邀请谁加入家庭负责。只上传你有权上传的内容；涉及他人的信息，只在掌握日程所需的范围内上传。"],
      ["AI 读取", "照片、文档、邮件和消息由人工智能读取，它可能出错，例如日期或时间。因此请务必自己核对重要日期。Aloiz 只是助手，不对错过的活动或任务负责。"],
      ["禁止行为", "不得将 Aloiz 用于任何违法用途，不得上传侵犯他人权利的内容，不得试图干扰服务或获取他人的数据。"],
      ["注销账户", "你可以随时在“设置 > 账户”中注销账户，数据会立即删除。如严重违反本条款，运营者可以注销该账户。"],
      ["责任", "Aloiz 按现状提供，不保证不间断运行。在法律允许的范围内，运营者不对因使用 Aloiz 造成的损失负责。这不影响你作为消费者的权利。"],
      ["条款变更", "我们可能会修改本条款。重大变更会在应用中通知。如果你不同意，可以注销账户。"],
    ],
    privacy: "我们如何保护你的数据，请参阅“隐私”。",
  },
  hi: {
    title: "उपयोग की शर्तें", back: "← Aloiz पर वापस", valid: "29 नवंबर 2026 से लागू।",
    intro: "Aloiz इस्तेमाल करने के लिए धन्यवाद। यहाँ कुछ आसान नियम हैं जिन पर हम मिलकर सहमत होते हैं।",
    parts: [
      ["Aloiz क्या है", "Aloiz परिवारों को कार्यक्रमों और कामों का हिसाब रखने में मदद करता है। यह परीक्षण चरण में है और अभी मुफ़्त है। सुविधाएँ बदल सकती हैं और सेवा बंद भी हो सकती है। बड़े बदलावों की सूचना हम ऐप में पहले से देंगे।"],
      ["आपका खाता", "खाता वयस्कों के लिए है। आप Aloiz में जो अपलोड करते हैं और जिसे परिवार में आमंत्रित करते हैं, उसकी ज़िम्मेदारी आपकी है। केवल वही अपलोड करें जिसका आपको अधिकार है, और दूसरों की जानकारी केवल उतनी जितनी ज़रूरी हो।"],
      ["AI से पढ़ना", "फ़ोटो, दस्तावेज़, ईमेल और संदेश आर्टिफ़िशियल इंटेलिजेंस पढ़ता है। उससे गलती हो सकती है, जैसे तारीख या समय में। इसलिए ज़रूरी तारीखें हमेशा खुद जाँचें। Aloiz एक सहायक है और छूटे हुए कार्यक्रम या काम के लिए ज़िम्मेदार नहीं है।"],
      ["क्या न करें", "Aloiz का इस्तेमाल किसी गैरकानूनी काम के लिए न करें, दूसरों के अधिकारों का उल्लंघन करने वाली सामग्री अपलोड न करें, और सेवा में बाधा डालने या दूसरों के डेटा तक पहुँचने की कोशिश न करें।"],
      ["खाता हटाना", "आप कभी भी सेटिंग्स > खाता में अपना खाता हटा सकते हैं, डेटा तुरंत मिट जाता है। इन शर्तों के गंभीर उल्लंघन पर संचालक खाता हटा सकता है।"],
      ["ज़िम्मेदारी", "हम Aloiz जैसा है वैसा देते हैं, बिना लगातार चलने की गारंटी के। कानून जितनी अनुमति देता है, उस हद तक संचालक इसके इस्तेमाल से हुए नुकसान के लिए ज़िम्मेदार नहीं है। इससे उपभोक्ता के रूप में आपके अधिकार प्रभावित नहीं होते।"],
      ["शर्तों में बदलाव", "हम इन शर्तों को बदल सकते हैं। बड़े बदलावों की सूचना ऐप में देंगे। अगर आप सहमत नहीं हैं, तो अपना खाता हटा सकते हैं।"],
    ],
    privacy: "हम आपका डेटा कैसे सुरक्षित रखते हैं, यह गोपनीयता पेज पर है।",
  },
};
