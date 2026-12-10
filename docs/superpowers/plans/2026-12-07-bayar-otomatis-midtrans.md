# Bayar Otomatis Midtrans Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Customer bayar lewat Midtrans Snap. Saat lunas, order dan akun aktif otomatis dengan langkah yang sama seperti aktivasi oleh admin.

**Architecture:**
- Logika murni di `src/lib`:
  - `hargaOrder.ts` (harga minimum yang sah)
  - `midtrans.ts` (signature, id, status)
  - `aktivasiOrder.ts` (aktivasi bersama, menerima klien Supabase)
- Cloudflare Pages Functions di `functions/api/bayar/` mengimpor logika itu.
- Satu komponen `TombolBayarOtomatis` dipakai di tiga halaman.

**Tech Stack:** React + TS, Supabase JS, Cloudflare Pages Functions (TS), Midtrans Snap API.

**Spec:** `docs/superpowers/specs/2026-12-07-bayar-otomatis-midtrans-design.md`

## Global Constraints

- Server Key hanya ada di env Cloudflare (`MIDTRANS_SERVER_KEY`), tidak pernah di repo atau browser.
- Tombol tersembunyi kalau `GET /api/bayar/konfig` tidak mengembalikan `{ aktif: true }`. Ini termasuk saat `npm run dev`, karena di sana tidak ada Functions.
- Tagihan = `max(total_bayar order, harga minimum sah)`. Harga dari browser tidak pernah bisa menurunkan tagihan.
- Aktivasi idempoten: update bersyarat `status != 'aktif'`; hanya pemenang yang menjalankan efek samping.
- Teks UI dalam Bahasa Indonesia.

## Review Focus

- Webhook datang dua kali bersamaan: komisi referral tidak boleh dobel.
- Promo berakhir di antara order dibuat dan pembayaran: tagihan naik ke harga yang berlaku.
- Kode diskon tidak valid atau kedaluwarsa: diabaikan, bukan error.
- Order kelas dari `/signup` dengan `total_bayar` null: tagihan = harga minimum sah.
- Midtrans `capture` dengan `fraud_status = challenge`: tidak diaktifkan, ditandai untuk cek manual.

---

### Task 1: `src/lib/hargaOrder.ts` + `scripts/check-harga-order.mjs`

**Interfaces:**
- `hargaMinimumOrder(d: DataHargaOrder): { harga: number; jenis: 'indikator'|'kelas'|'upgrade' } | { error: string }`
- `tagihanOrder(totalBayar: number|null|undefined, minimum: number): number`
- `kodeBerlaku(kode, now): boolean`

`DataHargaOrder` berisi: `order`, `memberTier`, `produk`, `landing`, `event`, `tiersAsli`, `kode`, `now`.

Aturan harga per jenis order:

- **Indikator.** Kandidat harga:
  - dari produk: `paketDariProduk(produk, now, event, { kelas: memberKelasBerbayar(tier) })`;
  - dari paket `landing_preview_config` (`plan1`/`2`/`3`).

  Setiap kandidat = `round(asli × (1 − diskonEfektif(paket, kode) / 100))`. Ambil yang terkecil.
- **Kelas.** `t = tierDenganEvent(tier)`, harga = `min(t.price, round((t.original_price ?? t.price) × (1 − kode / 100)))`.
- **Upgrade.** `hargaUpgrade(tierDenganEvent(tujuan), tiersAsli[dari])`. Kode diabaikan.

Tes:
- event lebih besar dari diskon produk;
- member kelas mendapat `_kelas`;
- kode lebih besar dan lebih kecil dari diskon paket;
- kode kedaluwarsa diabaikan;
- kandidat landing lebih murah dipakai;
- kelas dengan event dan kupon;
- upgrade gold → platinum;
- `tagihanOrder(1000, 1500000) = 1500000` dan `tagihanOrder(null, 900) = 900`.

### Task 2: `src/lib/midtrans.ts` + `scripts/check-midtrans.mjs`

**Interfaces:**
- `idMidtrans(orderId, now): string`
- `orderIdDariMidtrans(id): string`
- `signatureMidtrans(orderId, statusCode, gross, serverKey): Promise<string>` (SHA-512 hex lewat `crypto.subtle`)
- `tindakanStatus(s: {transaction_status, fraud_status?, gross_amount}, totalBayar): 'aktifkan'|'cek-manual'|'abaikan'`
- `basisMidtrans(produksi)` → `{ snap, api, snapJs }`

Tes:
- signature dibandingkan dengan vektor hitungan `node:crypto`;
- id ≤ 50 karakter dan bisa dibaca balik;
- pemetaan status: `settlement` cocok → aktifkan; `settlement` beda nominal → cek-manual; `capture` + `challenge` → cek-manual; `pending`/`expire` → abaikan.

### Task 3: `src/lib/aktivasiOrder.ts`, refaktor `referralKomisi.ts` dan `AdminPage.updateOrderStatus`

**Interfaces:**
- `aktifkanOrder(db, orderId, opsi: { via: 'manual'|'midtrans'; paksa?: boolean; mintaNominal?: (nama) => Promise<number|null>; syncIndikator?: (memberId) => Promise<void> }): Promise<{ menang: boolean; pesan: { teks: string; ok: boolean }[] }>`
- `catatKomisiReferral(db, order, mintaNominal)`: inti `buatKomisiUntukOrder` tanpa `window`.

Admin memanggil `aktifkanOrder` dengan `paksa: true` dan `window.prompt`. Perilaku tetap sama, ditambah `members.is_active = true`.

Verifikasi: `npm run typecheck` (jumlah error tetap baseline 121), `node scripts/check-referral.mjs`, lalu aktifkan satu order uji di admin lewat preview.

### Task 4: Functions + migrasi

File:
- `functions/api/bayar/konfig.ts`
- `functions/api/bayar/buat.ts`
- `functions/api/bayar/notifikasi.ts`
- `supabase-bayar-midtrans-migration.sql`

Verifikasi: bundle setiap function dengan esbuild (`--platform=neutral`) tanpa error.

### Task 5: `src/components/bayar/TombolBayarOtomatis.tsx` dipasang di `/bayar/akun`, `/payment`, modal order dashboard

Verifikasi lewat preview:
- tanpa Functions, tombol tidak muncul dan halaman tidak error;
- dengan `/api/bayar/konfig` yang di-mock lewat `javascript_tool`, tombol muncul.

### Task 6: Dokumentasi

Isi:
- bagian baru di CLAUDE.md (tanya Abang dulu sebelum di-commit);
- label "via Midtrans" di daftar pesanan admin.
