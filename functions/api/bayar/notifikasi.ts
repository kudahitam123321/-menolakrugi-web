// POST /api/bayar/notifikasi — webhook Midtrans (Settings → Payment → Notification URL di dashboard Midtrans).
// Cek signature, ambil status resmi dari API Midtrans, lalu aktifkan order (idempoten) atau tandai untuk cek manual.
import { aktifkanOrder } from '../../../src/lib/aktivasiOrder';
import { authMidtrans, BOT_URL, dbServer, json, konfigBayar, type EnvBayar } from '../../../src/lib/bayarServer';
import { orderIdDariMidtrans, signatureCocok, tindakanStatus, type NotifikasiMidtrans } from '../../../src/lib/midtrans';

const fmtRp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

export async function onRequestPost({ request, env }: { request: Request; env: EnvBayar }) {
  const k = konfigBayar(env);
  if (!k.serverKey) return json({ error: 'Server Key belum diatur.' }, 503);

  let n: NotifikasiMidtrans = {};
  try { n = await request.json() as NotifikasiMidtrans; } catch { return json({ error: 'Body tidak valid.' }, 400); }
  if (!(await signatureCocok(n, k.serverKey))) return json({ error: 'Signature tidak cocok.' }, 403);

  const orderId = orderIdDariMidtrans(n.order_id);
  if (!orderId) return json({ ok: true, info: 'Bukan order Menolak Rugi (mis. tes notifikasi).' });

  // Jangan hanya percaya isi webhook: ambil status resmi langsung dari Midtrans.
  const r = await fetch(`${k.basis.api}/v2/${encodeURIComponent(n.order_id!)}/status`, {
    headers: { Accept: 'application/json', Authorization: authMidtrans(k.serverKey) },
  });
  if (!r.ok) return json({ error: 'Gagal cek status ke Midtrans.' }, 502); // Midtrans akan mengirim ulang
  const s = await r.json() as { transaction_status?: string; fraud_status?: string; gross_amount?: string; payment_type?: string };

  const db = dbServer();
  const { data: order } = await db.from('orders').select('id,status,total_bayar,catatan').eq('id', orderId).maybeSingle();
  if (!order) return json({ ok: true, info: 'Order tidak ditemukan.' });
  if (order.status === 'aktif') return json({ ok: true, info: 'Sudah aktif.' });

  const tindakan = tindakanStatus(s, order.total_bayar);
  if (tindakan === 'aktifkan') {
    const h = await aktifkanOrder(db, orderId, {
      via: 'midtrans',
      syncIndikator: async (memberId) => {
        await fetch(`${BOT_URL}/discord/sync-indicator`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: memberId }),
        });
      },
    });
    await db.from('orders').update({ midtrans_status: s.transaction_status }).eq('id', orderId);
    return json({ ok: true, aktif: h.menang, pesan: h.pesan.map((p) => p.teks) });
  }

  if (tindakan === 'cek-manual') {
    // Tetap pending → muncul di "Perlu Tindakan" admin, dengan catatan kenapa tidak otomatis.
    const alasan = `⚠ Midtrans ${s.transaction_status}${s.fraud_status ? '/' + s.fraud_status : ''} ${fmtRp(Number(s.gross_amount))} (tagihan ${fmtRp(Number(order.total_bayar) || 0)}) — cek manual`;
    await db.from('orders').update({ midtrans_status: 'cek-manual', catatan: [order.catatan, alasan].filter(Boolean).join(' | ') }).eq('id', orderId);
    return json({ ok: true, cek_manual: true });
  }

  await db.from('orders').update({ midtrans_status: s.transaction_status || null }).eq('id', orderId);
  return json({ ok: true });
}
