// Kurva pertumbuhan total R (kumulatif) dengan penunjuk saat disentuh / diarahkan mouse.
import React from 'react';
import { fmtR, tglPendek, type TitikR } from '../../lib/backtestWeb';

const REDUP = '#A3B1C6', HIJAU = '#4ade80', MERAH = '#f87171', MONO = '"Geist Mono",monospace';

export default function KurvaR({ seri, tinggi = 240 }: { seri: TitikR[]; tinggi?: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [W, setW] = React.useState(640);
  const [aktif, setAktif] = React.useState<number | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { if (el.clientWidth) setW(el.clientWidth); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (seri.length < 2) return <div ref={ref} style={{ padding: '36px 0', textAlign: 'center', color: REDUP, fontSize: 13 }}>Belum cukup trade untuk grafik.</div>;

  const H = tinggi, P = { t: 12, r: 12, b: 26, l: 52 }, iw = W - P.l - P.r, ih = H - P.t - P.b;
  const nilai = [0, ...seri.map(s => s.total)];
  const lo = Math.min(...nilai), hi = Math.max(...nilai), pad = (hi - lo || 1) * 0.06;
  const min = lo < 0 ? lo - pad : 0, max = hi + pad;
  const x = (i: number) => P.l + (i / seri.length) * iw;
  const y = (v: number) => P.t + ih - ((v - min) / (max - min)) * ih;
  const titik = nilai.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const warna = seri[seri.length - 1].total >= 0 ? HIJAU : MERAH;
  const kasar = (max - min) / 4, pangkat = 10 ** Math.floor(Math.log10(kasar));
  const langkah = [1, 2, 5, 10].map(k => k * pangkat).find(k => k >= kasar) || kasar;
  const garis: number[] = [];
  for (let v = Math.ceil(min / langkah) * langkah; v <= max; v += langkah) garis.push(Math.round(v * 100) / 100);
  const nLabel = W < 480 ? 3 : 5;
  const label = Array.from({ length: nLabel }, (_, k) => Math.round(k * (seri.length - 1) / (nLabel - 1)));
  const geser = (e: React.PointerEvent) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setAktif(Math.min(seri.length - 1, Math.max(0, Math.round(((px - P.l) / iw) * seri.length) - 1)));
  };
  const s = aktif === null ? null : seri[aktif];

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      <svg width={W} height={H} role="img" aria-label={`Kurva total R, akhir ${fmtR(seri[seri.length - 1].total)} dari ${seri.length} trade`}
        style={{ display: 'block', touchAction: 'pan-y' }} onPointerMove={geser} onPointerDown={geser} onPointerLeave={() => setAktif(null)}>
        <defs><linearGradient id="btKurva" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={warna} stopOpacity="0.3" /><stop offset="100%" stopColor={warna} stopOpacity="0.02" /></linearGradient></defs>
        {garis.map(v => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke={v === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.07)'} />
            <text x={P.l - 8} y={y(v) + 3.5} textAnchor="end" fill={REDUP} fontSize="11" fontFamily={MONO}>{fmtR(v)}</text>
          </g>
        ))}
        <polygon points={`${x(0)},${y(Math.max(min, 0))} ${titik} ${x(seri.length)},${y(Math.max(min, 0))}`} fill="url(#btKurva)" />
        <polyline points={titik} fill="none" stroke={warna} strokeWidth="2" strokeLinejoin="round" />
        {label.map((i, k) => (
          <text key={i} x={x(i + 1)} y={H - 7} textAnchor={k === 0 ? 'start' : k === nLabel - 1 ? 'end' : 'middle'} fill={REDUP} fontSize="11" fontFamily={MONO}>{tglPendek(seri[i].tanggal.slice(0, 7))}</text>
        ))}
        {s && aktif !== null && (
          <g pointerEvents="none">
            <line x1={x(aktif + 1)} x2={x(aktif + 1)} y1={P.t} y2={P.t + ih} stroke="rgba(255,255,255,0.35)" />
            <circle cx={x(aktif + 1)} cy={y(s.total)} r="4.5" fill={warna} stroke="#020617" strokeWidth="2" />
          </g>
        )}
      </svg>
      {s && aktif !== null && (
        <div style={{ position: 'absolute', top: 6, left: Math.min(Math.max(x(aktif + 1) - 75, 0), Math.max(0, W - 150)), width: 150, boxSizing: 'border-box', pointerEvents: 'none', background: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '7px 10px', fontSize: 12, color: '#F1F5F9', lineHeight: 1.5 }}>
          <div style={{ color: REDUP }}>{tglPendek(s.tanggal)} · trade {aktif + 1}</div>
          <div>Total <b>{fmtR(s.total)}</b> ({fmtR(s.r)})</div>
        </div>
      )}
    </div>
  );
}
