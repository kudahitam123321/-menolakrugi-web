# Menu Funded di Dashboard Member — Design

Tanggal: 2026-12-02 · Status: disetujui pemilik 2026-12-02

## Intent & alasan

Pemilik ingin satu tempat khusus di dashboard member untuk semua hal soal funded (prop firm): panduan cara lolos, rules tiap prop firm, rekomendasi firm. Sekarang isinya tersebar: status funded di menu "Status Trading", daftar prop firm di menu "Broker", rules di halaman publik `/panduan-propfirm`, tips di `/tips-lolos-funded`. Member harus bolak-balik, dan daftar prop firm di member praktis kosong (FundingPips tercatat `jenis = 'broker'`).

Pemilik menyerahkan cara membuatnya ("atur saja bagaimana efektifnya"); keputusan di bawah adalah usulan yang sudah disetujui pemilik pada 2026-12-02.

## Goals

- Satu menu sidebar **Funded** berisi 4 sub-tab: **Panduan**, **Rules Prop Firm**, **Rekomendasi**, **Status Saya**.
- Member bisa membandingkan rules 8 prop firm dalam satu tabel dan membuka bab lengkapnya.
- Rekomendasi prop firm dikelola admin dari tempat yang sudah ada (Admin → Broker, tabel `brokers`).
- Tampilan mengikuti gaya terang dashboard (token `LP` yang dipakai tab `tools`/`funded` sekarang), enak di HP.

## Non-goals

- Tidak membuat tabel database baru untuk rules prop firm (data rules di kode).
- Tidak mengubah logika Status Trading / sinkron Discord.
- Tidak mengubah halaman publik `/panduan-propfirm` dan `/tips-lolos-funded`.
- Tidak membuat fitur tracking challenge (progress akun, equity, dll.).

## Anti-goals

- Member kelas yang sekarang biasa pakai "Status Trading" tidak boleh kehilangan fitur itu atau bingung mencarinya.
- Jangan sampai dashboard jadi berat (jangan iframe halaman 534 KB).
- Jangan menampilkan angka rules yang beda dengan panduan publik.

## Approaches

| | Pendekatan | Trade-off |
|---|---|---|
| **A (dipilih)** | Ubah menu `funded` ("Status Trading") jadi menu **Funded** dengan 4 sub-tab | Semua di satu tempat, jumlah menu tidak bertambah. Perlu menata ulang tab yang ada. |
| B | Menu Funded baru, Status Trading tetap terpisah | Lebih sedikit perubahan, tapi dua menu mirip → member bingung. |
| C | Tempel `/panduan-propfirm` & `/tips-lolos-funded` lewat iframe | Paling cepat, tapi berat (534 KB), gaya beda, tidak enak di HP. |

Dipilih A karena tujuan pemilik adalah *satu tempat* untuk funded.

## Desain

### Sidebar & akses
- Item sidebar `funded` diganti label **Funded** (ikon `Rocket` tetap). Id tab tetap `funded` supaya URL `/member#funded` lama tetap jalan.
- Sub-tab aktif ikut URL hash: `/member#funded` (default = Panduan), `#funded/rules`, `#funded/rekomendasi`, `#funded/status`. Perlu perluasan kecil di `src/lib/tabUrl.ts` (tab utama = bagian sebelum `/`) dan tes di `scripts/check-tab-url.mjs`. Tombol lama yang memanggil `setActive('funded')` dari kartu dashboard (baris ~1617 & ~1657, terkait status) diarahkan ke sub-tab **Status Saya**.
- **Akses:** Panduan, Rules, Rekomendasi terbuka untuk semua member yang login, termasuk pembeli indikator (isi ini memang publik). **Status Saya** tetap khusus member kelas; untuk pembeli indikator sub-tab ini tampil terkunci dengan ajakan upgrade (pola gembok yang sudah dipakai `SIDEBAR_INDIKATOR`).
- Konsekuensi: `funded` dikeluarkan dari `SIDEBAR_INDIKATOR_TERKUNCI` dan dipindah ke bagian menu yang bisa dipakai di `SIDEBAR_INDIKATOR`; render tab `funded` tidak lagi diblok `!isIndikatorMember` (blok kunci baris ~1841 juga dikecualikan untuk `funded`).

### Sub-tab 1 — Panduan
Isi `/tips-lolos-funded` dibangun ulang sebagai komponen React (`src/components/funded/FundedPanduan.tsx`), gaya `LP`:
hook singkat (8 dari 10 gagal) → 3 kartu data → 5 penyebab → 8 aturan → **kalkulator risk** (sama persis logikanya dengan halaman publik) → checklist harian. Sumber data dicantumkan di bawah.
Logika kalkulator dipindah ke fungsi murni `hitungRisikoChallenge()` di `src/lib/funded.ts` dan dicek dengan `node scripts/check-funded.mjs` (pola `check-*.mjs` yang sudah ada). Nilai acuan: target 8, daily 5, maxDD 10, risk 0,5, RR 3 → 6 TP, 9 loss ke daily, 19 loss ke maxDD, daily stop −2,5%.

### Sub-tab 2 — Rules Prop Firm
- Data di `src/lib/propfirmRules.ts`: satu entri per firm (8 firm, urutan sama dengan panduan) — `id`, `nama`, `logo` (path ke `/propfirm-logo/<id>.png`, file logo diekstrak dari panduan), `anchor` (`p-program`, `fp-program`, `t5-program`, `hp-program`, `of-program`, `sl-program`, `tf-program`, `to-program`), `programAcuan` (nama program yang ditampilkan), `jumlahProgram`, `target`, `dailyDD`, `maxDD`, `batasWaktu`, `news`, `weekend`, `consistency`, `payout`, `cocokUntuk: ('scalper'|'swing'|'news'|'ea'|'pemula')[]`. Semua nilai diambil dari tabel "Program & parameter" + bab news/weekend/payout di panduan; kalau panduan menyebut "belum jelas", tulis "Belum jelas".
- **Program acuan per firm:** program 2-step standar firm itu; kalau firm tidak punya 2-step, program 1-step standar. Nama program selalu tampil di baris supaya tidak menyesatkan. *(Keputusan builder — lihat Calls.)*
- Tampilan: tabel perbandingan (scroll horizontal di HP, kolom firm sticky) + filter chip "Cocok untuk" + tombol **Baca lengkap** per firm membuka `/panduan-propfirm#<anchor>` di tab baru. Di atas tabel: catatan "rules dicek 1 Des 2026, bisa berubah — cek halaman resmi".

### Sub-tab 3 — Rekomendasi
- Sumber: `brokers` dengan `jenis = 'propfirm'` (state `brokers` yang sudah di-fetch di DashboardPage). Kartu: logo, nama, `deskripsi` (alasan mentor), badge `diskon` (kode/teks diskon) dengan tombol salin, tombol **Daftar** ke `link`. Kalau firm juga ada di `propfirmRules.ts` (cocokkan nama, case-insensitive), tampilkan 3 angka kunci (target / daily / max DD) + link "Lihat rules".
- Kosong → teks "Rekomendasi sedang disiapkan mentor" + link ke sub-tab Rules.
- Menu **Broker** (`tools`): bagian daftar prop firm dihapus, diganti kartu kecil "Prop firm sekarang ada di menu Funded →". `PanduanPropfirmLink` di tab `tools` diganti kartu itu juga.
- Data: ubah baris FundingPips di `brokers` jadi `jenis = 'propfirm'` (satu UPDATE lewat REST, dicatat di `activity_log`).

### Sub-tab 4 — Status Saya
Isi tab `funded` yang sekarang dipindah apa adanya (status DA/P1/P2/Master/MPAID/Ap + Discord). `PanduanPropfirmLink` di sana dihapus (sudah tergantikan sub-tab lain).

## Constraints
- Tanpa routing library; pola inline style + token `LP` seperti tab `tools`/`funded`.
- Tidak ada test suite; verifikasi = `npm run typecheck` (tanpa error baru di file yang disentuh), `node scripts/check-tab-url.mjs`, `node scripts/check-funded.mjs`, dan cek di dev server (desktop + 375 px) sebagai member kelas dan pembeli indikator.
- Push ke `main` = deploy otomatis; push hanya setelah pemilik setuju.

## Calls yang saya ambil (silakan dikoreksi)
1. Program acuan di tabel = 2-step standar (atau 1-step kalau tidak ada 2-step).
2. Sub-tab default = Panduan (bukan Status Saya).
3. Pembeli indikator boleh lihat Panduan/Rules/Rekomendasi; Status Saya terkunci.
4. Logo firm di dashboard disimpan sebagai file kecil di `public/propfirm-logo/`, bukan base64.

## Dibiarkan ke builder
Tata letak detail kartu/tabel, teks microcopy, ikon chip, urutan kolom tabel.
