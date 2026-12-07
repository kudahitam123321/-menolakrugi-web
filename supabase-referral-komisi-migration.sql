-- Referral: komisi saldo & penarikan (spec: docs/superpowers/specs/2026-12-07-referral-komisi-penarikan-design.md)
-- Jalankan sekali di Supabase SQL editor. Aman diulang.

-- 1) Nominal yang dibayar per order (dasar komisi 10%)
alter table orders add column if not exists total_bayar bigint;

-- 2) Data penarikan milik member
alter table members add column if not exists tarik_jenis text;        -- 'bank' | 'ewallet'
alter table members add column if not exists tarik_penyedia text;     -- BCA, BRI, DANA, OVO, ...
alter table members add column if not exists tarik_nomor text;
alter table members add column if not exists tarik_atas_nama text;

-- 3) Isi referral_code yang masih kosong. Rumusnya sama dengan yang selama ini tampil di dashboard
--    (nama tanpa spasi, huruf kecil + 4 karakter terakhir id), jadi link yang sudah dibagikan tetap berlaku.
update members
set referral_code = lower(regexp_replace(coalesce(nama, 'member'), '\s+', '', 'g')) || right(id::text, 4)
where referral_code is null or referral_code = '';

-- 4) Komisi: satu baris per member yang diundang (pembayaran pertama saja → member_id unik)
create table if not exists referral_komisi (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references members(id) on delete cascade,
  member_id uuid not null unique references members(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  total_bayar bigint not null default 0,
  persen int not null default 10,
  nominal bigint not null,
  created_at timestamptz not null default now()
);
create index if not exists referral_komisi_referrer_idx on referral_komisi(referrer_id);

-- 5) Penarikan saldo
create table if not exists referral_penarikan (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  nominal bigint not null,
  jenis text not null,
  penyedia text not null,
  nomor text not null,
  atas_nama text not null,
  status text not null default 'proses',   -- 'proses' | 'selesai' | 'ditolak'
  catatan_admin text,
  created_at timestamptz not null default now(),
  selesai_at timestamptz
);
create index if not exists referral_penarikan_member_idx on referral_penarikan(member_id);

-- 6) RLS: app pakai auth sendiri (auth.uid() selalu null) → policy terbuka, kontrol di aplikasi
alter table referral_komisi enable row level security;
alter table referral_penarikan enable row level security;
drop policy if exists referral_komisi_all on referral_komisi;
create policy referral_komisi_all on referral_komisi for all using (true) with check (true);
drop policy if exists referral_penarikan_all on referral_penarikan;
create policy referral_penarikan_all on referral_penarikan for all using (true) with check (true);

-- 7) Realtime supaya admin & member langsung melihat perubahan status
do $$ begin
  begin alter publication supabase_realtime add table referral_penarikan; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table referral_komisi; exception when duplicate_object then null; end;
end $$;
