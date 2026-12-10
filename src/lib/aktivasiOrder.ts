// Aktivasi order: dipakai admin (AdminPage.updateOrderStatus) DAN webhook Midtrans (functions/api/bayar/notifikasi.ts),
// supaya langkahnya selalu sama. Tidak memakai window / klien Supabase browser — klien dioper dari pemanggil.
// Cek: node scripts/check-aktivasi-order.mjs
import type { SupabaseClient } from '@supabase/supabase-js';
import { PERSEN_KOMISI, fmtRp, hitungKomisi } from './referral';
import { bacaKodeUpgrade } from './upgradeKelas';

export interface OrderAktivasi {
  id: string; member_id?: string | null; nama_member?: string | null; plan_type?: string | null;
  tier_member?: string | null; kode_diskon?: string | null; total_bayar?: number | null;
}
export interface Pesan { teks: string; ok: boolean }

/**
 * Komisi referral 10% dari pembayaran pertama member yang punya pengundang.
 * Kalau total_bayar kosong, nominal ditanyakan lewat mintaNominal (admin); tanpa itu komisi dilewati.
 */
export async function catatKomisiReferral(
  db: SupabaseClient, order: OrderAktivasi, mintaNominal?: (namaMember: string) => Promise<number | null>,
): Promise<Pesan | null> {
  if (!order.member_id) return null;
  const { data: m } = await db.from('members').select('id,nama,referred_by').eq('id', order.member_id).maybeSingle();
  if (!m?.referred_by || m.referred_by === m.id) return null;
  const { data: sudah, error: errCek } = await db.from('referral_komisi').select('id').eq('member_id', m.id).maybeSingle();
  if (errCek) return { teks: 'Komisi referral belum bisa dicatat: ' + errCek.message, ok: false };
  if (sudah) return null; // komisi hanya dari pembayaran pertama

  let total = Number(order.total_bayar) || 0;
  if (!total) {
    total = (mintaNominal ? Number(await mintaNominal(m.nama)) : 0) || 0;
    if (!total) return { teks: 'Komisi referral tidak dibuat (nominal tidak diisi). Aktifkan ulang order untuk mencoba lagi.', ok: false };
    await db.from('orders').update({ total_bayar: total }).eq('id', order.id);
  }
  const nominal = hitungKomisi(total);
  const { error } = await db.from('referral_komisi').insert({
    referrer_id: m.referred_by, member_id: m.id, order_id: order.id, total_bayar: total, persen: PERSEN_KOMISI, nominal,
  });
  if (error) return { teks: 'Gagal mencatat komisi referral: ' + error.message, ok: false };
  await db.from('referrals').update({ status: 'rewarded' }).eq('referred_member_id', m.id);
  const { data: ref } = await db.from('members').select('nama').eq('id', m.referred_by).maybeSingle();
  return { teks: `Komisi referral ${fmtRp(nominal)} masuk ke saldo ${ref?.nama || 'pengundang'}`, ok: true };
}

export interface OpsiAktivasi {
  via: 'manual' | 'midtrans';
  /** Admin: jalankan walau order sudah aktif. Webhook: false → hanya pemanggil pertama yang menang. */
  paksa?: boolean;
  /** Kolom order tambahan (mis. catatan dari admin). */
  tambahan?: Record<string, unknown>;
  now?: Date;
  mintaNominal?: (namaMember: string) => Promise<number | null>;
  syncIndikator?: (memberId: string) => Promise<void>;
}

/** Mengaktifkan order + efeknya. `menang` false = order tidak ada / sudah aktif lebih dulu (tidak ada efek). */
export async function aktifkanOrder(db: SupabaseClient, orderId: string, opsi: OpsiAktivasi): Promise<{ menang: boolean; order: OrderAktivasi | null; pesan: Pesan[] }> {
  const now = (opsi.now ?? new Date()).toISOString();
  const payload: Record<string, unknown> = { ...opsi.tambahan, status: 'aktif', activated_at: now };
  // Kolom Midtrans hanya ditulis webhook (kolomnya dari supabase-bayar-midtrans-migration.sql).
  if (opsi.via === 'midtrans') Object.assign(payload, { dibayar_via: 'midtrans', paid_at: now });

  let q = db.from('orders').update(payload).eq('id', orderId);
  if (!opsi.paksa) q = q.neq('status', 'aktif'); // update bersyarat: webhook ganda tidak lolos dua kali
  const { data: rows, error } = await q.select('*');
  if (error) return { menang: false, order: null, pesan: [{ teks: 'Gagal mengaktifkan order: ' + error.message, ok: false }] };
  const order = (rows as OrderAktivasi[] | null)?.[0] ?? null;
  if (!order) return { menang: false, order: null, pesan: [] };

  const pesan: Pesan[] = [];
  if (order.member_id) {
    const ubah: Record<string, unknown> = { is_active: true };
    if (bacaKodeUpgrade(order.kode_diskon)) {
      const { data: kelas } = await db.from('pricing_tiers').select('name').eq('id', order.tier_member).maybeSingle();
      ubah.tier = kelas?.name || order.tier_member;
    }
    const { error: errM } = await db.from('members').update(ubah).eq('id', order.member_id);
    if (errM) pesan.push({ teks: 'Order aktif, tapi gagal memperbarui akun member: ' + errM.message, ok: false });
    else if (ubah.tier) pesan.push({ teks: `Tier ${order.nama_member} dinaikkan ke ${ubah.tier}`, ok: true });
  }

  const komisi = await catatKomisiReferral(db, order, opsi.mintaNominal);
  if (komisi) pesan.push(komisi);

  if (order.plan_type && order.member_id && opsi.syncIndikator) {
    try { await opsi.syncIndikator(order.member_id); } catch { /* bot mati: role disinkron ulang manual */ }
  }
  return { menang: true, order, pesan };
}
