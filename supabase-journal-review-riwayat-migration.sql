-- Riwayat evaluasi keseluruhan jurnal. journal_reviews tetap 1 baris per member (= evaluasi terbaru);
-- setiap kali admin menulis "EVALUASI BARU", evaluasi lama dipindah ke tabel ini dulu supaya tidak hilang.
-- Jalankan sekali di Supabase SQL editor.

create table if not exists journal_review_riwayat (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null,
  catatan    text not null default '',
  oleh       text,
  dibuat_at  timestamptz not null,           -- updated_at evaluasi itu waktu masih jadi yang terbaru
  diarsip_at timestamptz not null default now()
);
create index if not exists journal_review_riwayat_member on journal_review_riwayat (member_id, dibuat_at desc);

-- Auth app ini custom (localStorage), auth.uid() selalu null → policy harus true.
alter table journal_review_riwayat enable row level security;
drop policy if exists "journal_review_riwayat_select" on journal_review_riwayat;
drop policy if exists "journal_review_riwayat_insert" on journal_review_riwayat;
create policy "journal_review_riwayat_select" on journal_review_riwayat for select using (true);
create policy "journal_review_riwayat_insert" on journal_review_riwayat for insert with check (true);
