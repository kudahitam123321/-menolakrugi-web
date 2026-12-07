// Membuat komisi referral saat admin mengaktifkan order (dipanggil dari AdminPage.updateOrderStatus).
import { supabase } from './supabase';
import { PERSEN_KOMISI, fmtRp, hitungKomisi } from './referral';

/**
 * Dipanggil saat order diaktifkan. Komisi hanya untuk pembayaran pertama member yang punya pengundang.
 * Mengembalikan pesan untuk admin, atau null kalau order ini tidak menghasilkan komisi.
 */
export async function buatKomisiUntukOrder(order: { id: string; member_id?: string | null; total_bayar?: number | null; nama_member?: string | null }): Promise<string | null> {
  if (!order.member_id) return null;
  const { data: m } = await supabase.from('members').select('id,nama,referred_by').eq('id', order.member_id).maybeSingle();
  if (!m?.referred_by || m.referred_by === m.id) return null;
  const { data: sudah, error: errCek } = await supabase.from('referral_komisi').select('id').eq('member_id', m.id).maybeSingle();
  if (errCek) return 'Komisi referral belum bisa dicatat: ' + errCek.message;
  if (sudah) return null;                                   // komisi hanya dari pembayaran pertama

  let total = Number(order.total_bayar) || 0;
  if (!total) {
    const isi = window.prompt(`${m.nama} diundang lewat referral.\nBerapa nominal yang dia bayar? (dasar komisi ${PERSEN_KOMISI}%)\nContoh: 1500000`);
    total = Number(String(isi ?? '').replace(/[^\d]/g, '')) || 0;
    if (!total) return 'Komisi referral tidak dibuat (nominal tidak diisi). Aktifkan ulang order untuk mencoba lagi.';
    await supabase.from('orders').update({ total_bayar: total }).eq('id', order.id);
  }
  const nominal = hitungKomisi(total);
  const { error } = await supabase.from('referral_komisi').insert({
    referrer_id: m.referred_by, member_id: m.id, order_id: order.id, total_bayar: total, persen: PERSEN_KOMISI, nominal,
  });
  if (error) return 'Gagal mencatat komisi referral: ' + error.message;
  await supabase.from('referrals').update({ status: 'rewarded' }).eq('referred_member_id', m.id);
  const { data: ref } = await supabase.from('members').select('nama').eq('id', m.referred_by).maybeSingle();
  return `Komisi referral ${fmtRp(nominal)} masuk ke saldo ${ref?.nama || 'pengundang'}`;
}
