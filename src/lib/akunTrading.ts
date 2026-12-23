// Jurnal multi akun: tiap member bisa punya beberapa akun trading, satu akun utama.
// Peringkat & Kompetisi hanya menghitung akun utama. Spec:
// docs/superpowers/specs/2026-12-06-jurnal-multi-akun-design.md
// Fungsi murni dicek oleh `node scripts/check-akun-trading.mjs`.

export interface AkunTrading {
  id: string;
  member_id: string;
  nama: string;
  jenis: string;          // 'pribadi' | 'propfirm' | 'demo'
  equity_awal: number;
  utama: boolean;
  created_at?: string;
  publik?: boolean | null;       // jurnal akun ini bisa dilihat member lain (hanya lihat)
  publik_at?: string | null;
}

export const JENIS_AKUN: { id: string; label: string }[] = [
  { id: 'pribadi', label: 'Akun pribadi' },
  { id: 'propfirm', label: 'Prop firm' },
  { id: 'demo', label: 'Demo' },
];

export const SEMUA_AKUN = 'semua';

/** Akun utama (atau akun pertama bila tidak ada yang ditandai). */
export function akunUtama(list: AkunTrading[]): AkunTrading | null {
  return list.find(a => a.utama) || list[0] || null;
}

/** Id akun pemilik trade. account_id NULL = akun utama. */
export function akunTrade(t: { account_id?: string | null }, utamaId: string | null): string | null {
  return t.account_id || utamaId;
}

/** Trade milik akun terpilih (SEMUA_AKUN = semua trade). */
export function tradeAkun<T extends { account_id?: string | null }>(list: T[], pilihan: string, utamaId: string | null): T[] {
  if (pilihan === SEMUA_AKUN) return list;
  return list.filter(t => akunTrade(t, utamaId) === pilihan);
}

/** Equity awal tampilan: akun terpilih, atau jumlah semua akun. */
export function equityAwalAkun(list: AkunTrading[], pilihan: string, cadangan: number): number {
  if (!list.length) return cadangan;
  if (pilihan === SEMUA_AKUN) return list.reduce((s, a) => s + (Number(a.equity_awal) || 0), 0) || cadangan;
  const a = list.find(x => x.id === pilihan);
  return a ? Number(a.equity_awal) || cadangan : cadangan;
}

/** Untuk peringkat: simpan trade yang account_id-nya NULL atau termasuk akun utama. */
export function saringAkunUtama<T extends { account_id?: string | null }>(list: T[], idUtama: Set<string>): T[] {
  return list.filter(t => !t.account_id || idUtama.has(t.account_id));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HasilQuery<T> = { data: T[] | null; error: any };
// Select dinamis (`'kolom' + k`) membuat tipe Supabase jadi GenericStringError → terima apa saja.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QueryLonggar = PromiseLike<{ data: any; error: any }>;

const HALAMAN = 1000; // batas baris per request Supabase

/**
 * Jalankan query sampai semua baris terambil (Supabase memotong tiap request di 1.000 baris).
 * `buat` harus membuat query baru setiap dipanggil. Satu halaman gagal = semuanya gagal, tidak pernah data separuh.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ambilSemuaBaris<T = any>(buat: () => any): Promise<HasilQuery<T>> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += HALAMAN) {
    const q = buat();
    if (typeof q?.range !== 'function') return q;   // bukan query Supabase (mis. Promise biasa)
    const { data, error } = await q.order('id', { ascending: true }).range(dari, dari + HALAMAN - 1);
    if (error) return { data: null, error };
    hasil.push(...((data || []) as T[]));
    if (!data || data.length < HALAMAN) return { data: hasil, error: null };
  }
}

/**
 * Ambil trade untuk peringkat/kompetisi, hanya akun utama.
 * `ambil(kolomTambahan)` harus menjalankan query trading_journals dengan kolom tambahan itu
 * ditempel di select. Sebelum migrasi dijalankan (kolom/tabel belum ada) hasilnya sama seperti dulu.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function tradeAkunUtama<T extends { account_id?: string | null } = any>(
  db: { from: (t: string) => any },
  ambil: (kolomTambahan: string) => QueryLonggar,
): Promise<HasilQuery<T>> {
  const [r, akun] = await Promise.all([
    ambilSemuaBaris<T>(() => ambil(',account_id')),
    db.from('trading_accounts').select('id').eq('utama', true) as PromiseLike<HasilQuery<{ id: string }>>,
  ]);
  if (r.error) return ambilSemuaBaris<T>(() => ambil(''));  // kolom account_id belum ada
  if (akun.error || !akun.data) return r;        // tabel akun belum ada
  return { data: saringAkunUtama(r.data || [], new Set(akun.data.map(a => a.id))), error: null };
}
