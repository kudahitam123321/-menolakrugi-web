// lib/upgradeKelas.ts — Upgrade kelas member lama (/checkout → /payment).
// Member membayar selisih: harga kelas tujuan dikurangi harga kelas lamanya, dua-duanya harga saat ini
// (sudah termasuk harga event). Tanpa ini diskon event yang besar membuat upgrade jadi Rp0. Trial (langganan bulanan) tidak memberi potongan.
// Order upgrade ditandai lewat orders.kode_diskon = "UPGRADE:<id kelas lama>" (tanpa migrasi), supaya
// /payment menghitung selisih yang sama dan admin bisa menaikkan tier otomatis saat order diaktifkan.

/** Nilai members.tier ("SMC Gold Mentorship", "gold", "smc silver", …) → id pricing_tiers, atau null bila bukan kelas. */
export function tierIdDari(tier: string | null | undefined): string | null {
  const t = (tier || '').toLowerCase();
  if (!t || t.includes('indikator')) return null;
  if (t.includes('platinum')) return 'platinum';
  if (t.includes('gold')) return 'gold';
  if (t.includes('bronze') || t.includes('silver')) return 'bronze';
  if (t.includes('trial')) return 'trial';
  return null;
}

/** Kelas lama untuk potongan upgrade, diambil dari daftar harga yang sama dengan kelas tujuan (harga event bila ada). */
export function kelasLama<T extends { id: string }>(id: string | null | undefined, tiers: T[]): T | null {
  return tiers.find((t) => t.id === id) ?? null;
}

/** Harga upgrade = max(0, harga kelas tujuan − harga kelas lama). Tier sama atau Trial = bayar penuh. */
export function hargaUpgrade(
  tujuan: { id: string; price: number },
  dari: { id: string; price: number } | null,
): { harga: number; potongan: number } {
  const potongan = dari && dari.id !== 'trial' && dari.id !== tujuan.id ? dari.price : 0;
  return { harga: Math.max(0, tujuan.price - potongan), potongan };
}

export function kodeUpgrade(dari: string | null): string {
  return `UPGRADE:${dari || '-'}`;
}

export function bacaKodeUpgrade(kode: string | null | undefined): { dari: string | null } | null {
  if (!kode || !kode.startsWith('UPGRADE:')) return null;
  const dari = kode.slice('UPGRADE:'.length);
  return { dari: dari && dari !== '-' ? dari : null };
}
