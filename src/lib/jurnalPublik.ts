// Jurnal publik: member mempublikasikan akun trading, member lain melihatnya (hanya lihat).
// Spec: docs/superpowers/specs/2026-12-20-jurnal-publik-design.md
// Fungsi murni dicek oleh `node scripts/check-jurnal-publik.mjs`.
import { rDari, BUKAN_TRADE } from './jurnalStats';
import { tradeAkun } from './akunTrading';

export interface TradeRingkas {
  account_id?: string | null;
  tanggal: string;
  hasil: string;
  rr?: number | null;
  pnl?: number | null;
}

export interface RingkasPublik {
  trade: number; tp: number; sl: number; winRate: number;
  totalR: number; netPnl: number; terakhir: string | null;
}

/** Ringkasan kartu satu akun publik. Trade lama tanpa account_id milik akun utama. */
export function ringkasPublik(akun: { id: string }, trades: TradeRingkas[], utamaId: string | null): RingkasPublik {
  const milik = tradeAkun(trades, akun.id, utamaId);
  let trade = 0, tp = 0, sl = 0, totalR = 0, netPnl = 0;
  let terakhir: string | null = null;
  for (const t of milik) {
    if (!terakhir || t.tanggal > terakhir) terakhir = t.tanggal;
    if (BUKAN_TRADE.includes(t.hasil)) continue;
    trade++;
    if (t.hasil === 'Take Profit' || t.hasil === 'SL Profit') tp++;
    else if (t.hasil === 'Stop Loss') sl++;
    totalR += rDari(t);
    netPnl += Number(t.pnl) || 0;
  }
  return {
    trade, tp, sl, winRate: tp + sl ? (tp / (tp + sl)) * 100 : 0,
    totalR: Math.round(totalR * 100) / 100, netPnl: Math.round(netPnl * 100) / 100, terakhir,
  };
}

interface KartuUrut { publik_at?: string | null; ringkas: { totalR: number; terakhir: string | null } }

const waktu = (k: KartuUrut) => {
  const a = k.publik_at ? Date.parse(k.publik_at) : 0;
  const b = k.ringkas.terakhir ? Date.parse(k.ringkas.terakhir) : 0;
  return Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
};

/** 'terbaru' = baru dipublish atau baru ada trade; 'performa' = total R terbesar. Tidak mengubah array asli. */
export function urutkanPublik<T extends KartuUrut>(list: T[], mode: 'terbaru' | 'performa'): T[] {
  return [...list].sort((a, b) => mode === 'performa'
    ? b.ringkas.totalR - a.ringkas.totalR || waktu(b) - waktu(a)
    : waktu(b) - waktu(a));
}

/** Jumlah akun publik milik member lain yang dipublish setelah terakhir dibuka. seen null = belum pernah buka. */
export function hitungPublikBaru(akun: { member_id: string; publik_at?: string | null }[], seenIso: string | null, myId: string): number {
  const seen = seenIso ? Date.parse(seenIso) : 0;
  return akun.filter(a => a.member_id !== myId && a.publik_at && Date.parse(a.publik_at) > seen).length;
}

const kunci = (memberId: string) => `mr_jurnal_publik_seen_${memberId}`;

export function bacaSeenPublik(memberId: string): string | null {
  try { return localStorage.getItem(kunci(memberId)); } catch { return null; }
}

export function tandaiSeenPublik(memberId: string, now: Date = new Date()): void {
  try { localStorage.setItem(kunci(memberId), now.toISOString()); } catch { /* storage diblokir — abaikan */ }
}
