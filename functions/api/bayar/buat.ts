// POST /api/bayar/buat {order_id} — hitung ulang harga order di server, buat transaksi Midtrans Snap, kembalikan token.
import { authMidtrans, dbServer, json, konfigBayar, type EnvBayar } from '../../../src/lib/bayarServer';
import { hargaMinimumOrder, tagihanOrder, type KodeDiskon, type LandingHarga, type TierHarga } from '../../../src/lib/hargaOrder';
import { idMidtrans } from '../../../src/lib/midtrans';
import type { ProdukJual, PromoEvent } from '../../../src/lib/indikatorV5';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function onRequestPost({ request, env }: { request: Request; env: EnvBayar }) {
  const k = konfigBayar(env);
  if (!k.aktif) return json({ error: 'Bayar otomatis belum diaktifkan.' }, 503);

  let orderId = '';
  try { orderId = String((await request.json() as { order_id?: string }).order_id || ''); } catch { /* body kosong */ }
  if (!UUID.test(orderId)) return json({ error: 'Order tidak valid.' }, 400);

  const db = dbServer();
  const { data: order } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
  if (!order) return json({ error: 'Order tidak ditemukan.' }, 404);
  if (order.status === 'aktif') return json({ error: 'Order ini sudah aktif.' }, 409);

  const kodeTeks = order.kode_diskon && !String(order.kode_diskon).startsWith('UPGRADE:') ? order.kode_diskon : null;
  const [member, produk, landing, event, tiers, kode] = await Promise.all([
    order.member_id ? db.from('members').select('tier').eq('id', order.member_id).maybeSingle() : Promise.resolve({ data: null }),
    order.plan_type && order.product_id ? db.from('products').select('*').eq('id', order.product_id).maybeSingle() : Promise.resolve({ data: null }),
    order.plan_type ? db.from('landing_preview_config').select('*').eq('id', 1).maybeSingle() : Promise.resolve({ data: null }),
    db.from('promo_event').select('*').eq('id', 1).maybeSingle(),
    db.from('pricing_tiers').select('id,name,price,original_price'),
    kodeTeks ? db.from('discount_codes').select('kode,diskon,aktif,berlaku_hingga').eq('kode', kodeTeks).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const ev = event.data as PromoEvent | null;
  const tiersAsli = (tiers.data as TierHarga[] | null) || [];

  const h = hargaMinimumOrder({
    order, memberTier: (member.data as { tier?: string } | null)?.tier ?? null,
    produk: produk.data as ProdukJual | null, landing: landing.data as LandingHarga | null,
    event: ev && ev.aktif ? ev : null, tiersAsli, kode: kode.data as KodeDiskon | null, now: new Date(),
  });
  if ('error' in h) return json({ error: h.error }, 422);
  const tagihan = tagihanOrder(order.total_bayar, h.harga);
  if (!(tagihan > 0)) return json({ error: 'Order ini tidak perlu dibayar.' }, 422);

  const nama = h.jenis === 'indikator'
    ? `${(produk.data as ProdukJual | null)?.nama || 'Indikator'} ${order.plan_type}`
    : `${h.jenis === 'upgrade' ? 'Upgrade ke ' : ''}${tiersAsli.find((t) => t.id === order.tier_member)?.name || order.tier_member}`;
  const midId = idMidtrans(order.id);
  const res = await fetch(k.basis.snap, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: authMidtrans(k.serverKey) },
    body: JSON.stringify({
      transaction_details: { order_id: midId, gross_amount: tagihan },
      item_details: [{ id: h.jenis, price: tagihan, quantity: 1, name: nama.slice(0, 50) }],
      customer_details: {
        first_name: String(order.nama_member || 'Member').slice(0, 50),
        ...(EMAIL.test(order.email_member || '') ? { email: order.email_member } : {}),
        ...(order.no_hp ? { phone: String(order.no_hp).slice(0, 19) } : {}),
      },
    }),
  });
  const snap = await res.json().catch(() => ({})) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!res.ok || !snap.token) return json({ error: 'Midtrans menolak transaksi: ' + (snap.error_messages?.join(', ') || res.status) }, 502);

  const { error } = await db.from('orders').update({ total_bayar: tagihan, midtrans_order_id: midId, midtrans_status: 'menunggu' }).eq('id', order.id);
  if (error) return json({ error: 'Gagal menyimpan transaksi (sudah jalankan supabase-bayar-midtrans-migration.sql?): ' + error.message }, 500);

  return json({ token: snap.token, redirect_url: snap.redirect_url, harga: tagihan });
}
