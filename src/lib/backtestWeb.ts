// Halaman publik "Data Backtest" (/backtest) dan sorotannya di landing page.
// Yang tampil HANYA jurnal milik admin yang dicentang di Admin → Data Backtest, bukan jurnal publik member.
// Pilihannya disimpan di backtest_config baris id = 2 (id = 1 dipakai halaman /backtest-indikator).
// Spec: docs/superpowers/specs/2026-12-31-halaman-data-backtest-design.md · Cek: node scripts/check-backtest-web.mjs
import { BUKAN_TRADE, urutkan } from './jurnalStats';

/** Member pemilik semua jurnal backtest admin. Jurnal member lain tidak pernah dibaca halaman ini. */
export const PEMILIK_BACKTEST = 'dd46a6d5-8a78-4cec-9b61-c2f8631d0459';
export const ID_CONFIG_WEB = 2;

/** nama = judul khusus website per id jurnal (kosong = nama jurnalnya), ket = penjelasan singkat di bawah judul. */
export interface ConfigWeb { tampil: boolean; jurnal: string[]; utama: string | null; nama: Record<string, string>; ket: Record<string, string> }

/** Peta id → teks: dirapikan, yang kosong atau bukan teks dibuang. */
export const petaTeks = (x: unknown): Record<string, string> => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {})
  .filter((e): e is [string, string] => typeof e[1] === 'string' && !!e[1].trim()).map(([id, t]) => [id, t.trim()]));

/** Baris backtest_config id=2 → config yang aman dipakai. Baris rusak / belum ada = tidak menampilkan apa pun. */
export function bacaConfigWeb(row: { tampil?: unknown; data?: unknown } | null | undefined): ConfigWeb {
  const d = (row?.data && typeof row.data === 'object' ? row.data : {}) as { jurnal?: unknown; utama?: unknown; nama?: unknown; ket?: unknown };
  const jurnal = Array.isArray(d.jurnal) ? [...new Set(d.jurnal.filter((x): x is string => typeof x === 'string'))] : [];
  const utama = typeof d.utama === 'string' && jurnal.includes(d.utama) ? d.utama : jurnal[0] ?? null;
  return { tampil: row?.tampil === true && jurnal.length > 0, jurnal, utama, nama: petaTeks(d.nama), ket: petaTeks(d.ket) };
}

export interface BarisBacktest {
  id: string; account_id: string; tanggal: string; created_at?: string; hasil: string; direction: string;
  rr: number | null; pnl: number | null; pair: string | null; setup: string | null; sesi: string | null;
}

/** R asli satu trade. SL yang keluar sebelum -1R penuh tercatat minus di rr dan dipakai apa adanya; selain itu SL = -1R. */
export function rAsli(t: { hasil: string; rr?: number | null }): number {
  const rr = Number(t.rr) || 0;
  if (t.hasil === 'Stop Loss') return rr < 0 ? rr : -1;
  if (t.hasil === 'Take Profit' || t.hasil === 'SL Profit') return Math.abs(rr);
  return 0;
}

const menang = (h: string) => h === 'Take Profit' || h === 'SL Profit';
const bulat = (n: number) => Math.round(n * 100) / 100;

export interface TitikR { tanggal: string; r: number; total: number }
export interface RingkasBacktest {
  trade: number; menang: number; kalah: number; skip: number; winRate: number;
  totalR: number; rataR: number; rataMenang: number; profitFactor: number | null;
  ddR: number; slBeruntun: number; bulan: number; bulanPlus: number;
  mulai: string | null; akhir: string | null; pair: string[]; seri: TitikR[];
}

export function ringkasBacktest(list: BarisBacktest[]): RingkasBacktest {
  const nyata = urutkan(list.filter(t => !BUKAN_TRADE.includes(t.hasil)));
  let total = 0, puncak = 0, ddR = 0, beruntun = 0, slBeruntun = 0, w = 0, l = 0, plus = 0, minus = 0;
  const seri: TitikR[] = [], pair = new Map<string, number>();
  for (const t of nyata) {
    const r = rAsli(t);
    total += r;
    if (r > 0) plus += r; else minus -= r;
    puncak = Math.max(puncak, total);
    ddR = Math.max(ddR, puncak - total);
    if (menang(t.hasil)) w++; else if (t.hasil === 'Stop Loss') l++;
    beruntun = t.hasil === 'Stop Loss' ? beruntun + 1 : 0;
    slBeruntun = Math.max(slBeruntun, beruntun);
    if (t.pair) pair.set(t.pair, (pair.get(t.pair) || 0) + 1);
    seri.push({ tanggal: t.tanggal, r: bulat(r), total: bulat(total) });
  }
  const bln = perBulan(list);
  return {
    trade: nyata.length, menang: w, kalah: l, skip: list.length - nyata.length, winRate: w + l ? (w / (w + l)) * 100 : 0,
    totalR: bulat(total), rataR: nyata.length ? bulat(total / nyata.length) : 0, rataMenang: w ? bulat(plus / w) : 0,
    profitFactor: minus > 0 ? bulat(plus / minus) : null, ddR: bulat(ddR), slBeruntun,
    bulan: bln.length, bulanPlus: bln.filter(b => b.totalR > 0).length,
    mulai: nyata[0]?.tanggal ?? null, akhir: nyata[nyata.length - 1]?.tanggal ?? null,
    pair: [...pair].sort((a, b) => b[1] - a[1]).map(p => p[0]), seri,
  };
}

export interface GrupR { kunci: string; trade: number; menang: number; kalah: number; winRate: number; totalR: number; rataR: number }

export function perKelompokR(list: BarisBacktest[], kunciDari: (t: BarisBacktest) => string | null): GrupR[] {
  const map = new Map<string, GrupR>();
  for (const t of list) {
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    const k = (kunciDari(t) || '').trim() || 'Lainnya';
    const g = map.get(k) || { kunci: k, trade: 0, menang: 0, kalah: 0, winRate: 0, totalR: 0, rataR: 0 };
    g.trade++;
    if (menang(t.hasil)) g.menang++; else if (t.hasil === 'Stop Loss') g.kalah++;
    g.totalR += rAsli(t);
    map.set(k, g);
  }
  return [...map.values()].map(g => ({
    ...g, totalR: bulat(g.totalR), rataR: bulat(g.totalR / g.trade), winRate: g.menang + g.kalah ? (g.menang / (g.menang + g.kalah)) * 100 : 0,
  })).sort((a, b) => b.totalR - a.totalR || b.trade - a.trade);
}

/** Per bulan (YYYY-MM), urut waktu. */
export function perBulan(list: BarisBacktest[]): GrupR[] {
  return perKelompokR(list, t => t.tanggal.slice(0, 7)).sort((a, b) => a.kunci.localeCompare(b.kunci));
}

/** Alamat detail: /backtest/<8 huruf pertama id>. */
export const alamatBacktest = (id: string) => `/backtest/${id.slice(0, 8)}`;
export function idDariAlamat(path: string, daftar: string[]): string | null {
  const m = path.match(/^\/backtest\/([0-9a-f]{8})\/?$/i);
  return m ? daftar.find(id => id.startsWith(m[1].toLowerCase())) ?? null : null;
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export function tglPendek(t: string | null): string {
  const [y, m, d] = (t || '').split('-');
  return d ? `${Number(d)} ${BULAN[Number(m) - 1]} ${y}` : m ? `${BULAN[Number(m) - 1]} ${y}` : '—';
}
export const fmtR = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('id-ID', { maximumFractionDigits: Math.abs(n) >= 10 ? 1 : 2 })}R`;
export const fmtPersen = (n: number) => `${n.toLocaleString('id-ID', { maximumFractionDigits: 0 })}%`;
