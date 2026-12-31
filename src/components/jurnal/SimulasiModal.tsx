// Kartu "Simulasi Modal & Risk" di Ringkasan jurnal: jalankan ulang trade yang sama dengan modal dan risk per trade lain.
// Hanya simulasi — tidak mengubah data jurnal, peringkat, atau kompetisi. Hitungan: simulasiModal() di src/lib/jurnalStats.ts.
import { useMemo, useState } from 'react';
import { simulasiModal, type ModeRisk, type TradeJurnal } from '../../lib/jurnalStats';
import { Panel, GrafikEquity, Kosong } from './GrafikJurnal';

const C = {
  border: 'var(--mr-border)', border2: 'var(--mr-border2)', muted: 'var(--mr-muted)', text: 'var(--mr-text)',
  mono: '"Geist Mono",monospace', sans: '"Geist",system-ui,sans-serif',
};
const HIJAU = '#4ade80', MERAH = '#f87171', KUNING = '#fbbf24';
const RISK_BANDING = [0.2, 0.3, 0.5, 1, 2];
const DISARANKAN = [0.2, 0.5];   // risk per trade yang disarankan mentor

const uang = (n: number, tanda = false) =>
  (n < 0 ? '-' : tanda ? '+' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: Math.abs(n) < 1000 ? 2 : 0 });
const persen = (n: number) => `${n >= 0 ? '+' : ''}${n.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
const angka = (s: string) => Number(s.replace(',', '.'));

const isian: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.border2}`, borderRadius: 8,
  color: C.text, padding: '9px 12px', fontFamily: C.mono, fontSize: 14, outline: 'none',
};
const labelGaya: React.CSSProperties = { display: 'block', fontFamily: C.sans, fontSize: 12, color: C.muted, marginBottom: 5 };

type Baris = TradeJurnal & { rr?: number | null };

/** rTrade: cara membaca R satu trade (default rDari). Halaman Data Backtest memakai R asli untuk SL yang keluar lebih awal. */
export default function SimulasiModal({ entries, modalAwal, rTrade }: { entries: Baris[]; modalAwal: number; rTrade?: (t: Baris) => number }) {
  const [modalTeks, setModalTeks] = useState<string | null>(null);   // null = ikut modal akun
  const [riskTeks, setRiskTeks] = useState('0.5');
  const [mode, setMode] = useState<ModeRisk>('tetap');

  const modal = modalTeks === null ? modalAwal : angka(modalTeks);
  const risk = Math.min(100, angka(riskTeks));
  const h = useMemo(() => simulasiModal(entries, modal, risk, mode, rTrade), [entries, modal, risk, mode, rTrade]);
  const banding = useMemo(() => {
    const daftar = risk > 0 && !RISK_BANDING.includes(risk) ? [...RISK_BANDING, risk].sort((a, b) => a - b) : RISK_BANDING;
    return daftar.map(x => ({ x, h: simulasiModal(entries, modal, x, mode, rTrade) }));
  }, [entries, modal, risk, mode, rTrade]);

  const isianSalah = !(modal > 0) || !(risk > 0);
  const kotak = h && ([
    ['Equity akhir', uang(h.akhir), persen(h.persen), h.akhir >= modal ? HIJAU : MERAH],
    ['Profit', uang(h.akhir - modal, true), `dari ${h.trade} trade`, h.akhir >= modal ? HIJAU : MERAH],
    ['Drawdown terbesar', `${h.ddPersen.toFixed(1)}%`, `paling dalam ${uang(h.ddNominal)}`, KUNING],
    ['SL beruntun', `${h.slBeruntun}x`, 'terpanjang', C.text],
  ] as const);

  return (
    <Panel judul="Simulasi Modal & Risk" sub="Kalau semua trade di jurnal ini dijalankan dengan modal dan risk per trade pilihanmu. Data jurnal tidak berubah.">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 14 }}>
        <label>
          <span style={labelGaya}>Modal ($)</span>
          <input type="number" min="1" step="any" inputMode="decimal" value={modalTeks ?? String(modalAwal)} onChange={e => setModalTeks(e.target.value)} style={isian} />
        </label>
        <label>
          <span style={labelGaya}>Risk per trade (%)</span>
          <input type="number" min="0.01" max="100" step="0.1" inputMode="decimal" value={riskTeks} onChange={e => setRiskTeks(e.target.value)} style={isian} />
        </label>
        <div>
          <span style={labelGaya}>Cara hitung risk</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {([['tetap', 'Tetap'], ['compounding', 'Compounding']] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={{
                flex: 1, padding: '9px 10px', borderRadius: 8, cursor: 'pointer', fontFamily: C.sans, fontSize: 12.5, fontWeight: 600,
                border: `1px solid ${mode === k ? HIJAU : C.border2}`, background: mode === k ? 'rgba(22,163,74,0.2)' : 'rgba(255,255,255,0.04)', color: mode === k ? HIJAU : C.text,
              }}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {isianSalah ? <Kosong teks="Isi modal dan risk lebih dari 0." /> : !h || !kotak ? <Kosong teks="Belum ada trade yang bisa disimulasikan." /> : (
        <>
          <div style={{ fontFamily: C.sans, fontSize: 12.5, color: C.muted, marginBottom: 14, lineHeight: 1.6 }}>
            {mode === 'tetap'
              ? <>Tiap trade risk <b style={{ color: C.text }}>{uang(modal * risk / 100)}</b>, selalu {risk}% dari modal awal.</>
              : <>Trade pertama risk <b style={{ color: C.text }}>{uang(modal * risk / 100)}</b>, berikutnya {risk}% dari equity saat itu.</>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginBottom: 16 }}>
            {kotak.map(([label, nilai, sub, warna]) => (
              <div key={label} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: '11px 12px', background: 'rgba(255,255,255,0.03)', minWidth: 0 }}>
                <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.muted }}>{label}</div>
                <div style={{ fontFamily: C.mono, fontSize: 18, fontWeight: 700, color: warna, marginTop: 3, overflowWrap: 'anywhere' }}>{nilai}</div>
                <div style={{ fontFamily: C.sans, fontSize: 11, color: C.muted, marginTop: 2 }}>{sub}</div>
              </div>
            ))}
          </div>
          {h.habisDi && <div style={{ fontFamily: C.sans, fontSize: 12.5, color: MERAH, marginBottom: 12 }}>⚠️ Dengan risk ini modal habis di {h.habisDi}, setelah {h.trade} trade.</div>}
          <GrafikEquity seri={h.seri} equityAwal={modal} />

          <div style={{ fontFamily: C.sans, fontWeight: 700, fontSize: 13, margin: '18px 0 6px' }}>Perbandingan risk</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                  {['Risk', 'Equity akhir', 'Profit %', 'Drawdown'].map(x => (
                    <th key={x} style={{ padding: '8px 8px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {banding.map(b => b.h && (
                  <tr key={b.x} onClick={() => setRiskTeks(String(b.x))} title="Klik untuk pakai risk ini"
                    style={{ borderBottom: `1px solid ${C.border}`, cursor: 'pointer', background: b.x === risk ? 'rgba(22,163,74,0.14)' : undefined }}>
                    <td style={{ padding: '9px 8px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {b.x}%{b.x >= DISARANKAN[0] && b.x <= DISARANKAN[1] && <span style={{ color: HIJAU }} title="Risk yang disarankan"> ✓</span>}
                    </td>
                    <td style={{ padding: '9px 8px' }}>{uang(b.h.akhir)}</td>
                    <td style={{ padding: '9px 8px', color: b.h.persen >= 0 ? HIJAU : MERAH, fontWeight: 700 }}>{persen(b.h.persen)}</td>
                    <td style={{ padding: '9px 8px', color: b.h.habisDi ? MERAH : KUNING }}>{b.h.habisDi ? 'modal habis' : `${b.h.ddPersen.toFixed(1)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.muted, marginTop: 10, lineHeight: 1.6 }}>
            ✓ = risk yang disarankan, {DISARANKAN[0]}% – {DISARANKAN[1]}% per trade. TP dihitung sesuai RR, SL = −1R, No Entry tidak ikut.
            {h.tanpaRR > 0 && <> {h.tanpaRR} trade profit tidak ikut dihitung karena RR-nya belum diisi.</>}
            {' '}Ini hitungan dari trade yang sudah lewat, bukan jaminan hasil ke depan.
          </div>
        </>
      )}
    </Panel>
  );
}
