# Jurnal: hasil skenario untuk setup yang di-skip + simulasi Break Even

Tanggal: 2026-12-19 · Diminta owner (Ikhsan)

## Kenapa

Waktu mengevaluasi backtest, owner perlu tahu dua hal.

1. **Setup yang di-skip (No Entry):** kalau diambil, berapa winrate-nya dan berapa R yang hilang atau terhindar. Sekarang jawabannya hanya ada di teks keterangan dan tidak bisa dihitung.
2. **Sistem Break Even (BE):** kalau suatu saat mau pakai BE, perlu tahu efeknya. Contohnya trade SL yang sempat running 1,5R akan jadi 0R, sedangkan trade TP yang sempat balik ke harga entry akan jadi 0R dan TP-nya hilang.

Fitur ini untuk **semua member**: diisi manual dan semua isiannya boleh kosong. Jurnal backtest owner (akun Backtest milik sincan) **diisi otomatis oleh Claude** dari data candle.

## Tujuan

- No Entry dan Miss Entry bisa menyimpan "kalau di-entry hasilnya apa". Data ini tidak dihitung ke equity, winrate, peringkat, maupun kompetisi.
- Satu klik **"Jadikan Entry"** memindahkan skenario itu ke hasil sebenarnya, sehingga baru ikut dihitung.
- Tiap trade bisa menyimpan data running untuk simulasi BE.
- Di Ringkasan ada dua panel:
  - **"Setup yang Di-skip"**: winrate dan total R per alasan skip.
  - **"Simulasi BE"**: isi BE di X R, lalu lihat total R dan winrate yang baru.

## Bukan tujuan

- Tidak mengubah equity, kurva, peringkat, atau kompetisi. Semua itu tetap hanya membaca `hasil`, `rr`, dan `pnl`.
- Tidak ada simulasi partial TP atau trailing SL (data `mfe_r` disimpan supaya bisa dibuat nanti).
- Tidak ada tampilan admin baru.

## Pendekatan (dipilih owner: A)

| Pilihan | Cara | Kenapa dipilih / tidak |
|---|---|---|
| **A** | 4 kolom baru di `trading_journals` | **Dipilih.** Hitungan yang sudah ada tidak tersentuh, mudah di-query dan di-export. |
| B | 1 kolom jsonb `simulasi` | Lebih fleksibel, tapi lebih repot di-query dan validasinya pindah ke kode. |
| C | Nilai `hasil` baru, misalnya "No Entry · TP" | Nilai baru bisa salah terbaca di semua tempat yang menghitung `hasil`. |

## Data

Migrasi `supabase-jurnal-skenario-migration.sql`:

| Kolom | Tipe | Arti |
|---|---|---|
| `hasil_skenario` | text null | Khusus No Entry/Miss Entry: `'Take Profit'`, `'Stop Loss'`, atau `'Break Even'` kalau setup itu di-entry. |
| `rr_skenario` | numeric null | R skenario. TP diisi +RR, SL diisi −1, BE diisi 0. |
| `mfe_r` | numeric null | R tertinggi yang sempat dicapai sebelum trade selesai (running tertinggi). |
| `r_balik_entry` | numeric null | R tertinggi yang dicapai **sebelum harga kembali ke harga entry**. Diisi 0 kalau setelah sempat profit harga tidak pernah balik ke entry sampai TP. |

Untuk baris skip, `mfe_r` dan `r_balik_entry` diisi dari trade skenarionya.

## Aturan hitung (`src/lib/jurnalStats.ts`, dicek `scripts/check-jurnal-stats.mjs`)

- `rBalik(t)` = `r_balik_entry`. Kalau kolom itu kosong dan hasilnya Stop Loss, pakai `mfe_r`, karena trade SL pasti melewati harga entry.
- **`rDenganBE(t, x)`**: hasil satu trade kalau BE dipasang saat harga mencapai x R.
  - Kalau `rBalik(t)` ≥ x, hasilnya 0R (kena BE).
  - Selain itu, hasilnya tetap `rDari(t)`.
  - Trade tanpa data running tidak diubah dan dihitung sebagai "tanpa data".
- **`simulasiBE(list, x)`** menghasilkan: jumlah trade, total R asli, total R dengan BE, winrate asli, winrate dengan BE, berapa TP→BE, berapa SL→BE, dan berapa trade tanpa data. Hanya trade nyata yang dihitung (`BUKAN_TRADE` dikecualikan).
- **`ringkasSkip(list)`**: baris No Entry/Miss Entry yang punya `hasil_skenario`, dikelompokkan per teks `setup`. Isinya jumlah, TP, SL, winrate TP/(TP+SL), dan total R dari `rr_skenario`. Ada juga satu baris total: "kalau semua skip diambil".

## Tampilan (`src/pages/member/JurnalPage.tsx`)

- **Form input/edit:**
  - Kalau hasil = No Entry atau Miss Entry, muncul "Kalau di-entry, hasilnya" (select TP/SL/BE, boleh kosong) dan "RR skenario".
  - Untuk semua hasil kecuali Running, muncul "Running tertinggi (R)" dan "Balik ke entry setelah running (R)". Petunjuk isian kedua: "kosongkan / 0 kalau tidak pernah balik ke harga entry".
  - Semua isian tambahan ini opsional dan ditaruh di bagian lipat "Data simulasi (opsional)".
- **Daftar Trade:**
  - Baris skip yang punya skenario diberi label kecil "Skenario: TP +3.85R" atau "Skenario: SL −1R".
  - Ada tombol **"Jadikan Entry"** yang membuka form edit dengan isi `hasil = hasil_skenario` dan `rr = rr_skenario`.
  - `pnl` diisi saran = rr × rata-rata |pnl| trade Stop Loss di akun itu, dan bisa diubah. Kalau belum ada trade SL, `pnl` dikosongkan.
  - Disimpan lewat form biasa. `hasil_skenario` tetap disimpan sebagai jejak asal.
- **Ringkasan:**
  - Panel **"Setup yang Di-skip"**: tabel per alasan skip ditambah baris total, dengan catatan "tidak dihitung ke equity".
  - Panel **"Simulasi BE"**: input angka "BE di __ R" (kosong = panel menampilkan petunjuk) dan perbandingan asli vs dengan BE. Kalau ada trade tanpa data running, jumlahnya disebut.
  - Kedua panel mengikuti filter akun yang sedang dipilih.

## Isi otomatis jurnal backtest owner

- Claude menulis skrip scratchpad yang membaca candle M5 hasil dump dan parameter tiap baris (entry, SL, TP, waktu terisi; sumbernya teks keterangan dan alasan). Skrip itu menghitung `mfe_r`, `r_balik_entry`, dan untuk baris skip juga `hasil_skenario` dan `rr_skenario`, lalu menulis lewat Supabase REST.
- Dijalankan sekali untuk semua baris akun Backtest yang sudah ada. Baris baru selama replay langsung diisi.
- Baris yang data candle-nya tidak cukup dibiarkan kosong dan dilaporkan.

## Batasan

- Migrasi dijalankan owner di Supabase SQL editor. Kode harus tetap jalan sebelum migrasi: kolom tidak ada berarti dianggap null, dan simpan tidak boleh gagal. Kalau insert/update error karena kolom tidak dikenal, ulangi tanpa 4 kolom baru.
- Gaya mengikuti JurnalPage (konstanta `C`, tint rgba untuk tema kaca).
- Bahasa UI Indonesia.

## Diserahkan ke pembangun

Posisi persis panel di Ringkasan, teks petunjuk, dan warna label skenario.
