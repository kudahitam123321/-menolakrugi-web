// Halaman produk tunggal /produk. Link lama (iklan, pesan WA, Discord) tetap jalan dan diarahkan ke bagiannya.
const LINK_LAMA: Record<string, string> = {
  '/promo': '',
  '/black-friday': '',
  '/pricing-indikator': '#indikator',
  '/pricing-kelas': '#kelas',
};

/** Alamat baru untuk link lama (query seperti ?ref dan hash ikut terbawa), atau null bila bukan link lama. */
export function alamatProduk(path: string, search: string, hash: string): string | null {
  const bagian = LINK_LAMA[path.replace(/\/+$/, '') || '/'];
  return bagian === undefined ? null : '/produk' + search + (hash || bagian);
}
