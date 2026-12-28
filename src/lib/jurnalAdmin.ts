// Daftar jurnal member di admin. Jumlah jurnal/trade menghitung semua akun; statistik & peringkat hanya akun utama.
// Spec: docs/superpowers/specs/2026-12-28-jurnal-admin-tampilan-member-design.md
// Cek: node scripts/check-jurnal-admin.mjs
import { akunUtama, akunTrade, saringAkunUtama, SEMUA_AKUN, type AkunTrading } from './akunTrading';

export interface TradeRingkas {
  member_id: string; account_id?: string | null;
  hasil: string | null; pnl: number | null; rr: number | null; tanggal: string | null;
}
export interface BarisJurnal {
  id: string; nama: string; tier: string;
  jurnal: number;            // banyaknya akun
  total: number;             // trade di semua akun
  utama: number;             // trade di akun utama
  terakhir: string | null;   // tanggal trade terbaru, akun mana pun
  winRate: number; avgRR: number; equityGain: number; equityGainPct: number;   // akun utama
  peringkat: number | null;  // null = akun utama belum ada isinya
}

export function ringkasJurnalMember(
  members: { id: string; nama: string; tier: string }[],
  trades: TradeRingkas[],
  akun: Pick<AkunTrading, 'id' | 'member_id' | 'utama'>[],
  equity: Record<string, number>,
): BarisJurnal[] {
  const perMember = new Map<string, TradeRingkas[]>();
  trades.forEach(t => { const l = perMember.get(t.member_id); if (l) l.push(t); else perMember.set(t.member_id, [t]); });
  const jmlAkun = new Map<string, number>();
  akun.forEach(a => jmlAkun.set(a.member_id, (jmlAkun.get(a.member_id) || 0) + 1));
  const idUtama = new Set(akun.filter(a => a.utama).map(a => a.id));

  const rows = members.map((m): BarisJurnal => {
    const semua = perMember.get(m.id) || [];
    const utama = saringAkunUtama(semua, idUtama);
    const tp = utama.filter(t => t.hasil === 'Take Profit');
    const sl = utama.filter(t => t.hasil === 'Stop Loss').length;
    const gain = utama.reduce((s, t) => s + (t.pnl || 0), 0);
    return {
      id: m.id, nama: m.nama, tier: m.tier,
      jurnal: jmlAkun.get(m.id) || 1, total: semua.length, utama: utama.length,
      terakhir: semua.reduce<string | null>((x, t) => (t.tanggal && (!x || t.tanggal > x) ? t.tanggal : x), null),
      winRate: tp.length + sl ? (tp.length / (tp.length + sl)) * 100 : 0,
      avgRR: tp.length ? tp.reduce((s, t) => s + (t.rr || 0), 0) / tp.length : 0,
      equityGain: gain, equityGainPct: (gain / (equity[m.id] || 10000)) * 100,
      peringkat: null,
    };
  });
  rows.sort((a, b) => Number(b.utama > 0) - Number(a.utama > 0)
    || (a.utama ? b.equityGainPct - a.equityGainPct : b.total - a.total));
  rows.forEach((r, i) => { if (r.utama) r.peringkat = i + 1; });
  return rows;
}

/** Tanpa kata kunci: member yang punya trade. Dengan kata kunci: semua member yang namanya cocok. */
export function cariJurnal(rows: BarisJurnal[], cari: string): BarisJurnal[] {
  const k = cari.trim().toLowerCase();
  return k ? rows.filter(r => (r.nama || '').toLowerCase().includes(k)) : rows.filter(r => r.total > 0);
}

/** Akun yang pertama tampil: akun utama, atau "Semua akun" kalau yang utama kosong tapi akun lain ada isinya. */
export function akunAwalAdmin(akun: AkunTrading[], trades: { account_id?: string | null }[]): string {
  const utama = akunUtama(akun)?.id || null;
  if (!utama) return SEMUA_AKUN;
  return !trades.length || trades.some(t => akunTrade(t, utama) === utama) ? utama : SEMUA_AKUN;
}
