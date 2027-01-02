// Časté otázky – id (indonéština, překlad 23. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Apa itu Aloiz dan apa yang bisa dilakukannya",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Apa itu Aloiz?",
    "a": [
     "Aloiz adalah asisten untuk urusan sekolah dan keluarga. Kirimkan foto surat, screenshot, email dari sekolah, pesan, atau pesan suara, dan Aloiz memilah apa yang akan terjadi dan kapan, siapa harus ke mana, dan apa yang perlu dibereskan. Semuanya ditulis ke kalender dan daftar tugas untuk seluruh keluarga."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Untuk siapa Aloiz?",
    "a": [
     "Untuk orang tua yang anaknya di TK dan di sekolah, serta untuk semua yang membantu: pasangan, nenek, kakek, atau pengasuh. Aloiz juga bisa dipakai untuk pengasuhan bergantian."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Catatan apa saja yang dibuat Aloiz?",
    "a": [
     "Hanya dua jenis, supaya sederhana:",
     "- **Acara** = apa yang berlangsung, siapa harus ada di mana dan kapan (renang, pentas sekolah, rapat). Tanpa jam, acara berlangsung sepanjang hari, dan bisa juga beberapa hari.",
     "- **Tugas** = apa yang perlu dibereskan (tanda tangan, bayar, bawa, beli, antar). Tugas punya hari tertentu (“Pada hari itu”), tenggat (“Paling lambat”), atau tanpa tanggal.",
     "Contoh: “hari Senin jam 5 antar Bima renang” = acara Renang untuk Bima + tugas Antar untukmu."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Apa lagi yang bisa dilakukannya?",
    "a": [
     "- Menemukan pembayaran di undangan dan menyiapkan **kode QR** untuk aplikasi bank (Ceko dan Slowakia).",
     "- Mengenali **pengambilan paket** serta menyimpan kurir, nomor paket, dan kodenya.",
     "- Menjaga dari **duplikat, perubahan, pembatalan, dan bentrok** (dua hal di waktu yang sama).",
     "- **Anak sakit**: mencatat sakitnya dengan sekali ketuk, menyiapkan surat izin untuk disalin, dan membatalkan makan siang di kantin yang terhubung.",
     "- **Libur sekolah dan hari libur nasional** sesuai distrik anak (Ceko dan Slowakia).",
     "- **Tanya Aloiz**: “Kapan Naya les renang lagi?”, “Minggu ini aku harus bayar apa?” (juga lewat suara atau WhatsApp).",
     "- Berfungsi **juga tanpa sinyal** (menampilkan kondisi terakhir dan mengirim perubahan nanti).",
     "- Menguasai 15 bahasa."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Apakah aku harus memasang sesuatu?",
    "a": [
     "Tidak. Aloiz berjalan di browser di aloiz.vercel.app. Di ponsel, tambahkan ke layar utama (di Safari Bagikan > Tambah ke Layar Utama, di Chrome menu > Tambahkan ke Layar utama), lalu Aloiz berfungsi seperti aplikasi. Untuk Android, Aloiz juga akan segera ada di Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Apakah berfungsi di iPhone dan Android? Dan di komputer?",
    "a": [
     "Ya, di semua perangkat dengan browser modern. Di iPhone, notifikasi hanya berfungsi kalau kamu membuka Aloiz dari ikon di layar utama."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Menambah catatan",
  "items": [
   {
    "id": "pridani",
    "q": "Bagaimana cara menambah catatan?",
    "a": [
     "Ketuk **Tambah** lalu pilih:",
     "- **Ambil foto** – surat, papan pengumuman, buku tulis (hingga 3 foto sekaligus),",
     "- **Unggah** – gambar, screenshot, PDF, atau Word (.docx),",
     "- **Teks sendiri** – tempel pesan yang disalin,",
     "- **Pesan suara** – ketuk mikrofon lalu ucapkan (“Bima ke dokter gigi hari Rabu jam sepuluh”),",
     "- **Isi manual** – isi formulirnya sendiri, tanpa AI.",
     "Satu kalimat cukup: “ulang tahun nenek 14 Maret”, “Ema demam, di rumah sampai Jumat”, “KTP-ku berlaku sampai Mei”, “Kuba ingin Lego”, “Ema dapat 50 ribu”, atau “formulirnya sudah kuserahkan”. Setelah ditambahkan, di bagian atas kutunjukkan **ke modul mana** aku mencatatnya, dan kamu bisa membukanya dengan satu ketukan."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Apa itu kolom “Konteks tambahan”?",
    "a": [
     "Catatan opsional untuk Aloiz, mis. “Ini hanya soal Naya” atau “Kami sudah bayar”. Catatan ini lebih diutamakan daripada isi pesannya."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Apakah aku harus menyetujui setiap catatan?",
    "a": [
     "Tidak. Di **Setelan**, pilih secara terpisah untuk setiap jenis apakah Aloiz menambahkannya tanpa titik, menandainya dengan titik sampai pertama kali kamu buka, atau menunggu persetujuanmu. Pilihan yang sudah ada tetap berlaku. Item dari aplikasi sekolah selalu menunggu persetujuan."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Bagaimana Aloiz tahu ini untuk siapa?",
    "a": [
     "Dari nama, nama panggilan, kelas, dan sekolah yang kamu isi untuk anggota keluarga. Kalau tidak bisa mengenalinya, Aloiz memberikan catatan itu kepadamu (“Aku”) dan kamu bisa memindahkannya."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Bisakah aku membagikan foto langsung dari galeri atau dari Messenger?",
    "a": [
     "Bisa. Di galeri atau aplikasi lain, ketuk **Bagikan > Aloiz**, tambahkan konteks kalau mau, lalu kirim. Aloiz membacanya di latar belakang dan memberi tahu berapa item yang ditambahkan. (Di Android, kalau Aloiz sudah ditambahkan ke layar utama atau dipasang dari Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Bisakah aku mengirim pesan lewat email atau WhatsApp?",
    "a": [
     "Bisa, lihat bagian tentang menghubungkan kantin, email, WhatsApp, dan kalender."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Sepanjang apa pesan yang bisa dibaca Aloiz?",
    "a": [
     "Paling banyak 3 foto sekaligus, PDF hingga 5 halaman dan 3 MB, atau teks hingga 8.000 karakter. Untuk yang lebih panjang, kirim bagian yang ada tanggalnya saja."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Apa arti “X hari sebelumnya” di sebuah pesan?",
    "a": [
     "Kalau sekolah menulis, misalnya, “kumpulkan formulir 3 hari sebelumnya”, Aloiz memberi tugas itu tanggal 3 hari sebelum acaranya."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Apakah Aloiz mengenali acara berulang?",
    "a": [
     "Ya: setiap hari, minggu, 2 minggu, bulan (misalnya setiap Selasa pertama atau Jumat terakhir), dan tahun. Kamu juga bisa mengatur pengulangannya secara manual, termasuk “Ulangi sampai”."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Mengedit, menghapus, menandai selesai",
  "items": [
   {
    "id": "uprava",
    "q": "Bagaimana cara mengedit catatan?",
    "a": [
     "Ketuk di mana saja pada baris catatan. Layar edit akan terbuka, dan di sana kamu bisa mengubah judul, jenis, untuk siapa, tanggal, waktu, tempat, pengulangan, pengingat, dan catatannya. Lalu ketuk **Simpan**."
    ]
   },
   {
    "id": "mazani",
    "q": "Bagaimana cara menghapus catatan?",
    "a": [
     "Ada dua cara:",
     "- **Geser barisnya ke samping** (kiri atau kanan) lalu konfirmasi penghapusannya.",
     "- Atau buka catatannya dan ketuk **Hapus item** di bagian bawah.",
     "Tepat setelah menghapus, kamu bisa mengetuk **Urungkan**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Aku tidak sengaja menghapus sesuatu. Bisakah dikembalikan?",
    "a": [
     "Bisa. Catatan yang dihapus tetap ada di **Sampah** selama 30 hari (menu ≡ > Sampah). Ketuk **Pulihkan**. Setelah 30 hari, catatannya hilang dengan sendirinya."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Bagaimana cara menghapus satu tanggal saja dari acara berulang?",
    "a": [
     "Saat kamu menghapus acara berulang, Aloiz bertanya apakah yang dihapus hanya hari itu atau seluruh acara berulangnya."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Bagaimana cara menandai tugas selesai?",
    "a": [
     "Ketuk lingkaran di samping tugas. Tugasnya pindah ke **Selesai** (dengan pilihan Urungkan). Di layar edit tugas juga ada sakelar **Selesai**. Untuk tugas berulang, hanya tanggal itu yang ditandai selesai."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Di mana tugas yang sudah selesai dan bagaimana cara mengembalikannya?",
    "a": [
     "Di layar **Tugas**, ketuk **Selesai** di bagian bawah (atau di kartu anggota keluarga). Ketuk lingkarannya untuk mengembalikan tugas. Tombol **Hapus yang selesai** akan menghapusnya."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Di mana aku bisa melihat asal sebuah catatan?",
    "a": [
     "Di layar edit catatan, ketuk **Sumber** di kanan atas. Kamu akan melihat foto, email, atau teks aslinya dan semua yang dihasilkan darinya. Kalau ada yang salah dibaca Aloiz, ketuk **Baca ulang**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Mengapa di sumber tertulis “Sumber ini terenkripsi”?",
    "a": [
     "Pesan dan foto asli dienkripsi dengan kunci yang hanya ada di perangkat tempat kamu mengunggahnya (lihat bagian tentang data dan privasi). Karena itu, kamu tidak bisa membukanya di ponsel atau browser lain. Catatannya sendiri (acara dan tugas) terlihat di mana saja."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Bagaimana cara menghapus anggota keluarga?",
    "a": [
     "Setelan > Keluarga > ketuk anggotanya > hapus. Catatannya ikut terhapus. Kalau seseorang tercatat dua kali di keluarga, gunakan **Gabungkan dengan…** dan catatannya akan pindah ke salah satunya."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Daftar dan layar",
  "items": [
   {
    "id": "seznamy",
    "q": "Daftar dan tampilan apa saja yang ada di Aloiz?",
    "a": [
     "- **Hari ini** – apa yang ada hari ini, kartu **Siap-siap untuk besok**, tugas yang tenggatnya dekat (3 hari atau kurang), dan di bawahnya, hari demi hari, **Hari-hari berikutnya**. Menggulir ke bawah akan memuat minggu-minggu selanjutnya.",
     "- **Kalender** – ringkasan bulanan. Ketuk sebuah hari untuk melihat isinya dan menambahkan catatan.",
     "- **Tugas** – semua tugas yang belum selesai: pada hari tertentu, dengan tenggat (“Ada tenggat”), dan **Tanpa tanggal**. Pilih anggota keluarga di bagian atas.",
     "- **Belanja** – daftar belanja, ada di bilah bawah, atau dengan menarik bilah itu ke atas. Tugas seperti “Beli baju renang” terkumpul sendiri di sini, dan kamu bisa menambahkan barang lain secara manual.",
     "- **Siap-siap untuk besok / Perlu dibereskan** – apa yang perlu dikemas atau disiapkan untuk besok. Centang yang sudah beres.",
     "- **Selesai** – tugas yang sudah selesai.",
     "- **Perlu diperiksa** – catatan dengan titik yang belum kamu periksa.",
     "- **Kartu anggota keluarga** – apa yang menantinya minggu ini dan 3 minggu ke depan, beserta tugasnya. Ringkasannya bisa disalin dan dikirim ke orang tua yang satu lagi.",
     "- **Makan siang** – siapa yang punya pesanan makan siang di hari apa (kalau kamu menghubungkan kantin).",
     "- **Arsip** – semua foto, file, dan email yang pernah dibaca Aloiz, per bulan.",
     "- **Sampah** – catatan yang dihapus dalam 30 hari terakhir.",
     "- **Cari** – kaca pembesar di bagian bawah: mencari di catatan dan pesan yang diunggah."
    ]
   },
   {
    "id": "kronika",
    "q": "Apa itu Jurnal?",
    "a": [
     "Buku harian keluarga atau pribadi, hari demi hari. Simpan foto dan beberapa kata untuk satu hari supaya bisa kamu kenang lagi nanti. Ada di bilah bawah, atau dengan menarik bilah itu ke atas.",
     "Buku harian pribadi hanya bisa kamu lihat sendiri, sedangkan yang keluarga dilihat oleh orang yang kamu pilih. Kamu bisa mengimpor catatan dari aplikasi Day One dan mengunduh seluruh Jurnal.",
     "Mulai paket Keluarga kamu punya satu buku harian pribadi dan satu keluarga, dengan satu foto per catatan. Di paket Keluarga+ buku hariannya sebanyak yang kamu mau dan sampai 5 foto per catatan."
    ]
   },
   {
    "id": "vydaje",
    "q": "Apa yang bisa dilakukan Keuangan, Struk, dan Langganan?",
    "a": [
     "Di layar Hari ini, ketuk **Hari ini** di bawah sekali lagi, lalu di laci buka **Keuangan**. Di satu tempat kamu melihat berapa yang masuk ke keluarga, berapa yang keluar, dan untuk apa. Rekening koran diunggah dalam CSV atau PDF; tidak ada yang terhubung ke bank.",
     "- **Struk**: foto atau teruskan struk, lalu Aloiz membacanya (1 Lojzík), menyimpannya, dan mengingatkanmu sebelum garansi habis.",
     "- **Langganan**: berapa yang kamu bayar, kapan pembayaran berikutnya, dan kapan harus berhenti. Tagihan energi juga masuk di sini.",
     "**Struk** ada di setiap paket berbayar; **Keuangan** dan **Langganan** mulai paket Keluarga."
    ]
   },
   {
    "id": "auto",
    "q": "Apa yang bisa dilakukan modul Mobil?",
    "a": [
     "Modul ini mengingat servis, inspeksi, oli, dan ban, menjaga tanggalnya, dan menghitung berapa biaya mobilmu. Cukup foto nota bengkel atau laporan inspeksi, atau catat semuanya secara manual. Ada di bilah bawah, atau dengan menarik bilah itu ke atas. Termasuk mulai paket Keluarga.",
     "Di bagian **Konsumsi** kamu mencatat pengisian bensin atau daya, atau mengirim nota dari SPBU. Dari dua pengisian penuh dan kilometernya aku menghitung konsumsi dan biaya bahan bakar per 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Bagaimana memasukkan jadwal pelajaran anak ke Aloiz?",
    "a": [
     "Di layar Hari ini, ketuk **Hari ini** di bawah sekali lagi, lalu di laci buka **Jadwal pelajaran** dan pilih anak. Aku mengunduhnya dari Bakaláři, EduPage, atau Škola OnLine yang terhubung (tanpa Lojzík, termasuk guru pengganti dan pelajaran yang dibatalkan), membacanya dari foto atau PDF (1 Lojzík), atau kamu mengisinya sendiri.",
     "Kamu melihat kapan tiap anak mulai dan selesai serta pelajaran apa sekarang. Tulis barang yang perlu dibawa untuk suatu pelajaran, aku ingatkan malam sebelumnya. Jika jam mulai atau selesai untuk hari ini atau besok berubah, aku beri tahu (hanya untuk jadwal yang diunduh dari sekolah). Kirim ke anakmu sebagai gambar.",
     "Ulangan atau PR juga bisa ditambahkan lewat **+**: masukkan tangkapan layar, foto, atau pesan, dan aku mencatatnya di Jadwal pelajaran pada pelajaran yang tepat (1 Lojzík).",
     "**Jadwal pelajaran** tersedia mulai paket Keluarga."
    ]
   },
   {
    "id": "navyky",
    "q": "Bagaimana cara kerja Kebiasaan?",
    "a": [
     "Di layar Hari ini, ketuk **Hari ini** di bawah sekali lagi, lalu di laci buka **Kebiasaan**. Lewat **+** kamu menambah yang baru: **Lakukan** (olahraga, membaca), **Jumlah** (8 gelas air), atau **Kurangi** (makanan manis paling banyak dua kali seminggu). Pilih harinya atau berapa kali seminggu, dan jam pengingat kalau mau. Di notifikasi cukup ketuk Selesai. Lewat **Hindari** kamu mengawasi hal yang untuk sementara tidak mau dilakukan, misalnya sebulan tidak membeli makanan manis, dan hanya mencatat hari saat gagal.",
     "Setiap hari kamu tinggal centang. Di kebiasaan kamu melihat tingkat keberhasilan, rangkaian terpanjang, dan bulan per hari, lalu di menu **≡** juga ringkasan tahunan. Hari sakit tidak dihitung, dan liburan bisa dilewati lewat **Jangan hitung hari**. Kamu juga bisa menulis “hari ini aku olahraga” di **+** atau WhatsApp dan aku catat (1 Lojzík). Kebiasaan baru juga bisa dibuat begitu, misalnya “kebiasaan: olahraga tiga kali seminggu”.",
     "Kamu juga bisa mencatat kebiasaan anak dan menambahkan hadiah untuk seminggu penuh di Uang saku (Uang saku mulai paket Keluarga). Di Hari ini hanya ada keterangan singkat bahwa ada kebiasaan untuk hari itu. **Kebiasaan** ada di setiap paket berbayar, mulai Standar."
    ]
   },
   {
    "id": "kapesne",
    "q": "Bagaimana cara kerja Uang saku dan Bank Ayah?",
    "a": [
     "Di layar Hari ini, ketuk **Hari ini** di bawah sekali lagi, lalu di laci buka **Uang saku** lalu atur berapa dan kapan anak menerimanya. Pada hari pembayaran aku ingatkan pagi harinya, kamu tinggal ketuk Bayar. Kamu memilih di mana uangnya disimpan. **Langsung diberikan**: anak membawanya. **Ke brankas**: uang ada padamu dan kamu catat untuk apa diberikan. **Ke bank** (Bank Ayah): uang ada padamu dan kamu beri bunga. Bunganya kamu yang tentukan: dihitung tiap hari dari saldo, ditambahkan tiap minggu atau bulan, lalu ikut berbunga. Untuk tiap target aku tunjukkan berapa lama lagi tercapai.",
     "Di bank, uang bisa dikunci sementara dengan bunga lebih tinggi (Deposito berjangka). **Tunjukkan ke anak** menyembunyikan tombol orang tua, jadi kamu bisa memberikan ponselnya. Uangnya hanya dicatat, yang asli tetap padamu. **Uang saku** tersedia mulai paket Keluarga.",
     "Kamu juga bisa menambahkan **Hadiah untuk tugas**. Anak mengerjakan tugas, kamu ketuk Selesai, lalu hadiahnya ditambahkan ke uang saku berikutnya, atau langsung kamu bayar. Lewat **Tautan untuk anak**, anak bisa melihat tabungan, target, dan tugasnya di ponselnya sendiri tanpa akun. Tautan bisa dibatalkan kapan saja."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Bisakah aku menyimpan kartu pelanggan toko di Aloiz?",
    "a": [
     "Bisa. Buka **Belanja** dan pilih **Kartu pelanggan** di atas, foto kartunya atau unggah tangkapan layar dari aplikasi toko, lalu aku ambil barcode atau kode QR-nya. Nomornya juga bisa kamu ketik. Di kasir, buka kartunya dan biarkan kodenya dipindai, tanpa sinyal pun bisa.",
     "Kartunya boleh sebanyak yang kamu mau, gratis. Hanya kamu yang bisa melihatnya, keluarga tidak. Kalau toko rutin mengganti kode di aplikasinya, kartu yang disimpan tidak akan berfungsi di sana."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Apa yang bisa dilakukan Pengingat masa berlaku?",
    "a": [
     "Di layar Hari ini, ketuk **Hari ini** di bawah sekali lagi, lalu di laci buka **Pengingat masa berlaku** dan tulis sampai kapan KTP, paspor, atau SIM berlaku, atau kapan waktunya periksa kesehatan, ke dokter gigi, atau vaksin. Bisa untuk anak dan orang dewasa. Aku akan menyiapkan tugas untukmu tepat waktu. Aku juga bisa membaca tanggalnya dari foto dokumen (1 Lojzík); foto dan nomor dokumen tidak kusimpan.",
     "Tanggal kesehatan hanya kusimpan dengan persetujuanmu, yang bisa kamu cabut kapan saja. Pengasuh atau nenek dengan akses hanya baca tidak melihat modul ini. **Pengingat masa berlaku** tersedia mulai paket Keluarga.",
     "Aku juga memantau tenggat rumah: asuransi rumah, servis pemanas air, pembersihan cerobong, dan pemeriksaan. Saat kamu mencentang tugasnya, kutanyakan tanggal berikutnya."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Bagaimana cara menambahkan ulang tahun dan hari jadi?",
    "a": [
     "Buka **Kalender**, ketuk menu ≡, lalu pilih **Ulang tahun**. Ketuk nama untuk mengeditnya, atau ketuk menu ≡ di layar Ulang tahun dan hari jadi dan pilih **Ulang tahun dari kontak** untuk memuatnya dari file kontak. Aku mengingatkanmu setiap tahun, dan kalau tahunnya diisi, aku tampilkan juga jumlah tahunnya. Kamu bisa mengelompokkan hari-hari itu dan memilih apakah grupnya dilihat keluarga atau hanya kamu. Ini gratis. Untuk tiap orang kamu bisa menyalakan **Ingatkan soal hadiah**, lalu aku buatkan tugas beberapa hari sebelumnya; catat ide hadiah sepanjang tahun. Tambahkan tanggal lahir anak di pengaturan keluarga. Cara tercepat mencatat ide adalah ikon **Hadiah** di layar tambah, bahkan untuk orang yang ulang tahunnya tidak kamu ketahui."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Bagaimana cara melihat hal-hal milik satu anak saja?",
    "a": [
     "Di Hari ini, Kalender, dan Tugas, pilih anggota keluarga di menu bagian atas."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Tugas bisa ditujukan untuk siapa?",
    "a": [
     "Untuk anggota tertentu, untuk **Orang tua** (semua orang dewasa melihatnya), untuk **Anak-anak**, atau untuk **Seluruh keluarga**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Bagaimana cara menyembunyikan yang tidak ingin kulihat?",
    "a": [
     "“Tanpa tanggal”, “Ada tenggat”, kartu “Siap-siap untuk besok”, dan setiap bulan punya ikon mata yang menyembunyikan bagian itu."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Bisakah tampilannya dibuat lebih ringkas atau gelap?",
    "a": [
     "Bisa. Setelan > Tata letak: **Lega / Ringkas / Hemat** dan **Siang / Malam**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Menghubungkan aplikasi sekolah",
  "items": [
   {
    "id": "skoly",
    "q": "Aplikasi sekolah apa saja yang bisa dihubungkan?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine**, dan untuk TK, **Twigsee**. Kami sedang menyiapkan yang lain (mis. Edookit). Untuk saat ini semuanya adalah sistem yang dipakai di Ceko dan Slowakia."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Bagaimana cara menghubungkan aplikasi sekolah?",
    "a": [
     "Menu ≡ > Setelan > **Aplikasi sekolah** > Hubungkan. Pilih sistemnya, cari sekolahnya (untuk Bakaláři berdasarkan kota), lalu masukkan nama pengguna dan kata sandi yang sama seperti di aplikasi sekolah. Untuk Twigsee, gunakan email dan kata sandi."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Apa yang diunduh Aloiz dari sekolah?",
    "a": [
     "Pesan dari sekolah dan acara dari kalender sekolah (untuk Twigsee, pengumuman di papan dan acara TK). Nilai tidak diunduh. PR dari Bakaláři dan EduPage, serta ulangan dari EduPage, ditampilkan di samping jam pelajaran di modul **Jadwal pelajaran**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Seberapa sering?",
    "a": [
     "Otomatis beberapa kali sehari (kira-kira setiap 4 jam). Kamu bisa mengetuk **Unduh sekarang** kapan saja."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Apakah tersimpan otomatis?",
    "a": [
     "Tidak. Semua yang ditemukan Aloiz di sekolah ditunjukkan dulu untuk kamu setujui. Setiap item bisa kamu simpan, edit, atau hapus."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Apakah kata sandi sekolahku aman?",
    "a": [
     "Untuk Bakaláři, Aloiz tidak menyimpan kata sandimu: kata sandi hanya dipakai untuk masuk, lalu yang disimpan hanya kunci akses terenkripsi. Kalau sebuah sistem tidak mendukung sesi masuk jangka panjang, Aloiz menyimpan kata sandinya terenkripsi hanya di server. Memutuskan koneksi akan menghapus semuanya. Detailnya ada di halaman Privasi."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Bagaimana kalau aku mengganti kata sandi sekolah?",
    "a": [
     "Aloiz memberitahumu lewat notifikasi, dan di Setelan > Aplikasi sekolah akan muncul **Masuk lagi**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Apakah mengunduh memakai Lojzík?",
    "a": [
     "Satu unduhan memakai paling banyak satu Lojzík, dan hanya kalau Aloiz menemukan sesuatu yang baru di dalamnya."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Bagaimana cara memutuskan koneksinya?",
    "a": [
     "Setelan > Aplikasi sekolah > **Putuskan**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Menghubungkan kantin, email, WhatsApp, dan kalender",
  "items": [
   {
    "id": "obedy",
    "q": "Kantin apa saja yang didukung?",
    "a": [
     "**Strava.cz, iCanteen, dan MobilKredit** (sistem kantin sekolah di Ceko dan Slowakia)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Apa yang bisa kulakukan di Makan siang?",
    "a": [
     "Kamu bisa melihat siapa makan siang di hari apa, menunya, dan saldo akunnya. Makan siang bisa kamu **pesan, batalkan, atau ganti**. Setelah batas waktu kantin, itu tidak bisa lagi."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Bagaimana cara menghubungkan kantin?",
    "a": [
     "Di Hari ini, ketuk **Makan siang** > Hubungkan kantin. Pilih sistemnya, masukkan nomor atau alamat kantin, nama pengguna, dan kata sandi, lalu pilih akun itu milik siapa. Kamu bisa punya lebih dari satu kantin."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Apakah Aloiz membatalkan makan siang saat anakku sakit?",
    "a": [
     "Ya. Saat mencatat sakitnya, centang **Batalkan makan siang untuk hari-hari ini**. Aloiz memperingatkanmu kalau batas waktu untuk suatu hari sudah lewat atau kalau uang makan siangnya tidak bisa dikembalikan."
    ]
   },
   {
    "id": "email",
    "q": "Bagaimana cara mengirim email ke Aloiz?",
    "a": [
     "Teruskan ke **aloiz@aloiz.eu** dari alamat yang kamu pakai di Aloiz. Alamatmu yang lain bisa ditambahkan di Setelan > Meneruskan email. Setiap alamat kamu konfirmasi lewat tautan yang dikirim Aloiz ke sana. Sebentar kemudian catatannya muncul di aplikasi. Hal-hal pribadi dari email yang diteruskan menjadi milik orang yang semula dituju."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Bagaimana cara menghubungkan WhatsApp?",
    "a": [
     "Setelan > **WhatsApp** > Hubungkan. WhatsApp terbuka dengan pesan siap kirim berisi kode; tinggal kirim (kode berlaku satu jam). Setelah itu kamu bisa mengirim foto, dokumen, teks, dan pesan suara ke Aloiz, atau langsung bertanya. Pesan yang diteruskan dan teks yang kamu tambahkan dibaca bersama. Koneksinya bisa diputuskan di Setelan."
    ]
   },
   {
    "id": "telegram",
    "q": "Bagaimana cara menghubungkan Telegram?",
    "a": [
     "Setelan > **WhatsApp, Messenger, dan Telegram** > Hubungkan Telegram. Telegram terbuka dengan bot Aloiz, tinggal ketuk Start (tautan berlaku satu jam). Setelah itu kamu bisa mengirim atau meneruskan foto, dokumen, teks, dan pesan suara ke Aloiz, atau langsung bertanya. Pesan yang diteruskan dan teks yang kamu tambahkan dibaca bersama. Koneksinya bisa diputuskan di Setelan."
    ]
   },
   {
    "id": "kalendar",
    "q": "Bagaimana cara menampilkan catatan di kalenderku sendiri (Google, iPhone, Outlook)?",
    "a": [
     "Setelan > **Kalender di ponsel**. Pilih apa yang kamu inginkan: **Semua, hanya Acara, atau hanya Tugas** (tugas ditandai ☐ di judulnya). Lalu:",
     "- **iPhone dan Mac**: ketuk iPhone dan Mac lalu konfirmasi Berlangganan.",
     "- **Google Kalender**: langganan hanya bisa ditambahkan lewat browser (sebaiknya di komputer). Aloiz menyalin alamatnya dan kamu menempelkannya di “Dari URL”. Setelah itu kalendernya juga muncul di ponsel.",
     "Tips: tambahkan Acara dan Tugas secara terpisah dan beri warna yang berbeda.",
     "Di bawahnya kamu memilih apa lagi yang dikirim: misalnya matikan garansi atau ulang tahun, nyalakan kebiasaan atau sakit. Ini juga berlaku untuk kalender yang sudah kamu langgani."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Mengapa perubahan tidak langsung muncul di Google Kalender?",
    "a": [
     "Google hanya memperbarui kalender langganan setiap beberapa jam. Di Aloiz, perubahannya langsung terlihat."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Bisakah aku mengedit catatan langsung di Google Kalender?",
    "a": [
     "Belum bisa; kalendernya hanya untuk dibaca. Lakukan perubahannya di Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Bisakah aku mengunduh kalender sebagai file?",
    "a": [
     "Bisa: Setelan > Dataku > Unduh kalender (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Keluarga dan berbagi",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Bagaimana cara menambahkan anggota keluarga?",
    "a": [
     "Menu ≡ > **Keluarga** > Tambah. Pilih warna, Dewasa atau Anak, nama, nama panggilan (bagaimana anak itu dipanggil di sekolah), dan untuk anak, kelas dan sekolahnya. Makin lengkap kamu mengisinya, makin tepat Aloiz mengenali apa milik siapa."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Bagaimana cara mengundang pasanganku?",
    "a": [
     "Setelan > Berbagi keluarga > **Undang ke keluarga** > Pasangan atau orang tua lain. Kirim tautan atau kode QR-nya. Tautan berlaku 7 hari dan hanya bisa dipakai sekali. Pasanganmu melihat dan mengedit semuanya dan bisa mengundang orang lain."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Bisakah aku mengundang nenek atau pengasuh hanya untuk melihat?",
    "a": [
     "Bisa, pilih **Pengasuh atau kakek-nenek**. Mereka **hanya bisa melihat**, dan hanya melihat anak yang kamu pilih."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Bagaimana cara kerja pengasuhan bergantian?",
    "a": [
     "Undang **orang tua yang satu lagi dari rumah tangga lain** dan pilih anak bersama. Kalian berdua hanya melihat dan mengedit catatan anak-anak itu; selebihnya tetap terpisah. Berbagi bisa dihentikan kapan saja, dan kalian berdua tetap menyimpan salinan dari yang sudah tercatat."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Apakah setiap anggota keluarga perlu akun?",
    "a": [
     "Tidak. Anak-anak ada di Aloiz sebagai anggota keluarga tanpa akun. Akun hanya diperlukan oleh orang yang kamu undang."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Bagaimana cara mengirim acara ke orang tua yang tidak punya Aloiz?",
    "a": [
     "Buka acaranya > **Bagikan lewat tautan**. Siapa pun yang punya tautan melihat judul, tanggal, tempat, catatan, dan apa yang perlu dibawa, tapi tidak nama anak-anak. Mereka bisa menambahkan acaranya ke kalender sendiri. Tautannya bisa dimatikan."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Bagaimana cara keluar dari keluarga atau mengeluarkan seseorang?",
    "a": [
     "Setelan > Berbagi keluarga > Keluar dari keluarga, atau pada anggotanya **Keluarkan dari keluarga**. Yang sudah ditambahkannya tetap ada."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Notifikasi dan pengingat",
  "items": [
   {
    "id": "upozorneni",
    "q": "Notifikasi apa saja yang dikirim Aloiz?",
    "a": [
     "- **Pagi** (7:00): ada apa hari ini.",
     "- **Malam** (19:00): apa yang menantimu besok dan apa yang perlu disiapkan.",
     "- **Sehari sebelum acara** (18:00): apa yang belum beres untuk acara itu.",
     "- **Hari Minggu** (18:00): ringkasan seluruh minggu.",
     "- **Pengingat** untuk masing-masing catatan. Kamu bisa menundanya dan langsung menandai tugas sebagai selesai.",
     "- **Catatan baru** dari email, WhatsApp, dan sekolah.",
     "Masing-masing bisa dinyalakan atau dimatikan di Setelan > Notifikasi."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Bagaimana cara mengaktifkan notifikasi?",
    "a": [
     "Setelan > Notifikasi > **Aktifkan notifikasi**, lalu izinkan di browser. Aktifkan di setiap perangkat yang kamu inginkan. Gunakan **Kirim tes** untuk memastikan notifikasinya sampai."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Notifikasinya tidak datang. Apa yang bisa kulakukan?",
    "a": [
     "Di Setelan > Notifikasi, ketuk **Tidak ada yang muncul?** Aloiz menunjukkan langkah-langkah untuk ponsel atau komputermu. Di iPhone, Aloiz harus dibuka dari ikon di layar utama."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Bagaimana cara mengatur pengingat untuk hal tertentu?",
    "a": [
     "Di layar edit catatan, pilih **Pengingat**: saat dimulai, X menit/jam sebelumnya, malam sebelumnya, seminggu sebelumnya, hanya di ringkasan pagi, atau atur sendiri.",
     "Pengingat khusus pada sebuah catatan hanya dikirim ke akun yang mengaturnya; ringkasan pagi dan malam tetap mengikuti setelan masing-masing anggota keluarga."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Tanya Aloiz dan pencarian",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Apa yang bisa kutanyakan ke Aloiz?",
    "a": [
     "Apa saja tentang kalender dan tugasmu: “Kapan Naya les renang lagi?”, “Minggu ini aku harus bayar apa?”. Kamu bisa mengetik, bicara, atau memakai WhatsApp. Setiap jawaban memakai satu Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Bagaimana cara menemukan catatan atau pesan lama?",
    "a": [
     "Ketuk kaca pembesar di bagian bawah. Pencariannya mencakup catatan yang akan datang dan yang sudah lewat, serta pesan dan foto yang diunggah."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Data dan privasi",
  "items": [
   {
    "id": "data",
    "q": "Siapa yang melihat dataku?",
    "a": [
     "Hanya kamu dan orang yang kamu undang ke keluarga (kakek-nenek dan pengasuh hanya melihat anak yang kamu pilihkan)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Di mana datanya disimpan?",
    "a": [
     "Di server di Uni Eropa (Frankfurt, layanan Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Apakah kecerdasan buatan membaca pesanku? Apakah AI belajar darinya?",
    "a": [
     "Foto, PDF, teks, atau email dibaca oleh AI (Claude dari Anthropic) hanya pada saat pembacaan, untuk mengambil tanggal dan tugas. Anthropic tidak memakai isinya untuk melatih modelnya."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Apakah foto dan email-ku dienkripsi?",
    "a": [
     "Ya. Teks asli email dan pesan, catatanmu, foto, dan PDF hanya kami simpan dalam bentuk terenkripsi dengan kunci yang dibuat di perangkatmu dan tidak pernah meninggalkannya. Tidak ada orang lain yang bisa membukanya, kami pun tidak. Acara dan tugas tidak dienkripsi supaya bisa dibagikan ke keluarga serta dikirim ke notifikasi dan kalendermu.",
     "Pengecualian: dokumen di modul Struk, Langganan, dan Mobil tidak kami enkripsi dengan kunci di perangkat dan tetap tersimpan sampai kamu menghapusnya, supaya keluargamu juga bisa membukanya.",
     "Perhatian: kalau kamu menghapus data browser atau mengganti ponsel, sumber lama tidak bisa dibuka lagi. Catatan darinya tetap ada."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Berapa lama foto dan email disimpan?",
    "a": [
     "Hanya selama diperlukan. Sumber terhapus sendiri sehari setelah acara terakhir yang dibuat darinya berakhir, dan untuk tugas setelah tugasnya selesai. Sumber yang tidak menyisakan apa pun dihapus setelah 30 hari. Selain itu, email yang diteruskan disimpan 45 hari oleh layanan Postmark (yang menerima email) sebagai perlindungan dari spam."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Bisakah aku mengunduh dataku?",
    "a": [
     "Bisa: Setelan > **Dataku** > Unduh semua (JSON) atau kalender (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Bagaimana cara menghapus akunku?",
    "a": [
     "Setelan > Akun > **Hapus akun**. Semuanya dihapus (keluarga, catatan, foto, email, setelan) dan tidak bisa dikembalikan.",
     "**Perhatian:** menghapus akun tidak membatalkan langganan Google Play. Kalau kamu punya paket berbayar, batalkan dulu di Google Play > Pembayaran & langganan, kalau tidak, kamu akan tetap ditagih."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Di mana aku bisa menemukan kebijakan lengkapnya?",
    "a": [
     "Di halaman **Privasi** (aloiz.eu/soukromi) dan **Ketentuan penggunaan** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Apa yang gratis dan apa yang berbayar",
  "items": [
   {
    "id": "zdarma",
    "q": "Apakah Aloiz gratis?",
    "a": [
     "Ya. Yang gratis: kalender, tugas, daftar, keluarga dan berbagi, notifikasi, menghubungkan sekolah, kantin, email, WhatsApp, dan kalender, serta pengisian manual. Yang dibatasi hanya pemakaian kecerdasan buatan (Lojzík).",
     "Paket berbayar mencakup modul **Struk dan Kebiasaan** (semua paket) serta **Keuangan, Langganan, Mobil, Jurnal, Uang saku, Jadwal pelajaran, dan Pengingat masa berlaku** (mulai paket Keluarga).",
     "**Kartu pelanggan** serta **ulang tahun dan hari jadi** juga gratis."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Kenapa sekarang semua modul gratis?",
    "a": [
     "Saat ini kami sedang menguji Aloiz, jadi **sampai 5 Januari 2027** semua orang mendapat semua modul gratis, termasuk yang berbayar. Setelah itu berlaku paket. Yang sudah kamu simpan tetap bisa dibaca meski tidak membayar. Jumlah Lojzík tidak berubah."
    ]
   },
   {
    "id": "lojzici",
    "q": "Apa itu Lojzík?",
    "a": [
     "Satu Lojzík adalah satu kali pemakaian AI: membaca foto, dokumen, teks, pesan suara, atau email, atau menjawab pertanyaan. Kamu mendapat **4 Lojzík setiap bulan** gratis. Lojzík bulanan yang tidak terpakai hangus di akhir bulan. Sisa Lojzík dan apa yang dikerjakan AI bisa dilihat di Setelan > Paket dan Lojzík."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Apa yang tidak dihitung sebagai Lojzík?",
    "a": [
     "Pengisian manual dan pengeditan, unduhan dari sekolah yang tidak menghasilkan apa pun, serta mengenali apakah sesuatu itu pertanyaan atau catatan baru."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Apa yang terjadi kalau Lojzík-ku habis?",
    "a": [
     "Aloiz tetap berjalan tanpa AI: selebihnya berfungsi, hanya saja catatan baru kamu tambahkan secara manual. Email yang diteruskan disimpan ke Arsip tanpa dibaca, dan pesan sekolah menunggu. Lojzík baru datang di awal bulan berikutnya. Kamu juga bisa membeli tambahan atau pindah ke paket yang lebih tinggi di **Setelan > Paket dan Lojzík** (di aplikasi Aloiz dari Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Apa saja paket berbayarnya?",
    "a": [
     "Paket dibeli di aplikasi Aloiz dari Google Play di **Setelan > Paket dan Lojzík**. Setelah itu paketnya berlaku di mana pun kamu masuk dengan akun yang sama, termasuk di web dan iPhone.",
     "- **Gratis**: 0 CZK, 4 Lojzík per bulan",
     "- **Standar**: 49 CZK per bulan atau 490 CZK per tahun, 25 Lojzík per bulan (hanya untukmu)",
     "- **Keluarga**: 89 CZK per bulan atau 890 CZK per tahun, 50 Lojzík per bulan (untuk seluruh keluarga)",
     "- **Keluarga+**: 199 CZK per bulan atau 1.990 CZK per tahun, 500 Lojzík per bulan (untuk seluruh keluarga, dengan batas pemakaian wajar paling banyak 20 Lojzík per hari)",
     "**Promo peluncuran:** siapa pun yang berlangganan sampai **30 Juni 2027** membayar seperempat harga untuk bulan pertama: Standar 12 CZK, Keluarga 22 CZK, Keluarga+ 50 CZK. Berlaku untuk langganan bulanan, satu kali per pelanggan baru. Mulai bulan kedua berlaku harga normal.",
     "Harga sudah termasuk PPN. Bayar tahunan = 2 bulan gratis. Lojzík dari paket diperbarui setiap bulan, dan yang tidak terpakai hangus di akhir bulan. Di Keluarga+, batas pemakaian wajar memastikan tidak ada yang menyalahgunakan AI: keluarga bisa memakai paling banyak 20 Lojzík dalam satu hari, besoknya 20 lagi, sampai 500 Lojzík untuk bulan itu habis. Dengan pemakaian keluarga yang normal, kamu tidak akan mencapainya.",
     "**Bonus di setiap paket berbayar: Struk dan penjaga garansi.** Foto struk atau teruskan, dan Aloiz menyimpannya, menjumlahkan belanjamu, dan mengingatkanmu sebulan sebelum garansi habis. Membaca satu struk memakai satu Lojzík. Di Keluarga dan Keluarga+, seluruh keluarga mendapat Struk. Setelah paket berakhir, struk yang tersimpan tetap bisa kamu baca, hanya saja Aloiz tidak membaca yang baru.",
     "**Kebiasaan di setiap paket berbayar.** Olahraga, membaca, atau minum lebih banyak air: Aloiz mengingatkan, kamu centang dan lihat perkembangannya. Mencentang tidak memakai Lojzík.",
     "**Mulai paket Keluarga, Keuangan yang lengkap.** Lihat di satu tempat apa yang masuk, apa yang keluar, dan untuk apa. Langganan (Netflix) dan tagihan rutin (energi, telepon) masing-masing punya jumlahnya sendiri. Pengeluaran diambil dari struk dan tugas yang sudah dibayar; selebihnya tambahkan secara manual atau unggah rekening koran sebagai CSV atau PDF. Di samping kategori bawaan, kamu bisa menambahkan kategori sendiri. Satu rekening koran bisa memuat hingga 500 transaksi dan 60 halaman di Keluarga, dan hingga 1.500 transaksi dan 100 halaman di Keluarga+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Apakah Lojzík dibagi dengan keluarga?",
    "a": [
     "Di paket Standar, Lojzík hanya untuk akun yang membayar. Di Keluarga dan Keluarga+, semua orang dewasa dengan akses penuh di keluarga memakai satu jatah bersama. Kakek-nenek dan pengasuh (hanya melihat) tidak memakai AI. Rumah tangga kedua dalam pengasuhan bergantian punya paketnya sendiri."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Bisakah aku membeli Lojzík tanpa berlangganan?",
    "a": [
     "Bisa, **10 Lojzík seharga 39 CZK** sebagai pembelian satu kali di aplikasi Aloiz dari Google Play. Lojzík yang dibeli **tidak hangus**. Aloiz menghabiskan Lojzík bulanan dulu, baru yang dibeli."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Bagaimana cara membayar dan cara membatalkan langganan?",
    "a": [
     "Lewat Google Play. Langganan **diperpanjang otomatis** (yang bulanan setiap bulan, yang tahunan setiap tahun) sampai kamu membatalkannya. Kamu bisa membatalkannya kapan saja di Google Play > Pembayaran & langganan. Setelah itu paketmu tetap aktif sampai akhir periode yang sudah dibayar, lalu kamu pindah ke Gratis dan datamu tetap ada. Kamu bisa pindah paket di **Setelan > Paket dan Lojzík**; sisa periode yang sudah dibayar ikut diperhitungkan."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Bisakah uangku dikembalikan?",
    "a": [
     "Pengembalian dana untuk pembelian di Google Play ditangani Google sesuai aturannya sendiri. Dalam 48 jam setelah pembelian, kamu bisa memintanya langsung di Google Play (play.google.com > Histori pesanan). Setelah itu, tulis kepada kami (menu ≡ > amplop Hubungi aku) dan kami akan memeriksa setiap permintaan."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Bagaimana kalau orang yang membayar paket keluar dari keluarga atau menghapus akunnya?",
    "a": [
     "Anggota keluarga lainnya kembali ke Gratis (4 Lojzík per bulan) dan datanya tetap ada. Namun langganan Google Play tetap berjalan sampai orang yang membayar membatalkannya di Google Play > Pembayaran & langganan."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Apakah dataku hilang kalau aku berhenti membayar?",
    "a": [
     "Tidak. Datamu tetap ada; kamu hanya kembali ke 4 Lojzík per bulan. Lojzík yang sudah dibeli tetap milikmu."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Mencoba tanpa mendaftar",
  "items": [
   {
    "id": "zkouska",
    "q": "Bisakah aku mencoba Aloiz tanpa mendaftar?",
    "a": [
     "Bisa. Cukup buka aloiz.vercel.app dan kamu langsung ada di aplikasi. Kamu bisa melihat-lihat semuanya, dan **Aloiz akan membaca satu foto atau pesan untukmu secara gratis**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Apa yang bisa dan tidak bisa dipakai saat mencoba?",
    "a": [
     "Saat mencoba, kamu bisa mengirim pesan kecil: 1 foto, PDF hingga 1,5 MB, atau teks hingga 4.000 karakter. Notifikasi, keluarga, sekolah, makan siang, WhatsApp, dan fitur lain baru berfungsi setelah kamu mendaftar."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Apa yang terjadi dengan yang sudah kucoba?",
    "a": [
     "Setelah mendaftar, semuanya tetap ada. Tanpa mendaftar, yang kamu coba terhapus sendiri dalam 24 jam sejak mulai mencoba, termasuk gambar dan dokumen yang diunggah. Kamu bisa langsung mengakhiri dan menghapus percobaannya di Setelan."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Bagaimana cara mendaftar?",
    "a": [
     "Ketuk **Daftar** (atau Daftar gratis) lalu lanjutkan dengan Google atau email. Mendaftar itu gratis dan kamu mendapat 4 Lojzík per bulan."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Aku sudah punya akun. Apakah percobaannya ikut pindah ke sana?",
    "a": [
     "Tidak. Kalau kamu masuk ke akun yang sudah ada saat mencoba, yang kamu coba tidak dipindahkan ke akun itu."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Akun dan masuk",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Bagaimana cara masuk?",
    "a": [
     "Dengan Google, atau lewat email: masukkan alamatmu lalu ketuk tautan yang kamu terima. Tidak ada kata sandi yang perlu diingat."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Tautannya tidak sampai.",
    "a": [
     "Periksa folder spam atau promosi. Kamu bisa mengirim tautan baru setelah satu menit."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Bagaimana cara mengganti bahasa?",
    "a": [
     "Di bagian bawah menu ≡ (ikon bola dunia) atau di Setelan > Bahasa. Catatan yang baru dibaca dan notifikasi juga akan memakai bahasa yang dipilih."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Bagaimana cara melaporkan masalah atau mengirim ide?",
    "a": [
     "Di bagian bawah menu ≡, ketuk amplop **Hubungi aku**, atau tulis ke support@aloiz.eu. Setiap pesan kami baca."
    ]
   }
  ]
 }
];
export default FAQ;
