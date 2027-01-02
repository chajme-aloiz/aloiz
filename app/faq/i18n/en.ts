// Časté otázky – en (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "What Aloiz is and what it can do",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "What is Aloiz?",
    "a": [
     "Aloiz is a helper for school and family life. Send it a photo of a note, a screenshot, an email from school, a message or a voice message, and it picks out what is happening when, who needs to go where and what needs to be taken care of. It writes everything into a calendar and a task list for the whole family."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Who is it for?",
    "a": [
     "For parents of children in nursery and at school, and for everyone who helps: a partner, grandma, grandpa or a sitter. It can handle shared custody too."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "What kind of entries does Aloiz create?",
    "a": [
     "Just two kinds, to keep it simple:",
     "- **Event** = what is happening, who should be where and when (swimming, a school show, a meeting). Without a time it lasts all day, and it can span several days.",
     "- **Task** = what needs to be taken care of (sign, pay, bring, buy, drive). It has either a specific day (“On the day”), a deadline (“By a deadline”), or no date.",
     "Example: “drive Kuba to swimming on Monday at 5” = the event Swimming for Kuba + the task Drive for you."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "What else can it do?",
    "a": [
     "- Finds a payment in an invitation and prepares a **QR code** for your banking app (Czechia and Slovakia).",
     "- Recognises a **parcel pickup** and saves the carrier, parcel number and code.",
     "- Watches for **duplicates, changes, cancellations and clashes** (two things at the same time).",
     "- **Sick child**: logs the illness with one tap, prepares an absence note to copy and cancels lunches at a connected canteen.",
     "- **School holidays and public holidays** by your child’s district (Czechia and Slovakia).",
     "- **Ask Aloiz**: “When is Ema’s next swimming lesson?”, “What do I need to pay this week?” (also by voice or via WhatsApp).",
     "- Works **even without a signal** (shows the last state and sends changes later).",
     "- Speaks 15 languages."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Do I need to install anything?",
    "a": [
     "No. Aloiz runs in the browser at aloiz.vercel.app. On your phone, add it to your home screen (in Safari Share > Add to Home Screen, in Chrome menu > Add to Home screen) and it then behaves like an app. For Android it will soon be on Google Play too."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Does it work on iPhone and Android? And on a computer?",
    "a": [
     "Yes, on anything with a modern browser. On iPhone, notifications only work if you open Aloiz from the icon on your home screen."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Adding entries",
  "items": [
   {
    "id": "pridani",
    "q": "How do I add an entry?",
    "a": [
     "Tap **Add** and choose:",
     "- **Take photo** – a note, a noticeboard, an exercise book (up to 3 photos at once),",
     "- **Upload** – an image, screenshot, PDF or Word (.docx),",
     "- **Your own text** – paste a copied message,",
     "- **Voice message** – tap the microphone and say it (“Kuba has the dentist on Wednesday at ten”),",
     "- **Enter manually** – fill in the form yourself, without AI.",
     "One sentence is enough: “Grandma’s birthday is on 14 March”, “Ema has a fever and is home until Friday”, “my ID card is valid until May”, “Kuba would like a Lego set”, “Ema got 5 euros” or “I’ve handed in the application”. After adding, I show you at the top **which module** it went to, and you can tap to open it."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "What is the “More context” field?",
    "a": [
     "An optional note for Aloiz, e.g. “This is only about Ema” or “We’ve already paid”. It takes priority over what the message says."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Do I have to approve every entry?",
    "a": [
     "No. In **Settings**, choose separately for each type whether Aloiz adds it without a dot, marks it with a dot until you first open it, or waits for your approval. Existing preferences are preserved. Items from school systems always wait for approval."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "How does Aloiz know who it’s for?",
    "a": [
     "From the names, nicknames, class and school you fill in for your family members. If it can’t tell, it gives the entry to you (“Me”) and you can move it."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Can I share a photo straight from the gallery or from Messenger?",
    "a": [
     "Yes. In your gallery or another app, tap **Share > Aloiz**, add some context if you like, and send. Aloiz reads it in the background and lets you know how many items it added. (On Android, where Aloiz is added to the home screen or installed from Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Can I send a message by email or via WhatsApp?",
    "a": [
     "Yes, see the section on connecting a canteen, email, WhatsApp and calendar."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "How long a message can Aloiz read?",
    "a": [
     "At most 3 photos at once, a PDF of up to 5 pages and 3 MB, or text up to 8,000 characters. For longer things, send just the part with the dates."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "What does “X days in advance” in a message mean?",
    "a": [
     "If the school writes, for example, “hand in the forms 3 days in advance”, Aloiz gives the task a date 3 days before the event."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Does Aloiz recognise recurring events?",
    "a": [
     "Yes: every day, week, 2 weeks, month (for example every first Tuesday or last Friday) and year. You can also set the repetition by hand, including “Repeat until”."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Editing, deleting, marking done",
  "items": [
   {
    "id": "uprava",
    "q": "How do I edit an entry?",
    "a": [
     "Tap anywhere on the entry’s row. The edit view opens, where you can change the title, type, who it’s for, date, time, place, repetition, reminder and note. Then tap **Save**."
    ]
   },
   {
    "id": "mazani",
    "q": "How do I delete an entry?",
    "a": [
     "Two ways:",
     "- **Swipe the row sideways** (left or right) and confirm the deletion.",
     "- Or open the entry and tap **Delete item** at the bottom.",
     "Right after deleting, you can tap **Undo**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "I deleted something by mistake. Can I get it back?",
    "a": [
     "Yes. Deleted entries stay in the **Bin** for 30 days (menu ≡ > Bin). Tap **Restore**. After 30 days they disappear by themselves."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "How do I delete just one date of a recurring event?",
    "a": [
     "When you delete a recurring event, Aloiz asks whether to delete just this day or the whole recurring event."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "How do I mark a task as done?",
    "a": [
     "Tap the circle next to the task. The task moves to **Done** (with the option to Undo). The task edit view also has a **Done** switch. For a recurring task, only that date is marked done."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Where do I find done tasks and how do I bring them back?",
    "a": [
     "On the **Tasks** screen, tap **Done** at the bottom (or on the family member’s card). Tap the circle to bring a task back. The **Clear done items** button deletes them."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Where can I see what an entry came from?",
    "a": [
     "In the entry’s edit view, tap **Source** at the top right. You’ll see the original photo, email or text and everything that came from it. If Aloiz read something wrong, tap **Read again**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Why does the source say “The source is encrypted”?",
    "a": [
     "Original messages and photos are encrypted with a key that exists only on the device where you uploaded them (see the section on data and privacy). That’s why you can’t open them on another phone or browser. The entries themselves (events and tasks) are visible everywhere."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "How do I delete a family member?",
    "a": [
     "Settings > Family > tap the member > delete. Their entries are deleted too. If someone is in the family twice, use **Merge with…** and the entries move to one of them."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Lists and screens",
  "items": [
   {
    "id": "seznamy",
    "q": "What lists and views does Aloiz have?",
    "a": [
     "- **Today** – what’s on today, the **Get ready for tomorrow** card, tasks with an approaching deadline (3 days or less) and below that, day by day, **Coming up**. Scrolling down loads further weeks.",
     "- **Calendar** – a monthly overview. Tap a day to see what’s on it and add an entry to it.",
     "- **Tasks** – all open tasks: on a specific day, with a deadline (“Due by”) and **No date**. Choose a family member at the top.",
     "- **Shopping** – a shopping list, you’ll find it in the bottom bar, or by pulling the bar up. Tasks like “Buy swimsuit” gather here by themselves, and you can add other things by hand.",
     "- **Get ready for tomorrow / To complete** – what needs to be packed or prepared for tomorrow. Tick off what’s sorted.",
     "- **Done** – completed tasks.",
     "- **To check** – entries with a dot that you haven’t checked yet.",
     "- **Family member card** – what’s coming up for them this week and in the next 3 weeks, and their tasks. The overview can be copied and sent to the other parent.",
     "- **Lunches** – who has lunch ordered on which day (when you connect a canteen).",
     "- **Archive** – all the photos, files and emails Aloiz has read, by month.",
     "- **Bin** – entries deleted in the last 30 days.",
     "- **Search** – the magnifying glass at the bottom: searches entries and uploaded messages."
    ]
   },
   {
    "id": "kronika",
    "q": "What is the Journal?",
    "a": [
     "A family or personal diary, day by day. Save a photo and a few words for a day so you can come back to it later. You’ll find it in the bottom bar, or by pulling the bar up.",
     "Only you can see your personal diary; the family one is seen by the people you choose. You can import entries from the Day One app and download the whole Journal again.",
     "From the Family plan up you have one personal and one family diary, with one photo per entry. The Family+ plan gives you as many diaries as you like and up to 5 photos per entry."
    ]
   },
   {
    "id": "vydaje",
    "q": "What can Expenses, Receipts and Subscriptions do?",
    "a": [
     "On the Today screen, tap **Today** at the bottom once more and in the drawer open **Expenses**. In one place you see what came into the family, what went out and what for. You upload a bank statement as CSV or PDF; nothing connects to your bank.",
     "- **Receipts**: photograph or forward a receipt, and Aloiz reads it (1 Lojzík), saves it and reminds you before the warranty ends.",
     "- **Subscriptions**: what you pay, when the next payment is due and when to cancel. Energy bills belong here too.",
     "**Receipts** are in every paid plan; **Expenses** and **Subscriptions** are included from the Family plan up."
    ]
   },
   {
    "id": "auto",
    "q": "What can the Car module do?",
    "a": [
     "It remembers servicing, inspections, oil and tyres, watches the dates and adds up what your car costs you. Just take a photo of a garage bill or an inspection report, or enter everything by hand. You’ll find it in the bottom bar, or by pulling the bar up. It’s included from the Family plan up.",
     "Under **Fuel consumption** you enter a refill or a charge, or send the receipt from the station. From two full refills and the mileage I work out the consumption and the fuel cost per 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "How do I get the kids' timetable into Aloiz?",
    "a": [
     "On the Today screen, tap **Today** at the bottom once more, open **Timetable** in the drawer and pick a child. I download the timetable from connected Bakaláři, EduPage or Škola OnLine (no Lojzík needed, including substitutions and cancelled lessons), read it from a photo or PDF (1 Lojzík), or you enter it by hand.",
     "You see when each child starts and finishes and what's on now. Note what to bring for a subject and I'll remind you the evening before. When the start or end changes for today or tomorrow, I'll let you know (only for a timetable downloaded from school). You can send it to your child as an image.",
     "You can also add a test or homework with **+**: drop in a screenshot, photo or message and I'll put it in the Timetable under the right subject (1 Lojzík).",
     "**Timetable** is included from the Family plan up."
    ]
   },
   {
    "id": "navyky",
    "q": "How do Habits work?",
    "a": [
     "On the Today screen, tap **Today** at the bottom once more and open **Habits** in the drawer. Use **+** to add a new one: **Do** (work out, read), **Amount** (8 glasses of water) or **Limit** (sweets at most twice a week). Choose the days or how many times a week and, if you like, a reminder time. In the notification, just tap Done. With **Avoid** you keep an eye on something you don’t want to do for a while, such as a month without buying sweets, and only log a day when you slip.",
     "Each day you simply tick it off. In the habit you’ll see your success rate, longest streak and the month day by day, and the year overview in the **≡** menu. Sick days don’t count, and you can skip a holiday with **Don’t count days**. You can also write “I worked out today” in **+** or on WhatsApp and I’ll log it (1 Lojzík). You can start a new one the same way, such as “habit: work out three times a week”.",
     "You can keep habits for your children too and add a reward for a completed week in Pocket money (Pocket money comes with the Family plan and above). Today only shows a short mention that there are habits for the day. **Habits** come with every paid plan, from Standard up."
    ]
   },
   {
    "id": "kapesne",
    "q": "How do Pocket money and the Bank of Dad work?",
    "a": [
     "On the Today screen, tap **Today** at the bottom once more and in the drawer open **Pocket money** and set how much each child gets and when. I’ll remind you on the morning of payday and you just tap Pay. You choose where the money goes. **In hand**: the child takes it. **Into the vault**: you hold it and note what it’s spent on. **Into the bank** (Bank of Dad): you hold it and pay interest too. You choose the interest; it’s worked out daily from the balance, added weekly or monthly, and then earns interest too. For each thing your child is saving for, I’ll show how long it will take.",
     "In the bank, money can be locked for a while at higher interest (Term deposit). **Show to the child** hides the parents’ buttons so you can hand over the phone. The money is only recorded; the real cash stays with you. **Pocket money** is included from the Family plan up.",
     "You can also add **Reward for chores**. Your child does the chore, you tap Done and the reward is added to the next pocket money, or you pay it right away. With the **Link for your child** they can check their savings, goals and chores on their own phone, without an account. You can cancel the link at any time."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Can I keep my store loyalty cards in Aloiz?",
    "a": [
     "Yes. Open **Shopping** and switch to **Loyalty cards** at the top, photograph the card or upload a screenshot from the store’s app, and I’ll take the barcode or QR code from it. You can also type in the number. At the till, open the card and have the code scanned; it works without signal too.",
     "You can have as many cards as you like, for free. Only you can see them, not your family. If a store regularly changes the code in its app, a saved card won’t work there."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "What can the Expiry tracker do?",
    "a": [
     "On the Today screen, tap **Today** at the bottom once more and in the drawer open **Expiry tracker** and enter when an ID card, passport or driving licence expires, or when it’s time for a check-up, the dentist or a vaccination. It works for children and adults. I’ll prepare a task for you in good time. I can also read the date from a photo of the document (1 Lojzík); I don’t save the photo or the document number.",
     "I only save health dates with your consent, which you can withdraw at any time. A babysitter or grandparent with read-only access can’t see the tracker. **Expiry tracker** is included from the Family plan up.",
     "I also track household dates: home insurance, boiler service, chimney sweep and inspections. When you tick the task off, I ask about the next date."
    ]
   },
   {
    "id": "narozeniny",
    "q": "How do I add birthdays and anniversaries?",
    "a": [
     "Open **Calendar**, tap the ≡ menu and choose **Birthdays**. Tap a name to edit it, or tap the ≡ menu on the Birthdays and anniversaries screen and choose **Birthdays from contacts** to load them from a contacts file. I’ll remind you every year, and if you fill in the year, I’ll show the number of years too. You can put days into groups and choose whether the family sees a group or only you. It’s free. For each person you can turn on **Gift reminder** and I’ll create a task a few days ahead; jot down gift ideas during the year. Add your children’s dates of birth in the family settings. The fastest way to jot down an idea is the **Gift** icon on the add screen, even for someone whose birthday you don’t know."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "How do I see only one child’s things?",
    "a": [
     "On Today, in the Calendar and in Tasks, choose the family member in the menu at the top."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Who can a task be for?",
    "a": [
     "For a specific member, for **Parents** (all adults see it), for **Kids** or for the **Whole family**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "How do I hide what I don’t want to see?",
    "a": [
     "“No date”, “Due by”, the “Get ready for tomorrow” card and individual months have an eye icon that hides that section."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Can the view be made more compact or switched to dark?",
    "a": [
     "Yes. Settings > Layout: **Airy / Compact / Economy** and **Day / Night**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Connecting school systems",
  "items": [
   {
    "id": "skoly",
    "q": "Which school systems can you connect?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** and, for nurseries, **Twigsee**. We’re preparing more (e.g. Edookit). For now these are systems used in Czechia and Slovakia."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "How do I connect a school system?",
    "a": [
     "Menu ≡ > Settings > **School systems** > Connect. Choose the system, find the school (for Bakaláři by town) and enter the same username and password as in the school app. For Twigsee it’s your email and password."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "What does Aloiz download from school?",
    "a": [
     "Messages from the school and events from the school calendar (for Twigsee, noticeboard posts and nursery events). It doesn’t download grades. Homework from Bakaláři and EduPage, and tests from EduPage, are shown next to the lessons in the **Timetable** module."
    ]
   },
   {
    "id": "jak-casto",
    "q": "How often?",
    "a": [
     "By itself several times a day (roughly every 4 hours). You can tap **Download now** at any time."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Is it saved automatically?",
    "a": [
     "No. Whatever Aloiz finds at school, it shows you for approval first. You save, edit or delete each item."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Is my school password safe?",
    "a": [
     "For Bakaláři, Aloiz doesn’t store your password: it uses it only to sign in and then keeps just an encrypted access key. Where a system can’t do a lasting sign-in, Aloiz stores the password encrypted on the server only. Disconnecting deletes everything. Details are in the Privacy policy."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "What if I change my school password?",
    "a": [
     "Aloiz lets you know with a notification, and in Settings > School systems you’ll see **Sign in again**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Does downloading cost Lojzíks?",
    "a": [
     "One download costs at most one Lojzík, and only if Aloiz finds something new in it."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "How do I cancel the connection?",
    "a": [
     "Settings > School systems > **Disconnect**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Connecting a canteen, email, WhatsApp and calendar",
  "items": [
   {
    "id": "obedy",
    "q": "Which canteens can you work with?",
    "a": [
     "**Strava.cz, iCanteen and MobilKredit** (school canteen systems in Czechia and Slovakia)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "What can I do in Lunches?",
    "a": [
     "You can see who has lunch on which day, the menu and the account balance. You can **order, cancel or swap** lunches. After the canteen’s deadline this isn’t possible."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "How do I connect a canteen?",
    "a": [
     "On Today, tap **Lunches** > Link a canteen. Choose the system, enter the canteen’s number or address, your username and password, and choose whose account it is. You can have more than one canteen."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Will Aloiz cancel lunches when my child is sick?",
    "a": [
     "Yes. When logging the illness, tick **Cancel lunches for these days**. It warns you if the deadline for a day has already passed or if a lunch can’t be refunded."
    ]
   },
   {
    "id": "email",
    "q": "How do I send Aloiz an email?",
    "a": [
     "Forward it to **aloiz@aloiz.eu** from the address you use in Aloiz. You can add your other addresses in Settings > Forwarding emails. You confirm each one with a link that Aloiz sends to it. In a moment, the entries appear in the app. Personal things from a forwarded email belong to the person it was originally meant for."
    ]
   },
   {
    "id": "whatsapp",
    "q": "How do I connect WhatsApp?",
    "a": [
     "Settings > **WhatsApp** > Connect. WhatsApp opens with a prepared message containing a code; just send it (the code is valid for an hour). Then you send Aloiz photos, documents, text and voice messages, or ask it questions directly. A forwarded message and the text you add to it are read together. You can disconnect in Settings."
    ]
   },
   {
    "id": "telegram",
    "q": "How do I connect Telegram?",
    "a": [
     "Settings > **WhatsApp, Messenger and Telegram** > Connect Telegram. Telegram opens with the Aloiz bot, just tap Start (the link is valid for an hour). Then you send or forward Aloiz photos, documents, text and voice messages, or simply ask it questions. A forwarded message and the text you add to it are read together. You can disconnect in Settings."
    ]
   },
   {
    "id": "kalendar",
    "q": "How do I get entries into my own calendar (Google, iPhone, Outlook)?",
    "a": [
     "Settings > **Calendar on your phone**. Choose what you want: **All, Events only, or Tasks only** (tasks have ☐ in their title). Then:",
     "- **iPhone and Mac**: tap iPhone and Mac and confirm Subscribe.",
     "- **Google Calendar**: a subscription can only be added in a browser (ideally on a computer). Aloiz copies the address and you paste it into “From URL”. The calendar then shows up on your phone too.",
     "Tip: add Events and Tasks separately and give each a different colour.",
     "Below that you choose what else to send: switch off warranties or birthdays, for example, or switch on habits or sick days. This also applies to a calendar you already subscribe to."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Why didn’t a change show up in Google Calendar right away?",
    "a": [
     "Google only refreshes subscribed calendars once every few hours. In Aloiz, the change is there immediately."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Can I edit entries directly in Google Calendar?",
    "a": [
     "Not yet; the calendar is read-only. Make your changes in Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Can I download the calendar as a file?",
    "a": [
     "Yes: Settings > My data > Download calendar (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Family and sharing",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "How do I add family members?",
    "a": [
     "Menu ≡ > **Family** > Add. Choose a colour, Adult or Child, a name, nicknames (what the child is called at school) and, for children, class and school. The more you fill in, the more accurately Aloiz knows what belongs to whom."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "How do I invite my partner?",
    "a": [
     "Settings > Share family > **Invite to family** > A partner or another parent. Send them the link or QR code. The link is valid for 7 days and can be used only once. Your partner sees and edits everything and can invite others."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Can I invite a grandparent or a sitter just to view?",
    "a": [
     "Yes, choose **A sitter or grandparent**. They have **read-only** access and see only the children you choose."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "How does shared custody work?",
    "a": [
     "Invite **the other parent from another household** and choose the shared children. You will both see and edit only these children’s entries; everything else stays separate for each of you. Sharing can be ended at any time, and both of you keep a copy of what has already been entered."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Does every family member need an account?",
    "a": [
     "No. Children are in Aloiz as family members without an account. Only the people you invite need an account."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "How do I send an event to parents who don’t have Aloiz?",
    "a": [
     "Open the event > **Share by link**. Anyone with the link sees the title, date, place, note and what to bring, but not the children’s names. They can add the event to their calendar. The link can be revoked."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "How do I leave the family or remove someone?",
    "a": [
     "Settings > Share family > Leave family, or for a member **Remove from family**. What they added stays."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Notifications and reminders",
  "items": [
   {
    "id": "upozorneni",
    "q": "What notifications will Aloiz send me?",
    "a": [
     "- **In the morning** (7:00): what’s on today.",
     "- **In the evening** (19:00): what’s waiting for you tomorrow and what to pack.",
     "- **The day before an event** (18:00): what still isn’t sorted for it.",
     "- **On Sunday** (18:00): an overview of the whole week.",
     "- **Reminders** for individual entries. You can snooze any of them, and mark a task as done right away.",
     "- **New entries** from email, WhatsApp and school.",
     "Each can be turned on or off in Settings > Notifications."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "How do I turn notifications on?",
    "a": [
     "Settings > Notifications > **Turn on notifications** and allow them in the browser. Turn it on on every device where you want them. Use **Send a test** to check that they arrive."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Notifications aren’t arriving. What can I do?",
    "a": [
     "In Settings > Notifications, tap **Nothing popped up?** Aloiz shows you the steps for your exact phone or computer. On iPhone, Aloiz must be opened from the icon on the home screen."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "How do I set a reminder for a specific thing?",
    "a": [
     "In the entry’s edit view, choose **Reminder**: at the start time, X minutes/hours before, the evening before, a week before, only in the morning summary, or custom.",
     "An individual reminder on an entry is sent only to the account that set it; morning and evening summaries still follow each family member’s own settings."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Ask Aloiz and search",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "What can I ask Aloiz?",
    "a": [
     "Anything about your calendar and tasks: “When is Ema’s next swimming lesson?”, “What do I need to pay this week?”. You can type, speak or use WhatsApp. Each answer costs one Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "How do I find an old entry or message?",
    "a": [
     "Tap the magnifying glass at the bottom. It searches upcoming and past entries as well as uploaded messages and photos."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Data and privacy",
  "items": [
   {
    "id": "data",
    "q": "Who sees my data?",
    "a": [
     "Only you and the people you invite to your family (grandparents and sitters only the children you choose for them)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Where is the data stored?",
    "a": [
     "On servers in the EU (Frankfurt, Supabase service)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Does artificial intelligence read my messages? Does it learn from them?",
    "a": [
     "A photo, PDF, text or email is read by AI (Claude from Anthropic) only at the moment of reading, to pick out dates and tasks. Anthropic doesn’t use your content to train its models."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Are my photos and emails encrypted?",
    "a": [
     "Yes. We store the original text of emails and messages, your notes, photos and PDFs only encrypted with a key that is created on your device and never leaves it. Nobody else can open them, not even us. Events and tasks aren’t encrypted, so that they can be shared with your family, sent in notifications and to your calendar.",
     "Exception: documents in the Receipts, Subscriptions and Car modules are not encrypted with the device key and stay stored until you delete them, so that your family can open them too.",
     "Note: if you clear your browser data or change your phone, you won’t be able to open old sources. The entries from them stay."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "How long do you keep photos and emails?",
    "a": [
     "Only as long as they’re needed. A source deletes itself the day after the last event created from it ends, and for tasks once they’re done. A source from which nothing remained is deleted after 30 days. In addition, forwarded emails are kept for 45 days by the Postmark service (which receives emails) to protect against spam."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Can I download my data?",
    "a": [
     "Yes: Settings > **My data** > Download everything (JSON) or the calendar (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "How do I delete my account?",
    "a": [
     "Settings > Account > **Delete account**. Everything is deleted (family, entries, photos, emails, settings) and it can’t be undone.",
     "**Note:** deleting your account doesn’t cancel a Google Play subscription. If you have a paid plan, cancel it first in Google Play > Payments & subscriptions, otherwise you’ll keep being charged."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Where can I find the full policies?",
    "a": [
     "On the **Privacy** (aloiz.eu/soukromi) and **Terms of use** (aloiz.eu/podminky) pages."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "What’s free and what’s paid",
  "items": [
   {
    "id": "zdarma",
    "q": "Is Aloiz free?",
    "a": [
     "Yes. These are free: calendar, tasks, lists, family and sharing, notifications, connecting schools, canteens, email, WhatsApp and calendar, manual entry. Only the use of artificial intelligence (Lojzíks) is limited.",
     "Paid plans include the modules **Receipts and Habits** (every plan) and **Expenses, Subscriptions, Car, Journal, Pocket money, Timetable and Expiry tracker** (from the Family plan up).",
     "**Loyalty cards** and **birthdays and anniversaries** are free too."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Why are all modules free for me now?",
    "a": [
     "We’re testing Aloiz at the moment, so everyone has all modules for free **until 5 January 2027**, including the paid ones. After that the plans apply. What you save stays readable even without paying. The number of Lojzíks doesn’t change."
    ]
   },
   {
    "id": "lojzici",
    "q": "What are Lojzíks?",
    "a": [
     "A Lojzík is one use of AI: reading a photo, document, text, voice message or email, or answering a question. You get **4 Lojzíks every month** for free. Unused monthly Lojzíks expire at the end of the month. You can see how many you have left and what the AI worked on in Settings > Plans and Lojzíks."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "What doesn’t count as a Lojzík?",
    "a": [
     "Manual entry and edits, a school download in which Aloiz found nothing, and recognising whether something is a question or a new item."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "What happens when I run out of Lojzíks?",
    "a": [
     "Aloiz keeps running without AI: everything else works, you just add new entries by hand. Forwarded emails are saved to the Archive without being read, and school messages wait. New Lojzíks arrive at the start of the next month. You can also buy more or switch to a higher plan in **Settings > Plans and Lojzíks** (in the Aloiz app from Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "What are the paid plans?",
    "a": [
     "You buy plans in the Aloiz app from Google Play in **Settings > Plans and Lojzíks**. The plan then applies everywhere you sign in with the same account, including on the web and on iPhone.",
     "- **Free**: CZK 0, 4 Lojzíks per month",
     "- **Standard**: CZK 49 per month or CZK 490 per year, 25 Lojzíks per month (just for you)",
     "- **Family**: CZK 89 per month or CZK 890 per year, 50 Lojzíks per month (for the whole family)",
     "- **Family+**: CZK 199 per month or CZK 1,990 per year, 500 Lojzíks per month (for the whole family, with a fair use safeguard of at most 20 Lojzíks a day)",
     "**Launch offer:** anyone who subscribes by **30 June 2027** gets the first month for a quarter of the price: Standard CZK 12, Family CZK 22, Family+ CZK 50. It applies to monthly subscriptions, once per new subscriber. From the second month you pay the regular price.",
     "Prices include VAT. Paying yearly = 2 months free. Lojzíks from a plan renew every month, and unused ones expire at the end of the month. With Family+, a fair use safeguard makes sure nobody abuses the AI: the family can use at most 20 Lojzíks in one day, the next day it’s 20 again, until you use up the 500 Lojzíks for the month. With normal family use you won’t run into it.",
     "**A bonus with every paid plan: Receipts and warranty tracking.** Take a photo of a receipt or forward it, and Aloiz saves it, adds up your spending and reminds you a month before the warranty ends. Reading a receipt costs one Lojzík. With Family and Family+, the whole family has Receipts. When the plan ends, you can still read your saved receipts, Aloiz just won’t read new ones.",
     "**Habits with every paid plan.** Work out, read or drink more water: Aloiz reminds you, you tick it off and see how you’re doing. Ticking off doesn’t cost a Lojzík.",
     "**From Family up, the full Expenses.** See in one place what came in, what went out and what for. Subscriptions (Netflix) and regular bills (energy, phone) each have their own total. Expenses come from receipts and paid tasks; add the rest by hand or upload a bank statement as CSV or PDF. You can add your own categories to the built-in ones. One statement can have up to 500 transactions and 60 pages with Family, and up to 1,500 transactions and 100 pages with Family+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Are Lojzíks shared with the family?",
    "a": [
     "With the Standard plan, the Lojzíks are only for the paying account. With Family and Family+, all adults with full access in the family share one common pool. Grandparents and sitters (read-only) don’t use the AI. The second household in shared custody has its own plan."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Can I buy Lojzíks without a subscription?",
    "a": [
     "Yes, **10 Lojzíks for CZK 39** as a one-off purchase in the Aloiz app from Google Play. Purchased Lojzíks **don’t expire**. Aloiz uses up the monthly Lojzíks first and only then the purchased ones."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "How do I pay and how do I cancel a subscription?",
    "a": [
     "Via Google Play. The subscription **renews automatically** (monthly every month, yearly every year) until you cancel it. You can cancel at any time in Google Play > Payments & subscriptions. Your plan then stays active until the end of the paid period, after which you move to Free and keep your data. You can switch to a different plan in **Settings > Plans and Lojzíks**; the rest of the period you’ve already paid for is taken into account."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Can I get my money back?",
    "a": [
     "Refunds for Google Play purchases are handled by Google under its own rules. Within 48 hours of the purchase you can request one directly in Google Play (play.google.com > Order history). After that, write to us (≡ menu > envelope Contact me) and we’ll look at every request."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "What if the person who pays for the plan leaves the family or deletes their account?",
    "a": [
     "Everyone else in the family goes back to Free (4 Lojzíks a month) and keeps their data. The Google Play subscription, however, keeps running until the person who pays cancels it in Google Play > Payments & subscriptions."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Will I lose my data if I stop paying?",
    "a": [
     "No. Your data stays; you just go back to 4 Lojzíks per month. Purchased Lojzíks stay with you."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Trial without signing up",
  "items": [
   {
    "id": "zkouska",
    "q": "Can I try Aloiz without signing up?",
    "a": [
     "Yes. Just open aloiz.vercel.app and you’re straight in the app. You can look around everything, and **Aloiz will read one photo or message for you for free**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "What works in the trial and what doesn’t?",
    "a": [
     "In the trial you can send a smaller message: 1 photo, a PDF up to 1.5 MB or text up to 4,000 characters. Notifications, family, school, lunches, WhatsApp and other features work only after you sign up."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "What happens to what I tried?",
    "a": [
     "After you sign up, everything stays. Without signing up, what you tried deletes itself within 24 hours of starting the trial, including uploaded images and documents. You can end and delete the trial right away in Settings."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "How do I sign up?",
    "a": [
     "Tap **Sign up** (or Sign up for free) and continue with Google or email. Signing up is free and you get 4 Lojzíks per month."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "I already have an account. Will the trial carry over to it?",
    "a": [
     "No. If you sign in to an existing account during the trial, what you tried isn’t carried over to it."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Account and signing in",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "How do I sign in?",
    "a": [
     "With Google, or by email: enter your address and tap the link you receive. There’s no password to remember."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "The link didn’t arrive.",
    "a": [
     "Check your spam or promotions folder. You can send a new link after a minute."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "How do I change the language?",
    "a": [
     "At the bottom of the menu ≡ (the globe) or in Settings > Language. Newly read entries and notifications will also be in the chosen language."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "How do I report a bug or send an idea?",
    "a": [
     "At the bottom of the menu ≡, tap the envelope **Contact me**, or write to support@aloiz.eu. We read every message."
    ]
   }
  ]
 }
];
export default FAQ;
