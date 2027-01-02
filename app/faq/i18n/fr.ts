// Časté otázky – fr (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Ce qu’est Aloiz et ce qu’il sait faire",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Qu’est-ce qu’Aloiz ?",
    "a": [
     "Aloiz est un assistant pour la vie scolaire et familiale. Tu lui envoies la photo d’un mot, une capture d’écran, un e-mail de l’école, un message ou un message vocal, et il en extrait ce qui a lieu et quand, qui doit aller où et ce qu’il faut faire. Il note tout dans un calendrier et une liste de tâches pour toute la famille."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Pour qui est-ce ?",
    "a": [
     "Pour les parents d’enfants à la crèche et à l’école, et pour tous ceux qui aident : partenaire, grand-mère, grand-père ou nounou. Il gère aussi la garde alternée."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Quels éléments Aloiz crée-t-il ?",
    "a": [
     "Seulement deux sortes, pour rester simple :",
     "- **Événement** = ce qui a lieu, qui doit être où et quand (piscine, spectacle, réunion). Sans heure, il dure toute la journée, et il peut s’étendre sur plusieurs jours.",
     "- **Tâche** = ce qu’il faut faire (signer, payer, apporter, acheter, emmener). Elle a soit un jour précis (« Le jour »), soit une échéance (« Au plus tard le »), soit aucune date.",
     "Exemple : « lundi à 17 h emmener Kuba à la piscine » = l’événement Piscine pour Kuba + la tâche Emmener pour toi."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Que sait-il faire d’autre ?",
    "a": [
     "- Trouve un paiement dans une invitation et prépare un **code QR** pour l’appli bancaire (Tchéquie et Slovaquie).",
     "- Reconnaît un **retrait de colis** et enregistre le transporteur, le numéro de colis et le code.",
     "- Surveille les **doublons, changements, annulations et chevauchements** (deux choses en même temps).",
     "- **Enfant malade** : en une touche il note la maladie, prépare un mot d’absence à copier et annule les repas dans la cantine connectée.",
     "- **Vacances scolaires et jours fériés** selon le district de ton enfant (Tchéquie et Slovaquie).",
     "- **Demande à Aloiz** : « Quand Ema a-t-elle à nouveau piscine ? », « Qu’est-ce que je dois payer cette semaine ? » (aussi à la voix ou via WhatsApp).",
     "- Fonctionne **même sans réseau** (affiche le dernier état, envoie les changements plus tard).",
     "- Parle 15 langues."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Dois-je installer quelque chose ?",
    "a": [
     "Non. Aloiz fonctionne dans le navigateur sur aloiz.vercel.app. Sur ton téléphone, ajoute-le à l’écran d’accueil (dans Safari Partager > Sur l’écran d’accueil, dans Chrome menu > Ajouter à l’écran d’accueil) et il se comporte alors comme une application. Pour Android, il sera bientôt aussi sur Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Est-ce que ça marche sur iPhone et Android ? Et sur ordinateur ?",
    "a": [
     "Oui, sur tout appareil avec un navigateur récent. Sur iPhone, les notifications ne fonctionnent que si tu ouvres Aloiz depuis l’icône sur l’écran d’accueil."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Ajouter des éléments",
  "items": [
   {
    "id": "pridani",
    "q": "Comment ajouter un élément ?",
    "a": [
     "Touche **Ajouter** et choisis :",
     "- **Prendre une photo** – un mot, un tableau d’affichage, un cahier (jusqu’à 3 photos à la fois),",
     "- **Importer** – une image, une capture d’écran, un PDF ou un Word (.docx),",
     "- **Texte libre** – tu colles un message copié,",
     "- **Vocal** – tu touches le micro et tu le dis (« Kuba a le dentiste mercredi à dix heures »),",
     "- **Saisir à la main** – tu remplis toi-même le formulaire, sans IA.",
     "Une phrase suffit : « l’anniversaire de mamie est le 14 mars », « Ema a de la fièvre, elle reste à la maison jusqu’à vendredi », « ma carte d’identité est valable jusqu’en mai », « Kuba aimerait un Lego », « Ema a reçu 5 euros » ou « j’ai rendu l’inscription ». Ensuite, je te montre en haut **dans quel module** je l’ai noté, et tu l’ouvres d’un geste."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Qu’est-ce que le champ « Contexte supplémentaire » ?",
    "a": [
     "Une note facultative pour Aloiz, p. ex. « Ça concerne seulement Ema » ou « On a déjà payé ». Elle est prioritaire sur ce que dit le message."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Dois-je valider chaque élément ?",
    "a": [
     "Non. Ce qu’Aloiz lit, il l’enregistre tout de suite et le marque d’un **point « non vérifié »**. Tu jettes un œil pour voir si c’est juste, et le point disparaît quand tu confirmes ou modifies l’élément. Tout ce qui n’est pas vérifié se trouve sur l’écran **À vérifier**. L’exception, ce sont les messages des systèmes scolaires : ceux-là, Aloiz te les montre d’abord pour validation."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Comment Aloiz sait-il pour qui c’est ?",
    "a": [
     "Grâce aux prénoms, surnoms, classe et école que tu indiques pour les membres de la famille. S’il ne trouve pas, il t’attribue l’élément (« Moi ») et tu peux le déplacer."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Puis-je partager une photo directement depuis la galerie ou Messenger ?",
    "a": [
     "Oui. Dans la galerie ou une autre appli, touche **Partager > Aloiz**, ajoute un contexte si tu veux, et envoie. Aloiz le lit en arrière-plan et te dit combien d’éléments il a ajoutés. (Sur Android, quand Aloiz est sur l’écran d’accueil ou installé depuis Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Puis-je envoyer un message par e-mail ou via WhatsApp ?",
    "a": [
     "Oui, voir la partie sur la connexion de la cantine, de l’e-mail, de WhatsApp et du calendrier."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Quelle longueur de message Aloiz peut-il lire ?",
    "a": [
     "Au maximum 3 photos à la fois, un PDF de 5 pages et 3 Mo au plus, ou un texte jusqu’à 8 000 caractères. Pour les choses plus longues, envoie seulement la partie avec les dates."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Que signifie « X jours à l’avance » dans un message ?",
    "a": [
     "Si l’école écrit par exemple « rendez les inscriptions 3 jours à l’avance », Aloiz donne à la tâche une date 3 jours avant l’événement."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Aloiz reconnaît-il les événements récurrents ?",
    "a": [
     "Oui : chaque jour, semaine, 2 semaines, mois (par exemple chaque premier mardi ou dernier vendredi) et année. La répétition peut aussi se régler à la main, y compris « Répéter jusqu’au »."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Modifier, supprimer, marquer comme fait",
  "items": [
   {
    "id": "uprava",
    "q": "Comment modifier un élément ?",
    "a": [
     "Touche n’importe où sur la ligne de l’élément. La modification s’ouvre, où tu changes le titre, le type, pour qui, la date, l’heure, le lieu, la répétition, le rappel et la note. Puis **Enregistrer**."
    ]
   },
   {
    "id": "mazani",
    "q": "Comment supprimer un élément ?",
    "a": [
     "Deux façons :",
     "- **Fais glisser la ligne sur le côté** (à gauche ou à droite) et confirme la suppression.",
     "- Ou ouvre l’élément et touche **Supprimer l’élément** en bas.",
     "Juste après la suppression, tu peux toucher **Annuler**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "J’ai supprimé quelque chose par erreur. Peut-on le récupérer ?",
    "a": [
     "Oui. Les éléments supprimés restent 30 jours dans la **Corbeille** (menu ≡ > Corbeille). Touche **Restaurer**. Après 30 jours, ils disparaissent d’eux-mêmes."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Comment supprimer une seule date d’un événement récurrent ?",
    "a": [
     "Quand tu supprimes un événement récurrent, Aloiz demande s’il faut supprimer seulement ce jour ou tout l’événement récurrent."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Comment marquer une tâche comme faite ?",
    "a": [
     "Touche le cercle à côté de la tâche. La tâche passe dans **Fait** (avec la possibilité d’Annuler). Dans la modification de la tâche, il y a aussi l’interrupteur **Fait**. Pour une tâche récurrente, seule la date concernée est marquée."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Où trouver les tâches faites et comment les rétablir ?",
    "a": [
     "Sur l’écran **Tâches**, touche **Fait** en bas (ou sur la fiche du membre de la famille). Touche le cercle pour rétablir une tâche. Le bouton **Effacer les éléments faits** les supprime."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Où voir de quoi est issu un élément ?",
    "a": [
     "Dans la modification de l’élément, touche **Source** en haut à droite. Tu verras la photo, l’e-mail ou le texte d’origine et tout ce qui en est issu. Si Aloiz a mal lu quelque chose, touche **Relire**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Pourquoi la source affiche-t-elle « La source est chiffrée » ?",
    "a": [
     "Les messages et photos d’origine sont chiffrés avec une clé qui se trouve uniquement sur l’appareil où tu les as importés (voir la partie Données et vie privée). Tu ne peux donc pas les ouvrir sur un autre téléphone ou navigateur. Les éléments eux-mêmes (événements et tâches) sont visibles partout."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Comment supprimer un membre de la famille ?",
    "a": [
     "Réglages > Famille > touche le membre > supprimer. Ses éléments sont aussi supprimés. Si quelqu’un figure deux fois dans la famille, utilise **Fusionner avec…** et les éléments passent sur une seule personne."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Listes et écrans",
  "items": [
   {
    "id": "seznamy",
    "q": "Quelles listes et vues Aloiz propose-t-il ?",
    "a": [
     "- **Aujourd’hui** – ce qui a lieu aujourd’hui, la carte **Pour demain**, les tâches dont l’échéance approche (3 jours ou moins) et en dessous, jour après jour, **Prochains jours**. En faisant défiler vers le bas, les semaines suivantes se chargent.",
     "- **Calendrier** – vue du mois. Touche un jour pour voir ce qu’il contient et y ajouter un élément.",
     "- **Tâches** – toutes les tâches en cours : à un jour précis, avec échéance (« À échéance ») et **Sans date**. En haut, tu choisis le membre de la famille.",
     "- **Courses** – liste de courses, tu la trouves dans la barre du bas, ou en tirant la barre vers le haut. Les tâches comme « Acheter un maillot » s’y rassemblent toutes seules, le reste s’ajoute à la main.",
     "- **Pour demain / À compléter** – ce qu’il faut emballer ou préparer pour demain. Tu coches ce qui est réglé.",
     "- **Fait** – tâches terminées.",
     "- **À vérifier** – éléments avec un point que tu n’as pas encore vérifiés.",
     "- **Fiche du membre de la famille** – ce qui l’attend cette semaine et les 3 suivantes, et ses tâches. Le résumé peut être copié et envoyé à l’autre parent.",
     "- **Repas** – qui a un repas commandé quel jour (si tu connectes une cantine).",
     "- **Archives** – toutes les photos, fichiers et e-mails lus par Aloiz, par mois.",
     "- **Corbeille** – éléments supprimés ces 30 derniers jours.",
     "- **Rechercher** – la loupe en bas : cherche dans les éléments et dans les messages importés."
    ]
   },
   {
    "id": "kronika",
    "q": "Qu’est-ce que le Journal ?",
    "a": [
     "Un journal familial ou personnel, jour par jour. Pour chaque jour, tu gardes une photo et quelques mots, pour y revenir plus tard. Tu le trouves dans la barre du bas, ou en tirant la barre vers le haut.",
     "Ton journal personnel n’est visible que par toi ; le journal familial est visible par les personnes que tu choisis. Tu peux importer des notes de l’application Day One et télécharger tout le Journal.",
     "À partir de la formule Famille, tu as un journal personnel et un journal familial, avec une photo par note. Avec la formule Famille+, tu as autant de journaux que tu veux et jusqu’à 5 photos par note."
    ]
   },
   {
    "id": "vydaje",
    "q": "Que font Dépenses, Tickets de caisse et Abonnements ?",
    "a": [
     "Sur l’écran Aujourd’hui, touche encore une fois **Aujourd’hui** en bas et, dans le tiroir, ouvre **Dépenses**. Au même endroit, tu vois ce qui est entré dans la famille, ce qui est sorti et pour quoi. Tu importes le relevé bancaire en CSV ou PDF ; rien n’est connecté à ta banque.",
     "- **Tickets de caisse** : photographie ou transfère un ticket, Aloiz le lit (1 Lojzík), l’enregistre et te prévient avant la fin de la garantie.",
     "- **Abonnements** : combien tu paies, quand tombe le prochain paiement et quand résilier. Les factures d’énergie y ont aussi leur place.",
     "**Tickets de caisse** est dans toutes les formules payantes ; **Dépenses** et **Abonnements** à partir de la formule Famille."
    ]
   },
   {
    "id": "auto",
    "q": "Que fait le module Voiture ?",
    "a": [
     "Il retient l’entretien, le contrôle technique, l’huile et les pneus, surveille les échéances et calcule ce que te coûte ta voiture. Il suffit de photographier la facture du garage ou le procès-verbal du contrôle technique, ou de tout saisir à la main. Tu le trouves dans la barre du bas, ou en tirant la barre vers le haut. Il est inclus à partir de la formule Famille.",
     "Dans **Consommation**, tu notes un plein ou une recharge, ou tu envoies le ticket de la station. Avec deux pleins complets et le kilométrage, je calcule la consommation et le coût du carburant par km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Comment ajouter l’emploi du temps des enfants à Aloiz ?",
    "a": [
     "Sur l’écran Aujourd’hui, touche encore une fois **Aujourd’hui** en bas et, dans le tiroir, ouvre **Emploi du temps** et choisis un enfant. Je le télécharge depuis Bakaláři, EduPage ou Škola OnLine connecté (sans Lojzík, avec remplacements et cours annulés), je le lis sur une photo ou un PDF (1 Lojzík), ou tu le saisis à la main.",
     "Tu vois quand chacun commence et finit et ce qu’il a maintenant. Note ce qu’il faut emporter pour une matière et je te le rappelle la veille au soir. Si le début ou la fin change pour aujourd’hui ou demain, je te préviens (seulement pour un emploi du temps téléchargé de l’école). Tu l’envoies à ton enfant en image.",
     "Tu peux aussi ajouter un contrôle ou un devoir avec **+** : mets une capture, une photo ou un message et je le note dans l’Emploi du temps, à la bonne matière (1 Lojzík).",
     "L’**Emploi du temps** est inclus à partir de la formule Famille."
    ]
   },
   {
    "id": "navyky",
    "q": "Comment fonctionnent les Habitudes ?",
    "a": [
     "Sur l’écran Aujourd’hui, touche encore une fois **Aujourd’hui** en bas et, dans le tiroir, ouvre **Habitudes**. Avec **+**, tu en ajoutes une : **Faire** (sport, lecture), **Quantité** (8 verres d’eau) ou **Limiter** (sucreries deux fois par semaine au maximum). Tu choisis les jours ou combien de fois par semaine et, si tu veux, l’heure du rappel. Dans la notification, il suffit de toucher Fait. Avec **Éviter**, tu surveilles ce que tu ne veux pas faire pendant un moment, par exemple un mois sans acheter de sucreries, et tu notes seulement le jour où tu craques.",
     "Chaque jour, tu coches. Dans l’habitude, tu vois le taux de réussite, la plus longue série et le mois jour par jour, et dans le menu **≡** le bilan de l’année. Les jours de maladie ne comptent pas et tu sautes les vacances avec **Ne pas compter des jours**. Tu peux aussi écrire « sport fait aujourd’hui » dans **+** ou sur WhatsApp et je le note (1 Lojzík). Tu peux en créer une nouvelle de la même façon, par exemple « habitude : faire du sport trois fois par semaine ».",
     "Tu peux aussi suivre les habitudes des enfants et leur ajouter dans Argent de poche une récompense pour une semaine réussie (Argent de poche à partir de la formule Famille). Aujourd’hui n’affiche qu’une courte mention qu’il y a des habitudes ce jour-là. Les **Habitudes** sont dans chaque formule payante, dès Standard."
    ]
   },
   {
    "id": "kapesne",
    "q": "Comment fonctionnent l’Argent de poche et la Banque de Papa ?",
    "a": [
     "Sur l’écran Aujourd’hui, touche encore une fois **Aujourd’hui** en bas et, dans le tiroir, ouvre **Argent de poche** et indique combien chaque enfant reçoit et quand. Le jour venu, je te le rappelle le matin et tu touches simplement Verser. Tu choisis où sera l’argent. **En main** : l’enfant le prend. **Vers le coffre** : tu le gardes et tu notes à quoi il sert. **À la banque** (Banque de Papa) : tu le gardes et tu verses en plus des intérêts. C’est toi qui fixes les intérêts : ils sont calculés chaque jour sur le solde, versés chaque semaine ou chaque mois, puis rapportent à leur tour. Pour chaque objectif, je montre combien de temps il faudra.",
     "À la banque, on peut bloquer de l’argent un certain temps avec plus d’intérêts (Dépôt à terme). **Montrer à l’enfant** masque les boutons des parents pour que tu puisses lui passer le téléphone. L’argent est seulement noté, le vrai reste chez toi. L’**Argent de poche** est inclus à partir de la formule Famille.",
     "Tu peux aussi ajouter des **Récompense pour les tâches**. Ton enfant fait la tâche, tu touches Fait et la récompense s’ajoute au prochain argent de poche, ou tu la paies tout de suite. Avec le **Lien pour ton enfant**, il voit ses économies, ses objectifs et ses tâches sur son téléphone, sans compte. Tu peux annuler le lien à tout moment."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Puis-je garder mes cartes de fidélité dans Aloiz ?",
    "a": [
     "Oui. Ouvre **Courses** et passe en haut à **Cartes de fidélité**, prends la carte en photo ou ajoute une capture d’écran de l’appli du magasin, et j’en récupère le code-barres ou le QR code. Tu peux aussi recopier le numéro. À la caisse, tu ouvres la carte et tu fais scanner le code, même sans réseau.",
     "Tu peux avoir autant de cartes que tu veux, gratuitement. Toi seul(e) les vois, pas ta famille. Si un magasin change régulièrement le code dans son appli, la carte enregistrée n’y fonctionnera pas."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Que fait le Suivi des échéances ?",
    "a": [
     "Sur l’écran Aujourd’hui, touche encore une fois **Aujourd’hui** en bas et, dans le tiroir, ouvre **Suivi des échéances** et note jusqu’à quand sont valables la carte d’identité, le passeport ou le permis, ou quand penser à un bilan, au dentiste ou à un vaccin. Ça marche pour les enfants et les adultes. Je te prépare une tâche à temps. Je peux aussi lire la date sur une photo du document (1 Lojzík) ; je n’enregistre ni la photo ni le numéro du document.",
     "Je n’enregistre les échéances de santé qu’avec ton accord, que tu peux retirer à tout moment. Une nounou ou une grand-mère en lecture seule ne voit pas ce module. **Suivi des échéances** est inclus à partir de la formule Famille.",
     "Je suis aussi les échéances de la maison : assurance, entretien de la chaudière, ramonage et contrôles. Quand tu coches la tâche, je te demande la prochaine date."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Comment ajouter des anniversaires et des dates à fêter ?",
    "a": [
     "Ouvre **Calendrier**, touche le menu ≡ et choisis **Anniversaires**. Touche un nom pour le modifier, ou touche le menu ≡ dans Anniversaires et dates à fêter et choisis **Anniversaires des contacts** pour les charger depuis un fichier de contacts. Je te les rappelle chaque année et, si tu indiques l’année, j’affiche aussi le nombre d’années. Tu peux ranger les dates en groupes et choisir si un groupe est visible par la famille ou par toi seul. C’est gratuit. Pour chaque personne, tu peux activer **Rappeler le cadeau** : je crée une tâche quelques jours avant, et tu peux noter tes idées de cadeau toute l’année. Ajoute la date de naissance des enfants dans les réglages de la famille. Le plus rapide pour noter une idée : l’icône **Cadeau** sur l’écran d’ajout, même si tu ne connais pas l’anniversaire."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Comment voir seulement les affaires d’un enfant ?",
    "a": [
     "Sur Aujourd’hui, dans le Calendrier et dans les Tâches, choisis le membre de la famille dans le menu en haut."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Pour qui une tâche peut-elle être ?",
    "a": [
     "Pour un membre précis, pour les **Parents** (tous les adultes la voient), pour les **Enfants** ou pour **Toute la famille**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Comment masquer ce que je ne veux pas voir ?",
    "a": [
     "« Sans date », « À échéance », la carte « Pour demain » et chaque mois ont une icône d’œil qui masque cette partie."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Peut-on rendre l’affichage plus compact ou passer en mode sombre ?",
    "a": [
     "Oui. Réglages > Affichage : **Aéré / Compact** et **Jour / Nuit**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Connecter les systèmes scolaires",
  "items": [
   {
    "id": "skoly",
    "q": "Quels systèmes scolaires peux-tu connecter ?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** et, pour les crèches, **Twigsee**. D’autres sont en préparation (p. ex. Edookit). Pour l’instant, ce sont des systèmes utilisés en Tchéquie et en Slovaquie."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Comment connecter un système scolaire ?",
    "a": [
     "Menu ≡ > Réglages > **Systèmes scolaires** > Connecter. Choisis le système, trouve l’école (pour Bakaláři par ville) et saisis le même identifiant et le même mot de passe que dans l’appli de l’école. Pour Twigsee, ce sont l’e-mail et le mot de passe."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Que télécharge Aloiz depuis l’école ?",
    "a": [
     "Les messages de l’école et les événements du calendrier scolaire (pour Twigsee, les publications du tableau d’affichage et les événements de la crèche). Il ne télécharge pas les notes. Les devoirs de Bakaláři et d’EduPage, et les contrôles d’EduPage, s’affichent à côté des cours dans le module **Emploi du temps**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "À quelle fréquence ?",
    "a": [
     "Tout seul plusieurs fois par jour (environ toutes les 4 heures). Tu peux toucher **Récupérer maintenant** à tout moment."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Est-ce enregistré automatiquement ?",
    "a": [
     "Non. Ce qu’Aloiz trouve à l’école, il te le montre d’abord pour validation. Tu enregistres, modifies ou supprimes chaque élément."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Mon mot de passe de l’école est-il en sécurité ?",
    "a": [
     "Pour Bakaláři, Aloiz n’enregistre pas le mot de passe : il ne l’utilise que pour se connecter et ne garde ensuite qu’une clé d’accès chiffrée. Quand un système ne permet pas de connexion durable, Aloiz enregistre le mot de passe chiffré uniquement sur le serveur. La déconnexion supprime tout. Détails dans la Politique de confidentialité."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Et si je change mon mot de passe de l’école ?",
    "a": [
     "Aloiz te prévient par une notification et dans Réglages > Systèmes scolaires tu verras **Se reconnecter**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Le téléchargement coûte-t-il des Lojzíks ?",
    "a": [
     "Un téléchargement coûte au maximum un Lojzík, et seulement si Aloiz y trouve quelque chose de nouveau."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Comment annuler la connexion ?",
    "a": [
     "Réglages > Systèmes scolaires > **Déconnecter**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Connecter la cantine, l’e-mail, WhatsApp et le calendrier",
  "items": [
   {
    "id": "obedy",
    "q": "Avec quelles cantines fonctionnes-tu ?",
    "a": [
     "**Strava.cz, iCanteen et MobilKredit** (systèmes de cantines scolaires en Tchéquie et en Slovaquie)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Que puis-je faire dans Repas ?",
    "a": [
     "Tu vois qui mange quel jour, le menu et le solde du compte. Tu peux **commander, annuler ou échanger** des repas. Après l’heure limite de la cantine, ce n’est plus possible."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Comment connecter une cantine ?",
    "a": [
     "Sur Aujourd’hui, touche **Repas** > Relier une cantine. Choisis le système, saisis le numéro ou l’adresse de la cantine, l’identifiant et le mot de passe, et choisis à qui appartient le compte. Il peut y avoir plusieurs cantines."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Aloiz annule-t-il les repas quand l’enfant est malade ?",
    "a": [
     "Oui. En notant la maladie, coche **Annuler les repas de ces jours**. Il te prévient si l’heure limite est déjà passée pour un jour ou si un repas ne pourra pas être remboursé."
    ]
   },
   {
    "id": "email",
    "q": "Comment envoyer un e-mail à Aloiz ?",
    "a": [
     "Transfère-le à **aloiz@aloiz.eu** depuis l’adresse que tu utilises dans Aloiz. Tu ajoutes tes autres adresses dans Réglages > Transfert d’e-mails. Tu confirmes chacune avec un lien qu’Aloiz lui envoie. Peu après, les éléments apparaissent dans l’appli. Les affaires personnelles d’un e-mail transféré reviennent à la personne à qui il était destiné à l’origine."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Comment connecter WhatsApp ?",
    "a": [
     "Réglages > **WhatsApp** > Connecter. WhatsApp s’ouvre avec un message prêt contenant un code, il suffit de l’envoyer (le code est valable une heure). Ensuite, tu envoies à Aloiz photos, documents, textes et messages vocaux, ou tu lui poses directement des questions. Un message transféré et le texte que tu y ajoutes sont lus ensemble. La déconnexion se fait dans les Réglages."
    ]
   },
   {
    "id": "telegram",
    "q": "Comment connecter Telegram ?",
    "a": [
     "Réglages > **WhatsApp, Messenger et Telegram** > Connecter Telegram. Telegram s’ouvre avec le bot Aloiz, il suffit de toucher Démarrer (le lien est valable une heure). Ensuite, tu envoies ou transfères à Aloiz des photos, des documents, du texte et des messages vocaux, ou tu lui poses directement des questions. Un message transféré et le texte que tu y ajoutes sont lus ensemble. Tu peux le déconnecter dans les Réglages."
    ]
   },
   {
    "id": "kalendar",
    "q": "Comment avoir les éléments dans mon propre calendrier (Google, iPhone, Outlook) ?",
    "a": [
     "Réglages > **Calendrier sur le téléphone**. Choisis ce que tu veux : **Tout, seulement les Événements ou seulement les Tâches** (les tâches ont ☐ dans leur titre). Puis :",
     "- **iPhone et Mac** : touche iPhone et Mac et confirme S’abonner.",
     "- **Google Agenda** : un abonnement ne peut s’ajouter que dans un navigateur (de préférence sur ordinateur). Aloiz copie l’adresse, tu la colles dans « À partir de l’URL ». Le calendrier apparaît ensuite aussi sur le téléphone.",
     "Astuce : ajoute les Événements et les Tâches séparément et donne à chacun une couleur différente.",
     "En dessous, tu choisis quoi envoyer d’autre : par exemple, désactive les garanties ou les anniversaires, active les habitudes ou la maladie. Cela vaut aussi pour un calendrier auquel tu es déjà abonné."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Pourquoi un changement n’apparaît-il pas tout de suite dans Google Agenda ?",
    "a": [
     "Google n’actualise les calendriers abonnés qu’une fois toutes les quelques heures. Dans Aloiz, le changement est immédiat."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Puis-je modifier les éléments directement dans Google Agenda ?",
    "a": [
     "Pas encore, le calendrier est en lecture seule. Fais les modifications dans Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Puis-je télécharger le calendrier sous forme de fichier ?",
    "a": [
     "Oui : Réglages > Mes données > Télécharger le calendrier (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Famille et partage",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Comment ajouter des membres de la famille ?",
    "a": [
     "Menu ≡ > **Famille** > Ajouter. Choisis une couleur, Adulte ou Enfant, un prénom, des surnoms (comment on appelle l’enfant à l’école) et, pour les enfants, la classe et l’école. Plus tu remplis, plus Aloiz sait précisément ce qui revient à qui."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Comment inviter mon ou ma partenaire ?",
    "a": [
     "Réglages > Partager la famille > **Inviter dans la famille** > Ton ou ta partenaire, ou un autre parent. Envoie le lien ou le code QR. Le lien est valable 7 jours et ne peut servir qu’une fois. Ton ou ta partenaire voit et modifie tout et peut inviter d’autres personnes."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Puis-je inviter une grand-mère ou une nounou juste pour consulter ?",
    "a": [
     "Oui, choisis **Une nounou, une grand-mère ou un grand-père**. Elle a un accès **en lecture seule** et ne voit que les enfants que tu choisis."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Comment fonctionne la garde alternée ?",
    "a": [
     "Invite **l’autre parent d’un autre foyer** et choisis les enfants communs. Vous ne verrez et ne modifierez que les éléments de ces enfants ; le reste, chacun le garde pour soi. Le partage peut être arrêté à tout moment, et chacun garde une copie de ce qui a déjà été noté."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Chaque membre de la famille doit-il avoir un compte ?",
    "a": [
     "Non. Les enfants sont dans Aloiz en tant que membres de la famille sans compte. Seules les personnes que tu invites ont besoin d’un compte."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Comment envoyer un événement à des parents qui n’ont pas Aloiz ?",
    "a": [
     "Ouvre l’événement > **Partager par lien**. Toute personne qui a le lien voit le titre, la date, le lieu, la note et quoi apporter, mais pas les prénoms des enfants. Elle peut ajouter l’événement à son calendrier. Le lien peut être révoqué."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Comment quitter la famille ou retirer quelqu’un ?",
    "a": [
     "Réglages > Partager la famille > Quitter la famille, ou pour un membre **Retirer de la famille**. Ce qu’il a ajouté reste."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Notifications et rappels",
  "items": [
   {
    "id": "upozorneni",
    "q": "Quelles notifications Aloiz m’envoie-t-il ?",
    "a": [
     "- **Le matin** (7 h) : ce qui est prévu aujourd’hui.",
     "- **Le soir** (19 h) : ce qui t’attend demain et quoi emballer.",
     "- **La veille d’un événement** (18 h) : ce qui n’est pas encore réglé.",
     "- **Le dimanche** (18 h) : un aperçu de toute la semaine.",
     "- **Rappels** pour chaque élément. Tu peux les reporter et marquer tout de suite une tâche comme faite.",
     "- **Nouveaux éléments** venant de l’e-mail, de WhatsApp et de l’école.",
     "Chacune s’active ou se désactive dans Réglages > Notifications."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Comment activer les notifications ?",
    "a": [
     "Réglages > Notifications > **Activer les notifications** et autorise-les dans le navigateur. Active-les sur chaque appareil où tu les veux. Le bouton **Envoyer un test** permet de vérifier qu’elles arrivent."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Les notifications n’arrivent pas. Que faire ?",
    "a": [
     "Dans Réglages > Notifications, touche **Rien n’est apparu ?** Aloiz te montre les étapes exactes pour ton téléphone ou ton ordinateur. Sur iPhone, Aloiz doit être ouvert depuis l’icône sur l’écran d’accueil."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Comment régler un rappel pour une chose précise ?",
    "a": [
     "Dans la modification de l’élément, choisis **Rappel** : à l’heure de début, X minutes/heures avant, la veille au soir, une semaine avant, seulement dans le résumé du matin, ou personnalisé.",
     "Le rappel individuel d’un élément est envoyé uniquement au compte qui l’a configuré ; les résumés du matin et du soir suivent toujours les réglages de chaque membre de la famille."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Demande à Aloiz et recherche",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Que puis-je demander à Aloiz ?",
    "a": [
     "Tout ce qui concerne le calendrier et les tâches : « Quand Ema a-t-elle à nouveau piscine ? », « Qu’est-ce que je dois payer cette semaine ? ». Tu peux écrire, parler ou passer par WhatsApp. Chaque réponse coûte un Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Comment retrouver un ancien élément ou message ?",
    "a": [
     "Touche la loupe en bas. Elle cherche dans les éléments à venir et passés, et dans les messages et photos importés."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Données et vie privée",
  "items": [
   {
    "id": "data",
    "q": "Qui voit mes données ?",
    "a": [
     "Seulement toi et les personnes que tu invites dans la famille (grand-mère et nounou seulement les enfants que tu choisis pour elles)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Où sont stockées les données ?",
    "a": [
     "Sur des serveurs dans l’UE (Francfort, service Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "L’intelligence artificielle lit-elle mes messages ? Apprend-elle avec ?",
    "a": [
     "Une photo, un PDF, un texte ou un e-mail est lu par l’IA (Claude d’Anthropic) uniquement au moment de la lecture, pour en extraire les dates et les tâches. Anthropic n’utilise pas ton contenu pour entraîner ses modèles."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Mes photos et e-mails sont-ils chiffrés ?",
    "a": [
     "Oui. Le texte d’origine des e-mails et messages, tes notes, les photos et les PDF sont stockés uniquement chiffrés avec une clé créée sur ton appareil et qui ne le quitte jamais. Personne d’autre ne peut les ouvrir, pas même nous. Les événements et tâches ne sont pas chiffrés, pour pouvoir être partagés avec la famille, envoyés dans les notifications et dans le calendrier.",
     "Exception : les documents des modules Tickets de caisse, Abonnements et Voiture ne sont pas chiffrés avec la clé de l’appareil et sont conservés jusqu’à ce que tu les supprimes, afin que ta famille puisse aussi les ouvrir.",
     "Attention : si tu effaces les données du navigateur ou changes de téléphone, tu ne pourras plus ouvrir les anciennes sources. Les éléments qui en sont issus restent."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Combien de temps gardez-vous les photos et e-mails ?",
    "a": [
     "Seulement tant qu’ils sont utiles. Une source se supprime d’elle-même le lendemain de la fin du dernier événement qui en est issu, et pour les tâches une fois qu’elles sont faites. Une source dont il ne reste rien est supprimée au bout de 30 jours. En plus, le service Postmark (qui reçoit les e-mails) conserve les e-mails transférés 45 jours pour la protection contre le spam."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Puis-je télécharger mes données ?",
    "a": [
     "Oui : Réglages > **Mes données** > Tout télécharger (JSON) ou le calendrier (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Comment supprimer mon compte ?",
    "a": [
     "Réglages > Compte > **Supprimer le compte**. Tout est supprimé (famille, éléments, photos, e-mails, réglages) et c’est irréversible.",
     "**Attention :** supprimer ton compte ne résilie pas l’abonnement Google Play. Si tu as une formule payante, résilie-la d’abord dans Google Play > Paiements et abonnements, sinon tu continueras à être débité."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Où trouver les règles complètes ?",
    "a": [
     "Sur les pages **Confidentialité** (aloiz.eu/soukromi) et **Conditions d’utilisation** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Ce qui est gratuit et ce qui est payant",
  "items": [
   {
    "id": "zdarma",
    "q": "Aloiz est-il gratuit ?",
    "a": [
     "Oui. Sont gratuits : calendrier, tâches, listes, famille et partage, notifications, connexion des écoles, cantines, e-mail, WhatsApp et calendrier, saisie manuelle. Seule l’utilisation de l’intelligence artificielle (Lojzíks) est limitée.",
     "Les formules payantes comprennent les modules **Tickets de caisse et Habitudes** (toutes les formules) et **Dépenses, Abonnements, Voiture, Journal, Argent de poche, Emploi du temps et Suivi des échéances** (à partir de la formule Famille).",
     "Les **Cartes de fidélité** et les **anniversaires et dates à fêter** sont gratuits aussi."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Pourquoi tous les modules sont-ils gratuits en ce moment ?",
    "a": [
     "Nous testons Aloiz en ce moment : **jusqu’au 05/01/2027**, tout le monde a donc tous les modules gratuitement, même les payants. Ensuite, les formules s’appliquent. Ce que tu enregistres reste lisible même sans payer. Le nombre de Lojzíks ne change pas."
    ]
   },
   {
    "id": "lojzici",
    "q": "Que sont les Lojzíks ?",
    "a": [
     "Un Lojzík, c’est une utilisation de l’IA : la lecture d’une photo, d’un document, d’un texte, d’un message vocal ou d’un e-mail, ou la réponse à une question. Tu reçois gratuitement **4 Lojzíks chaque mois**. Les Lojzíks mensuels non utilisés expirent à la fin du mois. Combien il t’en reste et sur quoi l’IA a travaillé, tu le vois dans Réglages > Formules et Lojzíks."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Qu’est-ce qui ne compte pas comme un Lojzík ?",
    "a": [
     "La saisie et les modifications manuelles, un téléchargement depuis l’école dans lequel Aloiz n’a rien trouvé, et la reconnaissance de ce qui est une question ou un nouvel élément."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Que se passe-t-il si je n’ai plus de Lojzíks ?",
    "a": [
     "Aloiz continue sans IA : tout le reste fonctionne, tu ajoutes simplement les nouvelles entrées à la main. Les e-mails transférés sont enregistrés dans les Archives sans être lus et les messages de l’école attendent. Les nouveaux Lojzíks arrivent au début du mois suivant. Tu peux aussi en acheter ou passer à une formule supérieure dans **Réglages > Formules et Lojzíks** (dans l’application Aloiz de Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Quelles sont les formules payantes ?",
    "a": [
     "Les formules s’achètent dans l’application Aloiz de Google Play, dans **Réglages > Formules et Lojzíks**. La formule vaut ensuite partout où tu te connectes avec le même compte, y compris sur le web et sur iPhone.",
     "- **Gratuit** : 0 CZK, 4 Lojzíks par mois",
     "- **Standard** : 49 CZK par mois ou 490 CZK par an, 25 Lojzíks par mois (juste pour toi)",
     "- **Famille** : 89 CZK par mois ou 890 CZK par an, 50 Lojzíks par mois (pour toute la famille)",
     "- **Famille+** : 199 CZK par mois ou 1 990 CZK par an, 500 Lojzíks par mois (pour toute la famille, avec une protection d’usage équitable de 20 Lojzíks par jour au maximum)",
     "**Offre de lancement :** toute personne qui s’abonne d’ici le **30/06/2027** paie le premier mois au quart du prix : Standard 12 CZK, Famille 22 CZK, Famille+ 50 CZK. Valable pour l’abonnement mensuel, une fois par nouvel abonné. À partir du deuxième mois, tu paies le prix normal.",
     "Les prix incluent la TVA. Paiement annuel = 2 mois offerts. Les Lojzíks d’une formule se renouvellent chaque mois et ceux non utilisés expirent à la fin du mois. Avec Famille+, une protection d’usage équitable veille à ce que personne n’abuse de l’IA : en une journée, la famille peut utiliser au maximum 20 Lojzíks, le lendemain de nouveau 20, jusqu’à épuisement des 500 Lojzíks du mois. Avec un usage familial normal, tu ne la croiseras pas.",
     "**Bonus avec chaque formule payante : Tickets de caisse et suivi des garanties.** Prends en photo ou transfère un ticket de caisse : Aloiz l’enregistre, additionne tes dépenses et te rappelle un mois avant la fin de la garantie. La lecture d’un ticket coûte un Lojzík. Avec Famille et Famille+, toute la famille a les Tickets de caisse. Quand la formule se termine, tu peux toujours consulter tes tickets enregistrés, Aloiz ne lit simplement plus les nouveaux.",
     "**Habitudes dans chaque formule payante.** Faire du sport, lire ou boire plus d’eau : Aloiz te le rappelle, tu coches et tu vois où tu en es. Cocher ne coûte aucun Lojzík.",
     "**À partir de Famille, les Dépenses complètes.** Tu vois au même endroit ce qui est entré, ce qui est sorti et pour quoi. Les abonnements (Netflix) et les paiements réguliers (énergie, téléphone) ont chacun leur total. Les dépenses viennent des tickets et des tâches payées ; tu ajoutes le reste à la main ou tu importes un relevé bancaire en CSV ou PDF. Tu peux ajouter tes propres catégories à celles qui existent. Un relevé peut compter jusqu’à 500 opérations et 60 pages avec Famille, et jusqu’à 1 500 opérations et 100 pages avec Famille+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Les Lojzíks sont-ils partagés avec la famille ?",
    "a": [
     "Avec la formule Standard, les Lojzíks sont réservés au compte qui paie. Avec Famille et Famille+, tous les adultes ayant un accès complet dans la famille partagent une réserve commune. Grand-mère et nounou (lecture seule) n’utilisent pas l’IA. Le second foyer en garde alternée a sa propre formule."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Puis-je acheter des Lojzíks sans abonnement ?",
    "a": [
     "Oui, **10 Lojzíks pour 39 CZK** en achat unique dans l’application Aloiz de Google Play. Les Lojzíks achetés **n’expirent pas**. Aloiz utilise d’abord les Lojzíks mensuels, puis seulement ceux achetés."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Comment payer et comment résilier un abonnement ?",
    "a": [
     "Via Google Play. L’abonnement **se renouvelle automatiquement** (le mensuel chaque mois, l’annuel chaque année) jusqu’à ce que tu le résilies. Tu peux le résilier à tout moment dans Google Play > Paiements et abonnements. Ta formule reste active jusqu’à la fin de la période payée, puis tu passes à Gratuit sans perdre tes données. Tu peux changer de formule dans **Réglages > Formules et Lojzíks** ; le reste de la période déjà payée est pris en compte."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Puis-je être remboursé ?",
    "a": [
     "Les remboursements des achats dans Google Play sont gérés par Google selon ses propres règles. Dans les 48 heures suivant l’achat, tu peux le demander directement dans Google Play (play.google.com > Historique des commandes). Ensuite, écris-nous (menu ≡ > enveloppe Contacte-moi) et nous examinerons chaque demande."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Que se passe-t-il si la personne qui paie la formule quitte la famille ou supprime son compte ?",
    "a": [
     "Les autres membres de la famille repassent à Gratuit (4 Lojzíks par mois) sans perdre leurs données. L’abonnement Google Play continue toutefois jusqu’à ce que la personne qui paie le résilie dans Google Play > Paiements et abonnements."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Est-ce que je perds mes données si j’arrête de payer ?",
    "a": [
     "Non. Les données restent, tu reviens simplement à 4 Lojzíks par mois. Les Lojzíks achetés te restent."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Essai sans inscription",
  "items": [
   {
    "id": "zkouska",
    "q": "Puis-je essayer Aloiz sans m’inscrire ?",
    "a": [
     "Oui. Il suffit d’ouvrir aloiz.vercel.app et tu es directement dans l’appli. Tu peux tout regarder, et **une fois, Aloiz te lit gratuitement une photo ou un message**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Qu’est-ce qui marche pendant l’essai et qu’est-ce qui ne marche pas ?",
    "a": [
     "Pendant l’essai, tu peux envoyer un message plus petit : 1 photo, un PDF jusqu’à 1,5 Mo ou un texte jusqu’à 4 000 caractères. Les notifications, la famille, l’école, les repas, WhatsApp et les autres fonctions ne marchent qu’après l’inscription."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Que devient ce que j’ai essayé ?",
    "a": [
     "Après l’inscription, tout reste. Sans inscription, ce que tu as essayé se supprime tout seul dans les 24 heures suivant le début de l’essai, y compris les images et documents importés. Tu peux arrêter et supprimer l’essai tout de suite dans les Réglages."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Comment m’inscrire ?",
    "a": [
     "Touche **S’inscrire** (ou M’inscrire gratuitement) et continue avec Google ou par e-mail. L’inscription est gratuite et tu reçois 4 Lojzíks par mois."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "J’ai déjà un compte. L’essai y sera-t-il transféré ?",
    "a": [
     "Non. Si tu te connectes à un compte existant pendant l’essai, ce que tu as essayé n’y est pas transféré."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Compte et connexion",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Comment me connecter ?",
    "a": [
     "Avec Google, ou par e-mail : tu saisis ton adresse et tu touches le lien que tu reçois. Aucun mot de passe à retenir."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Le lien n’est pas arrivé.",
    "a": [
     "Regarde dans les spams ou les promotions. Tu peux renvoyer un nouveau lien au bout d’une minute."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Comment changer de langue ?",
    "a": [
     "En bas du menu ≡ (le globe) ou dans Réglages > Langue. Les éléments nouvellement lus et les notifications seront aussi dans la langue choisie."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Comment signaler un bug ou envoyer une idée ?",
    "a": [
     "En bas du menu ≡, touche l’enveloppe **Contacte-moi**, ou écris à support@aloiz.eu. Nous lisons chaque message."
    ]
   }
  ]
 }
];
export default FAQ;
