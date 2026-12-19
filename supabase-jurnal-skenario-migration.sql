-- Jurnal: hasil skenario untuk setup yang di-skip + data running untuk simulasi Break Even.
-- Spec: docs/superpowers/specs/2026-12-19-jurnal-skenario-skip-simulasi-be-design.md
-- Jalankan sekali di Supabase SQL editor. Semua kolom boleh kosong; equity/peringkat tidak membacanya.

alter table trading_journals add column if not exists hasil_skenario text;     -- No Entry / Miss Entry: 'Take Profit' | 'Stop Loss' | 'Break Even' kalau di-entry
alter table trading_journals add column if not exists rr_skenario numeric;     -- R skenario (TP = +RR, SL = -1, BE = 0)
alter table trading_journals add column if not exists mfe_r numeric;           -- R tertinggi yang sempat dicapai (running tertinggi)
alter table trading_journals add column if not exists r_balik_entry numeric;   -- R tertinggi sebelum harga balik ke harga entry (0 = tidak pernah balik)
