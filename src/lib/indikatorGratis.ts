// Indikator gratis untuk member kelas (Bronze/Silver/Gold/Platinum): isi sub-tab "Gratis Member" di menu Produk
// dan kartu di Beranda dashboard. Settingan mengikuti gambar settingan mentor (30 Des 2026).
// Tidak ada angka hasil backtest di sini. Dicek: node scripts/check-indikator-gratis.mjs

export interface IndikatorGratis {
  id: 'scob-poi' | 'scob-idm' | 'adr-dashboard';
  nama: string;
  ringkas: string;
  /** Chart yang dipakai, tampil sebagai label kecil. */
  chart: string;
  pair: string;
  link: string;
  video?: string;
  gambar: string;
  ketGambar: string;
  /** Gambar berbentuk tabel kecil (tinggi), bukan chart lebar. */
  gambarTegak?: boolean;
  gambarSetelan?: string;
  fungsi: string[];
  setelan: { nama: string; isi: string; ket?: string }[];
  catatanSetelan: string;
  pakai: string[];
  alert?: string[];
  ingat: string[];
}

export const CARA_PASANG: { judul: string; isi: string }[] = [
  { judul: 'Buka link indikatornya', isi: 'Klik tombol "Buka di TradingView" di atas, lalu login ke akun TradingView kamu. Akun gratis juga bisa.' },
  { judul: 'Tambah ke favorit', isi: 'Klik "Tambah ke daftar favorit" di halaman indikator. Cukup sekali.' },
  { judul: 'Pasang di chart', isi: 'Klik "Gunakan pada chart". Lain kali buka chart, klik menu Indikator, lalu pilih Favorit.' },
  { judul: 'Samakan settingannya', isi: 'Klik 2x nama indikator di pojok kiri atas chart, buka tab Input, samakan dengan daftar settingan di bawah, lalu klik Ok.' },
];

export const CATATAN_PASANG = 'TradingView gratis hanya muat 2 indikator di satu chart. Kalau penuh, lepas dulu salah satu, baru pasang yang lain. Kalau muncul tulisan "Invite-only", berarti yang terbuka script lama. Buka lagi dari link di halaman ini.';

export const INDIKATOR_GRATIS: IndikatorGratis[] = [
  {
    id: 'scob-poi',
    nama: 'SCOB POI',
    ringkas: 'Menandai area SCOB otomatis di chart, jadi kamu tidak perlu mencari pola tiga candle satu per satu.',
    chart: 'Chart M5', pair: 'Semua pair',
    link: 'https://id.tradingview.com/script/bAxSq29B/',
    video: 'https://youtu.be/FMIF3R93j8Y',
    gambar: '/indikator-gratis/scob-poi.webp',
    ketGambar: 'Kotak hijau adalah SCOB buy yang belum tertembus. Kotak abu-abu dan merah hanya contoh posisi, bukan dari indikator.',
    gambarSetelan: '/indikator-gratis/setelan-scob-poi.webp',
    fungsi: [
      'SCOB (Single Candle Order Block) terbentuk dari tiga candle. Candle kedua menyapu ujung candle pertama, lalu candle ketiga close melewati candle kedua. Area SCOB adalah candle kedua, dari high sampai low.',
      'Kotak hijau untuk buy, kotak ungu untuk sell. Kotaknya hilang sendiri kalau sudah ditembus close candle.',
      'SCOB M15 (HTF) bisa ikut tampil di chart M5.',
    ],
    setelan: [
      { nama: 'Show SCOB POI', isi: 'Nyala' },
      { nama: 'Mitigation Method', isi: 'Close', ket: 'Kotak hilang kalau body candle close menembusnya.' },
      { nama: 'Show Last X SCOB', isi: '15' },
      { nama: 'Volatility Filter (ATR)', isi: 'Nyala' },
      { nama: 'Show Buy/Sell Label on Retest', isi: 'Mati', ket: 'Supaya chart tetap bersih.' },
      { nama: 'Color Trigger Candle', isi: 'Nyala' },
      { nama: 'Show HTF SCOB', isi: 'Nyala', ket: 'Bawaannya mati, jadi harus dinyalakan.' },
      { nama: 'HTF Timeframe', isi: '15 menit', ket: 'Bawaannya 4 jam, jadi harus diganti.' },
      { nama: 'Show Last X HTF SCOB', isi: '10' },
    ],
    catatanSetelan: 'Yang paling sering terlewat: Show HTF SCOB dan HTF Timeframe. Kalau tidak diubah, SCOB M15 tidak akan muncul.',
    pakai: [
      'Baca structure dulu. Structure bullish cari SCOB buy, structure bearish cari SCOB sell.',
      'Pilih SCOB terdekat dari harga yang searah structure.',
      'Entry limit di tepi SCOB yang paling dekat dengan harga. SL di luar ujung SCOB yang satunya.',
      'TP di liquidity terdekat yang masuk akal, usahakan minimal 2R.',
      'Belum yakin? Tunggu harga masuk ke SCOB dulu, baru cari konfirmasi.',
    ],
    ingat: [
      'Kotak SCOB bukan perintah entry. Tidak semua SCOB menahan harga.',
      'Untuk scalping paling enak dipakai saat pagi dan malam.',
    ],
  },
  {
    id: 'scob-idm',
    nama: 'SCOB IDM',
    ringkas: 'Menunggu Idm diambil dulu, baru mencari SCOB searah structure. Entry, SL, dan TP langsung tertulis di chart.',
    chart: 'Chart M5', pair: 'XAUUSD, US30, NAS100',
    link: 'https://id.tradingview.com/script/8VJUz1Hq-SCOB-IDM-menolakrugi/',
    gambar: '/indikator-gratis/scob-idm.webp',
    ketGambar: 'Kotak merah jarak SL, kotak abu-abu jarak TP. Panel di kanan bawah menunjukkan kondisi sekarang.',
    gambarSetelan: '/indikator-gratis/setelan-scob-idm.webp',
    fungsi: [
      'Membaca structure M5 dan M15 sekaligus, jadi kamu tidak perlu pindah timeframe.',
      'Menandai Idm yang sudah diambil dengan garis putus-putus, lalu menunggu SCOB M5 atau SCOB M15 (HTF) terbentuk.',
      'Menulis harga limit, SL, dan TP. Setelah itu posisinya diikuti sampai kena TP, kena SL, atau batal.',
    ],
    setelan: [
      { nama: 'Entry yang diambil', isi: 'Sesuai jurnal (tabel per pair)' },
      { nama: 'Maksimal entry per Idm', isi: '2' },
      { nama: 'TP minimal (R)', isi: '2' },
      { nama: 'Jarak SL/TP otomatis', isi: 'Nyala', ket: 'Menyesuaikan sendiri untuk gold, US30, dan NAS100.' },
      { nama: 'Jumlah entry lama', isi: '10' },
      { nama: 'Tampilkan limit yang batal', isi: 'Nyala' },
      { nama: 'Tampilkan entry yang di-skip', isi: 'Mati' },
      { nama: 'Model setup, garis Idm, panel', isi: 'Nyala semua' },
    ],
    catatanSetelan: 'Semua ini sama dengan settingan bawaan, jadi begitu dipasang sudah bisa langsung dipakai.',
    pakai: [
      'Buka chart M5 dengan candle biasa. Jangan pakai Heikin Ashi atau Renko.',
      'Lihat baris Status di panel. Selama tulisannya masih "Tunggu", belum ada yang perlu dipasang.',
      'Kalau Status jadi "LIMIT aktif", baca Model dan Nilai model, lalu cocokkan dengan analisamu sendiri.',
      'Hitung risk, lalu pasang limit di broker sesuai Entry, SL, dan TP yang tertulis di chart.',
      'Limit di chart hilang atau berubah jadi "batal"? Hapus juga limit di broker kamu.',
      'Entry ke-2 hanya diambil kalau entry ke-1 sudah kena SL.',
    ],
    alert: [
      'Klik Alert di TradingView, pilih SCOB IDM menolakrugi di Condition, lalu pilih "Any alert() function call".',
      'Satu alert berlaku untuk satu pair. Setelah settingan diubah, hapus alert lama dan buat lagi.',
      'Alert indikator butuh paket TradingView berbayar.',
    ],
    ingat: [
      'Indikator ini tidak mengirim order. Yang memasang dan menghapus limit tetap kamu.',
      'Baris "Diambil" di panel bukan sinyal entry. Isinya jenis setup yang boleh diambil kalau nanti muncul.',
      'Nilai "Andalan" atau "Bagus" bukan jaminan TP. Pakai risk yang sama di setiap entry.',
      'Di pair lain, panel menulis "Belum dibacktest".',
    ],
  },
  {
    id: 'adr-dashboard',
    nama: 'ADR Dashboard',
    ringkas: 'Menunjukkan rata-rata gerak harga dalam satu hari, supaya kamu tahu gerakan sekarang sudah jauh atau belum.',
    chart: 'Chart Daily', pair: 'Semua pair',
    link: 'https://id.tradingview.com/script/ZwDsOMgN/',
    gambar: '/indikator-gratis/adr-dashboard.webp',
    ketGambar: 'Contoh tampilan panelnya. Bagian Market Structure baru terisi kalau disambungkan ke SMC v4.3.',
    gambarTegak: true,
    fungsi: [
      'ADR (Average Daily Range) adalah rata-rata jarak high ke low dalam satu hari.',
      'Panelnya menampilkan ADR 1 tahun, 6 bulan, 3 bulan, dan 1 bulan. Satuannya otomatis: pips untuk forex dan gold, poin untuk indeks.',
      'Bisa disambungkan ke indikator SMC v4.3 untuk membaca trend dan range structure. Ini opsional.',
    ],
    setelan: [
      { nama: 'Semua settingan', isi: 'Bawaan', ket: 'Tidak ada yang perlu diubah.' },
      { nama: 'Timeframe chart', isi: 'Daily (1D)', ket: 'Wajib, supaya angkanya benar.' },
      { nama: 'Sambungan Market Structure', isi: 'Mati', ket: 'Bawaannya memang mati.' },
    ],
    catatanSetelan: 'Baca angkanya di chart Daily. Di M15 dan M5 hitungannya tidak sesuai, jadi jangan dipakai di sana.',
    pakai: [
      'Buka chart Daily di pair kamu, lalu catat angka "1 Year".',
      'Pindah ke M15 dan ukur range BIAS dari VH ke VL pakai alat Price Range.',
      'Range lebih kecil dari ADR berarti gerakannya belum terlalu jauh. Utamakan setup yang searah BIAS.',
      'Range lebih besar dari ADR berarti gerakannya sudah panjang. Counter atau structure internal boleh dilihat, tapi tetap tunggu konfirmasi.',
    ],
    ingat: [
      'ADR hanya pelengkap untuk membaca kondisi market, bukan sinyal entry.',
      'Cek ulang angkanya sesekali, karena ADR ikut berubah.',
    ],
  },
];

export const ID_GRATIS = INDIKATOR_GRATIS.map((x) => x.id);
