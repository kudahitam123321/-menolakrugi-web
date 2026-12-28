// Admin → Peringkat & Jurnal: daftar jurnal semua member + peringkat progress belajar.
// BUKA menampilkan JurnalPage yang sama dengan punya member, ditambah koreksi per trade dan evaluasi per jurnal.
// Spec: docs/superpowers/specs/2026-12-28-jurnal-admin-tampilan-member-design.md
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ambilSemuaBaris, SEMUA_AKUN } from '../../lib/akunTrading';
import { ringkasJurnalMember, cariJurnal, type BarisJurnal } from '../../lib/jurnalAdmin';
import JurnalPage from '../../pages/member/JurnalPage';

const mono = '"Geist Mono",monospace';
const sans = '"Geist",system-ui,sans-serif';
const muted = 'var(--mr-muted)';
const COL_PODIUM = ['#f59e0b', '#94a3b8', '#cd7c2f'];

interface MemberRingkas { id: string; nama: string; tier: string }
interface BarisProgress extends MemberRingkas { selesai: number }

const warnaTier = (t: string) =>
  t?.includes('Indikator') ? '#60a5fa' : t?.includes('Platinum') ? '#c084fc' : t?.includes('Gold') ? '#fbbf24'
    : t?.includes('Bronze') ? '#d6955b' : t?.includes('Silver') ? '#94a3b8' : '#2dd4bf';
const fmtTgl = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const fmtPersen = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

function RankImg({ rank, size }: { rank: number; size: number }) {
  const f = rank <= 3 ? rank : rank <= 10 ? '4-10' : rank <= 20 ? '11-20' : '21-sampai_seterusnya';
  return <img src={`/rank_${f}.png`} alt={`Peringkat ${rank}`} style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }} />;
}

function Podium({ items }: { items: { id: string; nama: string; nilai: string }[] }) {
  if (!items.length) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 8, padding: '18px 16px 0' }}>
      {[1, 0, 2].filter(i => items[i]).map(i => (
        <div key={items[i].id} style={{ flex: '1 1 0', maxWidth: 240, minWidth: 0, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><RankImg rank={i + 1} size={i === 0 ? 46 : 36} /></div>
          <div style={{ fontSize: 13, fontWeight: 600, margin: '4px 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{items[i].nama}</div>
          <div style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: COL_PODIUM[i], marginBottom: 8 }}>{items[i].nilai}</div>
          <div style={{ height: [64, 44, 32][i], borderRadius: '10px 10px 0 0', background: `linear-gradient(180deg, ${COL_PODIUM[i]}55, ${COL_PODIUM[i]}11)`, border: `1px solid ${COL_PODIUM[i]}55`, borderBottom: 'none' }} />
        </div>
      ))}
    </div>
  );
}

export default function JurnalAdmin({ members }: { members: MemberRingkas[] }) {
  const [tab, setTab]             = useState<'jurnal' | 'progress'>('jurnal');
  const [rows, setRows]           = useState<BarisJurnal[]>([]);
  const [progress, setProgress]   = useState<BarisProgress[]>([]);
  const [totalVideo, setTotalVideo] = useState(0);
  const [loading, setLoading]     = useState(true);
  const [err, setErr]             = useState('');
  const [cari, setCari]           = useState('');
  const [buka, setBuka]           = useState<MemberRingkas | null>(null);

  const muat = useCallback(async () => {
    if (!members.length) return;
    setErr('');
    const [trade, akun, sett, vids, progs] = await Promise.all([
      ambilSemuaBaris(() => supabase.from('trading_journals').select('member_id,account_id,hasil,pnl,rr,tanggal')),
      ambilSemuaBaris(() => supabase.from('trading_accounts').select('id,member_id,utama')),
      supabase.from('journal_settings').select('member_id,equity_awal'),
      supabase.from('videos').select('id'),
      ambilSemuaBaris(() => supabase.from('member_progress').select('member_id,status')),
    ]);
    if (trade.error || akun.error) setErr('Gagal memuat jurnal: ' + (trade.error || akun.error).message);
    else {
      const equity: Record<string, number> = {};
      (sett.data || []).forEach(s => { equity[s.member_id] = Number(s.equity_awal) || 10000; });
      setRows(ringkasJurnalMember(members, trade.data || [], akun.data || [], equity));
    }
    const selesai: Record<string, number> = {};
    (progs.data || []).forEach(p => { if (p.status === 'selesai') selesai[p.member_id] = (selesai[p.member_id] || 0) + 1; });
    setTotalVideo(vids.data?.length || 0);
    setProgress(members.map(m => ({ id: m.id, nama: m.nama, tier: m.tier, selesai: selesai[m.id] || 0 })).sort((a, b) => b.selesai - a.selesai));
    setLoading(false);
  }, [members]);
  useEffect(() => { muat(); }, [muat]);

  const tampil = useMemo(() => cariJurnal(rows, cari), [rows, cari]);
  const progressTampil = useMemo(() => {
    const k = cari.trim().toLowerCase();
    return progress.map((m, i) => ({ ...m, rank: i + 1 })).filter(m => (k ? m.nama.toLowerCase().includes(k) : m.selesai > 0));
  }, [progress, cari]);

  if (buka) return (
    <JurnalPage key={buka.id} memberId={buka.id}
      lihat={{ memberId: buka.id, akunId: SEMUA_AKUN, nama: buka.nama, tier: buka.tier, admin: true, onKembali: () => { setBuka(null); muat(); } }} />
  );

  return (
    <div style={{ fontFamily: sans, color: 'var(--mr-text)' }}>
      <style>{`
        .ja-atas { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
        .ja-alat { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 14px; }
        .ja-pil { height: 36px; padding: 0 16px; border-radius: 9px; border: 1px solid var(--mr-border2); background: rgba(255,255,255,0.04); color: var(--mr-muted); font: 600 13px ${sans}; cursor: pointer; }
        .ja-pil.on { background: rgba(22,163,74,0.2); border-color: #4ade80; color: #4ade80; }
        .ja-cari { flex: 1 1 220px; max-width: 360px; height: 36px; box-sizing: border-box; padding: 0 14px; border-radius: 9px; border: 1px solid var(--mr-border2); background: rgba(0,0,0,0.25); color: var(--mr-text); font: 500 13px ${sans}; outline: none; margin-left: auto; }
        .ja-cari:focus { border-color: #4ade80; }
        .ja-kotak { background: var(--mr-panel); border: 1px solid var(--mr-border); border-radius: 14px; overflow: hidden; }
        .ja-baris { display: grid; grid-template-columns: 44px minmax(150px,1.6fr) minmax(150px,1.2fr) 110px 90px 80px 100px 84px; gap: 12px; align-items: center; width: 100%; box-sizing: border-box; padding: 11px 16px; border: none; border-top: 1px solid var(--mr-border); background: transparent; color: inherit; font: 500 13px ${sans}; text-align: left; }
        button.ja-baris { cursor: pointer; }
        button.ja-baris:hover, button.ja-baris:focus-visible { background: rgba(74,222,128,0.07); outline: none; }
        .ja-kepala { color: var(--mr-muted); font-size: 12px; font-weight: 600; }
        .ja-num { font-family: ${mono}; font-variant-numeric: tabular-nums; }
        .ja-buka { justify-self: end; font-size: 12.5px; font-weight: 600; color: #4ade80; border: 1px solid rgba(74,222,128,0.35); border-radius: 8px; padding: 5px 12px; }
        .ja-prog { grid-template-columns: 44px minmax(150px,1.4fr) 90px minmax(120px,2fr); }
        .ja-ket { display: none; }
        @media (max-width: 1100px) { .ja-baris:not(.ja-prog) { grid-template-columns: 40px minmax(130px,1.5fr) minmax(130px,1.2fr) 80px 90px 80px; } .ja-opsi { display: none; } }
        @media (max-width: 700px) {
          .ja-baris:not(.ja-prog) { grid-template-columns: 32px minmax(0,1fr) auto; gap: 10px; padding: 11px 12px; }
          .ja-baris.ja-prog { grid-template-columns: 32px minmax(0,1fr) 60px 80px; gap: 10px; padding: 11px 12px; }
          .ja-lebar, .ja-buka { display: none; } .ja-ket { display: block; } .ja-cari { max-width: none; margin-left: 0; }
        }
      `}</style>

      <div className="ja-atas">
        <div>
          <div style={{ fontFamily: mono, color: 'var(--mr-gold)', fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>// PERINGKAT & JURNAL</div>
          <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.3, lineHeight: 1.1 }}>{tab === 'jurnal' ? 'Jurnal Member' : 'Progress Belajar'}</div>
        </div>
        <button className="ja-pil" onClick={() => { setLoading(true); muat(); }}>↻ Muat ulang</button>
      </div>

      <div className="ja-alat">
        <button className={`ja-pil${tab === 'jurnal' ? ' on' : ''}`} onClick={() => setTab('jurnal')}>Jurnal trading</button>
        <button className={`ja-pil${tab === 'progress' ? ' on' : ''}`} onClick={() => setTab('progress')}>Progress belajar</button>
        <input className="ja-cari" value={cari} onChange={e => setCari(e.target.value)} placeholder="Cari nama member..." aria-label="Cari nama member" />
      </div>

      {err && <div style={{ color: 'var(--mr-down)', fontSize: 13, marginBottom: 12 }}>{err}</div>}
      {loading ? <div style={{ color: muted, fontSize: 13, padding: 40, textAlign: 'center' }}>Memuat jurnal...</div> : tab === 'jurnal' ? (
        <>
          <div className="ja-kotak">
            {!cari.trim() && <Podium items={rows.filter(r => r.peringkat).slice(0, 3).map(r => ({ id: r.id, nama: r.nama, nilai: fmtPersen(r.equityGainPct) }))} />}
            <div className="ja-baris ja-kepala ja-lebar">
              <span>#</span><span>Member</span><span>Jurnal</span><span className="ja-opsi">Trade terakhir</span><span>Win rate</span><span className="ja-opsi">Avg RR</span><span>Gain</span><span />
            </div>
            {tampil.map(r => (
              <button key={r.id} className="ja-baris" onClick={() => setBuka(r)} aria-label={`Buka jurnal ${r.nama}`}>
                <span>{r.peringkat ? <RankImg rank={r.peringkat} size={r.peringkat <= 3 ? 30 : 24} /> : <span style={{ color: muted }}>—</span>}</span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.nama}</span>
                  <span style={{ display: 'block', fontSize: 11.5, color: warnaTier(r.tier) }}>{r.tier}</span>
                  <span className="ja-ket" style={{ fontSize: 11.5, color: muted }}>{r.jurnal} jurnal · {r.total} trade</span>
                </span>
                <span className="ja-lebar">{r.jurnal} jurnal · <b>{r.total}</b> trade</span>
                <span className="ja-lebar ja-opsi" style={{ color: muted }}>{fmtTgl(r.terakhir)}</span>
                <span className="ja-lebar ja-num">{r.utama ? r.winRate.toFixed(1) + '%' : '—'}</span>
                <span className="ja-lebar ja-opsi ja-num">{r.avgRR ? r.avgRR.toFixed(2) : '—'}</span>
                <span className="ja-num" style={{ fontWeight: 700, color: !r.utama ? muted : r.equityGainPct >= 0 ? 'var(--mr-up)' : 'var(--mr-down)' }}>{r.utama ? fmtPersen(r.equityGainPct) : '—'}</span>
                <span className="ja-buka">Buka</span>
              </button>
            ))}
            {!tampil.length && <div style={{ padding: '36px 20px', textAlign: 'center', color: muted, fontSize: 13, borderTop: '1px solid var(--mr-border)' }}>{cari.trim() ? `Tidak ada member bernama "${cari.trim()}".` : 'Belum ada member yang mengisi jurnal.'}</div>}
          </div>
          <div style={{ fontSize: 12, color: muted, marginTop: 10, lineHeight: 1.6 }}>
            Peringkat, win rate, dan gain dihitung dari akun utama saja. Member yang belum punya trade bisa dibuka lewat pencarian.
          </div>
        </>
      ) : (
        <div className="ja-kotak">
          {!cari.trim() && <Podium items={progress.filter(m => m.selesai > 0).slice(0, 3).map(m => ({ id: m.id, nama: m.nama, nilai: `${m.selesai}/${totalVideo} materi` }))} />}
          <div className="ja-baris ja-prog ja-kepala"><span>#</span><span>Member</span><span>Selesai</span><span>Progress</span></div>
          {progressTampil.map(m => {
            const pct = totalVideo ? Math.min(100, Math.round((m.selesai / totalVideo) * 100)) : 0;
            return (
              <div key={m.id} className="ja-baris ja-prog">
                <span>{m.selesai ? <RankImg rank={m.rank} size={m.rank <= 3 ? 30 : 24} /> : <span style={{ color: muted }}>—</span>}</span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.nama}</span>
                  <span style={{ display: 'block', fontSize: 11.5, color: warnaTier(m.tier) }}>{m.tier}</span>
                </span>
                <span className="ja-num">{m.selesai}/{totalVideo}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.09)' }}><span style={{ display: 'block', height: '100%', width: `${pct}%`, borderRadius: 3, background: 'var(--mr-gold)' }} /></span>
                  <span className="ja-num" style={{ fontSize: 11.5, color: muted, width: 36, textAlign: 'right' }}>{pct}%</span>
                </span>
              </div>
            );
          })}
          {!progressTampil.length && <div style={{ padding: '36px 20px', textAlign: 'center', color: muted, fontSize: 13, borderTop: '1px solid var(--mr-border)' }}>Belum ada data.</div>}
        </div>
      )}
    </div>
  );
}
