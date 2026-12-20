-- Jurnal: kelompok entry per range/POI (agresif, deep, konfirmasi dalam 1 range/POI bisa dibandingkan).
-- Spec: docs/superpowers/specs/2026-12-20-jurnal-kelompok-entry-design.md
-- Jalankan sekali di Supabase SQL editor. Boleh kosong; equity/peringkat/kompetisi tidak membacanya.

alter table trading_journals add column if not exists kelompok text;
