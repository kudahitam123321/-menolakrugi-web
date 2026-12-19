# Jurnal Skenario Skip & Simulasi BE — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Baris No Entry/Miss Entry menyimpan hasil skenario, setiap trade menyimpan data running, dan Ringkasan menampilkan panel "Setup yang Di-skip" dan "Simulasi BE". Jurnal backtest owner diisi otomatis.

**Architecture:** Empat kolom nullable baru di `trading_journals`. Hitungan ditulis sebagai fungsi murni di `src/lib/jurnalStats.ts`, dan UI-nya di `JurnalPage.tsx`. Isi otomatis backtest dikerjakan skrip di scratchpad lewat Supabase REST, bukan di repo.

**Tech Stack:** React + TS, Supabase, Node assert script (`scripts/check-jurnal-stats.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-19-jurnal-skenario-skip-simulasi-be-design.md`

## Global Constraints

- Kolom: `hasil_skenario text`, `rr_skenario numeric`, `mfe_r numeric`, `r_balik_entry numeric`. Semua null-able.
- Equity, peringkat, kompetisi, dan kartu utama tidak boleh berubah. Semuanya tetap hanya membaca `hasil`, `rr`, dan `pnl`.
- Simpan harus tetap jalan sebelum migrasi dijalankan. Kalau insert/update error dan pesannya menyebut salah satu kolom baru, ulangi tanpa 4 kolom itu.
- UI berbahasa Indonesia dengan konstanta `C`. Pakai tint rgba, bukan hex terang.
- CLAUDE.md hanya di-commit setelah owner setuju. Push hanya setelah "Ya, push".

## Review Focus

1. Trade SL dengan `r_balik_entry` kosong tetapi `mfe_r` terisi: BE dihitung memakai `mfe_r`.
2. Trade tanpa data running sama sekali tidak diubah oleh simulasi dan dihitung sebagai `tanpaData`.
3. Baris skip yang punya `hasil_skenario` tidak boleh masuk equity, expectancy, atau kartu winrate.
4. Input BE kosong, 0, atau negatif membuat panel hanya menampilkan petunjuk, tanpa angka simulasi.
5. Kalau database belum dimigrasi, simpan tetap berhasil lewat jalur fallback.

---

### Task 1: Fungsi hitung di jurnalStats.ts

**Files:** Modify `src/lib/jurnalStats.ts`, `scripts/check-jurnal-stats.mjs`

**Produces:**
- `rBalik(t: {hasil; mfe_r?; r_balik_entry?}): number | null`
- `rDenganBE(t, x: number): number | null`. Hasilnya null kalau tidak ada data running.
- `simulasiBE(list, x): { trade; rAsli; rBE; wrAsli; wrBE; tpKeBE; slKeBE; tanpaData }`
- `ringkasSkip(list): { grup: {kunci; jumlah; tp; sl; be; winRate; totalR}[]; total: same-shape }`

- [ ] Tulis tes yang gagal di check-jurnal-stats.mjs:
  - SL dengan mfe 1.5 dan r_balik null: `rDenganBE(.,1)` = 0, `rDenganBE(.,2)` = −1.
  - TP rr 3 dengan r_balik 1.2: x=1 → 0; x=1.5 → 3.
  - TP dengan r_balik 0: x=0.5 → 3.
  - Trade tanpa data: `rDenganBE` = null.
  - `simulasiBE` pada [SL mfe1.5, TP rr3 rb1.2, TP rr2 rb0, SL tanpa data] dengan x=1: rAsli 3, rBE 1 (0+0+2−1), tpKeBE 1, slKeBE 1, tanpaData 1, wrAsli 50, wrBE 50 (TP / (TP+SL), BE tidak dihitung).
  - `ringkasSkip`: dua 'Skip – A' (TP 3, SL −1) dan satu 'Skip – B' (TP 2). No Entry tanpa skenario dan trade nyata diabaikan. Hasil: grup A {jumlah 2, tp 1, sl 1, winRate 50, totalR 2}, total {jumlah 3, totalR 4}.
- [ ] Jalankan `node scripts/check-jurnal-stats.mjs`. Expected: FAIL (fungsi belum ada).
- [ ] Implementasikan. `simulasiBE` hanya menghitung trade nyata (di luar `BUKAN_TRADE`). `ringkasSkip` menghitung `hasil` 'No Entry'/'Miss Entry' yang `hasil_skenario` terisi. totalR memakai `rr_skenario` (SL dianggap −1 kalau kosong).
- [ ] Jalankan ulang. Expected: semua assert lulus.

### Task 2: Migrasi

**Files:** Create `supabase-jurnal-skenario-migration.sql` (`alter table trading_journals add column if not exists …` ×4, beserta komentar arti tiap kolom).

### Task 3: UI JurnalPage

**Files:** Modify `src/pages/member/JurnalPage.tsx`

- [ ] Tambahkan 4 field ke interface entry dan `EMPTY_FORM` (sebagai string). Isi saat edit dan masukkan ke payload `handleSave` (angka → parseFloat atau null; hasil_skenario hanya untuk No Entry/Miss Entry, selain itu null). Sertakan fallback tanpa 4 kolom bila error menyebut nama kolom.
- [ ] Di form, buat bagian lipat "Data simulasi (opsional)":
  - Select skenario dan input RR skenario, hanya muncul saat hasil No Entry/Miss Entry.
  - "Running tertinggi (R)" dan "Balik ke entry setelah running (R)", muncul untuk semua hasil kecuali Running.
- [ ] Di Daftar Trade:
  - Label "Skenario: TP +xR / SL −1R / BE 0R".
  - Tombol "Jadikan Entry" yang membuka form edit dengan hasil/rr dari skenario dan pnl = rr × rata-rata |pnl| SL di daftar yang terfilter. pnl dikosongkan kalau tidak ada SL.
- [ ] Di Ringkasan, tambahkan Panel "Setup yang Di-skip" (dari `ringkasSkip`) dan Panel "Simulasi BE" (input x, memakai `simulasiBE`). Keduanya memakai `entries` yang sudah terfilter akun.
- [ ] Jalankan `npm run typecheck` dan `npm run lint`. Expected: tidak ada error baru. Cek tampilan di dev server dengan data mock atau akun backtest owner. Jangan membuka dashboard sebagai member sungguhan.

### Task 4: Isi otomatis jurnal backtest (di luar repo)

- [ ] Setelah owner menjalankan migrasi, tulis skrip scratchpad yang mengambil parameter tiap baris akun Backtest (entry/SL/TP/waktu terisi) dan menghitung `mfe_r`, `r_balik_entry`, dan skenario untuk skip dari candle M5 hasil dump. Hasilnya di-PATCH lewat REST. Baris yang tidak punya data candle dilaporkan.

### Task 5: Dokumentasi

- [ ] Tambahkan paragraf di CLAUDE.md (bagian Multi-Account Trading Journal) dan baris tabel migrasi. Commit hanya setelah owner setuju.
