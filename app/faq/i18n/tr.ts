// Časté otázky – tr (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Aloiz nedir ve neler yapar",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Aloiz nedir?",
    "a": [
     "Aloiz, okul ve aile hayatı için bir yardımcıdır. Ona bir notun fotoğrafını, ekran görüntüsünü, okuldan gelen bir e-postayı, bir mesajı veya sesli mesajı gönderirsin; o da ne zaman ne olacağını, kimin nereye gideceğini ve neyin halledilmesi gerektiğini çıkarır. Her şeyi tüm aile için bir takvime ve görev listesine yazar."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Kimin için?",
    "a": [
     "Anaokulunda ve okulda çocuğu olan ebeveynler ve yardım eden herkes için: eş, babaanne/anneanne, dede veya bakıcı. Ortak velayeti de idare eder."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Aloiz hangi kayıtları oluşturur?",
    "a": [
     "Basit olsun diye yalnızca iki tür:",
     "- **Etkinlik** = ne oluyor, kim nerede ve ne zaman olmalı (yüzme, okul gösterisi, toplantı). Saati yoksa tüm gün geçerlidir, birkaç gün de sürebilir.",
     "- **Görev** = neyin halledilmesi gerekiyor (imzalamak, ödemek, getirmek, satın almak, götürmek). Ya belirli bir günü («O gün»), ya bir son tarihi («Son tarihe kadar») vardır ya da tarihsizdir.",
     "Örnek: «pazartesi saat 5’te Kuba’yı yüzmeye götür» = Kuba için Yüzme etkinliği + senin için Götür görevi."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Başka neler yapar?",
    "a": [
     "- Bir davetiyede ödeme bulur ve banka uygulaması için **QR kodu** hazırlar (Çekya ve Slovakya).",
     "- **Kargo teslim alımını** tanır; kargo firmasını, gönderi numarasını ve kodu kaydeder.",
     "- **Tekrarları, değişiklikleri, iptalleri ve çakışmaları** (aynı anda iki şey) takip eder.",
     "- **Hasta çocuk**: tek dokunuşla hastalığı kaydeder, kopyalanacak bir mazeret notu hazırlar ve bağlı yemekhanede yemekleri iptal eder.",
     "- Çocuğunun ilçesine göre **okul tatilleri ve resmî tatiller** (Çekya ve Slovakya).",
     "- **Aloiz’e sor**: «Ema’nın bir sonraki yüzme dersi ne zaman?», «Bu hafta ne ödemem gerekiyor?» (sesle veya WhatsApp üzerinden de).",
     "- **Şebeke olmadan da** çalışır (son durumu gösterir, değişiklikleri sonra gönderir).",
     "- 15 dil bilir."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Bir şey yüklemem gerekiyor mu?",
    "a": [
     "Hayır. Aloiz tarayıcıda aloiz.vercel.app adresinde çalışır. Telefonda ana ekrana eklersin (Safari’de Paylaş > Ana Ekrana Ekle, Chrome’da menü > Ana ekrana ekle) ve sonra bir uygulama gibi davranır. Android için yakında Google Play’de de olacak."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "iPhone’da ve Android’de çalışır mı? Bilgisayarda?",
    "a": [
     "Evet, modern bir tarayıcısı olan her şeyde. iPhone’da bildirimler yalnızca Aloiz’i ana ekrandaki simgeden açarsan çalışır."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Kayıt ekleme",
  "items": [
   {
    "id": "pridani",
    "q": "Nasıl kayıt eklerim?",
    "a": [
     "**Ekle**’ye dokun ve seç:",
     "- **Fotoğraf çek** – bir not, bir pano, bir defter (aynı anda en fazla 3 fotoğraf),",
     "- **Yükle** – bir görsel, ekran görüntüsü, PDF veya Word (.docx),",
     "- **Kendi metnin** – kopyaladığın bir mesajı yapıştırırsın,",
     "- **Sesli mesaj** – mikrofona dokunup söylersin («Kuba’nın çarşamba saat onda dişçisi var»),",
     "- **Elle gir** – formu yapay zekâ olmadan kendin doldurursun.",
     "Tek cümle yeter: “büyükannenin doğum günü 14 Mart”, “Ema’nın ateşi var, cumaya kadar evde”, “kimliğim mayısa kadar geçerli”, “Kuba Lego istiyor”, “Ema 50 lira aldı” ya da “başvuruyu teslim ettim”. Ekledikten sonra üstte **hangi modüle** yazdığımı gösteririm, dokunarak açarsın."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "«Ek bağlam» alanı nedir?",
    "a": [
     "Aloiz için isteğe bağlı bir not, ör. «Bu yalnızca Ema ile ilgili» veya «Parayı zaten verdik». Mesajda yazandan önceliklidir."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Her kaydı onaylamam gerekiyor mu?",
    "a": [
     "Hayır. Aloiz okuduğunu hemen kaydeder ve **«kontrol edilmedi» noktasıyla** işaretler. Doğru mu diye bir göz atarsın; kaydı onayladığında veya düzenlediğinde nokta kaybolur. Kontrol edilmemiş her şeyi **Kontrol edilecek** ekranında bulursun. İstisna, okul sistemlerinden gelen mesajlardır: Aloiz bunları önce onayına sunar."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Aloiz kimin için olduğunu nasıl anlar?",
    "a": [
     "Aile üyeleri için girdiğin adlardan, takma adlardan, sınıftan ve okuldan. Anlayamazsa kaydı sana («Ben») verir, sen de taşıyabilirsin."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Galeriden veya Messenger’dan doğrudan fotoğraf paylaşabilir miyim?",
    "a": [
     "Evet. Galeride veya başka bir uygulamada **Paylaş > Aloiz**’e dokun, istersen bağlam ekle ve gönder. Aloiz bunu arka planda okur ve kaç öğe eklediğini bildirir. (Android’de, Aloiz ana ekrana eklenmişse veya Google Play’den yüklenmişse.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "E-postayla veya WhatsApp üzerinden mesaj gönderebilir miyim?",
    "a": [
     "Evet, yemekhane, e-posta, WhatsApp ve takvim bağlama bölümüne bak."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Aloiz ne uzunlukta bir mesaj okur?",
    "a": [
     "Aynı anda en fazla 3 fotoğraf, en fazla 5 sayfa ve 3 MB’lık bir PDF veya en fazla 8.000 karakterlik metin. Daha uzun şeylerde yalnızca tarihlerin olduğu kısmı gönder."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Mesajdaki «X gün önceden» ne anlama gelir?",
    "a": [
     "Okul örneğin «başvuruları 3 gün önceden teslim edin» yazarsa, Aloiz göreve etkinlikten 3 gün önceki bir tarih verir."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Aloiz tekrarlanan etkinlikleri tanır mı?",
    "a": [
     "Evet: her gün, hafta, 2 hafta, ay (örneğin her ayın ilk salısı veya son cuması) ve yıl. Tekrarı «Şu tarihe kadar tekrarla» dahil elle de ayarlayabilirsin."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Düzenleme, silme, tamamlama",
  "items": [
   {
    "id": "uprava",
    "q": "Bir kaydı nasıl düzenlerim?",
    "a": [
     "Kaydın satırında herhangi bir yere dokun. Düzenleme açılır; burada başlığı, türü, kimin için olduğunu, tarihi, saati, yeri, tekrarı, hatırlatmayı ve notu değiştirirsin. Sonra **Kaydet**."
    ]
   },
   {
    "id": "mazani",
    "q": "Bir kaydı nasıl silerim?",
    "a": [
     "İki yol var:",
     "- **Satırı parmağınla yana kaydır** (sola veya sağa) ve silmeyi onayla.",
     "- Ya da kaydı aç ve altta **Öğeyi sil**’e dokun.",
     "Sildikten hemen sonra **Geri al**’a dokunabilirsin."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Yanlışlıkla sildim. Geri alınabilir mi?",
    "a": [
     "Evet. Silinen kayıtlar 30 gün boyunca **Çöp kutusunda** kalır (menü ≡ > Çöp kutusu). **Geri yükle**’ye dokun. 30 gün sonra kendiliğinden kaybolurlar."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Tekrarlanan bir etkinliğin yalnızca bir tarihini nasıl silerim?",
    "a": [
     "Tekrarlanan bir etkinliği silerken Aloiz yalnızca bu günü mü yoksa tüm tekrarlanan etkinliği mi sileceğini sorar."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Bir görevi nasıl tamamlandı olarak işaretlerim?",
    "a": [
     "Görevin yanındaki daireye dokun. Görev **Tamam** bölümüne taşınır (Geri al seçeneğiyle). Görev düzenlemesinde **Tamamlandı** anahtarı da vardır. Tekrarlanan bir görevde yalnızca o tarih tamamlanır."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Tamamlanan görevleri nerede bulurum ve nasıl geri getiririm?",
    "a": [
     "**Görevler** ekranında altta **Tamam**’a dokun (veya aile üyesinin kartında). Daireye dokunarak görevi geri getirirsin. **Tamamlananları temizle** düğmesiyle silersin."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Bir kaydın neyden oluştuğunu nerede görürüm?",
    "a": [
     "Kaydın düzenlemesinde sağ üstte **Kaynak**’a dokun. Orijinal fotoğrafı, e-postayı veya metni ve ondan oluşan her şeyi görürsün. Aloiz bir şeyi yanlış okuduysa **Tekrar oku**’ya dokun."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Kaynakta neden «Kaynak şifreli» yazıyor?",
    "a": [
     "Orijinal mesajlar ve fotoğraflar, yalnızca onları yüklediğin cihazda bulunan bir anahtarla şifrelenir (veri ve gizlilik bölümüne bak). Bu yüzden onları başka bir telefonda veya tarayıcıda açamazsın. Kayıtların kendisini (etkinlikler ve görevler) her yerde görürsün."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Bir aile üyesini nasıl silerim?",
    "a": [
     "Ayarlar > Aile > üyeye dokun > sil. Kayıtları da silinir. Biri ailede iki kez varsa **Şununla birleştir…** seçeneğini kullan; kayıtlar tek kişiye taşınır."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Listeler ve ekranlar",
  "items": [
   {
    "id": "seznamy",
    "q": "Aloiz’de hangi listeler ve görünümler var?",
    "a": [
     "- **Bugün** – bugün ne var, **Yarın için hazırla** kartı, son tarihi yaklaşan görevler (3 gün veya daha az) ve altında gün gün **Sonraki günler**. Aşağı kaydırdıkça sonraki haftalar yüklenir.",
     "- **Takvim** – aylık görünüm. Bir güne dokununca o gün ne olduğunu görür ve o güne kayıt ekleyebilirsin.",
     "- **Görevler** – tüm açık görevler: belirli bir günde, son tarihli («Son tarih») ve **Tarihsiz**. Üstte aile üyesini seçersin.",
     "- **Alışveriş** – alışveriş listesi, alt çubukta ya da çubuğu yukarı çekince bulursun. «Mayo al» gibi görevler buraya kendiliğinden toplanır, başka şeyleri elle eklersin.",
     "- **Yarın için hazırla / Tamamlanacak** – yarın için neyin hazırlanması veya çantaya konması gerektiği. Halledilenleri işaretlersin.",
     "- **Tamam** – tamamlanan görevler.",
     "- **Kontrol edilecek** – henüz kontrol etmediğin noktalı kayıtlar.",
     "- **Aile üyesi kartı** – onu bu hafta ve sonraki 3 haftada neyin beklediği ve görevleri. Özet kopyalanıp diğer ebeveyne gönderilebilir.",
     "- **Öğle yemekleri** – kimin hangi gün yemek siparişi olduğu (bir yemekhane bağlarsan).",
     "- **Arşiv** – Aloiz’in okuduğu tüm fotoğraflar, dosyalar ve e-postalar, aylara göre.",
     "- **Çöp kutusu** – son 30 günde silinen kayıtlar.",
     "- **Ara** – alttaki büyüteç: kayıtlarda ve yüklenen mesajlarda arar."
    ]
   },
   {
    "id": "kronika",
    "q": "Günlük nedir?",
    "a": [
     "Gün gün tutulan aile günlüğü ya da kişisel günlük. Güne bir fotoğraf ve birkaç kelime eklersin, sonra dönüp bakabilirsin. alt çubukta ya da çubuğu yukarı çekince bulursun.",
     "Kişisel günlüğünü yalnızca sen görürsün, aile günlüğünü ise seçtiğin kişiler görür. Day One uygulamasındaki kayıtları içe aktarabilir ve tüm Günlük’ü indirebilirsin.",
     "Aile planından itibaren bir kişisel ve bir aile günlüğün, her kayıtta bir fotoğrafın olur. Aile+ planında istediğin kadar günlük ve kayıt başına 5 fotoğrafa kadar ekleyebilirsin."
    ]
   },
   {
    "id": "vydaje",
    "q": "Giderler, Fişler ve Abonelikler ne yapar?",
    "a": [
     "Bugün ekranında aşağıdaki **Bugün**’e bir kez daha dokun ve çekmecede **Giderler**i aç. Aileye ne kadar girdiğini, ne kadar çıktığını ve nereye gittiğini tek yerde görürsün. Banka ekstresini CSV veya PDF olarak yüklersin; bankana hiçbir şey bağlanmaz.",
     "- **Fişler**: fişin fotoğrafını çek ya da ilet; Aloiz onu okur (1 Lojzík), kaydeder ve garanti bitmeden önce hatırlatır.",
     "- **Abonelikler**: ne kadar ödediğin, sonraki ödemenin tarihi ve ne zaman iptal edeceğin. Enerji faturaları da buraya girer.",
     "**Fişler** her ücretli planda, **Giderler** ve **Abonelikler** Aile planından itibaren vardır."
    ]
   },
   {
    "id": "auto",
    "q": "Araba modülü ne yapar?",
    "a": [
     "Servisi, muayeneyi, yağı ve lastikleri hatırlar, tarihleri takip eder ve arabanın sana kaça mal olduğunu hesaplar. Servis faturasının veya muayene raporunun fotoğrafını çekmen ya da her şeyi elle yazman yeterli. alt çubukta ya da çubuğu yukarı çekince bulursun. Aile planından itibaren dahildir.",
     "**Tüketim** bölümünde yakıt alımını veya şarjı yazarsın ya da istasyon fişini gönderirsin. İki tam dolum ve kilometreden tüketimi ve 1 km başına yakıt maliyetini hesaplarım."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Çocukların ders programını Aloiz’e nasıl eklerim?",
    "a": [
     "Bugün ekranında aşağıdaki **Bugün**’e bir kez daha dokun ve çekmecede **Ders programı**’nı aç ve çocuğu seç. Programı bağlı Bakaláři, EduPage veya Škola OnLine’dan indiririm (Lojzík harcamadan, vekil ve iptal edilen derslerle), fotoğraftan veya PDF’den okurum (1 Lojzík) ya da sen elle girersin.",
     "Kimin ne zaman başlayıp bitirdiğini ve şimdi hangi dersin olduğunu görürsün. Derse ne götürüleceğini yaz, önceki akşam hatırlatırım. Bugün veya yarın için başlangıç ya da bitiş değişirse haber veririm (yalnızca okuldan indirilen programda). Çocuğuna resim olarak gönderirsin.",
     "Sınavı veya ödevi **+** ile de ekleyebilirsin: ekran görüntüsü, fotoğraf veya mesaj ekle, ben de Ders programı’nda doğru derse yazayım (1 Lojzík).",
     "**Ders programı** Aile planından itibaren dahildir."
    ]
   },
   {
    "id": "navyky",
    "q": "Alışkanlıklar nasıl çalışır?",
    "a": [
     "Bugün ekranında aşağıdaki **Bugün**’e bir kez daha dokun ve çekmecede **Alışkanlıklar**’ı aç. **+** ile yenisini eklersin: **Yap** (spor, kitap), **Miktar** (8 bardak su) veya **Azalt** (tatlı haftada en fazla iki kez). Günleri ya da haftada kaç kez olacağını, istersen hatırlatma saatini de seçersin. Bildirimde Tamam’a dokunman yeter. **Yapma** ile bir süre yapmak istemediğin şeyi takip edersin, örneğin bir ay tatlı almamak, ve yalnızca olmadığı günü kaydedersin.",
     "Her gün sadece işaretlersin. Alışkanlıkta başarı oranını, en uzun seriyi ve ayı gün gün, **≡** menüsünde yıllık özeti de görürsün. Hastalık günleri sayılmaz, tatili de **Günleri sayma** ile atlarsın. **+** içine veya WhatsApp’tan “bugün spor yaptım” da yazabilirsin, ben kaydederim (1 Lojzík). Yenisini de aynı şekilde eklersin, örneğin “alışkanlık: haftada üç kez spor yapmak”.",
     "Çocuklar için de alışkanlık tutabilir, Harçlık’ta tamamlanan hafta için ödül ekleyebilirsin (Harçlık, Aile planından itibaren var). Bugün ekranında yalnızca o gün için alışkanlık olduğuna dair kısa bir not vardır. **Alışkanlıklar**, Standart’tan başlayarak her ücretli planda var."
    ]
   },
   {
    "id": "kapesne",
    "q": "Harçlık ve Baba Bankası nasıl çalışır?",
    "a": [
     "Bugün ekranında aşağıdaki **Bugün**’e bir kez daha dokun ve çekmecede **Harçlık**’ı aç ve çocuğun ne kadar, ne zaman alacağını ayarla. Ödeme günü sabah hatırlatırım, sen yalnızca Öde’ye dokunursun. Paranın nerede duracağını sen seçersin. **Eline**: çocuk alır. **Kasaya**: sende durur, ne için verdiğini yazarsın. **Bankaya** (Baba Bankası): sende durur, üstüne faiz de verirsin. Faizi sen belirlersin: her gün bakiyeden hesaplanır, haftalık ya da aylık eklenir ve o da faiz kazanır. Her hedef için ne kadar süre kaldığını gösteririm.",
     "Bankada para bir süreliğine daha yüksek faizle kilitlenebilir (Vadeli hesap). **Çocuğa göster** ebeveyn düğmelerini gizler, telefonu çocuğa verebilirsin. Para yalnızca yazılıdır, gerçeği sende kalır. **Harçlık**, Aile planından itibaren dahildir.",
     "**İş karşılığı ödül** de ekleyebilirsin. Çocuk işi yapar, sen Tamam’a dokunursun ve ödül bir sonraki harçlığa eklenir ya da hemen ödersin. **Çocuk için bağlantı** ile çocuk birikimini, hedeflerini ve işlerini kendi telefonunda, hesap olmadan görür. Bağlantıyı istediğin zaman iptal edebilirsin."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Mağaza kartlarımı Aloiz’de tutabilir miyim?",
    "a": [
     "Evet. **Alışveriş**’i aç ve yukarıdan **Mağaza kartları**’na geç, kartın fotoğrafını çek ya da mağaza uygulamasından ekran görüntüsü yükle; barkodu veya QR kodu ben alırım. Numarayı elle de yazabilirsin. Kasada kartı açıp kodu okutursun, çekmese bile çalışır.",
     "İstediğin kadar kart ekleyebilirsin, ücretsiz. Kartları yalnızca sen görürsün, ailen görmez. Bir mağaza uygulamasındaki kodu düzenli olarak değiştiriyorsa kayıtlı kart orada çalışmaz."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Süre takibi ne yapar?",
    "a": [
     "Bugün ekranında aşağıdaki **Bugün**’e bir kez daha dokun ve çekmecede **Süre takibi**ni aç ve kimlik, pasaport ya da ehliyetin ne zamana kadar geçerli olduğunu veya kontrol, diş hekimi ya da aşı zamanını yaz. Çocuklar ve yetişkinler için çalışır. Zamanında senin için bir görev hazırlarım. Tarihi belgenin fotoğrafından da okuyabilirim (1 Lojzík); fotoğrafı ve belge numarasını kaydetmem.",
     "Sağlık tarihlerini yalnızca onayınla kaydederim, onayını istediğin zaman geri çekebilirsin. Salt okunur erişimi olan bakıcı veya büyükanne bu modülü görmez. **Süre takibi** Aile planından itibaren dahildir.",
     "Ev tarihlerini de takip ederim: konut sigortası, kombi bakımı, baca temizliği ve kontroller. Görevi işaretlediğinde bir sonraki tarihi sorarım."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Doğum günlerini ve yıl dönümlerini nasıl eklerim?",
    "a": [
     "**Takvim**i aç, ≡ menüsüne dokun ve **Doğum günleri**ni seç. Düzenlemek için bir isme dokun ya da Doğum günleri ve yıl dönümleri ekranında ≡ menüsüne dokunup kişi dosyasından yüklemek için **Kişilerden doğum günleri**ni seç. Her yıl hatırlatırım, yılı yazarsan kaç yıl olduğunu da gösteririm. Günleri gruplara ayırabilir, bir grubu ailenin mi yoksa yalnızca senin mi göreceğini seçebilirsin. Ücretsizdir. Her kişi için **Hediyeyi hatırlat**ı açabilirsin; birkaç gün önceden görev oluştururum, hediye fikirlerini de yıl boyunca yazabilirsin. Çocukların doğum tarihini aile ayarlarından ekle. Fikri en hızlı ekleme ekranındaki **Hediye** simgesiyle yazarsın, doğum gününü bilmediğin biri için bile."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Yalnızca bir çocuğun şeylerini nasıl görürüm?",
    "a": [
     "Bugün, Takvim ve Görevler ekranlarında üstteki menüden aile üyesini seç."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Bir görev kimin için olabilir?",
    "a": [
     "Belirli bir üye için, **Ebeveynler** için (tüm yetişkinler görür), **Çocuklar** için veya **Tüm aile** için."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Görmek istemediğimi nasıl gizlerim?",
    "a": [
     "«Tarihsiz», «Son tarih», «Yarın için hazırla» kartı ve tek tek aylarda o bölümü gizleyen bir göz simgesi var."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Görünüm sıkıştırılabilir mi veya karanlığa alınabilir mi?",
    "a": [
     "Evet. Ayarlar > Görünüm: **Ferah / Sıkışık** ve **Gündüz / Gece**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Okul sistemlerini bağlama",
  "items": [
   {
    "id": "skoly",
    "q": "Hangi okul sistemlerini bağlayabiliyorsun?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** ve anaokulları için **Twigsee**. Başkalarını da (ör. Edookit) hazırlıyoruz. Şimdilik bunlar Çekya ve Slovakya’da kullanılan sistemlerdir."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Bir okul sistemini nasıl bağlarım?",
    "a": [
     "Menü ≡ > Ayarlar > **Okul sistemleri** > Bağla. Sistemi seç, okulu bul (Bakaláři’de şehre göre) ve okul uygulamasındakiyle aynı kullanıcı adını ve şifreyi gir. Twigsee’de bunlar e-posta ve şifredir."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Aloiz okuldan neleri indirir?",
    "a": [
     "Okulun mesajlarını ve okul takvimindeki etkinlikleri (Twigsee’de panodaki gönderileri ve anaokulu etkinliklerini). Notları indirmez. Bakaláři ve EduPage ödevlerini, EduPage’den sınavları da **Ders programı** modülünde derslerin yanında gösterir."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Ne sıklıkla?",
    "a": [
     "Kendiliğinden günde birkaç kez (yaklaşık her 4 saatte bir). İstediğin zaman **Şimdi indir**’e dokunabilirsin."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Kendiliğinden kaydedilir mi?",
    "a": [
     "Hayır. Aloiz okulda ne bulursa önce onayına sunar. Her öğeyi kaydeder, düzenler veya silersin."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Okul şifrem güvende mi?",
    "a": [
     "Bakaláři’de Aloiz şifreyi saklamaz: yalnızca giriş için kullanır, sonra yalnızca şifrelenmiş bir erişim anahtarı tutar. Bir sistem kalıcı girişe izin vermiyorsa, Aloiz şifreyi şifrelenmiş olarak yalnızca sunucuda saklar. Bağlantıyı kaldırınca her şey silinir. Ayrıntılar Gizlilik politikasında."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Okul şifremi değiştirirsem ne olur?",
    "a": [
     "Aloiz sana bir bildirimle haber verir ve Ayarlar > Okul sistemleri’nde **Tekrar giriş yap** seçeneğini görürsün."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "İndirme Lojzík harcar mı?",
    "a": [
     "Bir indirme en fazla bir Lojzík tutar, o da yalnızca Aloiz içinde yeni bir şey bulursa."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Bağlantıyı nasıl iptal ederim?",
    "a": [
     "Ayarlar > Okul sistemleri > **Bağlantıyı kaldır**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Yemekhane, e-posta, WhatsApp ve takvim bağlama",
  "items": [
   {
    "id": "obedy",
    "q": "Hangi yemekhanelerle çalışıyorsun?",
    "a": [
     "**Strava.cz, iCanteen ve MobilKredit** (Çekya ve Slovakya’daki okul yemekhanesi sistemleri)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Öğle yemekleri bölümünde neler yapabilirim?",
    "a": [
     "Kimin hangi gün yemeği olduğunu, menüyü ve hesap bakiyesini görürsün. Yemekleri **sipariş edebilir, iptal edebilir veya değiştirebilirsin**. Yemekhanenin son saatinden sonra bu mümkün değildir."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Bir yemekhaneyi nasıl bağlarım?",
    "a": [
     "Bugün ekranında **Öğle yemekleri** > Yemekhane bağla’ya dokun. Sistemi seç, yemekhanenin numarasını veya adresini, kullanıcı adını ve şifreyi gir ve hesabın kime ait olduğunu seç. Birden fazla yemekhane olabilir."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Çocuk hastayken Aloiz yemekleri iptal eder mi?",
    "a": [
     "Evet. Hastalığı kaydederken **Bu günlerin yemeklerini iptal et**’i işaretle. Bir gün için son saat geçmişse veya bir yemek iade edilemeyecekse seni uyarır."
    ]
   },
   {
    "id": "email",
    "q": "Aloiz’e nasıl e-posta gönderirim?",
    "a": [
     "Aloiz’de kayıtlı adresinden **aloiz@aloiz.eu** adresine ilet. Diğer adreslerini Ayarlar > E-posta iletme’de eklersin. Her birini, Aloiz’in o adrese gönderdiği bağlantıyla onaylarsın. Kısa süre içinde kayıtlar uygulamada görünür. İletilen bir e-postadaki kişisel şeyler, e-postanın başlangıçta kime gönderildiyse ona aittir."
    ]
   },
   {
    "id": "whatsapp",
    "q": "WhatsApp’ı nasıl bağlarım?",
    "a": [
     "Ayarlar > **WhatsApp** > Bağla. WhatsApp, kod içeren hazır bir mesajla açılır; göndermen yeterli (kod bir saat geçerli). Sonra Aloiz’e fotoğraf, belge, metin ve sesli mesaj gönderir ya da doğrudan soru sorarsın. İletilen bir mesaj ve ona eklediğin metin birlikte okunur. Bağlantıyı Ayarlar’dan kaldırabilirsin."
    ]
   },
   {
    "id": "telegram",
    "q": "Telegram’ı nasıl bağlarım?",
    "a": [
     "Ayarlar > **WhatsApp, Messenger ve Telegram** > Telegram’ı bağla. Telegram, Aloiz botuyla açılır, sadece Başlat’a dokun (bağlantı bir saat geçerlidir). Sonra Aloiz’e fotoğraf, belge, metin ve sesli mesaj gönderir ya da iletirsin veya doğrudan soru sorarsın. İletilen mesaj ve ona eklediğin metin birlikte okunur. Bağlantıyı Ayarlar’dan kaldırabilirsin."
    ]
   },
   {
    "id": "kalendar",
    "q": "Kayıtları kendi takvimime (Google, iPhone, Outlook) nasıl alırım?",
    "a": [
     "Ayarlar > **Telefondaki takvim**. Ne istediğini seç: **Hepsi, yalnızca Etkinlikler veya yalnızca Görevler** (görevlerin başlığında ☐ vardır). Sonra:",
     "- **iPhone ve Mac**: iPhone ve Mac’e dokun ve Abone ol’u onayla.",
     "- **Google Takvim**: abonelik yalnızca tarayıcıda (tercihen bilgisayarda) eklenebilir. Aloiz adresi kopyalar, sen de «URL ile» alanına yapıştırırsın. Ardından takvim telefonda da görünür.",
     "İpucu: Etkinlikleri ve Görevleri ayrı ekle ve her birine farklı bir renk ver.",
     "Altında başka nelerin gönderileceğini seçersin: örneğin garanti sürelerini veya doğum günlerini kapat, alışkanlıkları veya hastalığı aç. Bu, zaten abone olduğun takvim için de geçerlidir."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Google Takvim’deki bir değişiklik neden hemen görünmedi?",
    "a": [
     "Google abone olunan takvimleri yalnızca birkaç saatte bir yeniler. Aloiz’de değişiklik hemen görünür."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Kayıtları doğrudan Google Takvim’de düzenleyebilir miyim?",
    "a": [
     "Henüz hayır, takvim salt okunurdur. Değişiklikleri Aloiz’de yap."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Takvimi dosya olarak indirebilir miyim?",
    "a": [
     "Evet: Ayarlar > Verilerim > Takvimi indir (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Aile ve paylaşım",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Aile üyelerini nasıl eklerim?",
    "a": [
     "Menü ≡ > **Aile** > Ekle. Renk, Yetişkin veya Çocuk, ad, takma adlar (çocuğa okulda nasıl seslenildiği) ve çocuklar için sınıf ve okul seç. Ne kadar çok doldurursan, Aloiz neyin kime ait olduğunu o kadar doğru anlar."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Eşimi nasıl davet ederim?",
    "a": [
     "Ayarlar > Aileyi paylaş > **Aileye davet et** > Eş veya diğer ebeveyn. Ona bağlantıyı veya QR kodunu gönder. Bağlantı 7 gün geçerlidir ve yalnızca bir kez kullanılabilir. Eşin her şeyi görür, düzenler ve başkalarını davet edebilir."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Babaanneyi veya bakıcıyı yalnızca görmesi için davet edebilir miyim?",
    "a": [
     "Evet, **Bakıcı veya büyükanne/büyükbaba**’yı seç. **Salt okuma** erişimi olur ve yalnızca seçtiğin çocukları görür."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Ortak velayet nasıl çalışır?",
    "a": [
     "**Başka bir haneden diğer ebeveyni** davet et ve ortak çocukları seç. Yalnızca bu çocukların kayıtlarını görür ve düzenlersiniz; diğer şeyler herkesin kendisinde kalır. Paylaşım istediğin zaman sonlandırılabilir; ikiniz de o ana kadar yazılanların bir kopyasını saklarsınız."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Her aile üyesinin hesabı olmalı mı?",
    "a": [
     "Hayır. Çocuklar Aloiz’de hesapsız aile üyeleri olarak bulunur. Yalnızca davet ettiğin kişilerin hesaba ihtiyacı vardır."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Aloiz’i olmayan ebeveynlere bir etkinliği nasıl gönderirim?",
    "a": [
     "Etkinliği aç > **Bağlantıyla paylaş**. Bağlantıya sahip olan herkes başlığı, tarihi, yeri, notu ve yanında getirilecekleri görür, ama çocukların adlarını görmez. Etkinliği kendi takvimine ekleyebilir. Bağlantı iptal edilebilir."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Aileden nasıl ayrılırım veya birini nasıl çıkarırım?",
    "a": [
     "Ayarlar > Aileyi paylaş > Aileden ayrıl veya üyede **Aileden çıkar**. Eklediği şeyler kalır."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Bildirimler ve hatırlatmalar",
  "items": [
   {
    "id": "upozorneni",
    "q": "Aloiz bana hangi bildirimleri gönderir?",
    "a": [
     "- **Sabah** (7:00): bugün programda ne var.",
     "- **Akşam** (19:00): yarın seni ne bekliyor ve ne hazırlaman gerekiyor.",
     "- **Etkinlikten bir gün önce** (18:00): onun için henüz halledilmeyenler.",
     "- **Pazar** (18:00): tüm haftanın özeti.",
     "- Tek tek kayıtlar için **hatırlatmalar**. Hatırlatmayı erteleyebilir, görevi hemen tamamlandı olarak işaretleyebilirsin.",
     "- E-posta, WhatsApp ve okuldan gelen **yeni kayıtlar**.",
     "Her biri Ayarlar > Bildirimler’den açılıp kapatılabilir."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Bildirimleri nasıl açarım?",
    "a": [
     "Ayarlar > Bildirimler > **Bildirimleri aç** ve tarayıcıda izin ver. İstediğin her cihazda aç. **Deneme gönder** düğmesiyle geldiklerini kontrol edersin."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Bildirimler gelmiyor. Ne yapmalıyım?",
    "a": [
     "Ayarlar > Bildirimler’de **Hiçbir şey çıkmadı mı?** seçeneğine dokun. Aloiz sana tam olarak senin telefonun veya bilgisayarın için adımları gösterir. iPhone’da Aloiz ana ekrandaki simgeden açılmış olmalıdır."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Belirli bir şey için nasıl hatırlatma kurarım?",
    "a": [
     "Kaydın düzenlemesinde **Hatırlatma**’yı seç: başlangıç saatinde, X dakika/saat önce, önceki akşam, bir hafta önce, yalnızca sabah özetinde veya özel.",
     "Bir kayda özel hatırlatma yalnızca onu ayarlayan hesaba gönderilir; sabah ve akşam özetleri ise aile üyelerinin kendi ayarlarına göre gönderilmeye devam eder."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Aloiz’e sor ve arama",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Aloiz’e neler sorabilirim?",
    "a": [
     "Takvim ve görevlerle ilgili her şeyi: «Ema’nın bir sonraki yüzme dersi ne zaman?», «Bu hafta ne ödemem gerekiyor?». Yazabilir, konuşabilir veya WhatsApp’ı kullanabilirsin. Her yanıt bir Lojzík tutar."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Eski bir kaydı veya mesajı nasıl bulurum?",
    "a": [
     "Alttaki büyütece dokun. Gelecekteki ve geçmiş kayıtlarda, yüklenen mesajlarda ve fotoğraflarda arar."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Veriler ve gizlilik",
  "items": [
   {
    "id": "data",
    "q": "Verilerimi kim görür?",
    "a": [
     "Yalnızca sen ve aileye davet ettiklerin (büyükanne ve bakıcı yalnızca onlar için seçtiğin çocukları)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Veriler nerede saklanıyor?",
    "a": [
     "AB’deki sunucularda (Frankfurt, Supabase hizmeti)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Mesajlarımı yapay zekâ mı okuyor? Onlardan öğreniyor mu?",
    "a": [
     "Bir fotoğrafı, PDF’i, metni veya e-postayı, tarihleri ve görevleri çıkarmak için yapay zekâ (Anthropic’in Claude’u) yalnızca okuma anında okur. Anthropic içeriğini modellerini eğitmek için kullanmaz."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Fotoğraflarım ve e-postalarım şifreli mi?",
    "a": [
     "Evet. E-postaların ve mesajların orijinal metnini, notlarını, fotoğrafları ve PDF’leri yalnızca senin cihazında oluşan ve onu hiç terk etmeyen bir anahtarla şifrelenmiş olarak saklarız. Başka hiç kimse, biz bile açamayız. Etkinlikler ve görevler şifrelenmez; böylece aileyle paylaşılabilir, bildirimlerde ve takvime gönderilebilir.",
     "İstisna: Fişler, Abonelikler ve Araba modüllerindeki belgeleri cihazdaki anahtarla şifrelemeyiz ve ailen de açabilsin diye sen silene kadar saklarız.",
     "Dikkat: tarayıcı verilerini silersen veya telefon değiştirirsen eski kaynakları artık açamazsın. Onlardan oluşan kayıtlar kalır."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Fotoğrafları ve e-postaları ne kadar süre saklıyorsunuz?",
    "a": [
     "Yalnızca gerektiği sürece. Bir kaynak, ondan oluşan son etkinliğin bittiği günün ertesi günü, görevlerde ise görevler tamamlanınca kendiliğinden silinir. Hiçbir şey kalmayan bir kaynak 30 gün sonra silinir. Ayrıca iletilen e-postaları Postmark hizmeti (e-postaları alır) spama karşı koruma için 45 gün saklar."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Verilerimi indirebilir miyim?",
    "a": [
     "Evet: Ayarlar > **Verilerim** > Tümünü indir (JSON) veya takvim (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Hesabımı nasıl silerim?",
    "a": [
     "Ayarlar > Hesap > **Hesabı sil**. Her şey silinir (aile, kayıtlar, fotoğraflar, e-postalar, ayarlar) ve geri alınamaz.",
     "**Dikkat:** hesabı silmek Google Play aboneliğini iptal etmez. Ücretli bir planın varsa önce Google Play > Ödemeler ve abonelikler bölümünden iptal et, yoksa ödeme alınmaya devam eder."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Politikaların tamamını nerede bulurum?",
    "a": [
     "**Gizlilik** (aloiz.eu/soukromi) ve **Kullanım koşulları** (aloiz.eu/podminky) sayfalarında."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Ne ücretsiz, ne ücretli",
  "items": [
   {
    "id": "zdarma",
    "q": "Aloiz ücretsiz mi?",
    "a": [
     "Evet. Ücretsiz olanlar: takvim, görevler, listeler, aile ve paylaşım, bildirimler, okulların, yemekhanelerin, e-postanın, WhatsApp’ın ve takvimin bağlanması, elle giriş. Yalnızca yapay zekâ kullanımı (Lojzík’ler) sınırlıdır.",
     "Ücretli planlara şu modüller dahildir: **Fişler ve Alışkanlıklar** (her plan) ve **Giderler, Abonelikler, Araba, Günlük, Harçlık, Ders programı ve Süre takibi** (Aile planından itibaren).",
     "**Mağaza kartları** ile **doğum günleri ve yıl dönümleri** de ücretsizdir."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Neden şu anda tüm modüller bana ücretsiz?",
    "a": [
     "Şu anda Aloiz’i test ediyoruz, bu yüzden **05.01.2027 tarihine kadar** ücretli olanlar dahil tüm modüller herkese ücretsiz. Sonra planlar geçerli olur. Kaydettiklerini ödeme yapmadan da okumaya devam edebilirsin. Lojzík sayısı bununla değişmez."
    ]
   },
   {
    "id": "lojzici",
    "q": "Lojzík’ler nedir?",
    "a": [
     "Bir Lojzík, yapay zekânın bir kullanımıdır: bir fotoğrafın, belgenin, metnin, sesli mesajın veya e-postanın okunması ya da bir sorunun yanıtlanması. **Her ay 4 Lojzík** ücretsiz alırsın. Kullanılmayan aylık Lojzík’ler ay sonunda sona erer. Kaç tane kaldığını ve yapay zekânın neler üzerinde çalıştığını Ayarlar > Planlar ve Lojzík’ler’de görürsün."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Ne Lojzík sayılmaz?",
    "a": [
     "Elle giriş ve düzenlemeler, Aloiz’in hiçbir şey bulmadığı bir okul indirmesi ve bir şeyin soru mu yoksa yeni bir kayıt mı olduğunu anlama."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Lojzík’lerim biterse ne olur?",
    "a": [
     "Aloiz yapay zekâ olmadan çalışmaya devam eder: diğer her şey çalışır, yalnızca yeni kayıtları elle eklersin. İletilen e-postalar okunmadan Arşiv’e kaydedilir, okul mesajları bekler. Yeni Lojzík’ler bir sonraki ayın başında gelir. **Ayarlar > Planlar ve Lojzík’ler** bölümünden (Google Play’deki Aloiz uygulamasında) ek Lojzík de alabilir ya da daha üst bir plana geçebilirsin."
    ]
   },
   {
    "id": "tarify",
    "q": "Ücretli planlar neler?",
    "a": [
     "Planları Google Play’deki Aloiz uygulamasında **Ayarlar > Planlar ve Lojzík’ler** bölümünden satın alırsın. Plan, aynı hesapla giriş yaptığın her yerde, web’de ve iPhone’da da geçerli olur.",
     "- **Ücretsiz**: 0 CZK, ayda 4 Lojzík",
     "- **Standart**: aylık 49 CZK veya yıllık 490 CZK, ayda 25 Lojzík (yalnızca senin için)",
     "- **Aile**: aylık 89 CZK veya yıllık 890 CZK, ayda 50 Lojzík (tüm aile için)",
     "- **Aile+**: aylık 199 CZK veya yıllık 1.990 CZK, ayda 500 Lojzík (tüm aile için, günde en fazla 20 Lojzík adil kullanım korumasıyla)",
     "**Tanıtım kampanyası:** **30.06.2027**’ye kadar abone olan herkes ilk ayı fiyatın dörtte birine öder: Standart 12 CZK, Aile 22 CZK, Aile+ 50 CZK. Aylık abonelik için, her yeni abone için bir kez geçerlidir. İkinci aydan itibaren normal fiyatı ödersin.",
     "Fiyatlara KDV dahildir. Yıllık ödeme = 2 ay ücretsiz. Plandaki Lojzík’ler her ay yenilenir ve kullanılmayanlar ay sonunda sona erer. Aile+’da adil kullanım koruması kimsenin yapay zekâyı kötüye kullanmamasını sağlar: aile bir günde en fazla 20 Lojzík kullanabilir, ertesi gün yine 20, ta ki aylık 500 Lojzík bitene kadar. Normal aile kullanımında buna takılmazsın.",
     "**Her ücretli planla gelen bonus: Fişler ve garanti takibi.** Fişin fotoğrafını çek ya da ilet; Aloiz onu kaydeder, harcamalarını toplar ve garanti bitmeden bir ay önce sana hatırlatır. Bir fişi okumak bir Lojzík’tir. Aile ve Aile+ planlarında Fişler tüm ailede vardır. Plan sona erdiğinde kayıtlı fişlerini okumaya devam edersin, yalnızca Aloiz yenilerini artık okumaz.",
     "**Her ücretli planda Alışkanlıklar.** Spor, kitap ya da daha çok su: Aloiz hatırlatır, sen işaretler ve nasıl gittiğini görürsün. İşaretlemek Lojzík harcamaz.",
     "**Aile planından itibaren Giderler’in tamamı.** Ne kadar girdiğini, ne kadar çıktığını ve neye gittiğini tek yerde görürsün. Aboneliklerin (Netflix) ve düzenli ödemelerin (enerji, telefon) ayrı toplamları vardır. Giderler fişlerden ve ödenen görevlerden gelir; kalanını elle eklersin ya da CSV veya PDF banka ekstresi yüklersin. Hazır kategorilere kendininkileri ekleyebilirsin. Bir ekstre Aile planında en fazla 500 hareket ve 60 sayfa, Aile+ planında en fazla 1.500 hareket ve 100 sayfa olabilir."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Lojzík’ler aileyle paylaşılır mı?",
    "a": [
     "Standart planında Lojzík’ler yalnızca ödeme yapan hesap içindir. Aile ve Aile+’da ailedeki tam erişimli tüm yetişkinler tek bir ortak havuzu paylaşır. Büyükanne ve bakıcı (salt okuma) yapay zekâyı kullanmaz. Ortak velayetteki ikinci hanenin kendi planı vardır."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Abonelik olmadan Lojzík satın alabilir miyim?",
    "a": [
     "Evet, Google Play’deki Aloiz uygulamasında tek seferlik **39 CZK’ye 10 Lojzík**. Satın alınan Lojzík’lerin **süresi dolmaz**. Aloiz önce aylık Lojzík’leri, ancak sonra satın alınanları kullanır."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Nasıl ödenir ve aboneliği nasıl iptal ederim?",
    "a": [
     "Google Play üzerinden. Abonelik sen iptal edene kadar **otomatik olarak yenilenir** (aylık her ay, yıllık her yıl). İstediğin zaman Google Play > Ödemeler ve abonelikler bölümünden iptal edebilirsin. Planın ödenen dönemin sonuna kadar geçerli kalır, ardından Ücretsiz’e geçersin ve verilerini kaybetmezsin. Başka bir plana **Ayarlar > Planlar ve Lojzík’ler** bölümünden geçebilirsin; zaten ödenmiş dönemin kalanı hesaba katılır."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Paramı geri alabilir miyim?",
    "a": [
     "Google Play satın almalarının iadesini Google kendi kurallarına göre yönetir. Satın almadan sonraki 48 saat içinde doğrudan Google Play’den isteyebilirsin (play.google.com > Sipariş geçmişi). Sonrasında bize yaz (≡ menüsü > Bana yaz zarfı); her talebi değerlendiririz."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Planı ödeyen kişi aileden ayrılırsa veya hesabını silerse ne olur?",
    "a": [
     "Ailedeki diğer herkes Ücretsiz’e (ayda 4 Lojzík) döner ve verilerini kaybetmez. Ancak Google Play aboneliği, ödeyen kişi onu Google Play > Ödemeler ve abonelikler bölümünden iptal edene kadar devam eder."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Ödemeyi bırakırsam verilerimi kaybeder miyim?",
    "a": [
     "Hayır. Veriler kalır, yalnızca ayda 4 Lojzík’e dönersin. Satın aldığın Lojzík’ler sende kalır."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Kayıt olmadan deneme",
  "items": [
   {
    "id": "zkouska",
    "q": "Aloiz’i kayıt olmadan deneyebilir miyim?",
    "a": [
     "Evet. aloiz.vercel.app’i açman yeterli, doğrudan uygulamanın içindesin. Her şeye bakabilirsin ve **Aloiz bir kez ücretsiz olarak bir fotoğrafı veya mesajı okur**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Denemede ne çalışır, ne çalışmaz?",
    "a": [
     "Denemede daha küçük bir mesaj gönderebilirsin: 1 fotoğraf, en fazla 1,5 MB’lık bir PDF veya en fazla 4.000 karakterlik metin. Bildirimler, aile, okul, yemekler, WhatsApp ve diğer özellikler yalnızca kayıttan sonra çalışır."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Denediklerime ne olur?",
    "a": [
     "Kayıt olduktan sonra her şey kalır. Kayıt olmazsan denediklerin, yüklenen görseller ve belgeler dahil, denemenin başlangıcından itibaren 24 saat içinde kendiliğinden silinir. Denemeyi Ayarlar’dan hemen bitirip silebilirsin."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Nasıl kayıt olurum?",
    "a": [
     "**Kayıt ol**’a (veya Ücretsiz kayıt ol’a) dokun ve Google veya e-postayla devam et. Kayıt ücretsizdir ve ayda 4 Lojzík alırsın."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Zaten bir hesabım var. Deneme ona aktarılır mı?",
    "a": [
     "Hayır. Deneme sırasında mevcut bir hesaba giriş yaparsan, denediklerin ona aktarılmaz."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Hesap ve giriş",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Nasıl giriş yaparım?",
    "a": [
     "Google ile veya e-postayla: adresini yazar ve gelen bağlantıya dokunursun. Hatırlaman gereken bir şifre yok."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Bağlantı gelmedi.",
    "a": [
     "Spam veya promosyonlar klasörüne bak. Bir dakika sonra yeni bir bağlantı gönderebilirsin."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Dili nasıl değiştiririm?",
    "a": [
     "Menü ≡’nün altında (dünya simgesi) veya Ayarlar > Dil’de. Yeni okunan kayıtlar ve bildirimler de seçilen dilde olur."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Bir hatayı nasıl bildiririm veya fikir gönderirim?",
    "a": [
     "Menü ≡’nün altında **Bana yaz** zarfına dokun veya support@aloiz.eu adresine yaz. Her mesajı okuyoruz."
    ]
   }
  ]
 }
];
export default FAQ;
