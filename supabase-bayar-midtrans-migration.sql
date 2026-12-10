-- Bayar otomatis via Midtrans (spec: docs/superpowers/specs/2026-12-07-bayar-otomatis-midtrans-design.md)
-- Jalankan sekali di Supabase SQL editor. Aman diulang.

alter table orders add column if not exists midtrans_order_id text;   -- order_id transaksi Snap terakhir (<uuid>-<waktu>)
alter table orders add column if not exists midtrans_status text;     -- status terakhir dari Midtrans / 'cek-manual'
alter table orders add column if not exists dibayar_via text;         -- 'midtrans' bila diaktifkan otomatis
alter table orders add column if not exists paid_at timestamptz;      -- waktu lunas menurut webhook
