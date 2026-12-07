# Referral: komisi saldo & penarikan — design

## Kenapa
Program referral sekarang hanya mencatat undangan; reward diurus manual di luar sistem dan tidak ada
aturan tertulis. Pemilik ingin member dapat **10% dari setiap member yang join** lewat linknya
(kelas maupun indikator), dalam bentuk **saldo uang tunai** yang bisa ditarik ke bank / e-wallet.
Ditemukan juga: 288 dari 330 member tidak punya `referral_code` di DB, jadi link mereka tidak tercatat;
pembelian indikator lewat `/bayar` tidak membaca kode referral sama sekali.

## Keputusan pemilik (7 Des 2026)
- Komisi 10%, berlaku untuk kelas dan indikator.
- Reward = saldo uang tunai; saldo terisi otomatis begitu admin memverifikasi pembayaran (order → `aktif`).
- Member punya tombol **Tarik**; status penarikan **Proses** → **Selesai**.
- Member mengisi data penarikan: bank atau e-wallet (nama bank/penyedia, nomor, atas nama).
- Saat member klik Tarik, admin diberi tahu lewat WhatsApp; admin transfer manual lalu menandai selesai.

## Aturan (disetujui pemilik 7 Des 2026)
- Komisi dihitung dari **pembayaran pertama** tiap member yang diundang ("per member join") —
  perpanjangan/upgrade berikutnya tidak menambah komisi. Komisi = 10% × nominal yang dibayar.
- Komisi tidak dihitung kalau member mengundang dirinya sendiri.
- Penarikan = seluruh saldo tersedia sekali klik; minimal tarik **Rp100.000**. Satu penarikan "Proses" per member.
- Kalau admin menolak penarikan (data rekening salah), saldo kembali.

## Pendekatan
Dipilih: **catat komisi sebagai baris** (`referral_komisi`), saldo = jumlah komisi − penarikan (proses/selesai).
Alternatif "kolom saldo di members" ditolak — rawan selisih kalau ada dua update bersamaan dan tidak ada riwayat.

## Perubahan data (`supabase-referral-komisi-migration.sql`, RLS `using (true)`)
- `orders.total_bayar` (bigint, null) — nominal yang dibayar, diisi saat order dibuat / di halaman `/payment`.
- `members.referral_code` diisi untuk semua member yang masih kosong; kolom data penarikan:
  `tarik_jenis` ('bank'|'ewallet'), `tarik_penyedia`, `tarik_nomor`, `tarik_atas_nama`.
- `referral_komisi`: id, referrer_id, member_id (yang diundang), order_id (unique), nominal, persen, created_at.
- `referral_penarikan`: id, member_id, nominal, jenis, penyedia, nomor, atas_nama, status ('proses'|'selesai'|'ditolak'),
  catatan_admin, created_at, selesai_at.

## Alur
1. `?ref=KODE` di halaman mana pun disimpan di localStorage (`mr_ref`, 30 hari); `/signup` dan `/bayar` mengisi
   `members.referred_by` + baris `referrals` (status pending).
2. Admin set order `aktif` → kalau pembeli punya `referred_by` dan belum ada komisi untuknya → insert `referral_komisi`
   (10% × `total_bayar`; kalau kosong admin diminta mengisi nominal), `referrals.status = 'rewarded'`.
3. Member (menu Referral): link + share, aturan program, kartu **Saldo**, riwayat komisi, form data penarikan,
   tombol **Tarik**, riwayat penarikan dengan status.
4. Klik Tarik → insert `referral_penarikan` (proses) + notifikasi admin (WA — lihat pertanyaan terbuka).
5. Admin → tab Referral: daftar penarikan dengan data rekening, tombol **SELESAI** (sudah transfer) / **TOLAK**.

## Notifikasi WA ke admin
Dipilih pemilik: klik Tarik mencatat penarikan lalu membuka WhatsApp member dengan pesan terisi ke nomor admin
(`WA_URL` di `src/constants.ts`); member tinggal tekan kirim. Gratis, tanpa WA gateway. Admin juga melihat
penarikan "Proses" di Admin → Referral.

## Di luar cakupan
Transfer otomatis ke rekening, komisi bertingkat, komisi untuk perpanjangan.
