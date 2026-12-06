-- Jurnal multi akun: tiap member bisa punya beberapa akun trading, satu akun utama
-- (akun utama yang dihitung di Peringkat & Kompetisi).
-- Jalankan sekali di Supabase SQL editor. Aman dijalankan ulang.
-- Spec: docs/superpowers/specs/2026-12-06-jurnal-multi-akun-design.md

create table if not exists trading_accounts (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid not null,
  nama        text not null default 'Akun 1',
  jenis       text not null default 'pribadi',      -- 'pribadi' | 'propfirm' | 'demo'
  equity_awal numeric not null default 10000,
  utama       boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists trading_accounts_member_idx on trading_accounts (member_id);
-- Maksimal satu akun utama per member.
create unique index if not exists trading_accounts_satu_utama on trading_accounts (member_id) where utama;

-- Auth app ini custom (localStorage), auth.uid() selalu null → policy harus true.
alter table trading_accounts enable row level security;
drop policy if exists "trading_accounts_select" on trading_accounts;
drop policy if exists "trading_accounts_insert" on trading_accounts;
drop policy if exists "trading_accounts_update" on trading_accounts;
drop policy if exists "trading_accounts_delete" on trading_accounts;
create policy "trading_accounts_select" on trading_accounts for select using (true);
create policy "trading_accounts_insert" on trading_accounts for insert with check (true);
create policy "trading_accounts_update" on trading_accounts for update using (true) with check (true);
create policy "trading_accounts_delete" on trading_accounts for delete using (true);

-- Trade menunjuk ke akunnya. NULL = akun utama (trade lama / dari klien lama).
alter table trading_journals add column if not exists account_id uuid
  references trading_accounts (id) on delete set null;
create index if not exists trading_journals_account_idx on trading_journals (account_id);

-- Backfill: setiap member yang sudah punya jurnal atau pengaturan dapat "Akun 1" sebagai akun utama,
-- equity awal diambil dari journal_settings.
insert into trading_accounts (member_id, nama, jenis, equity_awal, utama)
select m.member_id, 'Akun 1', 'pribadi', coalesce(s.equity_awal, 10000), true
from (
  select distinct member_id from trading_journals where member_id is not null
  union
  select member_id from journal_settings where member_id is not null
) m
left join journal_settings s on s.member_id = m.member_id
where not exists (select 1 from trading_accounts a where a.member_id = m.member_id);

update trading_journals j
set account_id = a.id
from trading_accounts a
where a.member_id = j.member_id and a.utama and j.account_id is null;
