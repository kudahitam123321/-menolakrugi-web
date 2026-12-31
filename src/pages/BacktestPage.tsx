// /backtest = daftar jurnal backtest yang ditampilkan admin · /backtest/<8 huruf id> = detail satu jurnal.
// Data: src/hooks/useBacktestWeb.ts. Hitungan: src/lib/backtestWeb.ts.
import React from 'react';
import { ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { NavBar, NAV_CSS, Footer } from './LandingPage';
import LatarCahaya from '../components/LatarCahaya';
import KurvaR from '../components/backtest/KurvaR';
import SimulasiModal from '../components/jurnal/SimulasiModal';
import { ambilTrade, useJurnalWeb, type JurnalWeb } from '../hooks/useBacktestWeb';
import {
  PEMILIK_BACKTEST, alamatBacktest, fmtPersen, fmtR, idDariAlamat, perBulan, perKelompokR, rAsli, ringkasBacktest, tglPendek,
  type BarisBacktest, type GrupR, type RingkasBacktest,
} from '../lib/backtestWeb';
import { BUKAN_TRADE, arahDari, hariDari, urutkan } from '../lib/jurnalStats';
import { gambarChart } from '../lib/gambarChart';

const SANS = '"Geist",system-ui,sans-serif', MONO = '"Geist Mono",monospace';
const HIJAU = '#4ade80', MERAH = '#f87171', REDUP = 'var(--lp-muted)', GARIS = 'var(--lp-border)';
const warnaR = (n: number) => (n > 0 ? HIJAU : n < 0 ? MERAH : 'var(--lp-text)');
const PER_HALAMAN = 25;

/** Palet gelap untuk komponen jurnal yang memakai --mr-*, apa pun tema yang dipilih pengunjung. */
const GELAP = {
  '--mr-panel': 'rgba(2,6,23,0.88)', '--mr-border': 'rgba(255,255,255,0.12)', '--mr-border2': 'rgba(255,255,255,0.2)',
  '--mr-dim': '#A3B1C6', '--mr-muted': '#A3B1C6', '--mr-text': '#F1F5F9', '--mr-gold': '#16a34a',
} as React.CSSProperties;

const CSS = `
.bt-isi{max-width:1080px;margin:0 auto;padding:44px 32px 88px;position:relative}
.bt-kartu{background:rgba(2,6,23,.88);border:1px solid var(--lp-border);border-radius:14px}
.bt-daftar{display:grid;gap:12px;list-style:none;margin:0;padding:0}
.bt-baris{display:grid;grid-template-columns:minmax(0,1fr) repeat(4,96px) 20px;gap:14px;align-items:center;padding:20px 22px;text-decoration:none;color:inherit;transition:border-color .15s}
.bt-baris:hover{border-color:rgba(74,222,128,.55)}
.bt-baris:focus-visible,.bt-page button:focus-visible,.bt-page a:focus-visible{outline:2px solid #4ade80;outline-offset:2px}
.bt-angka{font-family:"Geist Mono",monospace;font-weight:700;font-size:17px;white-space:nowrap}
.bt-ket{font-size:12px;color:var(--lp-muted);margin-top:3px}
.bt-kpi{display:grid;grid-template-columns:repeat(4,1fr);overflow:hidden}
.bt-kpi>div{padding:18px 20px;border-right:1px solid var(--lp-border);border-bottom:1px solid var(--lp-border);margin:0 -1px -1px 0}
.bt-dua{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.bt-dua>*{min-width:0}
.bt-panel{padding:22px}
.bt-panel h2{font-size:17px;font-weight:700;margin:0 0 16px}
.bt-tabel{display:table!important;width:100%;border-collapse:collapse;font-size:13.5px}
.bt-tabel th{font-weight:500;color:var(--lp-muted);font-size:12px;text-align:right;padding:0 0 8px 10px;white-space:nowrap}
.bt-tabel td{padding:9px 0 9px 10px;border-top:1px solid var(--lp-border);text-align:right;font-family:"Geist Mono",monospace;white-space:nowrap}
.bt-tabel th:first-child,.bt-tabel td:first-child{text-align:left;padding-left:0;font-family:inherit;white-space:normal;overflow-wrap:anywhere}
.bt-trade{display:grid;width:100%;grid-template-columns:104px 78px 54px minmax(0,1fr) 110px 72px 18px;gap:12px;align-items:center;padding:13px 22px;background:none;border:0;border-top:1px solid var(--lp-border);color:inherit;font:inherit;font-size:13.5px;text-align:left;cursor:pointer}
.bt-trade:hover{background:rgba(255,255,255,.04)}
.bt-pil{padding:9px 14px;border-radius:9px;border:1px solid var(--lp-border);background:rgba(255,255,255,.04);color:var(--lp-text);font:600 13px "Geist",system-ui,sans-serif;cursor:pointer}
.bt-pil[aria-pressed=true]{border-color:#16a34a;background:rgba(22,163,74,.22);color:#4ade80}
.bt-pil:disabled{opacity:.4;cursor:default}
.bt-foto{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:14px}
.bt-foto img{width:100%;display:block;border-radius:8px;border:1px solid var(--lp-border)}
@media(max-width:860px){
 .bt-isi{padding:28px 16px 88px}
 .bt-baris{grid-template-columns:repeat(4,auto);justify-content:space-between;gap:14px 8px;padding:16px}
 .bt-baris>:first-child{grid-column:1/-1}.bt-baris>:last-child{display:none}
 .bt-angka{font-size:15px}
 .bt-kpi{grid-template-columns:1fr 1fr}.bt-kpi>div{padding:14px}
 .bt-dua{grid-template-columns:minmax(0,1fr)}
 .bt-panel{padding:18px 14px}
 .bt-trade{grid-template-columns:minmax(0,1fr) auto 16px;gap:3px 10px;padding:12px 14px}
 .bt-trade .bt-t-pair,.bt-trade .bt-t-arah{grid-row:2;color:var(--lp-muted);font-size:12.5px}
 .bt-trade .bt-t-tgl{grid-column:1;grid-row:1}.bt-trade .bt-t-hasil{grid-column:2;grid-row:1;text-align:right}
 .bt-trade .bt-t-pair{display:none}.bt-trade .bt-t-arah{display:none}
 .bt-trade .bt-t-setup{grid-column:1;grid-row:2;font-size:12.5px;color:var(--lp-muted)}
 .bt-trade .bt-t-r{grid-column:2;grid-row:2;text-align:right}.bt-trade .bt-t-panah{grid-column:3;grid-row:1/3}
}`;

const Pesan = ({ children }: { children: React.ReactNode }) => <div className="bt-kartu" style={{ padding: '56px 20px', textAlign: 'center', color: REDUP, fontSize: 15, lineHeight: 1.6 }}>{children}</div>;
const Catatan = () => (
  <p style={{ color: REDUP, fontSize: 13, lineHeight: 1.65, margin: '26px 0 0', maxWidth: 760 }}>
    Semua angka adalah hasil pengujian di data harga yang sudah lewat, bukan hasil akun nyata dan bukan jaminan profit ke depan. Trading punya risiko rugi. 1R = risiko satu trade, misalnya risk 0,5% berarti 1R = 0,5% modal.
  </p>
);

function Daftar({ jurnal }: { jurnal: JurnalWeb[] }) {
  const [trade, setTrade] = React.useState<BarisBacktest[] | null>(null);
  const [gagal, setGagal] = React.useState(false);
  const kunci = jurnal.map(j => j.id).join();
  React.useEffect(() => { let batal = false; ambilTrade(kunci.split(',').filter(Boolean)).then(t => { if (!batal) setTrade(t); }).catch(() => { if (!batal) setGagal(true); }); return () => { batal = true; }; }, [kunci]);
  const ringkas = React.useMemo(() => new Map<string, RingkasBacktest>(trade ? jurnal.map(j => [j.id, ringkasBacktest(trade.filter(t => t.account_id === j.id))]) : []), [trade, jurnal]);
  return (
    <>
      <h1 style={{ fontSize: 'clamp(30px, 5vw, 46px)', fontWeight: 800, letterSpacing: -1.2, lineHeight: 1.1, margin: 0 }}>Data Backtest</h1>
      <p style={{ color: REDUP, fontSize: 16, lineHeight: 1.6, maxWidth: 620, margin: '12px 0 28px' }}>Pilih salah satu untuk melihat grafik, hasil per bulan, dan daftar semua trade-nya, termasuk yang kena Stop Loss.</p>
      {gagal && <div style={{ color: '#fca5a5', fontSize: 14, marginBottom: 14 }}>Angka ringkasan gagal dimuat. Muat ulang halaman untuk mencoba lagi.</div>}
      <ul className="bt-daftar">
        {jurnal.map(j => {
          const r = ringkas.get(j.id);
          const kolom: [string, string, string?][] = [
            [r ? fmtR(r.totalR) : '…', 'total R', r && warnaR(r.totalR)], [r ? fmtPersen(r.winRate) : '…', 'win rate'], [r ? String(r.trade) : '…', 'trade'], [r ? `${r.bulanPlus}/${r.bulan}` : '…', 'bulan plus'],
          ];
          return (
            <li key={j.id}>
              <a className="bt-kartu bt-baris" data-backtest-jurnal={j.id} href={alamatBacktest(j.id)}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{j.nama}</div>
                  <div className="bt-ket" style={{ fontSize: 13 }}>{r ? `${r.pair.join(', ')} · ${tglPendek(r.mulai)} – ${tglPendek(r.akhir)}` : 'Memuat…'}</div>
                </div>
                {kolom.map(([n, l, w]) => <div key={l}><div className="bt-angka" style={{ color: w }}>{n}</div><div className="bt-ket">{l}</div></div>)}
                <ChevronDown size={18} aria-hidden style={{ transform: 'rotate(-90deg)', color: 'var(--lp-muted)' }} />
              </a>
            </li>
          );
        })}
      </ul>
      <Catatan />
    </>
  );
}

function TabelGrup({ judul, data }: { judul: string; data: GrupR[] }) {
  return (
    <section className="bt-kartu bt-panel">
      <h2>{judul}</h2>
      <table className="bt-tabel">
        <thead><tr><th scope="col">Kelompok</th><th scope="col">Trade</th><th scope="col">Win rate</th><th scope="col">Total R</th></tr></thead>
        <tbody>{data.map(g => <tr key={g.kunci}><td>{g.kunci}</td><td>{g.trade}</td><td>{fmtPersen(g.winRate)}</td><td style={{ color: warnaR(g.totalR), fontWeight: 700 }}>{fmtR(g.totalR)}</td></tr>)}</tbody>
      </table>
    </section>
  );
}

/** Batang per bulan dari garis nol: plus ke kanan, minus ke kiri. */
function Bulanan({ data }: { data: GrupR[] }) {
  const lo = Math.min(0, ...data.map(d => d.totalR)), hi = Math.max(0, ...data.map(d => d.totalR)), rentang = hi - lo || 1;
  const nol = (-lo / rentang) * 100;
  return (
    <section className="bt-kartu bt-panel">
      <h2>Hasil per bulan</h2>
      <div style={{ display: 'grid', gap: 7 }}>
        {data.map(d => {
          const l = (Math.abs(d.totalR) / rentang) * 100;
          return (
            <div key={d.kunci} title={`${tglPendek(d.kunci)}: ${d.trade} trade, win rate ${fmtPersen(d.winRate)}, ${fmtR(d.totalR)}`} style={{ display: 'grid', gridTemplateColumns: '68px minmax(0,1fr) 66px', gap: 10, alignItems: 'center', fontSize: 13 }}>
              <span style={{ color: REDUP }}>{tglPendek(d.kunci)}</span>
              <span style={{ position: 'relative', height: 14 }}>
                <span style={{ position: 'absolute', top: -3, bottom: -3, left: `${nol}%`, width: 1, background: 'rgba(255,255,255,.28)' }} />
                <span style={{ position: 'absolute', top: 0, bottom: 0, left: `${d.totalR >= 0 ? nol : nol - l}%`, width: `${l}%`, minWidth: d.totalR ? 2 : 0, borderRadius: d.totalR >= 0 ? '0 4px 4px 0' : '4px 0 0 4px', background: d.totalR >= 0 ? '#22c55e' : '#ef4444' }} />
              </span>
              <span style={{ fontFamily: MONO, fontWeight: 700, textAlign: 'right', color: warnaR(d.totalR) }}>{fmtR(d.totalR)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface RincianTrade { alasan: string | null; keterangan: string | null; poi: string | null; timeframe: string | null; chart1_url: string | null; chart2_url: string | null; chart3_url: string | null }

function Rincian({ id }: { id: string }) {
  const [d, setD] = React.useState<RincianTrade | null | 'gagal'>(null);
  React.useEffect(() => {
    let batal = false;
    supabase.from('trading_journals').select('alasan,keterangan,poi,timeframe,chart1_url,chart2_url,chart3_url').eq('id', id).eq('member_id', PEMILIK_BACKTEST).maybeSingle()
      .then(({ data, error }) => { if (!batal) setD(error || !data ? 'gagal' : data as RincianTrade); });
    return () => { batal = true; };
  }, [id]);
  if (!d || d === 'gagal') return <div style={{ padding: '4px 22px 18px', color: REDUP, fontSize: 13 }}>{d ? 'Rincian gagal dimuat. Tutup lalu buka lagi.' : 'Memuat rincian…'}</div>;
  const foto = [d.chart1_url, d.chart2_url, d.chart3_url].filter((u): u is string => !!u && /^https:\/\//.test(u));
  return (
    <div data-rincian-trade style={{ padding: '4px clamp(14px, 2vw, 22px) 22px', fontSize: 13.5, lineHeight: 1.65, overflowWrap: 'anywhere' }}>
      {(d.poi || d.timeframe) && <div style={{ color: REDUP }}>{[d.timeframe, d.poi].filter(Boolean).join(' · ')}</div>}
      {d.alasan && <p style={{ margin: '6px 0 0', whiteSpace: 'pre-line' }}>{d.alasan}</p>}
      {d.keterangan && <p style={{ margin: '6px 0 0', color: REDUP, whiteSpace: 'pre-line' }}>{d.keterangan}</p>}
      {foto.length ? <div className="bt-foto">{foto.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={gambarChart(u)} alt={`Chart trade, gambar ${i + 1}`} loading="lazy" /></a>)}</div>
        : <div style={{ marginTop: 10, color: REDUP }}>Trade ini belum punya foto chart.</div>}
    </div>
  );
}

const FILTER = [['semua', 'Semua'], ['menang', 'Menang'], ['kalah', 'Stop Loss'], ['skip', 'Tidak diambil']] as const;
type Filter = typeof FILTER[number][0];
const cocok = (t: BarisBacktest, f: Filter) => f === 'semua' || (f === 'menang' ? t.hasil === 'Take Profit' || t.hasil === 'SL Profit' : f === 'kalah' ? t.hasil === 'Stop Loss' : BUKAN_TRADE.includes(t.hasil));
const LABEL_HASIL: Record<string, string> = { 'No Entry': 'Tidak diambil', 'Miss Entry': 'Tidak terisi' };

function DaftarTrade({ trade }: { trade: BarisBacktest[] }) {
  const [filter, setFilter] = React.useState<Filter>('semua');
  const [hal, setHal] = React.useState(0);
  const [buka, setBuka] = React.useState<string | null>(null);
  const jumlah = React.useMemo(() => new Map(FILTER.map(([k]) => [k, trade.filter(t => cocok(t, k)).length])), [trade]);
  const isi = React.useMemo(() => urutkan(trade).reverse().filter(t => cocok(t, filter)), [trade, filter]);
  const nHal = Math.max(1, Math.ceil(isi.length / PER_HALAMAN));
  const pindah = (n: number) => { setHal(n); setBuka(null); };
  return (
    <section className="bt-kartu" data-daftar-trade style={{ overflow: 'hidden' }}>
      <div className="bt-panel" style={{ paddingBottom: 16 }}>
        <h2 style={{ marginBottom: 6 }}>Semua trade</h2>
        <p style={{ color: REDUP, fontSize: 13.5, margin: '0 0 14px' }}>Ketuk satu trade untuk melihat alasan entry dan foto chart-nya.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FILTER.filter(([k]) => jumlah.get(k)).map(([k, l]) => <button key={k} type="button" className="bt-pil" aria-pressed={filter === k} onClick={() => { setFilter(k); pindah(0); }}>{l} ({jumlah.get(k)})</button>)}
        </div>
      </div>
      {isi.slice(hal * PER_HALAMAN, (hal + 1) * PER_HALAMAN).map(t => {
        const skip = BUKAN_TRADE.includes(t.hasil), r = rAsli(t), b = buka === t.id;
        return (
          <div key={t.id}>
            <button type="button" className="bt-trade" aria-expanded={b} onClick={() => setBuka(b ? null : t.id)}>
              <span className="bt-t-tgl">{tglPendek(t.tanggal)}</span>
              <span className="bt-t-pair">{t.pair}</span>
              <span className="bt-t-arah">{arahDari(t)}</span>
              <span className="bt-t-setup" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.setup || '—'}</span>
              <span className="bt-t-hasil" style={{ color: skip ? REDUP : warnaR(r) }}>{LABEL_HASIL[t.hasil] || t.hasil}</span>
              <span className="bt-t-r" style={{ fontFamily: MONO, fontWeight: 700, textAlign: 'right', color: skip ? REDUP : warnaR(r) }}>{skip ? '—' : fmtR(r)}</span>
              <ChevronDown className="bt-t-panah" size={16} aria-hidden style={{ color: REDUP, transform: b ? 'rotate(180deg)' : undefined }} />
            </button>
            {b && <Rincian id={t.id} />}
          </div>
        );
      })}
      {nHal > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '14px 22px', borderTop: `1px solid ${GARIS}` }}>
          <button type="button" className="bt-pil" disabled={hal === 0} onClick={() => pindah(hal - 1)}>Sebelumnya</button>
          <span style={{ color: REDUP, fontSize: 13 }}>Halaman {hal + 1} dari {nHal}</span>
          <button type="button" className="bt-pil" disabled={hal >= nHal - 1} onClick={() => pindah(hal + 1)}>Berikutnya</button>
        </div>
      )}
    </section>
  );
}

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

function Detail({ jurnal }: { jurnal: JurnalWeb }) {
  const [trade, setTrade] = React.useState<BarisBacktest[] | null>(null);
  const [gagal, setGagal] = React.useState(false);
  React.useEffect(() => { let batal = false; ambilTrade([jurnal.id]).then(t => { if (!batal) setTrade(t); }).catch(() => { if (!batal) setGagal(true); }); return () => { batal = true; }; }, [jurnal.id]);
  const r = React.useMemo(() => (trade ? ringkasBacktest(trade) : null), [trade]);
  const kpi: [string, string, string?][] = r ? [
    [fmtR(r.totalR), 'Total hasil', warnaR(r.totalR)],
    [fmtPersen(r.winRate), `Win rate (${r.menang} menang, ${r.kalah} kalah)`],
    [String(r.trade), r.skip ? `Trade, ${r.skip} lainnya tidak diambil` : 'Trade'],
    [fmtR(r.rataR), 'Rata-rata per trade', warnaR(r.rataR)],
    [r.profitFactor === null ? '—' : r.profitFactor.toLocaleString('id-ID'), 'Profit factor'],
    [`−${fmtR(r.ddR).replace('+', '')}`, 'Penurunan terdalam'],
    [`${r.slBeruntun}x`, 'SL beruntun terpanjang'],
    [`${r.bulanPlus} dari ${r.bulan}`, 'Bulan ditutup plus'],
  ] : [];
  return (
    <>
      <a href="/backtest" style={{ color: HIJAU, fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>← Semua data backtest</a>
      <h1 style={{ fontSize: 'clamp(26px, 4.4vw, 40px)', fontWeight: 800, letterSpacing: -1, lineHeight: 1.15, margin: '14px 0 6px', overflowWrap: 'anywhere' }}>{jurnal.nama}</h1>
      {gagal ? <Pesan>Data gagal dimuat. Muat ulang halaman untuk mencoba lagi.</Pesan> : !trade || !r ? <Pesan>Memuat data…</Pesan> : !r.trade ? <Pesan>Jurnal ini belum berisi trade.</Pesan> : (
        <>
          <p style={{ color: REDUP, fontSize: 15, margin: `0 0 ${jurnal.ket ? 14 : 24}px` }}>{r.pair.join(', ')} · {tglPendek(r.mulai)} – {tglPendek(r.akhir)}</p>
          {jurnal.ket && <p data-backtest-ket style={{ color: 'var(--mr-text)', fontSize: 15.5, lineHeight: 1.65, maxWidth: 720, margin: '0 0 26px', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{jurnal.ket}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
            <div className="bt-kartu bt-kpi" data-backtest-kpi>{kpi.map(([n, l, w]) => <div key={l}><div className="bt-angka" style={{ fontSize: 22, color: w }}>{n}</div><div className="bt-ket" style={{ fontSize: 12.5, lineHeight: 1.4 }}>{l}</div></div>)}</div>
            <section className="bt-kartu bt-panel"><h2>Pertumbuhan total R</h2><KurvaR seri={r.seri} tinggi={280} /></section>
            <div className="bt-dua">
              <Bulanan data={perBulan(trade)} />
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16, alignContent: 'start' }}>
                <TabelGrup judul="Per setup" data={perKelompokR(trade, t => t.setup)} />
                {r.pair.length > 1 && <TabelGrup judul="Per pair" data={perKelompokR(trade, t => t.pair)} />}
                <TabelGrup judul="Buy dan Sell" data={perKelompokR(trade, arahDari)} />
              </div>
            </div>
            <div className="bt-dua">
              <TabelGrup judul="Per sesi" data={perKelompokR(trade, t => (t.sesi === '00-05' ? 'Dini hari (00–05)' : t.sesi))} />
              <TabelGrup judul="Per hari" data={perKelompokR(trade, t => hariDari(t.tanggal)).sort((a, b) => HARI.indexOf(a.kunci) - HARI.indexOf(b.kunci))} />
            </div>
            <SimulasiModal entries={trade} modalAwal={10000} rTrade={rAsli} />
            <DaftarTrade trade={trade} />
          </div>
        </>
      )}
      <Catatan />
    </>
  );
}

export default function BacktestPage() {
  const { jurnal, loading, gagal } = useJurnalWeb();
  const path = window.location.pathname;
  const daftar = /^\/backtest\/?$/.test(path);
  const id = idDariAlamat(path, jurnal.map(j => j.id));
  const pilih = jurnal.find(j => j.id === id);
  React.useEffect(() => { document.title = pilih ? `${pilih.nama} · Data Backtest Menolak Rugi` : 'Data Backtest · Menolak Rugi'; }, [pilih]);
  return (
    <div className="mr-light-v2 mr-landing-malam bt-page" data-halaman="backtest" style={{ ...GELAP, fontFamily: SANS, color: 'var(--lp-text)', background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', position: 'relative' }}>
      <style>{NAV_CSS + CSS}</style>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}><LatarCahaya video="blackhole" redup="kuat" /></div>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <NavBar aktif="BACKTEST" />
        <main className="bt-isi">
          {loading ? <Pesan>Memuat data backtest…</Pesan>
            : gagal ? <Pesan>Data gagal dimuat. Muat ulang halaman untuk mencoba lagi.</Pesan>
            : !jurnal.length ? <Pesan>Belum ada data backtest yang ditampilkan.</Pesan>
            : pilih ? <Detail jurnal={pilih} />
            : daftar ? <Daftar jurnal={jurnal} />
            : <Pesan>Data backtest ini tidak ditemukan atau sudah tidak ditampilkan.<br /><a href="/backtest" style={{ color: HIJAU, fontWeight: 600 }}>Lihat semua data backtest</a></Pesan>}
        </main>
        <Footer />
      </div>
    </div>
  );
}
