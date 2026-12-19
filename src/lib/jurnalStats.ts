// Statistik tambahan jurnal trading untuk tampilan gaya "Data Backtest":
// kurva equity, drawdown, expectancy, BUY vs SELL, dan pengelompokan (sesi/hari/bulan/pair).
// Fungsi murni — dicek oleh `node scripts/check-jurnal-stats.mjs`.

export interface TradeJurnal {
  tanggal: string;          // YYYY-MM-DD
  created_at?: string;
  direction: string;        // 'Buy' | 'Sell'
  hasil: string;            // 'Take Profit' | 'Stop Loss' | 'SL Profit' | 'Break Even' | 'Miss Entry' | 'No Entry' | 'Running'
  pnl: number | null;
}

/** Hasil yang bukan trade terjadi (tidak dihitung di expectancy / jumlah trade efektif). */
export const BUKAN_TRADE = ['Miss Entry', 'No Entry', 'Running'];

export function urutkan<T extends TradeJurnal>(list: T[]): T[] {
  return [...list].sort((a, b) =>
    a.tanggal.localeCompare(b.tanggal) ||
    (a.created_at || '').localeCompare(b.created_at || ''));
}

export interface TitikEquity { tanggal: string; equity: number; pnl: number; ddPersen: number }

/** Kurva equity + drawdown (% di bawah puncak tertinggi sebelumnya, angka ≤ 0) per trade. */
export function seriEquity(list: TradeJurnal[], equityAwal: number): TitikEquity[] {
  let eq = equityAwal;
  let puncak = equityAwal;
  return urutkan(list).map(t => {
    const pnl = t.pnl ?? 0;
    eq += pnl;
    if (eq > puncak) puncak = eq;
    const ddPersen = puncak > 0 ? ((eq - puncak) / puncak) * 100 : 0;
    return { tanggal: t.tanggal, equity: eq, pnl, ddPersen };
  });
}

/** Drawdown terdalam: persen (positif, mis. 4.2) dan nominal ($, positif). */
export function maxDrawdown(list: TradeJurnal[], equityAwal: number): { persen: number; nominal: number } {
  let eq = equityAwal, puncak = equityAwal, persen = 0, nominal = 0;
  for (const t of urutkan(list)) {
    eq += t.pnl ?? 0;
    if (eq > puncak) puncak = eq;
    const turun = puncak - eq;
    if (turun > nominal) nominal = turun;
    const p = puncak > 0 ? (turun / puncak) * 100 : 0;
    if (p > persen) persen = p;
  }
  return { persen, nominal };
}

/** Rata-rata PnL per trade yang benar-benar terjadi. */
export function expectancy(list: TradeJurnal[]): number {
  const nyata = list.filter(t => !BUKAN_TRADE.includes(t.hasil));
  if (!nyata.length) return 0;
  return nyata.reduce((s, t) => s + (t.pnl ?? 0), 0) / nyata.length;
}

export interface Kelompok { kunci: string; trade: number; tp: number; sl: number; pnl: number; winRate: number }

/** Win rate sama seperti kartu utama jurnal: TP / (TP + SL). */
export function kelompokkan<T extends TradeJurnal>(list: T[], kunciDari: (t: T) => string, urutanKunci?: string[]): Kelompok[] {
  const map = new Map<string, Kelompok>();
  for (const t of list) {
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    const k = kunciDari(t) || '—';
    const g = map.get(k) || { kunci: k, trade: 0, tp: 0, sl: 0, pnl: 0, winRate: 0 };
    g.trade++;
    if (t.hasil === 'Take Profit') g.tp++;
    if (t.hasil === 'Stop Loss') g.sl++;
    g.pnl += t.pnl ?? 0;
    map.set(k, g);
  }
  const hasil = [...map.values()].map(g => ({ ...g, winRate: g.tp + g.sl ? (g.tp / (g.tp + g.sl)) * 100 : 0 }));
  if (urutanKunci) return urutanKunci.map(k => hasil.find(g => g.kunci === k)).filter((g): g is Kelompok => !!g);
  return hasil.sort((a, b) => b.trade - a.trade);
}

export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** Nama hari dari tanggal YYYY-MM-DD (dibaca sebagai tanggal kalender, bebas zona waktu). */
export function hariDari(tanggal: string): string {
  const [y, m, d] = tanggal.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '—';
  return NAMA_HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function arahDari(t: TradeJurnal): string {
  const a = (t.direction || '').toLowerCase();
  return a.startsWith('b') ? 'BUY' : a.startsWith('s') ? 'SELL' : '—';
}

export interface PerformaSetup {
  kunci: string; trade: number; tp: number; sl: number; lain: number;
  pnl: number; winRate: number; totalR: number; rataR: number;
  /** 'berhasil' = rata R > 0, 'gagal' = rata R ≤ 0, 'sampel' = belum 5 trade. */
  status: 'berhasil' | 'gagal' | 'sampel';
}

/** R satu trade dari hasilnya: TP / SL Profit = +RR, Stop Loss = -1R, lainnya 0. */
export function rDari(t: { hasil: string; rr?: number | null }): number {
  if (t.hasil === 'Stop Loss') return -1;
  if (t.hasil === 'Take Profit' || t.hasil === 'SL Profit') return Math.abs(Number(t.rr) || 0);
  return 0;
}

export const MIN_SAMPEL_SETUP = 5;

/** Klasifikasi per jenis setup: mana yang sering berhasil, mana yang sering gagal. Urut dari total R terbesar. */
export function performaSetup<T extends TradeJurnal & { setup?: string | null; rr?: number | null }>(list: T[]): PerformaSetup[] {
  const map = new Map<string, PerformaSetup>();
  for (const t of list) {
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    const k = (t.setup || '').trim() || 'Tanpa setup';
    const g = map.get(k) || { kunci: k, trade: 0, tp: 0, sl: 0, lain: 0, pnl: 0, winRate: 0, totalR: 0, rataR: 0, status: 'sampel' as const };
    g.trade++;
    if (t.hasil === 'Take Profit') g.tp++;
    else if (t.hasil === 'Stop Loss') g.sl++;
    else g.lain++;
    g.pnl += t.pnl ?? 0;
    g.totalR = Math.round((g.totalR + rDari(t)) * 100) / 100;
    map.set(k, g);
  }
  return [...map.values()].map(g => {
    const rataR = Math.round((g.totalR / g.trade) * 100) / 100;
    return {
      ...g, rataR,
      winRate: g.tp + g.sl ? (g.tp / (g.tp + g.sl)) * 100 : 0,
      status: g.trade < MIN_SAMPEL_SETUP ? 'sampel' : rataR > 0 ? 'berhasil' : 'gagal',
    } as PerformaSetup;
  }).sort((a, b) => b.totalR - a.totalR || b.trade - a.trade);
}
