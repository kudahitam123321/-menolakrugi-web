-- Foto profil member (13 Des 2026).
-- File gambar disimpan di bucket `materi` dengan prefix `fotoprofil_<memberId>_<waktu>.webp` (256×256),
-- URL publiknya di kolom ini. Jalankan sekali di Supabase SQL editor.
alter table members add column if not exists foto_url text;
