// components/LatarEvent.tsx — Latar hero event yang "hidup": gambar (zoom pelan) + aurora bergerak
// + bintang berkelip + salju turun (canvas). Dipasang di dalam elemen ber-position relative;
// konten di atasnya cukup diberi position relative + zIndex 1.
// Pengguna dengan "kurangi gerakan" (prefers-reduced-motion) hanya mendapat gambar diam.

import React from 'react';

interface Props {
  gambar: string;
  /** Gelapkan gambar supaya teks terbaca (0–1). */
  gelap?: number;
  /** Jumlah butir salju per 10.000 px² layar (dibatasi). */
  kepadatan?: number;
  radius?: number;
  /** Warna latar section di bawahnya: bagian bawah gambar dibuat terang lalu memudar ke warna ini,
   *  supaya batas hero → halaman tidak berupa garis tegas. */
  pudarKe?: string;
}

const BINTANG = Array.from({ length: 22 }, (_, i) => ({
  // Posisi semu-acak tapi tetap (tidak berubah tiap render).
  left: (i * 37 + 11) % 100,
  top: (i * 23 + 7) % 55,
  size: 1 + (i % 3),
  delay: (i * 0.37) % 4,
  dur: 2.4 + (i % 4) * 0.7,
}));

function useReducedMotion() {
  const [r, setR] = React.useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = (e: MediaQueryListEvent) => setR(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return r;
}

function Salju({ kepadatan }: { kepadatan: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, raf = 0, jalan = true;
    type Butir = { x: number; y: number; r: number; vy: number; fase: number; ayun: number; a: number };
    let butir: Butir[] = [];

    const buat = (atas: boolean): Butir => {
      const r = Math.random() * 2.2 + 0.6;
      return { x: Math.random() * w, y: atas ? -10 : Math.random() * h, r, vy: 0.25 + r * 0.28, fase: Math.random() * Math.PI * 2, ayun: 0.3 + Math.random() * 0.6, a: 0.45 + Math.random() * 0.5 };
    };
    const ukur = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(160, Math.round((w * h) / 10000 * kepadatan));
      butir = Array.from({ length: n }, () => buat(false));
    };
    const langkah = () => {
      ctx.clearRect(0, 0, w, h);
      for (const b of butir) {
        b.fase += 0.012;
        b.y += b.vy;
        b.x += Math.sin(b.fase) * b.ayun * 0.5;
        if (b.y > h + 6) Object.assign(b, buat(true));
        if (b.x > w + 6) b.x = -6; else if (b.x < -6) b.x = w + 6;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${b.a})`;
        ctx.fill();
      }
      if (jalan) raf = requestAnimationFrame(langkah);
    };

    ukur();
    langkah();
    const ro = new ResizeObserver(ukur);
    ro.observe(canvas);
    // Hemat baterai: berhenti saat tab tidak terlihat.
    const vis = () => {
      if (document.hidden) { jalan = false; cancelAnimationFrame(raf); }
      else if (!jalan) { jalan = true; langkah(); }
    };
    document.addEventListener('visibilitychange', vis);
    return () => { jalan = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [kepadatan]);

  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
}

export default function LatarEvent({ gambar, gelap = 0.45, kepadatan = 1.2, radius = 0, pudarKe }: Props) {
  const diam = useReducedMotion();

  return (
    <div aria-hidden="true" data-latar-event style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: radius, zIndex: 0, background: '#0b1f4d' }}>
      <style>{`
        @keyframes le-zoom { from { transform: scale(1); } to { transform: scale(1.08); } }
        @keyframes le-aurora { 0%,100% { transform: translateX(-4%) skewX(-6deg); opacity: .35; } 50% { transform: translateX(4%) skewX(6deg); opacity: .6; } }
        @keyframes le-kelip { 0%,100% { opacity: .15; } 50% { opacity: 1; } }
      `}</style>
      <div style={{ position: 'absolute', inset: 0, background: `url(${gambar}) center bottom / cover no-repeat`, animation: diam ? undefined : 'le-zoom 24s ease-in-out infinite alternate', transformOrigin: 'center bottom' }} />
      {!diam && (
        <div style={{ position: 'absolute', left: '-10%', right: '-10%', top: '-10%', height: '60%', background: 'radial-gradient(ellipse 45% 35% at 30% 40%, rgba(74,222,128,.35), transparent 70%), radial-gradient(ellipse 35% 30% at 75% 55%, rgba(45,212,191,.25), transparent 70%)', filter: 'blur(18px)', mixBlendMode: 'screen', animation: 'le-aurora 14s ease-in-out infinite' }} />
      )}
      <div style={{ position: 'absolute', inset: 0, background: pudarKe
        ? `linear-gradient(rgba(2,6,23,${gelap * 0.7}) 0%, rgba(2,6,23,${gelap}) 55%, rgba(2,6,23,${gelap * 0.35}) 82%, rgba(2,6,23,0) 100%)`
        : `linear-gradient(rgba(2,6,23,${gelap * 0.7}), rgba(2,6,23,${gelap}))` }} />
      {!diam && BINTANG.map((b, i) => (
        <span key={i} style={{ position: 'absolute', left: `${b.left}%`, top: `${b.top}%`, width: b.size, height: b.size, borderRadius: '50%', background: '#fff', boxShadow: '0 0 6px 1px rgba(255,255,255,.7)', animation: `le-kelip ${b.dur}s ease-in-out ${b.delay}s infinite` }} />
      ))}
      {!diam && <Salju kepadatan={kepadatan} />}
      {pudarKe && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', maxHeight: 'min(280px, calc(22vw + 100px))', background: `linear-gradient(to bottom, transparent 0%, color-mix(in srgb, ${pudarKe} 55%, transparent) 55%, ${pudarKe} 100%)` }} />}
    </div>
  );
}
