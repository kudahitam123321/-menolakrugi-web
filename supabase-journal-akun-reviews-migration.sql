-- Evaluasi mentor per jurnal (per akun trading). journal_reviews tetap dipakai untuk evaluasi keseluruhan member.
-- Jalankan sekali di Supabase SQL editor. Spec: docs/superpowers/specs/2026-12-28-jurnal-admin-tampilan-member-design.md

create table if not exists journal_akun_reviews (
  account_id uuid primary key references trading_accounts(id) on delete cascade,
  member_id  uuid not null,
  catatan    text not null default '',
  oleh       text,
  updated_at timestamptz not null default now()
);
create index if not exists journal_akun_reviews_member on journal_akun_reviews (member_id);

-- Riwayat: account_id kosong = evaluasi keseluruhan member.
alter table journal_review_riwayat
  add column if not exists account_id uuid references trading_accounts(id) on delete cascade;

-- Auth app ini custom (localStorage), auth.uid() selalu null → policy harus true.
alter table journal_akun_reviews enable row level security;
drop policy if exists "journal_akun_reviews_select" on journal_akun_reviews;
drop policy if exists "journal_akun_reviews_insert" on journal_akun_reviews;
drop policy if exists "journal_akun_reviews_update" on journal_akun_reviews;
create policy "journal_akun_reviews_select" on journal_akun_reviews for select using (true);
create policy "journal_akun_reviews_insert" on journal_akun_reviews for insert with check (true);
create policy "journal_akun_reviews_update" on journal_akun_reviews for update using (true) with check (true);

-- Realtime untuk notifikasi member (abaikan bila sudah terdaftar).
do $$ begin
  alter publication supabase_realtime add table journal_akun_reviews;
exception when duplicate_object then null; end $$;
