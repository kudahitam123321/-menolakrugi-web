// lib/ctraderRequest.ts — Request indikator cTrader + cBot dari menu Produk (murni, tanpa React/Supabase).
// Syarat (keputusan pemilik 13/12/2026): order indikator Lifetime yang aktif, produk apa pun (v4.x atau v5).
// Admin membuat file .algo yang dikunci ke nomor akun cTrader member (build-member.ps1), dikirim manual lewat WA.
import { pilihOrderIndikator, type OrderIndikator } from './indikatorV5';

export const MAKS_AKUN_CTRADER = 2;

/** Order dasar request (Lifetime aktif terkuat), atau null bila tidak memenuhi syarat. */
export function berhakCtrader<T extends OrderIndikator>(orders: T[]): T | null {
  return pilihOrderIndikator(orders.filter((o) => o.plan_type === 'lifetime' && o.status === 'aktif'));
}

/** Kartu request hanya ditampilkan untuk member yang pernah membeli indikator. */
export function punyaOrderIndikator(orders: OrderIndikator[]): boolean {
  return orders.some((o) => !!o.plan_type);
}

/** Nomor akun cTrader: angka 4–12 digit (sama dengan build-member.ps1), maks 2 akun (mis. demo + live). */
export function parseAkunCtrader(teks: string): { akun: string[]; error: string | null } {
  const bagian = teks.split(/[\s,;/]+/).map((s) => s.trim()).filter(Boolean);
  if (!bagian.length) return { akun: [], error: 'Isi nomor akun cTrader kamu.' };
  const salah = bagian.find((s) => !/^\d{4,12}$/.test(s));
  if (salah) return { akun: [], error: `"${salah}" bukan nomor akun cTrader (hanya angka, 4–12 digit).` };
  const akun = [...new Set(bagian)];
  if (akun.length > MAKS_AKUN_CTRADER) return { akun: [], error: `Maksimal ${MAKS_AKUN_CTRADER} nomor akun.` };
  return { akun, error: null };
}

export function pesanWaCtrader(d: { nama?: string; email?: string; produk?: string; akun: string[] }): string {
  return [
    'Halo admin, saya mau request indikator + cBot SMC versi cTrader.',
    `Nama: ${d.nama || '-'}`,
    `Email: ${d.email || '-'}`,
    `Paket: ${d.produk || 'Indikator'} (Lifetime)`,
    `Nomor akun cTrader: ${d.akun.join(', ')}`,
  ].join('\n');
}
