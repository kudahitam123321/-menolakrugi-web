// lib/panduan.ts — Isi halaman /panduan (Pusat Panduan). Sumber: dokumen "Panduan Pengguna Menolak Rugi".
// Ubah teks di sini bila alur website berubah; halaman PanduanPage hanya menampilkan data ini.

export type BlokPanduan =
  | { jenis: 'teks'; isi: string }
  | { jenis: 'langkah'; judul?: string; isi: string[] }
  | { jenis: 'poin'; judul?: string; isi: string[] }
  | { jenis: 'tabel'; kolom: string[]; baris: string[][] }
  | { jenis: 'tips' | 'awas'; isi: string }
  | { jenis: 'tautan'; label: string; href: string; ket?: string }
  | { jenis: 'gambar'; src: string; alt: string; ket?: string };

export interface TopikPanduan {
  id: string;
  grup: GrupPanduan;
  judul: string;
  ringkas: string;
  blok: BlokPanduan[];
}

export type GrupPanduan = 'akun' | 'kelas' | 'indikator' | 'fitur';

export const GRUP: { id: GrupPanduan; nama: string; ket: string }[] = [
  { id: 'akun', nama: 'Akun', ket: 'Login, password, Discord' },
  { id: 'kelas', nama: 'Kelas', ket: 'Beli, upgrade, naik Advanced' },
  { id: 'indikator', nama: 'Indikator', ket: 'Beli, pasang, klaim v5' },
  { id: 'fitur', nama: 'Fitur Member', ket: '1-on-1, isi jurnal, prop firm' },
];

export const TOPIK: TopikPanduan[] = [
  {
    id: 'login', grup: 'akun', judul: 'Login & lupa password',
    ringkas: 'Masuk dengan nama, tier, dan password. Lupa password? Reset lewat admin.',
    blok: [
      { jenis: 'langkah', judul: 'Cara login', isi: [
        'Buka menolakrugi.com/login.',
        'Isi Nama Lengkap persis seperti saat mendaftar.',
        'Pilih Tier Kelas: SMC Trial, Bronze, Silver, Gold Mentorship, Platinum 1-on-1, atau Indikator Bulanan / Tahunan / Lifetime untuk pembeli indikator.',
        'Isi Password. Centang "Ingat saya di perangkat ini" bila memakai perangkat pribadi.',
        'Klik Masuk ke Trading Room.',
      ] },
      { jenis: 'awas', isi: 'Akun baru belum bisa login sebelum admin memverifikasi pembayaran.' },
      { jenis: 'langkah', judul: 'Lupa password', isi: [
        'Di halaman login, klik Lupa Password?.',
        'Isi nama lengkap dan tier kelas. WhatsApp admin terbuka dengan pesan permintaan reset.',
        'Kirim pesan itu dari nomor WhatsApp yang kamu pakai saat membeli.',
        'Admin mencocokkan data akun dan mengirim password baru lewat WhatsApp.',
        'Login dengan password baru, lalu ganti di Pengaturan → Ganti Password.',
      ] },
    ],
  },
  {
    id: 'discord', grup: 'akun', judul: 'Discord & status trading',
    ringkas: 'Hubungkan Discord supaya role server terpasang otomatis sesuai tier.',
    blok: [
      { jenis: 'langkah', judul: 'Hubungkan Discord', isi: [
        'Buka menu Pengaturan di dashboard.',
        'Klik Hubungkan via Discord OAuth, login ke Discord, lalu izinkan akses.',
        'Kamu kembali ke website dan role server otomatis diset sesuai tier.',
      ] },
      { jenis: 'tips', isi: 'Bisa juga isi username Discord manual, tapi role tidak terpasang otomatis; admin yang memprosesnya.' },
      { jenis: 'poin', judul: 'Status trading (menu Funded → Status Saya)', isi: [
        'Sedang trading di akun demo',
        'Challenge phase pertama',
        'Challenge phase kedua',
        'Berhasil withdrawal pertama',
        'Trading dengan akun sendiri',
      ] },
      { jenis: 'teks', isi: 'Status yang kamu pilih ikut mengubah nickname Discord bila akun sudah terhubung.' },
    ],
  },
  {
    id: 'beli-kelas', grup: 'kelas', judul: 'Membeli kelas',
    ringkas: 'Buat akun sekaligus pesan kelas, bayar, lalu tunggu verifikasi admin.',
    blok: [
      { jenis: 'tabel', kolom: ['Kelas', 'Harga', 'Isi utama'], baris: [
        ['SMC Trial', 'Rp99.000/bulan', 'Materi dasar, outlook harian, live komunitas'],
        ['SMC Bronze', 'Rp500.000 sekali bayar', 'Materi SMC lengkap, akses seumur hidup'],
        ['SMC Gold Mentorship', 'Rp1.000.000 sekali bayar', 'Isi Bronze + 2× live mentoring/minggu, 1-on-1'],
        ['SMC Platinum 1-on-1', 'Rp3.500.000 sekali bayar', 'Isi Gold + sesi privat, kurikulum personal'],
      ] },
      { jenis: 'tips', isi: 'Selama event promo (mis. Black Friday), harga promo otomatis tampil di semua halaman.' },
      { jenis: 'langkah', judul: 'Langkah', isi: [
        'Buka menolakrugi.com/produk, bagian Kelas, lalu klik Pilih [kelas].',
        'Isi Nama Lengkap (sesuai KTP), Email, dan Password (minimal 8 karakter).',
        'Klik daftar; kamu diarahkan ke halaman pembayaran.',
        'Pilih transfer bank atau QRIS. Punya kode kupon? Isi di kolomnya.',
        'Transfer sesuai Total Transfer, lalu klik Konfirmasi via WhatsApp dan kirim bukti transfer.',
        'Setelah diverifikasi admin, login dengan nama, tier, dan password yang kamu buat.',
      ] },
    ],
  },
  {
    id: 'upgrade-kelas', grup: 'kelas', judul: 'Upgrade & aktifkan lagi kelas',
    ringkas: 'Naik kelas dari dashboard dan cukup bayar selisihnya.',
    blok: [
      { jenis: 'teks', isi: 'Harga upgrade = harga kelas baru dikurangi harga yang dulu kamu bayar untuk kelas lama. Trial (langganan bulanan) tidak mendapat potongan.' },
      { jenis: 'tabel', kolom: ['Upgrade', 'Harga kelas baru', 'Potongan', 'Dibayar'], baris: [
        ['Bronze → Gold', 'Rp1.000.000', 'Rp500.000', 'Rp500.000'],
        ['Bronze → Platinum', 'Rp3.500.000', 'Rp500.000', 'Rp3.000.000'],
        ['Gold → Platinum', 'Rp3.500.000', 'Rp1.000.000', 'Rp2.500.000'],
        ['Trial → Gold', 'Rp1.000.000', '–', 'Rp1.000.000'],
      ] },
      { jenis: 'langkah', judul: 'Langkah upgrade', isi: [
        'Login, lalu klik NAIK TIER di kartu membership (atau UPGRADE KE GOLD di menu 1-on-1 Mentoring).',
        'Pilih kelas tujuan; potongan dan total bayar langsung terlihat.',
        'Klik Upgrade ke [kelas]. Pesanan dibuat atas akunmu yang sama.',
        'Transfer sesuai Total Transfer, lalu kirim bukti lewat Konfirmasi via WhatsApp.',
        'Setelah admin mengaktifkan pesanan, tier kamu naik otomatis. Logout lalu login lagi dengan tier baru.',
      ] },
      { jenis: 'awas', isi: 'Kode kupon tidak berlaku untuk upgrade. Akses bulanan habis? Klik AKTIFKAN LAGI; kelas yang sama bisa dipilih dengan harga penuh.' },
    ],
  },
  {
    id: 'advanced', grup: 'kelas', judul: 'Naik kelas Advanced & sertifikat',
    ringkas: 'Ajukan dengan jurnal trading; setelah disetujui materi Advanced dan sertifikat terbuka.',
    blok: [
      { jenis: 'langkah', isi: [
        'Buka menu Kelas Saya. Video Advanced tampil terkunci ("Butuh Advanced").',
        'Klik Ajukan Naik Kelas.',
        'Lampirkan jurnal trading: tempel link atau unggah file PDF/gambar.',
        'Kirim; status menjadi "Request sedang direview admin".',
        'Bila ditolak, perbaiki jurnal lalu klik Ajukan Ulang.',
      ] },
      { jenis: 'tips', isi: 'Setelah naik kelas Advanced, unduh sertifikat atas namamu di menu Sertifikat.' },
    ],
  },
  {
    id: 'beli-indikator', grup: 'indikator', judul: 'Membeli indikator',
    ringkas: 'Beli tanpa akun (akun dibuatkan otomatis) atau dari dashboard member.',
    blok: [
      { jenis: 'tabel', kolom: ['Produk', 'Paket', 'Harga normal', 'Akun TradingView'], baris: [
        ['SMC v5', 'Lifetime', 'Rp3.000.000', 'Akun gratis pun bisa'],
        ['SMC v4.3', 'Bulanan / Tahunan / Lifetime', 'Rp200.000 / Rp2.000.000 / Rp3.000.000', 'Wajib minimal Essential'],
      ] },
      { jenis: 'teks', isi: 'v5 khusus XAUUSD M5 dengan label entry otomatis; v4.3 bebas pair & timeframe dengan analisa manual. Data backtest v5 ada di menolakrugi.com/backtest-indikator.' },
      { jenis: 'langkah', judul: 'Pembeli baru (belum punya akun)', isi: [
        'Buka menolakrugi.com/produk, bagian Indikator, pilih produk dan paket.',
        'Isi Nama Lengkap, Email, dan No. WhatsApp. Punya kode diskon? Isi di kolomnya.',
        'Pilih transfer bank atau QRIS, lalu kirim pesanan.',
        'Simpan nama login dan password yang tampil di halaman berikutnya.',
        'Transfer, lalu klik konfirmasi WhatsApp dan kirim bukti transfer.',
        'Admin mengaktifkan akun dan mengirim link indikator lewat WhatsApp.',
      ] },
      { jenis: 'langkah', judul: 'Sudah punya akun', isi: [
        'Login, buka menu Produk, pilih produk dan paket.',
        'Cek pesanan, isi kode diskon bila ada, lalu Lanjutkan ke Pembayaran.',
        'Transfer sesuai nominal dan kirim bukti ke admin lewat WhatsApp.',
        'Status pesanan berubah dari Pending ke Aktif setelah diverifikasi.',
      ] },
    ],
  },
  {
    id: 'pasang-indikator', grup: 'indikator', judul: 'Memasang indikator di TradingView',
    ringkas: 'Admin membuka akses untuk akun TradingView kamu, lalu tambahkan ke chart.',
    blok: [
      { jenis: 'langkah', isi: [
        'Pembeli baru: buat akun TradingView baru lewat link dari admin.',
        'Pastikan paket TradingView sesuai: v4.3 wajib minimal Essential, v5 bisa akun gratis.',
        'Simpan link profil TradingView di dashboard: menu Produk → Link Profil TradingView.',
        'Setelah pesanan aktif, admin mengirim link script dan video cara setting lewat WhatsApp.',
        'Buka link script saat login di akun TradingView yang sama, tambahkan ke favorit, lalu pilih dari menu Indikator → Favorit di chart.',
        'Atur setting mengikuti video dari admin.',
      ] },
      { jenis: 'awas', isi: 'Muncul error di v4.3? Itu karena kebijakan batas waktu indikator dari TradingView; upgrade akun ke minimal paket Essential.' },
    ],
  },
  {
    id: 'klaim-v5', grup: 'indikator', judul: 'Klaim v5 gratis',
    ringkas: 'Khusus pemilik v4.3 Lifetime yang dibeli sebelum 20 November 2026 — member kelas mentoring tanpa batas tanggal.',
    blok: [
      { jenis: 'poin', judul: 'Syarat', isi: [
        'Punya indikator SMC v4.3 dengan status aktif.',
        'Dibeli sebelum v5 rilis (20 November 2026). Khusus member kelas mentoring (Bronze/Gold/Platinum): kapan pun dibeli tetap bisa klaim.',
        'Paket Lifetime. Paket Bulanan/Tahunan tidak termasuk.',
        'Belum punya SMC v5.',
      ] },
      { jenis: 'langkah', judul: 'Cara klaim', isi: [
        'Login, buka menu Produk, lalu klik Klaim v5 Gratis.',
        'Bila memenuhi syarat, WhatsApp admin terbuka dengan pesan klaim; kirim pesannya.',
        'Admin memverifikasi dan mengirim link v5 lewat WhatsApp.',
      ] },
      { jenis: 'tips', isi: 'Tidak memenuhi syarat? v5 Lifetime tetap bisa dibeli; cek harga promo di halaman Black Friday selama event.' },
    ],
  },
  {
    id: 'mentoring', grup: 'fitur', judul: '1-on-1 Mentoring',
    ringkas: 'Sesi privat dengan mentor untuk member Gold dan Platinum.',
    blok: [
      { jenis: 'langkah', isi: [
        'Login, buka menu 1-on-1 Mentoring.',
        'Isi Nickname Discord dan topik yang ingin dibahas sejelas mungkin.',
        'Kirim request; statusnya tampil di Riwayat Request.',
        'Admin menyetujui dengan jadwal sesi atau menolak dengan alasan. Kamu mendapat notifikasi di dashboard.',
        'Siapkan pertanyaanmu; admin menghubungi lewat Discord sesuai jadwal.',
      ] },
      { jenis: 'awas', isi: 'Trial dan Bronze melihat menu ini terkunci. Selama masih ada request pending, request baru belum bisa diajukan.' },
    ],
  },
  {
    id: 'jurnal', grup: 'fitur', judul: 'Jurnal, peringkat & kompetisi',
    ringkas: 'Trade yang kamu catat otomatis dihitung untuk peringkat dan kompetisi.',
    blok: [
      { jenis: 'langkah', judul: 'Mencatat trade', isi: [
        'Buka menu Jurnal Trading.',
        'Sekali di awal, isi Equity Awal ($), target harian, batas rugi harian, dan target bulanan.',
        'Tambah trade: tanggal, pair, hasil, RR, PnL, setup, alasan entry, link chart, catatan.',
        'Saring per pair atau hasil, dan unduh lewat Download Excel.',
      ] },
      { jenis: 'poin', judul: 'Peringkat & kompetisi', isi: [
        'Tidak ada pendaftaran: mengisi jurnal = ikut kompetisi yang sedang berjalan.',
        'Skor = total PnL selama periode lomba ÷ Equity Awal × 100%.',
        'Equity Awal yang belum diisi dihitung $10.000, jadi isi dengan benar.',
        'Trade dihitung menang bila hasilnya Take Profit atau SL Profit.',
      ] },
    ],
  },
  {
    id: 'isi-jurnal', grup: 'fitur', judul: 'Cara mengisi jurnal (backtest & forward test)',
    ringkas: 'Pisahkan akun backtest dan akun live, isi tiap kolom dengan benar, dan catat juga setup yang kamu skip.',
    blok: [
      { jenis: 'teks', isi: 'Jurnal yang rapi menjawab satu pertanyaan: setup mana yang benar-benar menghasilkan uang buat kamu. Backtest (latihan di replay TradingView) dan forward test (trading sungguhan di akun sendiri atau prop firm) dicatat di jurnal yang sama, tapi di akun yang berbeda.' },
      { jenis: 'langkah', judul: '1. Siapkan akun di jurnal', isi: [
        'Buka Jurnal Trading → Pengaturan → Kelola akun.',
        'Buat satu akun untuk backtest, jenis Demo, misalnya "Backtest Gold". Equity awal bebas, contoh $10.000.',
        'Buat akun untuk trading sungguhan: jenis Akun pribadi atau Prop firm, dengan equity awal sesuai saldo aslinya.',
        'Jadikan akun live sebagai akun utama (tanda ★). Hanya akun utama yang dihitung di Peringkat dan Kompetisi, jadi akun backtest jangan dijadikan utama.',
        'Sebelum menyimpan trade, pastikan kolom AKUN sudah benar.',
      ] },
      { jenis: 'gambar', src: '/panduan/jurnal/11-kelola-akun.jpg', alt: 'Kelola akun trading', ket: 'Pengaturan → Akun Trading: Akun Live jadi utama (★), Backtest Gold jenis Demo.' },
      { jenis: 'gambar', src: '/panduan/jurnal/01-akun-kpi.jpg', alt: 'Pilih akun dan kartu KPI', ket: 'Pilih akun di atas. Kartu KPI: total trade, net profit, win rate, profit factor, max drawdown, expectancy. Menu tab di bawahnya.' },
      { jenis: 'tabel', kolom: ['Kolom', 'Cara mengisi'], baris: [
        ['Tanggal', 'Tanggal entry. Untuk backtest, tanggal di replay, bukan tanggal hari ini.'],
        ['Pair · Timeframe', 'Pair yang ditradingkan dan TF entry (mis. XAUUSD, M5).'],
        ['Setup', 'Pilih dari daftar atau ketik nama sendiri, mis. "Simple SMC – Entry". Pakai nama yang sama setiap kali supaya performa per setup terbaca. Untuk skip, awali dengan "Skip –" lalu alasannya.'],
        ['Bias · Direction · Sesi', 'TF bias yang kamu ikuti (mis. H1), Buy atau Sell, dan sesi saat entry.'],
        ['Hasil', 'Lihat tabel arti hasil di bawah.'],
        ['RR', 'Hasil dalam R. TP 3R diisi 3, kena SL diisi -1, BE diisi 0.'],
        ['PnL ($)', 'Untung/rugi dalam dolar. Backtest: R × risk per trade (risk $50 → TP 3R = 150, SL = -50). Live: angka asli dari broker.'],
        ['POI · Fibo · Emosi', 'Zona entry, level fibo (Entry 0.725 / Deep 0.824), dan perasaanmu saat entry. Isi Emosi dengan jujur.'],
        ['Alasan entry', 'Struktur bias dan LTF, leg yang dipakai, dan kenapa valid. Tulis singkat tapi lengkap.'],
        ['Chart 1–3', 'Link gambar chart: 1 = TF bias, 2 = TF tengah, 3 = TF entry. Di TradingView tekan Alt+S, lalu tempel link-nya.'],
        ['Keterangan', 'Jam terisi, jam TP/SL, dan pelajaran dari trade itu.'],
      ] },
      { jenis: 'gambar', src: '/panduan/jurnal/10-input-trade.jpg', alt: 'Contoh isi form trade', ket: 'Contoh trade backtest yang terisi lengkap (+ Input Trade / Edit).' },
      { jenis: 'tabel', kolom: ['Hasil', 'Kapan dipakai', 'Masuk equity?'], baris: [
        ['Take Profit', 'Kena TP', 'Ya'],
        ['Stop Loss', 'Kena SL penuh', 'Ya'],
        ['SL Profit', 'SL sudah digeser ke profit lalu kena', 'Ya'],
        ['Break Even', 'SL sudah di harga entry lalu kena', 'Ya (0)'],
        ['No Entry', 'Setup ada tapi sengaja kamu skip karena aturan', 'Tidak'],
        ['Miss Entry', 'Mau entry tapi pending tidak terisi atau terlambat', 'Tidak'],
        ['Running', 'Posisi masih terbuka, ubah setelah selesai', 'Tidak'],
      ] },
      { jenis: 'langkah', judul: '2. Catat juga setup yang kamu skip', isi: [
        'Setiap setup yang kamu lewati karena aturan, catat dengan Hasil = No Entry dan Setup = "Skip – <alasan>", mis. "Skip – VL = IDM TF atas".',
        'Setelah harga jalan, buka Data simulasi (opsional) → "Kalau di-entry, hasilnya": pilih TP atau SL, lalu isi RR skenario (TP 3.85, SL -1; dua peluru yang sama-sama SL boleh diisi -2).',
        'Data ini tidak masuk equity. Ringkasan → panel "Setup yang Di-skip" menunjukkan winrate tiap alasan skip dan total R kalau semuanya diambil, jadi kamu tahu aturan skip mana yang benar-benar menyelamatkan.',
        'Kalau ternyata setup itu seharusnya diambil, klik "Jadikan Entry" di Daftar Trade. Cek PnL-nya, lalu simpan; trade itu masuk hitungan equity.',
      ] },
      { jenis: 'gambar', src: '/panduan/jurnal/10b-input-skip.jpg', alt: 'Contoh baris skip', ket: 'Baris skip: Hasil No Entry, lalu isi Kalau di-entry hasilnya di Data simulasi.' },
      { jenis: 'gambar', src: '/panduan/jurnal/04-setup-skip.jpg', alt: 'Panel Setup yang Di-skip', ket: 'Ringkasan → Setup yang Di-skip: winrate tiap alasan skip dan total R kalau semuanya diambil.' },
      { jenis: 'langkah', judul: '3. Isi data running (untuk simulasi Break Even)', isi: [
        'Running tertinggi (R): sejauh apa harga sempat jalan ke arah profit sebelum trade selesai. Contoh: SL 20 poin dan harga sempat profit 30 poin = 1.5.',
        'Balik ke entry setelah running (R): R tertinggi yang dicapai sebelum harga kembali menyentuh harga entry. Isi 0 kalau harga tidak pernah balik ke entry sampai TP.',
        'Contoh trade TP: running sampai 1.2R, balik ke entry, lalu lanjut ke TP 3R → Running tertinggi 3, Balik ke entry 1.2.',
        'Contoh trade SL: sempat profit 1.5R lalu berbalik kena SL → cukup isi Running tertinggi 1.5.',
        'Di Ringkasan → "Simulasi Break Even", isi "BE di X R" untuk melihat apakah memasang BE menaikkan atau menurunkan total R kamu.',
      ] },
      { jenis: 'gambar', src: '/panduan/jurnal/05-simulasi-be.jpg', alt: 'Panel Simulasi Break Even', ket: 'Contoh BE di 1R: total R dan win rate asli dibandingkan dengan pakai BE.' },
      { jenis: 'poin', judul: '4. Fitur di setiap tab jurnal', isi: [
        'Ringkasan: gauge Win Rate vs Impas (garis putih = win rate minimal supaya tidak rugi), grafik Pertumbuhan Equity, Performa per Setup, Setup yang Di-skip, Simulasi BE, BUY vs SELL, Drawdown, Streak & Rekor, Breakdown Hasil.',
        'Analisa Waktu: performa per sesi, per hari, dan per bulan — untuk tahu jam dan hari terbaikmu.',
        'Pair & Setup: performa per pair, per setup, per FIBO entry, dan per emosi saat entry.',
        'Daftar Trade: semua trade, bisa disaring per setup/hasil. Klik baris untuk melihat alasan, keterangan, dan gambar chart. Tombol Edit, Hapus, dan Jadikan Entry (khusus skip).',
        '+ Input Trade: form untuk mencatat trade baru.',
        'Pengaturan: kelola akun trading dan target harian/bulanan. Import/Download Excel ada di kanan atas.',
        'Koreksi mentor: kalau mentor mengoreksi trade, muncul label BARU dan kartu Evaluasi dari Mentor.',
      ] },
      { jenis: 'gambar', src: '/panduan/jurnal/02-ringkasan-equity.jpg', alt: 'Ringkasan: win rate dan equity', ket: 'Tab Ringkasan: Win Rate vs Impas dan Pertumbuhan Equity.' },
      { jenis: 'gambar', src: '/panduan/jurnal/03-performa-setup.jpg', alt: 'Performa per Setup', ket: 'Performa per Setup: klik baris untuk melihat trade setup itu.' },
      { jenis: 'gambar', src: '/panduan/jurnal/07-analisa-waktu.jpg', alt: 'Analisa Waktu', ket: 'Tab Analisa Waktu: per sesi dan per hari.' },
      { jenis: 'gambar', src: '/panduan/jurnal/08-pair-setup.jpg', alt: 'Pair & Setup', ket: 'Tab Pair & Setup: performa per setup.' },
      { jenis: 'gambar', src: '/panduan/jurnal/09-daftar-trade.jpg', alt: 'Daftar Trade', ket: 'Tab Daftar Trade: baris yang dibuka menampilkan alasan, keterangan, dan 3 gambar chart.' },
      { jenis: 'poin', judul: 'Backtest vs forward test', isi: [
        'Backtest: catat setiap setup yang muncul di replay, termasuk yang di-skip. Jangan pilih-pilih hanya yang menang; jurnal backtest yang jujur adalah dasar keputusan sistem.',
        'Backtest: pakai risk per trade yang tetap (mis. $50 = 1R) supaya PnL bisa dibandingkan antar trade.',
        'Forward test: isi PnL dari hasil broker, termasuk komisi. Kalau risk-nya berbeda-beda, RR tetap ditulis dalam R supaya statistik per setup tetap adil.',
        'Forward test: tulis Emosi dan Keterangan setelah posisi selesai, selagi masih ingat.',
        'Bandingkan winrate dan rata-rata R setup yang sama di akun backtest dan akun live. Kalau hasil live jauh di bawah backtest, biasanya masalahnya di eksekusi, bukan di setup.',
      ] },
      { jenis: 'tips', isi: 'Status "✅ Profit" di Performa per Setup baru muncul setelah 5 trade per setup. Artinya rata-rata R setup itu plus, bukan berarti sering TP. Kumpulkan sampel dulu sebelum menyimpulkan.' },
      { jenis: 'awas', isi: 'Jangan masukkan trade backtest ke akun utama. Akun utama dihitung di Peringkat dan Kompetisi, jadi trade replay di sana membuat skor kamu tidak adil.' },
    ],
  },
  {
    id: 'rules-propfirm', grup: 'fitur', judul: 'Rules prop firm',
    ringkas: 'Panduan drawdown, payout, news, dan larangan 9 prop firm, lengkap dengan contoh kasus berhitung.',
    blok: [
      { jenis: 'teks', isi: 'Sebelum membeli challenge, baca dulu aturan prop firm yang kamu pilih. Panduan ini merangkum rules Propanium, FundingPips, The5ers, HolaPrime, OneFunded, Sure Leverage Funding, Tradeify, dan TopOne Trader dalam bahasa sederhana.' },
      { jenis: 'tautan', label: 'Buka Panduan Rules Prop Firm', href: '/panduan-propfirm', ket: 'Drawdown harian & maksimal, jam reset dalam WIB/WITA, syarat payout, news, dan larangan.' },
      { jenis: 'awas', isi: 'Rules prop firm bisa berubah sewaktu-waktu. Selalu cek halaman resmi prop firm sebelum membeli.' },
      { jenis: 'tips', isi: 'Status prop firm kamu (DA, P1, P2, Master, MPAID) bisa diset di dashboard: menu Funded → Status Saya.' },
    ],
  },
  {
    id: 'lainnya', grup: 'fitur', judul: 'Ulasan, referral & promo',
    ringkas: 'Bagikan ulasan, ajak teman, dan manfaatkan promo.',
    blok: [
      { jenis: 'langkah', judul: 'Tulis ulasan', isi: [
        'Buka menu Tulis Ulasan, pilih bintang, dan ceritakan pengalamanmu.',
        'Ulasan yang disetujui admin tampil di halaman utama.',
      ] },
      { jenis: 'langkah', judul: 'Referral', isi: [
        'Buka menu Referral dan salin link referral kamu, lalu bagikan lewat WhatsApp atau Telegram.',
        'Teman yang daftar kelas atau beli indikator lewat link itu (dalam 30 hari) tercatat sebagai undanganmu.',
        'Setelah admin memverifikasi pembayaran pertamanya, 10% dari nominal yang dia bayar otomatis masuk ke Saldo Reward kamu.',
        'Isi Data Penarikan (bank atau e-wallet), lalu klik Tarik Saldo (minimal Rp100.000) dan kirim pesan WA yang terbuka ke admin.',
        'Status penarikan tampil di Riwayat Penarikan: PROSES, lalu SELESAI setelah admin transfer.',
      ] },
      { jenis: 'poin', judul: 'Promo & kode diskon', isi: [
        'Saat ada event, halaman menolakrugi.com/produk memuat semua penawaran dan hitung mundurnya.',
        'Kode diskon tidak ditumpuk dengan promo: yang dipakai diskon terbesar.',
        'Kode tidak berlaku untuk upgrade kelas.',
        'Harga promo berlaku untuk pembayaran selama periode event.',
      ] },
    ],
  },
];

/** Topik yang cocok dengan kata kunci (judul, ringkasan, dan isi blok). */
export function cariTopik(topik: TopikPanduan[], q: string): TopikPanduan[] {
  const k = q.trim().toLowerCase();
  if (!k) return topik;
  return topik.filter((t) => {
    const teks = [t.judul, t.ringkas, ...t.blok.flatMap((b) =>
      b.jenis === 'tabel' ? [...b.kolom, ...b.baris.flat()] : b.jenis === 'tautan' ? [b.label, b.ket ?? ''] : b.jenis === 'gambar' ? [b.alt, b.ket ?? ''] : 'judul' in b && b.judul ? [b.judul, ...([] as string[]).concat(b.isi)] : ([] as string[]).concat(b.isi),
    )].join(' ').toLowerCase();
    return k.split(/\s+/).every((w) => teks.includes(w));
  });
}
