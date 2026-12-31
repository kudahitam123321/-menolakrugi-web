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

/** Klasifikasi per jenis setup: mana yang profit (rata-rata R plus), mana yang belum. Urut dari total R terbesar. */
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

// ── Skenario skip & simulasi Break Even (spec 2026-12-19) ──────────────────────

export interface DataRunning {
  hasil: string;
  rr?: number | null;
  mfe_r?: number | null;          // R tertinggi yang sempat dicapai
  r_balik_entry?: number | null;  // R tertinggi sebelum harga balik ke harga entry (0 = tidak pernah balik)
  hasil_skenario?: string | null; // khusus trade Break Even: hasil kalau SL tidak digeser (TP / SL)
  rr_skenario?: number | null;
}

const angka = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * Hasil trade tanpa BE. Trade yang ditulis Break Even tidak bisa disimulasikan (selalu 0R) kecuali
 * diisi hasil "kalau SL tidak digeser" di hasil_skenario. null = Break Even tanpa isian itu.
 */
function hasilTanpaBE<T extends DataRunning>(t: T): T | null {
  if (t.hasil !== 'Break Even') return t;
  if (t.hasil_skenario !== 'Take Profit' && t.hasil_skenario !== 'Stop Loss') return null;
  return { ...t, hasil: t.hasil_skenario, rr: angka(t.rr_skenario) };
}

/** Puncak R sebelum harga balik ke entry. Trade SL pasti melewati entry setelah puncaknya, jadi untuk SL = max(r_balik_entry, mfe_r). */
export function rBalik(t: DataRunning): number | null {
  const rb = angka(t.r_balik_entry);
  if (t.hasil === 'Stop Loss') {
    const mfe = angka(t.mfe_r);
    if (rb === null) return mfe;
    return mfe === null ? rb : Math.max(rb, mfe);
  }
  return rb;
}

/** R satu trade bila BE dipasang saat harga mencapai x R. null = tidak ada data running. */
export function rDenganBE(t: DataRunning, x: number): number | null {
  const p = hasilTanpaBE(t);
  const rb = p && rBalik(p);
  if (!p || rb === null) return null;
  return rb >= x ? 0 : rDari(p);
}

export interface HasilSimulasiBE {
  trade: number; rAsli: number; rTanpaBE: number; rBE: number; wrAsli: number; wrTanpaBE: number; wrBE: number;
  tpKeBE: number; slKeBE: number; tanpaData: number;
}

const bulat = (n: number) => Math.round(n * 100) / 100;

/** Bandingkan hasil asli vs dengan BE di x R. Trade tanpa data running tidak diubah. */
export function simulasiBE<T extends TradeJurnal & DataRunning>(list: T[], x: number): HasilSimulasiBE {
  let trade = 0, rAsli = 0, rTanpaBE = 0, rBE = 0, tp = 0, sl = 0, tpPolos = 0, slPolos = 0, tpBE = 0, slBE = 0, tpKeBE = 0, slKeBE = 0, tanpaData = 0;
  for (const t of list) {
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    trade++;
    const asli = rDari(t);
    const be = rDenganBE(t, x);
    const p = hasilTanpaBE(t) || t;
    const polos = rDari(p);
    rAsli += asli;
    rTanpaBE += polos;
    if (be === null) tanpaData++;
    rBE += be === null ? polos : be;
    const jadiBE = be === 0 && polos !== 0;
    if (t.hasil === 'Take Profit' || t.hasil === 'SL Profit') tp++;
    else if (t.hasil === 'Stop Loss') sl++;
    if (p.hasil === 'Take Profit' || p.hasil === 'SL Profit') { tpPolos++; if (jadiBE) tpKeBE++; else tpBE++; }
    else if (p.hasil === 'Stop Loss') { slPolos++; if (jadiBE) slKeBE++; else slBE++; }
  }
  return {
    trade, rAsli: bulat(rAsli), rTanpaBE: bulat(rTanpaBE), rBE: bulat(rBE),
    wrAsli: tp + sl ? (tp / (tp + sl)) * 100 : 0,
    wrTanpaBE: tpPolos + slPolos ? (tpPolos / (tpPolos + slPolos)) * 100 : 0,
    wrBE: tpBE + slBE ? (tpBE / (tpBE + slBE)) * 100 : 0,
    tpKeBE, slKeBE, tanpaData,
  };
}

export interface GrupSkip { kunci: string; jumlah: number; tp: number; sl: number; be: number; winRate: number; totalR: number }

export interface BarisSkip extends TradeJurnal {
  setup?: string | null; hasil_skenario?: string | null; rr_skenario?: number | null;
}

/** Setup yang di-skip (No Entry / Miss Entry) yang punya hasil skenario, per alasan (teks setup). */
export function ringkasSkip<T extends BarisSkip>(list: T[]): { grup: GrupSkip[]; total: GrupSkip } {
  const baru = (kunci: string): GrupSkip => ({ kunci, jumlah: 0, tp: 0, sl: 0, be: 0, winRate: 0, totalR: 0 });
  const map = new Map<string, GrupSkip>();
  const total = baru('Total');
  for (const t of list) {
    if (t.hasil !== 'No Entry' && t.hasil !== 'Miss Entry') continue;
    const hs = t.hasil_skenario;
    if (!hs) continue;
    const k = (t.setup || '').trim() || 'Tanpa setup';
    const g = map.get(k) || baru(k);
    const rr = angka(t.rr_skenario);
    const r = hs === 'Stop Loss' ? -Math.abs(rr ?? 1) : hs === 'Take Profit' ? Math.abs(rr ?? 0) : 0;
    for (const x of [g, total]) {
      x.jumlah++;
      if (hs === 'Take Profit') x.tp++; else if (hs === 'Stop Loss') x.sl++; else x.be++;
      x.totalR = bulat(x.totalR + r);
    }
    map.set(k, g);
  }
  const wr = (g: GrupSkip) => ({ ...g, winRate: g.tp + g.sl ? (g.tp / (g.tp + g.sl)) * 100 : 0 });
  return { grup: [...map.values()].map(wr).sort((a, b) => b.jumlah - a.jumlah), total: wr(total) };
}

// ── Kelompok entry per range/POI (spec 2026-12-20) ─────────────────────────────

export interface BarisKelompok extends BarisSkip { kelompok?: string | null; rr?: number | null; tanggal: string }
export interface CaraEntry { cara: string; kelompok: number; trade: number; tp: number; sl: number; winRate: number; totalR: number; skip: number; rSkenario: number }
export interface IsiKelompok { kelompok: string; tanggal: string; baris: { cara: string; hasil: string; r: number; skip: boolean }[] }

/** Bandingkan cara entry (teks setup) di antara entry yang satu range/POI (kolom kelompok). Skip dihitung dari hasil skenario. */
export function bandingKelompok<T extends BarisKelompok>(list: T[]): { cara: CaraEntry[]; kelompok: IsiKelompok[] } {
  const cara = new Map<string, CaraEntry & { _k: Set<string> }>();
  const grup = new Map<string, IsiKelompok>();
  for (const t of list) {
    const k = (t.kelompok || '').trim();
    if (!k || t.hasil === 'Running') continue;
    const nama = (t.setup || '').trim() || 'Tanpa setup';
    const skip = t.hasil === 'No Entry' || t.hasil === 'Miss Entry';
    let r: number;
    if (skip) {
      const rr = angka(t.rr_skenario);
      r = t.hasil_skenario === 'Stop Loss' ? -Math.abs(rr ?? 1) : t.hasil_skenario === 'Take Profit' ? Math.abs(rr ?? 0) : 0;
    } else r = rDari(t);
    const c = cara.get(nama) || { cara: nama, kelompok: 0, trade: 0, tp: 0, sl: 0, winRate: 0, totalR: 0, skip: 0, rSkenario: 0, _k: new Set<string>() };
    c._k.add(k);
    if (skip) { c.skip++; c.rSkenario = bulat(c.rSkenario + r); }
    else {
      c.trade++;
      if (t.hasil === 'Take Profit') c.tp++; else if (t.hasil === 'Stop Loss') c.sl++;
      c.totalR = bulat(c.totalR + r);
    }
    cara.set(nama, c);
    const g = grup.get(k) || { kelompok: k, tanggal: t.tanggal, baris: [] };
    if (t.tanggal > g.tanggal) g.tanggal = t.tanggal;
    g.baris.push({ cara: nama, hasil: skip ? (t.hasil_skenario || t.hasil) : t.hasil, r: bulat(r), skip });
    grup.set(k, g);
  }
  return {
    cara: [...cara.values()].map(({ _k, ...c }) => ({ ...c, kelompok: _k.size, winRate: c.tp + c.sl ? (c.tp / (c.tp + c.sl)) * 100 : 0 }))
      .sort((a, b) => b.totalR - a.totalR || b.trade - a.trade),
    kelompok: [...grup.values()].sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
  };
}

// ── Tag, simulasi TP, "kalau cuma pakai 1 cara" (spec 2026-12-20 tag + simulasi TP) ──

/** Saran tag cara entry (dipakai juga untuk perbandingan "kalau cuma pakai 1 cara"). */
export const TAG_CARA = ['Agresif Entry', 'Agresif Deep', 'SCOB M5', 'SCOB HTF M15', 'Stack M5+M3', 'Stack M3', 'POI Agresif'];
/** Saran tag konteks market. */
export const TAG_KONTEKS = ['Searah H1', 'Counter H1', 'Range >1400', 'Pijakan H1', 'Internal POI', 'High Risk'];

export interface BertTag { tags?: string[] | null }

/** true kalau baris punya semua tag di filter (filter kosong = semua cocok). */
export function cocokTag(t: BertTag, filter: string[]): boolean {
  if (!filter.length) return true;
  const ada = (t.tags || []).map(x => x.trim());
  return filter.every(f => ada.includes(f));
}

/** Performa per tag — sama seperti performaSetup, satu baris bisa masuk ke beberapa tag. */
export function performaTag<T extends TradeJurnal & BertTag & { rr?: number | null }>(list: T[]): PerformaSetup[] {
  const pecah = list.flatMap(t => [...new Set((t.tags || []).map(x => x.trim()).filter(Boolean))].map(tag => ({ ...t, setup: tag })));
  return performaSetup(pecah);
}

export interface HasilSimulasiTP {
  x: number; trade: number; menang: number; takDiketahui: number;
  rSim: number; rAsliSama: number; rAsli: number; wrSim: number;
}

/** TP dipasang tetap di x R. Pakai mfe_r (R tertinggi yang sempat dicapai). */
export function simulasiTP<T extends TradeJurnal & DataRunning>(list: T[], x: number): HasilSimulasiTP {
  let trade = 0, menang = 0, takDiketahui = 0, rSim = 0, rAsliSama = 0, rAsli = 0, diketahui = 0;
  for (const t of list) {
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    trade++;
    const asli = rDari(t);
    rAsli += asli;
    const mfe = angka(t.mfe_r);
    const p = hasilTanpaBE(t) || t;   // BE yang tidak sampai X → TP/SL sesuai hasil tanpa BE
    let sim: number | null;
    if (p.hasil === 'Take Profit' || p.hasil === 'SL Profit') {
      const puncak = Math.max(Math.abs(Number(p.rr) || 0), mfe ?? 0);
      sim = x <= puncak ? x : null;
    } else {
      sim = mfe === null ? null : mfe >= x ? x : rDari(p);
    }
    if (sim === null) { takDiketahui++; continue; }
    diketahui++;
    if (sim === x) menang++;
    rSim += sim; rAsliSama += asli;
  }
  return { x, trade, menang, takDiketahui, rSim: bulat(rSim), rAsliSama: bulat(rAsliSama), rAsli: bulat(rAsli), wrSim: diketahui ? (menang / diketahui) * 100 : 0 };
}

export interface CaraTotal { cara: string; kelompok: number; totalR: number; menang: number; dibandingkan: number; trade: number; skip: number }

/** "Kalau cuma pakai 1 cara": per tag cara entry, total R di kelompok tempat cara itu terbentuk + berapa kali jadi yang terbaik di kelompoknya. */
export function bandingCara<T extends BarisKelompok & BertTag>(list: T[]): CaraTotal[] {
  const perKel = new Map<string, Map<string, number>>();
  const tot = new Map<string, CaraTotal>();
  for (const t of list) {
    const k = (t.kelompok || '').trim();
    if (!k || t.hasil === 'Running') continue;
    const caraBaris = [...new Set((t.tags || []).map(x => x.trim()))].filter(x => TAG_CARA.includes(x));
    if (!caraBaris.length) continue;
    const skip = t.hasil === 'No Entry' || t.hasil === 'Miss Entry';
    let r: number;
    if (skip) {
      const rr = angka(t.rr_skenario);
      r = t.hasil_skenario === 'Stop Loss' ? -Math.abs(rr ?? 1) : t.hasil_skenario === 'Take Profit' ? Math.abs(rr ?? 0) : 0;
    } else r = rDari(t);
    const m = perKel.get(k) || new Map<string, number>();
    for (const c of caraBaris) {
      m.set(c, bulat((m.get(c) ?? 0) + r));
      const g = tot.get(c) || { cara: c, kelompok: 0, totalR: 0, menang: 0, dibandingkan: 0, trade: 0, skip: 0 };
      if (skip) g.skip++; else g.trade++;
      g.totalR = bulat(g.totalR + r);
      tot.set(c, g);
    }
    perKel.set(k, m);
  }
  for (const m of perKel.values()) {
    const terbaik = Math.max(...m.values());
    for (const [c, r] of m) {
      const g = tot.get(c)!;
      g.kelompok++;
      // "Terbaik" hanya berarti kalau ada cara lain di kelompok yang sama.
      if (m.size < 2) continue;
      g.dibandingkan++;
      if (r === terbaik) g.menang++;
    }
  }
  return [...tot.values()].sort((a, b) => b.totalR - a.totalR || b.menang - a.menang);
}

export type ModeRisk = 'tetap' | 'compounding';
export interface HasilSimulasiModal {
  seri: TitikEquity[]; trade: number; akhir: number; persen: number;
  ddPersen: number; ddNominal: number; slBeruntun: number;
  /** TP / SL Profit tanpa RR: hasilnya tidak diketahui, jadi tidak dihitung. */
  tanpaRR: number;
  /** Tanggal modal habis (risk tetap terlalu besar), null kalau tidak pernah. */
  habisDi: string | null;
}

/**
 * Jalankan ulang semua trade dengan modal dan risk per trade lain. Hanya memakai R tiap trade, bukan pnl yang tercatat.
 * 'tetap' = risk % dari modal awal; 'compounding' = risk % dari equity saat itu. null = isian tidak valid / belum ada trade.
 */
export function simulasiModal<T extends TradeJurnal & { rr?: number | null }>(list: T[], modal: number, riskPersen: number, mode: ModeRisk, rTrade: (t: T) => number = rDari): HasilSimulasiModal | null {
  if (!(modal > 0) || !(riskPersen > 0)) return null;
  const seri: TitikEquity[] = [];
  let eq = modal, puncak = modal, ddPersen = 0, ddNominal = 0, beruntun = 0, slBeruntun = 0, tanpaRR = 0;
  let habisDi: string | null = null;
  for (const t of urutkan(list)) {
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    const r = rTrade(t);
    if (r === 0 && (t.hasil === 'Take Profit' || t.hasil === 'SL Profit')) { tanpaRR++; continue; }
    const pnl = Math.max(-eq, r * (riskPersen / 100) * (mode === 'tetap' ? modal : eq));
    eq += pnl;
    if (eq > puncak) puncak = eq;
    const turun = ((puncak - eq) / puncak) * 100;
    ddPersen = Math.max(ddPersen, turun);
    ddNominal = Math.max(ddNominal, puncak - eq);
    beruntun = t.hasil === 'Stop Loss' ? beruntun + 1 : 0;
    slBeruntun = Math.max(slBeruntun, beruntun);
    seri.push({ tanggal: t.tanggal, equity: eq, pnl, ddPersen: -turun });
    if (eq <= 0) { habisDi = t.tanggal; break; }
  }
  if (!seri.length) return null;
  return { seri, trade: seri.length, akhir: eq, persen: ((eq - modal) / modal) * 100, ddPersen, ddNominal, slBeruntun, tanpaRR, habisDi };
}
