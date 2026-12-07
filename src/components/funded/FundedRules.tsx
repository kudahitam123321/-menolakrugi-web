// Sub-tab "Rules Prop Firm" menu Funded — tabel perbandingan 9 firm dari src/lib/propfirmRules.ts.
import { useState } from 'react';
import { ExternalLink, AlertTriangle } from 'lucide-react';
import { PROPFIRM_RULES, RULES_DICEK, GAYA_LABEL, type GayaTrading } from '../../lib/propfirmRules';
import { LP, kartu } from './lp';
import RatingBadge from './RatingBadge';

const KOLOM: { k: 'target' | 'dailyDD' | 'maxDD' | 'batasWaktu' | 'news' | 'weekend' | 'consistency' | 'payout'; l: string; w: number }[] = [
  { k: 'target', l: 'Target', w: 110 },
  { k: 'dailyDD', l: 'Daily DD', w: 100 },
  { k: 'maxDD', l: 'Max DD', w: 110 },
  { k: 'batasWaktu', l: 'Batas waktu', w: 160 },
  { k: 'news', l: 'News', w: 200 },
  { k: 'weekend', l: 'Weekend', w: 180 },
  { k: 'consistency', l: 'Consistency', w: 160 },
  { k: 'payout', l: 'Payout', w: 220 },
];

export default function FundedRules() {
  const [gaya, setGaya] = useState<GayaTrading | 'semua'>('semua');
  const daftar = gaya === 'semua' ? PROPFIRM_RULES : PROPFIRM_RULES.filter((f) => f.cocokUntuk.includes(gaya));

  const chip = (id: GayaTrading | 'semua', label: string) => {
    const on = gaya === id;
    return (
      <button key={id} onClick={() => setGaya(id)} aria-pressed={on}
        style={{ fontFamily: LP.sans, fontSize: 12.5, padding: '6px 12px', borderRadius: 99, cursor: 'pointer', whiteSpace: 'nowrap',
          border: `1px solid ${on ? LP.primary : LP.border}`, background: on ? LP.primary : LP.surface, color: on ? '#fff' : LP.muted }}>
        {label}
      </button>
    );
  };

  const th = { textAlign: 'left' as const, fontFamily: LP.mono, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' as const, color: LP.primary, padding: '10px 10px', borderBottom: `1.5px solid ${LP.primary}`, background: LP.surface };
  const td = { padding: '10px 10px', borderBottom: `1px solid ${LP.border}`, fontSize: 13, color: LP.text, verticalAlign: 'top' as const, lineHeight: 1.45 };
  const stickyCol = { position: 'sticky' as const, left: 0, zIndex: 1, background: LP.surface, boxShadow: `1px 0 0 ${LP.border}` };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.45)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: LP.text }}>
        <AlertTriangle size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>Rules dicek {RULES_DICEK} dan bisa berubah sewaktu-waktu. Satu baris = satu program acuan per firm. Selalu cek halaman resmi sebelum membeli challenge.</span>
      </div>

      <div style={{ display: 'flex', gap: 6, alignItems: 'center', overflowX: 'auto', paddingBottom: 4, marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: LP.muted, whiteSpace: 'nowrap', marginRight: 4 }}>Cocok untuk:</span>
        {chip('semua', 'Semua')}
        {(Object.keys(GAYA_LABEL) as GayaTrading[]).map((g) => chip(g, GAYA_LABEL[g]))}
      </div>

      <div style={{ ...kartu, overflowX: 'auto', maxWidth: '100%' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: 0, minWidth: 1200, width: '100%' }}>
          <thead>
            <tr>
              <th style={{ ...th, ...stickyCol, zIndex: 2, minWidth: 170 }}>Prop firm</th>
              {KOLOM.map((c) => <th key={c.k} style={{ ...th, minWidth: c.w }}>{c.l}</th>)}
              <th style={{ ...th, minWidth: 120 }}></th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((f) => (
              <tr key={f.id}>
                <td style={{ ...td, ...stickyCol, minWidth: 170 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img src={f.logo} alt="" width={26} height={26} style={{ borderRadius: 6, border: `1px solid ${LP.border}`, background: '#fff', objectFit: 'contain', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700 }}>{f.nama}</div>
                      <div style={{ fontSize: 11.5, color: LP.muted }}>{f.programAcuan} · {f.jumlahProgram} program</div>
                      <div style={{ marginTop: 4 }}><RatingBadge id={f.id} /></div>
                    </div>
                  </div>
                  {f.catatan && <div style={{ fontSize: 11.5, color: '#d97706', marginTop: 6, maxWidth: 200 }}>⚠ {f.catatan}</div>}
                </td>
                {KOLOM.map((c) => <td key={c.k} style={td}>{f[c.k]}</td>)}
                <td style={td}>
                  <a href={`/panduan-propfirm#${f.anchor}`} target="_blank" rel="noopener"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, fontWeight: 600, color: LP.primary, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                    Baca lengkap <ExternalLink size={13} />
                  </a>
                </td>
              </tr>
            ))}
            {daftar.length === 0 && (
              <tr><td colSpan={KOLOM.length + 2} style={{ ...td, color: LP.muted }}>Belum ada firm yang cocok untuk gaya ini.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ fontSize: 12, color: LP.muted, marginTop: 10 }}>
        Detail tiap program, contoh kasus berhitung, dan larangan lengkap ada di{' '}
        <a href="/panduan-propfirm" target="_blank" rel="noopener" style={{ color: LP.primary, fontWeight: 600 }}>Panduan Rules Prop Firm</a>.
      </div>
    </div>
  );
}
