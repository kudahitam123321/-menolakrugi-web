# Halaman Data Backtest (/backtest) + sorotan landing page

**Permintaan owner (31 Des 2026):** tampilkan angka menarik dari backtest di landing page, dengan tombol ke halaman berisi daftar judul backtest; tiap judul dibuka ke detail lengkap. Menu "Data Backtest" ada di top bar. Hanya backtest yang dipublish admin, bukan jurnal publik member.

## Keputusan
- **Sumber data = jurnal** (`trading_accounts` + `trading_journals`) milik `PEMILIK_BACKTEST` (`src/lib/backtestWeb.ts`). Setiap query disaring `member_id` pemilik ini.
- **Yang tampil dipilih di Admin → Data Backtest**, bukan dari `trading_accounts.publik`: akun jurnal owner berstatus member biasa, dan member lain juga bisa punya jurnal publik. Pilihan disimpan di `backtest_config` baris **id = 2** (`data = { jurnal: [id…], utama, nama: { id: judul website }, ket: { id: penjelasan } }`, `tampil`), tanpa migrasi. Baris id = 1 tetap milik `/backtest-indikator`.
- `/backtest` = daftar, `/backtest/<8 huruf id>` = detail. Id di luar pilihan admin → "tidak ditemukan".
- Tidak memakai `JurnalPage` mode lihat: komponen itu memuat semua jurnal pemilik (ribuan baris, termasuk yang privat). Halaman ini hanya mengambil kolom ringan jurnal terpilih; alasan + foto diambil saat satu trade dibuka.
- **Hasil dihitung dalam R asli** (`rAsli`): SL dengan `rr` minus dipakai apa adanya (v5 punya SL yang keluar sebelum -1R), selain itu -1R. Karena itu total v5 di sini +176,7R, sedangkan Jurnal Member (`rDari`, SL selalu -1R) menampilkan +162,1R. `simulasiModal()` menerima `rTrade` supaya simulasi di halaman ini memakai R yang sama.
- Setiap tampilan memuat catatan bahwa ini data masa lalu, bukan hasil akun nyata, bukan jaminan.

Cek: `node scripts/check-backtest-web.mjs`.
