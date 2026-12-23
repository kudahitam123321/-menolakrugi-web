// Galeri jurnal yang dipublikasikan member (Jurnal Trading → sub-tab "Jurnal Member").
// Spec: docs/superpowers/specs/2026-12-20-jurnal-publik-design.md
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ambilSemuaBaris } from '../../lib/akunTrading';
import { ringkasPublik, urutkanPublik, type RingkasPublik } from '../../lib/jurnalPublik';

const C = {
  panel: 'var(--mr-panel)', border: 'var(--mr-border)', border2: 'var(--mr-border2)',
  muted: 'var(--mr-muted)', text: 'var(--mr-text)', dim: 'var(--mr-dim)',
  mono: '"Geist Mono",monospace', sans: '"Geist",system-ui,sans-serif',
};

export interface KartuPublik {
  id: string; member_id: string; nama: string; publik_at: string | null;
  pemilik: string; tier: string; ringkas: RingkasPublik;
}

interface AkunRow { id: string; member_id: string; nama: string; utama: boolean; publik_at: string | null }
interface MemberRow { id: string; nama: string; tier: string }
interface TradeRow { member_id: string; account_id: string | null; tanggal: string; hasil: string; rr: number | null; pnl: number | null }

const KOLOM_TRADE = 'member_id,account_id,tanggal,hasil,rr,pnl';

async function ambilSemua(buat: () => unknown): Promise<TradeRow[]> {
  const { data, error } = await ambilSemuaBaris<TradeRow>(buat);
  if (error) throw error;
  return data || [];
}

const fmtTgl = (s: string | null) => (s ? new Date(s.length <= 10 ? s + 'T00:00:00' : s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export default function JurnalMember({ memberId, onBuka }: { memberId: string; onBuka: (k: KartuPublik) => void }) {
  const [kartu, setKartu] = useState<KartuPublik[]>([]);
  const [loading, setLoading] = useState(true);
  const [urut, setUrut] = useState<'terbaru' | 'performa'>('terbaru');
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let batal = false;
    (async () => {
      setLoading(true);
      const akunRes = await supabase.from('trading_accounts').select('id,member_id,nama,utama,publik_at').eq('publik', true);
      const akun = (akunRes.error ? [] : (akunRes.data || [])) as AkunRow[];
      if (!akun.length) { if (!batal) { setKartu([]); setLoading(false); } return; }
      const ids = [...new Set(akun.map(a => a.member_id))];
      // Hanya trade akun publik (+ trade lama tanpa akun milik akun utama yang publik), bukan semua trade member.
      const idAkun = akun.map(a => a.id);
      const utamaPublik = akun.filter(a => a.utama).map(a => a.member_id);
      let tr: TradeRow[] = [];
      let mem: MemberRow[] | null = null;
      try {
        const [m, a, n] = await Promise.all([
          supabase.from('members').select('id,nama,tier').in('id', ids),
          ambilSemua(() => supabase.from('trading_journals').select(KOLOM_TRADE).in('account_id', idAkun)),
          utamaPublik.length ? ambilSemua(() => supabase.from('trading_journals').select(KOLOM_TRADE).is('account_id', null).in('member_id', utamaPublik)) : Promise.resolve([]),
        ]);
        mem = (m.data || []) as MemberRow[];
        tr = [...a, ...n];
      } catch { if (!batal) setGagal(true); }
      const namaMap: Record<string, MemberRow> = {};
      (mem || []).forEach(m => { namaMap[m.id] = m; });
      const hasil = akun.map(a => {
        const milik = tr.filter(t => t.member_id === a.member_id);
        return {
          id: a.id, member_id: a.member_id, nama: a.nama, publik_at: a.publik_at,
          pemilik: namaMap[a.member_id]?.nama || 'Member', tier: namaMap[a.member_id]?.tier || '',
          // Trade lama tanpa account_id milik akun utama — hanya ikut kalau akun utamanya yang publik.
          ringkas: ringkasPublik(a, milik, a.utama ? a.id : null),
        };
      });
      if (!batal) { setKartu(hasil); setLoading(false); }
    })();
    return () => { batal = true; };
  }, []);

  const daftar = useMemo(() => urutkanPublik(kartu, urut), [kartu, urut]);

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: C.muted, fontFamily: C.mono, fontSize: 12 }}>Memuat jurnal member…</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5, maxWidth: 560 }}>
          Jurnal yang dipublikasikan member lain. Kamu bisa membuka semuanya, tapi tidak bisa mengubah apa pun.
          Mau ikut berbagi? Buka <b style={{ color: C.text }}>Jurnal Saya → Pengaturan → Akun Trading → Publikasikan</b>.
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {([['terbaru', 'Terbaru'], ['performa', 'Performa']] as const).map(([k, l]) => (
            <button key={k} className={`jr-akun-pil${urut === k ? ' on' : ''}`} onClick={() => setUrut(k)}>{l}</button>
          ))}
        </div>
      </div>
      {gagal && <div style={{ marginBottom: 10, fontSize: 12, color: '#fca5a5' }}>⚠️ Sebagian data trade gagal dimuat, angka di kartu bisa belum lengkap. Coba buka ulang.</div>}
      {daftar.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: C.muted, border: `1px dashed ${C.border2}`, borderRadius: 12, fontSize: 13 }}>
          Belum ada jurnal yang dipublikasikan.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {daftar.map(k => {
            const r = k.ringkas;
            const saya = k.member_id === memberId;
            return (
              <button key={k.id} onClick={() => onBuka(k)}
                style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', cursor: 'pointer', background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: '14px 16px', color: C.text, fontFamily: C.sans }}>
                {/* Judul jurnal paling menonjol; pemilik dan tier di bawahnya */}
                <div style={{ width: '100%', boxSizing: 'border-box', fontSize: 16, fontWeight: 800, lineHeight: 1.3, overflowWrap: 'anywhere', background: 'rgba(34,197,94,0.16)', borderLeft: '3px solid #22c55e', borderRadius: 8, padding: '8px 11px' }}>{k.nama}</div>
                <div style={{ width: '100%', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 8, marginBottom: 12 }}>
                  <span style={{ fontWeight: 600, fontSize: 12.5, color: C.muted }}>{k.pemilik}{saya && <span style={{ color: '#4ade80', fontSize: 11 }}> (kamu)</span>}</span>
                  <span style={{ fontFamily: C.mono, fontSize: 10, color: '#60a5fa' }}>{k.tier}</span>
                </div>
                <div style={{ display: 'grid', width: '100%', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 'auto', fontFamily: C.mono }}>
                  <div><div style={{ fontSize: 15, fontWeight: 700 }}>{r.trade}</div><div style={{ fontSize: 9.5, color: C.dim }}>TRADE</div></div>
                  <div><div style={{ fontSize: 15, fontWeight: 700, color: r.winRate >= 50 ? '#4ade80' : '#f87171' }}>{r.tp + r.sl ? r.winRate.toFixed(0) + '%' : '—'}</div><div style={{ fontSize: 9.5, color: C.dim }}>WIN RATE</div></div>
                  <div><div style={{ fontSize: 15, fontWeight: 700, color: r.totalR >= 0 ? '#4ade80' : '#f87171' }}>{r.totalR >= 0 ? '+' : ''}{r.totalR}R</div><div style={{ fontSize: 9.5, color: C.dim }}>TOTAL R</div></div>
                </div>
                <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2px 10px', marginTop: 10, fontSize: 11, color: C.muted, fontFamily: C.mono }}>
                  <span style={{ color: r.netPnl >= 0 ? '#4ade80' : '#f87171' }}>{r.netPnl >= 0 ? '+' : ''}${r.netPnl.toLocaleString('en-US')}</span>
                  <span>trade terakhir {fmtTgl(r.terakhir)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
