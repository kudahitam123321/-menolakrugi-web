# Bayar Otomatis via Midtrans — Design

Tanggal: 2026-12-07 · Tahap 1 dari rencana otomasi (bayar → aktif tanpa admin)

## Tujuan

Customer membayar langsung di website (QRIS, VA bank, GoPay, ShopeePay, dll. lewat Midtrans Snap). Begitu pembayaran lunas, order langsung aktif tanpa admin, dan semua langkah yang sekarang dikerjakan admin ikut jalan otomatis.

Langkah aktivasi yang sekarang ada di `AdminPage.updateOrderStatus`:

- order diubah ke `aktif` dan `activated_at` diisi;
- akun member diaktifkan (`is_active = true`; pembeli dari `/bayar` sekarang masih diaktifkan manual);
- komisi referral 10% dibuat untuk pembayaran pertama;
- tier member naik kalau order-nya upgrade (`kode_diskon = 'UPGRADE:…'`);
- role Discord indikator disinkronkan (`sync-indicator`).

**Sukses** berarti: customer membayar, dan dalam hitungan detik halaman berubah menjadi "Pembayaran berhasil, akun aktif". Admin tidak perlu menyentuh apa pun.

## Bukan tujuan

- Transfer manual + konfirmasi WA **tetap ada** sebagai pilihan kedua dan tidak diubah.
- Langganan otomatis (auto-debit bulanan) tidak termasuk; perpanjangan tetap order baru.
- Notifikasi WA otomatis ke customer/owner tidak termasuk; itu Tahap 2–3.
- Mengunci RLS `orders` tidak termasuk. Lihat bagian Risiko.

## Anti-tujuan

Hal yang dianggap gagal walaupun fiturnya "jalan":

- Order aktif dengan nominal yang lebih kecil dari harga sebenarnya.
- Order yang sama diaktifkan dua kali, sehingga komisi referral dobel.
- Server Key Midtrans masuk ke repo atau ke kode browser.

## Pendekatan

Ada tiga pendekatan yang dipertimbangkan:

1. **Snap + Cloudflare Pages Functions (dipilih).** Fungsi server membuat transaksi Snap dengan harga yang dihitung server sendiri. Browser membuka popup Snap. Webhook Midtrans memanggil fungsi kedua untuk aktivasi. Tidak perlu server baru, karena Pages Functions sudah dipakai untuk `/api/mrbot`.
2. **Payment Link Midtrans buatan admin.** Tanpa kode, tapi admin tetap harus membuat link per order dan mengaktifkan order sendiri. Ini tidak otomatis.
3. **Aktivasi di bot Railway.** Bisa, tetapi logika bayar jadi tersebar di repo lain, dan ikut mati kalau bot mati.

Abang memilih Midtrans. Pendekatan 1 adalah satu-satunya yang benar-benar otomatis tanpa server baru.

## Cara kerja

```
Browser (/bayar/akun, /payment, dashboard)      Cloudflare Function                 Midtrans
  klik "Bayar Otomatis" ──POST /api/bayar/buat {order_id}──▶ hitung ulang harga dari DB
                                                         ──▶ buat transaksi Snap (Server Key)
  ◀── {token, client_key, mode} ─────────────────────────
  buka popup Snap, customer bayar ─────────────────────────────────────────────▶
                                                         ◀── POST /api/bayar/notifikasi
                                                             cek signature + cek status ke API Midtrans
                                                             lunas & nominal cocok → aktivasi
  halaman cek status order tiap 3 dtk → "Akun aktif"
```

### 1. `POST /api/bayar/buat` — membuat transaksi

- Input: `{ order_id }`.
- Ambil order, member, dan data harga dari Supabase.
- **Harga dihitung ulang di server.** Angka `total_bayar`/`diskon_applied` dari browser tidak dipercaya, karena tabel `orders` bisa ditulis siapa saja. Fungsi harga yang sama dengan frontend dipakai ulang (`src/lib/indikatorV5.ts`, `src/lib/upgradeKelas.ts` — keduanya murni tanpa impor), lewat satu modul baru `src/lib/hargaOrder.ts`:
  - **Order indikator** (`plan_type` ada):
    - Kalau produk punya harga, pakai `paketDariProduk(produk, now, event, { kelas: memberKelasBerbayar(member.tier) })`.
    - Kalau produk tanpa harga, pakai paket dari `landing_preview_config` (perilaku lama `/bayar`).
    - Lalu `diskonEfektif(diskonPaket, diskonKode)`.
  - **Order kelas** (`product_id` null): `tierDenganEvent` untuk `tier_member`, lalu `min(harga event, harga asli − kode)`, sama seperti `/payment`.
  - **Order upgrade**: `hargaUpgrade(tujuan, dari)`. Kode kupon diabaikan.
  - **Kode diskon** diakui hanya kalau ada di `discount_codes`, `aktif = true`, dan belum lewat `berlaku_hingga`. Kuota tidak dicek ulang, karena kode sudah dihitung `terpakai` saat order dibuat.
- `order_id` Midtrans adalah `<uuid order>-<waktu base36>` (maks. 50 karakter). Dengan begitu customer bisa mencoba bayar lagi kalau transaksi sebelumnya kedaluwarsa.
- Simpan ke order: `total_bayar` (harga server), `midtrans_order_id`.
- Order yang sudah `aktif`, atau harganya 0, ditolak dengan pesan yang jelas.
- Kembalikan `{ token, client_key, produksi }`. Client Key aman tampil di browser; browser memuat `snap.js` dengan key itu.

### 2. `POST /api/bayar/notifikasi` — webhook Midtrans

1. Cek `signature_key = SHA512(order_id + status_code + gross_amount + ServerKey)`. Kalau salah → 403.
2. Ambil status resmi lewat `GET /v2/<order_id>/status` ke API Midtrans, jangan hanya percaya isi webhook.
3. Status `settlement`, atau `capture` dengan `fraud_status = accept`, dianggap lunas.
   - Kalau `gross_amount` sama dengan `total_bayar` order → **aktivasi**.
   - Kalau tidak sama → order ditandai `dibayar` dengan catatan "nominal tidak cocok, cek manual". Order ini muncul di "Perlu Tindakan" lewat filter pending/dibayar yang sudah ada.
4. Status `pending` tidak mengubah apa pun. Status `expire`, `cancel` atau `deny` hanya dicatat; order tetap `pending`, jadi customer bisa bayar ulang atau transfer manual.
5. **Idempoten.** Order yang sudah `aktif` tidak diproses lagi, karena Midtrans bisa mengirim webhook berkali-kali. Update dilakukan dengan syarat `status != 'aktif'` supaya dua webhook bersamaan tidak sama-sama lolos.
6. Selalu balas 200 untuk kasus yang sudah ditangani, supaya Midtrans berhenti mengirim ulang.

### 3. Aktivasi bersama — `src/lib/aktivasiOrder.ts`

Satu fungsi `aktifkanOrder(db, order, opsi)` dipakai **oleh admin dan webhook**:

- `orders`: `status = 'aktif'`, `activated_at`, `dibayar_via` (`'midtrans'` / `'manual'`), `paid_at`.
- `members.is_active = true`.
- Upgrade: tier naik ke `pricing_tiers.name`.
- Komisi referral: `buatKomisiUntukOrder` direfaktor supaya menerima klien Supabase dan tidak memakai `window.prompt`. Prompt nominal tetap ada di sisi admin, sebagai pembungkus.
- Sinkron role Discord: webhook memanggil bot Railway langsung; admin tetap lewat `/api/mrbot`.

Admin juga ikut mengaktifkan member secara otomatis saat order di-set `aktif`. Sekarang pembeli `/bayar` harus diaktifkan dua kali (order, lalu member).

### 4. Tampilan

- **`/bayar/akun`** (setelah isi form `/bayar`): tombol utama "Bayar Otomatis (QRIS / VA / e-wallet)" membuka Snap. Tombol "Konfirmasi via WhatsApp" tetap ada sebagai pilihan kedua. Setelah bayar: "Pembayaran berhasil — akun kamu sudah aktif, silakan login."
- **`/payment`** (kelas & upgrade): tombol yang sama di atas daftar rekening manual.
- **Dashboard → Produk** (modal order, langkah pembayaran): tombol yang sama.
- Selama menunggu webhook, halaman mengecek `orders.status` tiap 3 detik, maksimal 2 menit. Kalau belum aktif: "Pembayaran sedang diproses, akun aktif otomatis dalam beberapa menit."
- Admin → Pesanan: label kecil "via Midtrans" pada order yang dibayar otomatis.

### 5. Konfigurasi

Konfigurasi ini hanya ada di environment variables Cloudflare Pages, tidak pernah di repo:

- `MIDTRANS_SERVER_KEY` (rahasia)
- `MIDTRANS_CLIENT_KEY`
- `MIDTRANS_PRODUKSI` (`"1"` untuk live; kosong = sandbox)
- `BAYAR_OTOMATIS` (`"1"` untuk menampilkan tombol)

Kalau variabelnya belum diisi, tombol "Bayar Otomatis" tidak muncul. Ini dicek lewat `GET /api/bayar/konfig`, jadi situs tetap aman di-deploy sebelum akun Midtrans siap.

URL webhook yang didaftarkan Abang di dashboard Midtrans: `https://<domain>/api/bayar/notifikasi`.

### 6. Database

Migrasi `supabase-bayar-midtrans-migration.sql` dijalankan Abang di Supabase SQL editor. Isinya menambah kolom di `orders`:

- `midtrans_order_id text`
- `dibayar_via text`
- `paid_at timestamptz`
- `midtrans_status text` (status terakhir, untuk dicek admin)

## Pengujian

- `scripts/check-harga-order.mjs`:
  - harga indikator: produk, event, member kelas, kode lebih besar atau lebih kecil dari diskon paket, kode kedaluwarsa;
  - harga kelas: event dan kupon;
  - harga upgrade.
- `scripts/check-midtrans.mjs`:
  - signature benar dan salah;
  - pemetaan status Midtrans ke tindakan (`aktifkan` / `cek-manual` / `abaikan`);
  - format dan pembacaan balik `midtrans_order_id`.
- Uji ujung-ke-ujung di **sandbox Midtrans**: bayar QRIS/VA dengan simulator Midtrans, lalu pastikan order aktif, member aktif, komisi referral tercatat sekali, dan webhook ganda tidak mengubah apa pun. Ini perlu deploy preview, karena webhook butuh URL publik.

## Risiko yang tetap ada (di luar tahap ini)

- Tabel `orders` dan `members` masih bisa diubah siapa saja yang tahu anon key (RLS `using (true)`). Artinya orang yang paham teknis bisa mengubah status order ke `aktif` tanpa bayar. Masalah ini sudah ada dari dulu dan tidak dibuat lebih buruk oleh tahap ini. Menutupnya butuh pindah ke Supabase Auth atau semua tulis-data lewat server: proyek terpisah.

## Yang harus Abang lakukan sendiri

1. Daftar akun Midtrans. Sandbox bisa langsung; untuk live perlu KTP, NPWP (opsional untuk perorangan), dan rekening.
2. Isi Server Key dan Client Key sandbox di Cloudflare Pages → Settings → Environment variables. Jangan dikirim ke chat.
3. Jalankan file migrasi di Supabase.
4. Daftarkan URL notifikasi di dashboard Midtrans.
