// Harga minimum yang sah untuk sebuah order, dihitung ulang di server sebelum menagih lewat Midtrans.
// Tabel orders bisa ditulis dari browser, jadi total_bayar/diskon_applied tidak dipercaya untuk menurunkan harga.
// Aturannya sama dengan halaman: /bayar + dashboard (indikator), /payment (kelas & upgrade).
// Cek: node scripts/check-harga-order.mjs
import { diskonEfektif, memberKelasBerbayar, paketDariProduk, tierDenganEvent, type KeyPaket, type ProdukJual, type PromoEvent } from './indikatorV5';
import { bacaKodeUpgrade, hargaUpgrade, kelasLama } from './upgradeKelas';

export interface KodeDiskon { kode: string; diskon: number; aktif?: boolean | null; berlaku_hingga?: string | null }
export interface TierHarga { id: string; name?: string; price: number; original_price?: number | null }
export interface LandingHarga {
  plan1_harga_asli?: number | null; plan1_diskon?: number | null;
  plan2_harga_asli?: number | null; plan2_diskon?: number | null;
  plan3_harga_asli?: number | null; plan3_diskon?: number | null;
}
export interface OrderHarga { plan_type?: string | null; product_id?: string | null; tier_member?: string | null; kode_diskon?: string | null }

export interface DataHargaOrder {
  order: OrderHarga;
  memberTier: string | null;
  produk: ProdukJual | null;
  landing: LandingHarga | null;
  event: PromoEvent | null;
  tiersAsli: TierHarga[];
  /** Baris discount_codes untuk order.kode_diskon (boleh null). */
  kode: KodeDiskon | null;
  now: Date;
}

export type HasilHarga = { harga: number; jenis: 'indikator' | 'kelas' | 'upgrade' } | { error: string };

/** Kode diskon dianggap sah kalau aktif dan belum kedaluwarsa. Kuota tidak dicek: kode sudah dihitung saat order dibuat. */
export function kodeBerlaku(kode: KodeDiskon | null | undefined, now: Date): boolean {
  if (!kode || kode.aktif === false || !(Number(kode.diskon) > 0)) return false;
  return !(kode.berlaku_hingga && new Date(kode.berlaku_hingga).getTime() < now.getTime());
}

const PLAN_LANDING: Record<KeyPaket, 1 | 2 | 3> = { bulanan: 1, tahunan: 2, lifetime: 3 };
const potong = (harga: number, diskon: number) => (diskon > 0 ? Math.round(harga * (1 - diskon / 100)) : harga);

export function hargaMinimumOrder(d: DataHargaOrder): HasilHarga {
  const { order, now } = d;
  const kodeSah = kodeBerlaku(d.kode, now) && d.kode!.kode === order.kode_diskon ? Number(d.kode!.diskon) : 0;

  if (order.plan_type) {
    const key = order.plan_type as KeyPaket;
    const kandidat: number[] = [];
    if (d.produk) {
      const p = paketDariProduk(d.produk, now, d.event, { kelas: memberKelasBerbayar(d.memberTier) }).find((x) => x.key === key);
      if (p) kandidat.push(potong(p.harga_asli, diskonEfektif(p.diskon, kodeSah)));
    }
    const n = PLAN_LANDING[key];
    if (d.landing && n) {
      const l = d.landing as Record<string, number | null | undefined>;
      const asli = Number(l[`plan${n}_harga_asli`]) || 0;
      if (asli > 0) kandidat.push(potong(asli, diskonEfektif(l[`plan${n}_diskon`], kodeSah)));
    }
    if (!kandidat.length) return { error: `Harga paket ${order.plan_type} tidak ditemukan.` };
    return { harga: Math.min(...kandidat), jenis: 'indikator' };
  }

  const tujuanAsli = d.tiersAsli.find((t) => t.id === order.tier_member);
  if (!tujuanAsli) return { error: `Kelas "${order.tier_member}" tidak ditemukan.` };
  const tujuan = tierDenganEvent(tujuanAsli, d.event, now);

  const upgrade = bacaKodeUpgrade(order.kode_diskon);
  if (upgrade) {
    const dari = kelasLama(upgrade.dari, d.tiersAsli.map((t) => tierDenganEvent(t, d.event, now)));
    return { harga: hargaUpgrade(tujuan, dari).harga, jenis: 'upgrade' };
  }

  const asli = tujuan.original_price ?? tujuan.price;
  const harga = kodeSah > 0 ? Math.min(tujuan.price, potong(asli, kodeSah)) : tujuan.price;
  return { harga, jenis: 'kelas' };
}

/** Yang ditagih: angka di order hanya boleh menaikkan, tidak pernah menurunkan harga minimum sah. */
export function tagihanOrder(totalBayar: number | null | undefined, minimum: number): number {
  return Math.max(Number(totalBayar) || 0, minimum);
}
