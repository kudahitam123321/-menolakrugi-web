// Landing page: sorotan angka dari satu jurnal backtest (pilihan admin) + tombol ke /backtest.
// Tidak tampil sama sekali kalau admin belum memilih jurnal atau datanya gagal dimuat.
import React from 'react';
import { ambilTrade, useJurnalWeb } from '../../hooks/useBacktestWeb';
import { alamatBacktest, fmtPersen, fmtR, ringkasBacktest, tglPendek, type RingkasBacktest } from '../../lib/backtestWeb';
import KurvaR from './KurvaR';

const SANS = '"Geist",system-ui,sans-serif', MONO = '"Geist Mono",monospace';

export default function SorotanBacktest() {
  const { config, jurnal } = useJurnalWeb();
  const utama = jurnal.find(j => j.id === config?.utama) ?? jurnal[0];
  const [r, setR] = React.useState<RingkasBacktest | null>(null);
  const idUtama = utama?.id;
  React.useEffect(() => {
    if (!idUtama) return;
    let batal = false;
    ambilTrade([idUtama]).then(t => { if (!batal) setR(ringkasBacktest(t)); }).catch(() => undefined);
    return () => { batal = true; };
  }, [idUtama]);
  if (!utama || !r || !r.trade) return null;

  const angka: [string, string][] = [
    [String(r.trade), 'trade diuji'],
    [fmtPersen(r.winRate), `win rate, rata-rata menang ${fmtR(r.rataMenang)}`],
    [`${r.bulanPlus} dari ${r.bulan}`, 'bulan ditutup plus'],
    [`−${fmtR(r.ddR).replace('+', '')}`, 'penurunan terdalam'],
  ];
  return (
    <section data-sorotan-backtest className="mr-bt-sorot" style={{ fontFamily: SANS, color: 'var(--lp-text)' }}>
      <style>{`
        .mr-bt-sorot{padding:72px 40px}
        .mr-bt-isi{max-width:1000px;margin:0 auto}
        .mr-bt-kartu{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);background:rgba(2,6,23,.88);border:1px solid var(--lp-border);border-radius:16px;overflow:hidden}
        .mr-bt-kiri{padding:28px;border-right:1px solid var(--lp-border)}
        .mr-bt-kanan{padding:24px 20px 14px;display:flex;flex-direction:column;justify-content:center;min-width:0}
        .mr-bt-catatan{grid-column:1/-1;margin:0;padding:12px 28px;border-top:1px solid var(--lp-border);color:var(--lp-muted);font-size:12.5px;line-height:1.6}
        .mr-bt-tombol{display:inline-block;background:#16a34a;color:#fff;font-weight:700;font-size:15px;padding:14px 24px;border-radius:10px;text-decoration:none}
        .mr-bt-tombol:hover{background:#15803d}
        .mr-bt-tombol:focus-visible,.mr-bt-tautan:focus-visible{outline:2px solid #4ade80;outline-offset:3px}
        @media(max-width:767px){.mr-bt-sorot{padding:48px 20px}.mr-bt-kartu{grid-template-columns:1fr}.mr-bt-kiri{padding:22px 18px;border-right:0;border-bottom:1px solid var(--lp-border)}.mr-bt-kanan{padding:18px 10px 10px}.mr-bt-tombol{display:block;text-align:center}}
      `}</style>
      <div className="mr-bt-isi">
        <h2 style={{ fontSize: 'clamp(26px, 4.4vw, 40px)', fontWeight: 800, letterSpacing: -1, lineHeight: 1.12, margin: '0 0 12px' }}>Setup kami diuji dulu, datanya terbuka.</h2>
        <p style={{ color: 'var(--lp-muted)', fontSize: 16, lineHeight: 1.6, maxWidth: 600, margin: '0 0 26px' }}>
          Setiap trade dicatat satu per satu, termasuk yang kena Stop Loss. Kamu bisa periksa sendiri semuanya.
        </p>
        <div className="mr-bt-kartu">
          <div className="mr-bt-kiri">
            <div style={{ fontWeight: 700, fontSize: 16 }}>{utama.nama}</div>
            <div style={{ color: 'var(--lp-muted)', fontSize: 13, marginTop: 4 }}>{r.pair.join(', ')} · {tglPendek(r.mulai)} – {tglPendek(r.akhir)}</div>
            <div data-sorotan-total style={{ fontFamily: MONO, fontWeight: 800, fontSize: 'clamp(42px, 7vw, 60px)', letterSpacing: -2.5, lineHeight: 1, color: r.totalR >= 0 ? '#4ade80' : '#f87171', margin: '24px 0 6px' }}>{fmtR(r.totalR)}</div>
            <div style={{ color: 'var(--lp-muted)', fontSize: 13, lineHeight: 1.5 }}>total hasil. 1R = risiko satu trade, jadi risk 0,5% berarti 1R = 0,5% modal.</div>
            <dl style={{ margin: '22px 0 0', display: 'grid', gap: 11 }}>
              {angka.map(([n, l]) => (
                <div key={l} style={{ display: 'grid', gridTemplateColumns: '104px 1fr', gap: 10, alignItems: 'baseline' }}>
                  <dt style={{ gridColumn: 2, gridRow: 1, color: 'var(--lp-muted)', fontSize: 13.5 }}>{l}</dt>
                  <dd style={{ gridColumn: 1, gridRow: 1, margin: 0, fontFamily: MONO, fontWeight: 700, fontSize: 17, whiteSpace: 'nowrap' }}>{n}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mr-bt-kanan">
            <div style={{ fontSize: 13, color: 'var(--lp-muted)', margin: '0 0 8px 8px' }}>Pertumbuhan total R dari trade pertama sampai terakhir</div>
            <KurvaR seri={r.seri} tinggi={290} />
          </div>
          <p className="mr-bt-catatan">Hasil pengujian di data harga yang sudah lewat, bukan hasil akun nyata dan bukan jaminan profit ke depan.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 22px', alignItems: 'center', marginTop: 22 }}>
          <a href="/backtest" className="mr-bt-tombol">Lihat semua data backtest</a>
          <a href={alamatBacktest(utama.id)} className="mr-bt-tautan" style={{ color: '#4ade80', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>Buka detail {utama.nama}</a>
        </div>
      </div>
    </section>
  );
}
