-- Jurnal publik: member bisa mempublikasikan akun trading, member lain melihat jurnalnya (hanya lihat).
-- Spec: docs/superpowers/specs/2026-12-20-jurnal-publik-design.md
-- Jalankan sekali di Supabase SQL editor.

alter table trading_accounts add column if not exists publik boolean not null default false;
alter table trading_accounts add column if not exists publik_at timestamptz;
