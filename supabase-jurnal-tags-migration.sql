-- Jurnal: tag cara entry & konteks per trade (filter semua angka + "kalau cuma pakai 1 cara").
-- Spec: docs/superpowers/specs/2026-12-20-jurnal-tag-simulasi-tp-design.md
-- Jalankan sekali di Supabase SQL editor. Boleh kosong; equity/peringkat/kompetisi tidak membacanya.

alter table trading_journals add column if not exists tags text[];
