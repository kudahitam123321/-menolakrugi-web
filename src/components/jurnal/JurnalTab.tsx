// Menu Jurnal Trading: sub-tab "Jurnal Saya" (jurnal sendiri) dan "Jurnal Member" (jurnal publik, hanya lihat).
// Spec: docs/superpowers/specs/2026-12-20-jurnal-publik-design.md
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import JurnalPage from '../../pages/member/JurnalPage';
import JurnalMember from './JurnalMember';
import { hitungPublikBaru, bacaSeenPublik, tandaiSeenPublik } from '../../lib/jurnalPublik';

/** Jurnal publik yang sedang dibuka. */
export interface JurnalDibuka {
  memberId: string; akunId: string; nama: string;
  /** Tujuan tombol Kembali kalau dibuka dari menu lain (mis. Trading Plan). Default: galeri Jurnal Member. */
  kembali?: () => void;
}

export default function JurnalTab({ memberId, reloadKey, buka, onBukaSelesai, onSub }: {
  memberId: string;
  reloadKey?: number;
  /** Dibuka dari luar (mis. Peringkat) — langsung tampilkan jurnal publik ini. */
  buka?: JurnalDibuka | null;
  onBukaSelesai?: () => void;
  /** Sub-tab yang sedang tampil — dashboard hanya menandai koreksi mentor terbaca saat "Jurnal Saya". */
  onSub?: (s: 'saya' | 'member') => void;
}) {
  const [sub, setSub] = useState<'saya' | 'member'>(buka ? 'member' : 'saya');
  const [lihat, setLihat] = useState<JurnalDibuka | null>(buka || null);
  const [baru, setBaru] = useState(0);

  useEffect(() => { if (buka) { setSub('member'); setLihat(buka); onBukaSelesai?.(); } }, [buka]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onSub?.(sub); }, [sub]); // eslint-disable-line react-hooks/exhaustive-deps

  // Badge BARU: akun orang lain yang dipublikasikan sejak terakhir membuka "Jurnal Member".
  useEffect(() => {
    let batal = false;
    supabase.from('trading_accounts').select('member_id,publik_at').eq('publik', true).then(({ data, error }) => {
      if (!batal && !error) setBaru(hitungPublikBaru(data || [], bacaSeenPublik(memberId), memberId));
    });
    return () => { batal = true; };
  }, [memberId]);

  const pilihSub = (s: 'saya' | 'member') => {
    setSub(s); setLihat(null);
    if (s === 'member') { tandaiSeenPublik(memberId); setBaru(0); }
  };

  return (
    <div>
      {/* Kelas tombol sama dengan JurnalPage (dipakai juga saat JurnalPage tidak sedang tampil). */}
      <style>{`
        .jr-sub { font-family: "Geist",system-ui,sans-serif; font-size: 13px; font-weight: 600; padding: 8px 18px; border-radius: 9px; cursor: pointer; border: 1px solid var(--mr-border2); background: rgba(255,255,255,0.03); color: var(--mr-muted); white-space: nowrap; }
        .jr-sub:hover { color: var(--mr-text); }
        .jr-sub.on { background: rgba(22,163,74,0.2); border-color: #4ade80; color: #4ade80; }
        .jr-akun-pil { display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 13px; border-radius: 999px; border: 1px solid var(--mr-border2); background: rgba(255,255,255,0.04); color: var(--mr-text); font-family: "Geist",system-ui,sans-serif; font-size: 12.5px; font-weight: 600; cursor: pointer; }
        .jr-akun-pil.on { background: rgba(22,163,74,0.2); border-color: #4ade80; color: #4ade80; }
      `}</style>
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {([['saya', 'Jurnal Saya'], ['member', 'Jurnal Member']] as const).map(([k, l]) => (
          <button key={k} className={`jr-sub${sub === k ? ' on' : ''}`} onClick={() => pilihSub(k)}>
            {l}
            {k === 'member' && baru > 0 && sub !== 'member' && (
              <span style={{ marginLeft: 6, background: '#ef4444', color: '#fff', fontSize: 9.5, fontWeight: 700, padding: '1px 6px', borderRadius: 999 }}>BARU {baru}</span>
            )}
          </button>
        ))}
      </div>
      {sub === 'saya' && <JurnalPage memberId={memberId} reloadKey={reloadKey} />}
      {sub === 'member' && !lihat && <JurnalMember memberId={memberId} onBuka={k => setLihat({ memberId: k.member_id, akunId: k.id, nama: k.pemilik })} />}
      {sub === 'member' && lihat && (
        <JurnalPage key={lihat.akunId} memberId={memberId} lihat={{ ...lihat, onKembali: lihat.kembali || (() => setLihat(null)) }} />
      )}
    </div>
  );
}
