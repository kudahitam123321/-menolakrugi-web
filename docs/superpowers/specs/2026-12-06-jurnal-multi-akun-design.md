# Jurnal Trading Multi Akun — Design

**Tanggal:** 2026-12-06 · **Status:** disetujui owner (pilihan "Akun utama")

## Kenapa
Jurnal sekarang satu per member: satu `journal_settings.equity_awal`, semua trade bercampur.
Member yang trading di beberapa akun (pribadi, prop firm, demo) mendapat win rate, equity curve
dan drawdown yang salah. Owner ingin member bisa memisahkan jurnal per akun.

## Keputusan owner
- Member boleh punya beberapa akun trading; tiap akun punya nama, jenis, equity awal sendiri.
- **Peringkat Member, Kompetisi, Top 3 jurnal di landing/dashboard hanya menghitung akun utama.**
  Satu akun utama per member; member yang memilih. Mencegah member memilih-milih akun yang bagus.

## Skema (`supabase-trading-accounts-migration.sql`, dijalankan sekali oleh owner)
- Tabel `trading_accounts`: `id`, `member_id`, `nama`, `jenis` (`pribadi`|`propfirm`|`demo`),
  `equity_awal`, `utama` (maks. satu `true` per member — unique partial index), `created_at`.
  RLS `using (true)` / `with check (true)` (auth app-level, lihat CLAUDE.md).
- Kolom `trading_journals.account_id` (nullable, FK `on delete set null`).
- Backfill: setiap member yang punya jurnal/pengaturan dapat "Akun 1" (utama, equity dari
  `journal_settings`), dan semua trade lamanya diberi `account_id` akun itu.

## Aturan data
- Trade dengan `account_id` NULL dianggap milik akun utama (trade dari klien lama / sebelum backfill).
- `journal_settings.equity_awal` **selalu disamakan** dengan equity akun utama (saat akun utama
  diubah atau utama dipindah). Jadi semua kode peringkat tetap membaca equity dari `journal_settings`.
- Kode peringkat memfilter trade lewat `src/lib/akunTrading.ts` (`saringAkunUtama`): trade
  dihitung bila `account_id` NULL atau termasuk akun `utama = true`.
- Sebelum migrasi dijalankan (tabel/kolom belum ada) semua halaman jalan seperti dulu (fallback).

## Tampilan member (JurnalPage)
- Pemilih akun di atas KPI: "Semua akun" + tiap akun (akun utama bertanda ★). Default: akun utama.
- KPI, grafik, daftar trade, export mengikuti pilihan; "Semua akun" memakai jumlah equity awal.
- Form input: pilih akun (default = akun yang sedang dipilih, atau akun utama).
- Import Excel masuk ke akun yang dipilih (akun utama bila "Semua akun").
- Hapus Semua menghapus trade akun yang dipilih saja (atau semua bila "Semua akun").
- Pengaturan: kelola akun (tambah, ubah nama/jenis/equity, jadikan utama, hapus akun non-utama
  beserta trade-nya dengan konfirmasi). Target harian/bulanan tetap di `journal_settings`.
- Member tanpa akun (baru) otomatis dibuatkan "Akun 1" saat membuka jurnal.

## Admin
- Evaluasi jurnal (Peringkat Member → DETAIL) bisa memilih akun; default akun utama.

## Bukan tujuan
- Koneksi otomatis ke broker/MT5, saldo real-time, akun bersama antar member.
