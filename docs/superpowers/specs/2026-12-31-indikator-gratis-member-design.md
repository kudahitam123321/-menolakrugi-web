# Indikator gratis untuk member kelas

**Permintaan owner (31 Des 2026):** di dashboard khusus member kelas, tampilkan juga produk yang gratis (SCOB POI, SCOB IDM, ADR Dashboard) lengkap dengan penjelasan, cara pasang, cara pakai, dan settingannya.

## Keputusan
- **Siapa:** member kelas berbayar, `memberKelasBerbayar(tier)` = Bronze, Silver, Gold, Platinum. Trial dan pembeli indikator tidak melihatnya. Penjagaannya hanya di tampilan (script TradingView-nya sendiri publik lewat link).
- **Di mana:** kartu pintasan di Beranda dashboard, dan sub-tab "Gratis Member" di menu Produk (`#produk/gratis`). Tidak membuat halaman produk baru.
- **Isi:** `src/lib/indikatorGratis.ts`; tampilan `src/components/IndikatorGratis.tsx`; gambar `public/indikator-gratis/`.
- **Settingan** mengikuti gambar settingan mentor 30 Des 2026. SCOB POI: HTF nyala, 15 menit. ADR Dashboard dibaca di chart Daily, karena hitungan 1 tahunnya tidak sesuai di M15/M5.
- Tidak menampilkan angka backtest atau janji hasil.
- Sub-tab Produk sekarang ikut tersimpan di URL, jadi reload tetap di tempat yang sama.

## Cek
`node scripts/check-indikator-gratis.mjs` (tambah `--link` untuk mengetes link TradingView).
