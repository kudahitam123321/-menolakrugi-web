// Komponen grafik jurnal trading bergaya halaman "Data Backtest", versi gelap.
import React, { useEffect, useRef, useState } from 'react';

/** Lebar kontainer dalam px nyata, supaya teks sumbu grafik tidak mengecil di layar sempit. */
function useLebar(awal = 640): [React.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(awal);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ukur = () => { const lebar = Math.round(el.clientWidth); if (lebar > 0) setW(lebar); };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
import type { Kelompok, TitikEquity } from '../../lib/jurnalStats';

const C = {
  panel: 'var(--mr-panel)', border: 'var(--mr-border)', border2: 'var(--mr-border2)',
  dim: 'var(--mr-dim)', muted: 'var(--mr-muted)', text: 'var(--mr-text)',
  up: '#22c55e', down: '#ef4444', gold: 'var(--mr-gold)',
  mono: '"Geist Mono",monospace', sans: '"Geist",system-ui,sans-serif',
};
const HIJAU = '#4ade80';
const MERAH = '#f87171';

const uang = (n: number, tanda = false) =>
  (tanda ? (n >= 0 ? '+' : '-') : n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: Math.abs(n) < 1000 ? 2 : 0 });

/** Kartu panel dengan judul di tengah seperti backtest. */
export function Panel({ judul, sub, children, style, kanan }: { judul: string; sub?: string; children: React.ReactNode; style?: React.CSSProperties; kanan?: React.ReactNode }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 14, padding: '18px 20px', minWidth: 0, display: 'flex', flexDirection: 'column', ...style }}>
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <div style={{ fontFamily: C.sans, fontWeight: 700, fontSize: 15, color: C.text }}>{judul}</div>
        {sub && <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.muted, marginTop: 3 }}>{sub}</div>}
        {kanan && <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center' }}>{kanan}</div>}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 }}>{children}</div>
    </div>
  );
}

/** Kartu KPI dengan garis aksen di atas. */
export function KartuKpi({ nilai, label, sub, warna }: { nilai: string; label: string; sub?: string; warna?: string }) {
  return (
    <div style={{ position: 'relative', overflow: 'hidden', background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 12px 14px', textAlign: 'center', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${warna || HIJAU}, ${warna || HIJAU}55)` }} />
      <div style={{ fontFamily: C.mono, fontSize: 21, fontWeight: 700, color: warna || C.text, letterSpacing: -0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nilai}</div>
      <div style={{ fontFamily: C.sans, fontSize: 12.5, fontWeight: 600, color: C.text, marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.muted, marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

/** Gauge setengah lingkaran win rate + penanda win rate impas. */
export function GaugeWinRate({ winRate, impas, menang, kalah }: { winRate: number; impas: number | null; menang: number; kalah: number }) {
  const R = 80, CX = 110, CY = 100, W = 18;
  const titik = (p: number) => {
    const a = Math.PI * (1 - Math.min(Math.max(p, 0), 100) / 100);
    return [CX + R * Math.cos(a), CY - R * Math.sin(a)];
  };
  const busur = (p: number) => {
    const [x, y] = titik(p);
    return `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  const warna = impas == null ? HIJAU : winRate >= impas ? HIJAU : MERAH;
  const tanda = impas != null ? (() => {
    const a = Math.PI * (1 - Math.min(Math.max(impas, 0), 100) / 100);
    const r1 = R - W / 2 - 4, r2 = R + W / 2 + 4;
    return { x1: CX + r1 * Math.cos(a), y1: CY - r1 * Math.sin(a), x2: CX + r2 * Math.cos(a), y2: CY - r2 * Math.sin(a) };
  })() : null;
  return (
    <div style={{ textAlign: 'center' }}>
      <svg viewBox="0 0 220 112" width="100%" style={{ maxWidth: 280, display: 'block', margin: '0 auto' }}>
        <path d={busur(100)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={W} strokeLinecap="round" />
        {winRate > 0 && <path d={busur(winRate)} fill="none" stroke={warna} strokeWidth={W} strokeLinecap="round" />}
        {tanda && <line {...tanda} stroke="#F8FAFC" strokeWidth={2.5} />}
      </svg>
      <div style={{ fontFamily: C.mono, fontSize: 32, fontWeight: 700, color: warna, marginTop: -38, lineHeight: 1 }}>{winRate.toFixed(1)}%</div>
      <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.muted, marginTop: 14 }}>
        {menang} menang · {kalah} kalah{impas != null && <> · impas di {impas.toFixed(1)}%</>}
      </div>
    </div>
  );
}

function sumbuY(min: number, max: number, n = 4) {
  const r = max - min || 1;
  return Array.from({ length: n + 1 }, (_, i) => min + (r / n) * i);
}

function labelTanggal(t: string) {
  const [y, m, d] = t.split('-');
  return d && m ? `${d}/${m}${y ? '' : ''}` : t;
}

/** Angka sumbu; jutaan disingkat supaya tidak terpotong. */
const labelUang = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })}M` : `$${Math.round(v).toLocaleString('en-US')}`);

/** Kurva equity area (garis + isian gradasi). */
export function GrafikEquity({ seri, equityAwal }: { seri: TitikEquity[]; equityAwal: number }) {
  const [ref, W] = useLebar();
  if (seri.length < 2) return <div ref={ref}><Kosong teks="Butuh minimal 2 trade untuk menampilkan grafik" /></div>;
  const H = W < 480 ? 200 : 240, P = { t: 12, r: 14, b: 26, l: 58 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const nilai = [equityAwal, ...seri.map(s => s.equity)];
  let min = Math.min(...nilai), max = Math.max(...nilai);
  const pad = (max - min || Math.abs(max) || 1) * 0.08; min -= pad; max += pad;
  const x = (i: number) => P.l + (i / seri.length) * iw;
  const y = (v: number) => P.t + ih - ((v - min) / (max - min)) * ih;
  const titik = [`${x(0)},${y(equityAwal)}`, ...seri.map((s, i) => `${x(i + 1).toFixed(1)},${y(s.equity).toFixed(1)}`)];
  const naik = seri[seri.length - 1].equity >= equityAwal;
  const warna = naik ? HIJAU : MERAH;
  const idGradasi = naik ? 'jrEqNaik' : 'jrEqTurun';   // dua grafik bisa tampil bersamaan (asli + simulasi)
  const nLabel = W < 420 ? 3 : 5;
  const idx = seri.length <= nLabel ? seri.map((_, i) => i) : Array.from({ length: nLabel }, (_, k) => Math.round(k * (seri.length - 1) / (nLabel - 1)));
  return (
    <div ref={ref} style={{ width: '100%' }}><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: 'block' }}>
      <defs>
        <linearGradient id={idGradasi} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={warna} stopOpacity="0.32" />
          <stop offset="100%" stopColor={warna} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {sumbuY(min, max).map((v, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.07)" />
          <text x={P.l - 8} y={y(v) + 3.5} textAnchor="end" fill="#A3B1C6" fontSize="10" fontFamily={C.mono}>{labelUang(v)}</text>
        </g>
      ))}
      <line x1={P.l} x2={W - P.r} y1={y(equityAwal)} y2={y(equityAwal)} stroke="rgba(255,255,255,0.28)" strokeDasharray="4 4" />
      <polygon points={`${P.l},${P.t + ih} ${titik.join(' ')} ${x(seri.length)},${P.t + ih}`} fill={`url(#${idGradasi})`} />
      <polyline points={titik.join(' ')} fill="none" stroke={warna} strokeWidth="2" strokeLinejoin="round" />
      {idx.map(i => (
        <text key={i} x={x(i + 1)} y={H - 6} textAnchor="middle" fill="#A3B1C6" fontSize="10" fontFamily={C.mono}>{labelTanggal(seri[i].tanggal)}</text>
      ))}
    </svg></div>
  );
}

/** Area drawdown (% di bawah puncak). */
export function GrafikDrawdown({ seri }: { seri: TitikEquity[] }) {
  const [ref, W] = useLebar();
  if (seri.length < 2) return <div ref={ref}><Kosong teks="Butuh minimal 2 trade untuk menampilkan grafik" /></div>;
  const H = 160, P = { t: 10, r: 14, b: 24, l: 46 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const terdalam = Math.min(-1, ...seri.map(s => s.ddPersen)) * 1.1;
  const x = (i: number) => P.l + (i / seri.length) * iw;
  const y = (v: number) => P.t + (v / terdalam) * ih;
  const titik = [`${x(0)},${y(0)}`, ...seri.map((s, i) => `${x(i + 1).toFixed(1)},${y(s.ddPersen).toFixed(1)}`)];
  const ticks = [0, terdalam / 2, terdalam];
  const nLabel = W < 420 ? 3 : 5;
  const idx = seri.length <= nLabel ? seri.map((_, i) => i) : Array.from({ length: nLabel }, (_, k) => Math.round(k * (seri.length - 1) / (nLabel - 1)));
  return (
    <div ref={ref} style={{ width: '100%' }}><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: 'block' }}>
      {ticks.map((v, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.07)" />
          <text x={P.l - 8} y={y(v) + 3.5} textAnchor="end" fill="#A3B1C6" fontSize="10" fontFamily={C.mono}>{v.toFixed(v === 0 ? 0 : 1)}%</text>
        </g>
      ))}
      <polygon points={`${titik.join(' ')} ${x(seri.length)},${y(0)}`} fill="rgba(248,113,113,0.28)" />
      <polyline points={titik.join(' ')} fill="none" stroke={MERAH} strokeWidth="1.4" />
      {idx.map(i => (
        <text key={i} x={x(i + 1)} y={H - 5} textAnchor="middle" fill="#A3B1C6" fontSize="10" fontFamily={C.mono}>{labelTanggal(seri[i].tanggal)}</text>
      ))}
    </svg></div>
  );
}

/** Batang vertikal net profit per kelompok (mis. BUY vs SELL). */
export function BatangProfit({ data, tinggi = 140 }: { data: Kelompok[]; tinggi?: number }) {
  if (!data.length) return <Kosong teks="Belum ada data" />;
  const maks = Math.max(...data.map(d => Math.abs(d.pnl)), 1);
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 40, height: tinggi + 64 }}>
      {data.map(d => {
        const h = Math.max(4, (Math.abs(d.pnl) / maks) * tinggi);
        const warna = d.pnl >= 0 ? HIJAU : MERAH;
        return (
          <div key={d.kunci} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 84 }}>
            <div style={{ fontFamily: C.mono, fontSize: 12, fontWeight: 700, color: warna, marginBottom: 6 }}>{uang(d.pnl, true)}</div>
            <div style={{ width: 64, height: h, borderRadius: '6px 6px 2px 2px', background: `linear-gradient(180deg, ${warna}, ${warna}66)` }} />
            <div style={{ fontFamily: C.sans, fontSize: 13, fontWeight: 700, color: C.text, marginTop: 8 }}>{d.kunci}</div>
            <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.muted, marginTop: 2, whiteSpace: 'nowrap' }}>{d.trade} trade · WR {d.winRate.toFixed(0)}%</div>
          </div>
        );
      })}
    </div>
  );
}

/** Baris batang horizontal per kelompok: net profit + win rate. */
export function BarisKelompok({ data }: { data: Kelompok[] }) {
  if (!data.length) return <Kosong teks="Belum ada data" />;
  const maks = Math.max(...data.map(d => Math.abs(d.pnl)), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map(d => {
        const warna = d.pnl >= 0 ? HIJAU : MERAH;
        return (
          <div key={d.kunci}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 5 }}>
              <span style={{ fontFamily: C.sans, fontSize: 13, fontWeight: 600, color: C.text }}>{d.kunci}</span>
              <span style={{ fontFamily: C.mono, fontSize: 11.5, color: C.muted, whiteSpace: 'nowrap' }}>
                {d.trade} trade · WR <b style={{ color: d.winRate >= 50 ? HIJAU : MERAH }}>{d.winRate.toFixed(0)}%</b> · <b style={{ color: warna }}>{uang(d.pnl, true)}</b>
              </span>
            </div>
            <div style={{ height: 8, background: 'rgba(255,255,255,0.07)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(Math.abs(d.pnl) / maks) * 100}%`, background: `linear-gradient(90deg, ${warna}99, ${warna})`, borderRadius: 4 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Kosong({ teks }: { teks: string }) {
  return <div style={{ textAlign: 'center', padding: '36px 0', color: C.muted, fontFamily: C.sans, fontSize: 12.5 }}>{teks}</div>;
}
