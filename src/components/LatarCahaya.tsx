// components/LatarCahaya.tsx — Latar gelap dengan garis cahaya merah→hijau yang "bernapas"
// (dipakai di halaman login & pembayaran). Dipasang sebagai anak pertama elemen root yang diberi
// `isolation: isolate` + background transparan: latar ini position fixed dengan zIndex -1, jadi
// selalu di belakang konten tanpa perlu membungkus ulang isi halaman.
// Pengguna dengan "kurangi gerakan" (prefers-reduced-motion) hanya mendapat gambar diam.

import React from 'react';

function useMedia(q: string) {
  const [m, setM] = React.useState(() => window.matchMedia(q).matches);
  React.useEffect(() => {
    const mq = window.matchMedia(q);
    const h = (e: MediaQueryListEvent) => setM(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [q]);
  return m;
}

export default function LatarCahaya() {
  const tegak = useMedia('(max-aspect-ratio: 4/5)');
  const diam = useMedia('(prefers-reduced-motion: reduce)');
  const gambar = tegak ? '/latar/cahaya-mobile.webp' : '/latar/cahaya.webp';

  return (
    <div aria-hidden="true" data-latar-cahaya style={{ position: 'fixed', inset: 0, zIndex: -1, overflow: 'hidden', background: '#000', pointerEvents: 'none' }}>
      <style>{`
        @keyframes lc-napas { 0%,100% { transform: scale(1.04) translateX(-1.2%); filter: brightness(.9) saturate(1); } 50% { transform: scale(1.1, 1.16) translateX(1.2%); filter: brightness(1.12) saturate(1.15); } }
        @keyframes lc-kilau { 0% { transform: translateX(-60vw); opacity: 0; } 15% { opacity: .9; } 85% { opacity: .9; } 100% { transform: translateX(160vw); opacity: 0; } }
      `}</style>
      <div style={{ position: 'absolute', inset: '-4%', background: `url(${gambar}) center / cover no-repeat`, animation: diam ? undefined : 'lc-napas 14s ease-in-out infinite' }} />
      {!diam && (
        <div style={{ position: 'absolute', left: 0, top: tegak ? '52%' : '53%', width: '45vw', height: tegak ? 70 : 110, marginTop: tegak ? -35 : -55, background: 'radial-gradient(ellipse at center, rgba(255,255,255,.35), rgba(255,255,255,.08) 40%, transparent 70%)', filter: 'blur(14px)', mixBlendMode: 'screen', animation: 'lc-kilau 9s ease-in-out infinite' }} />
      )}
      {/* Gelapkan tepi supaya kartu/teks tetap terbaca */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 120% 90% at 50% 50%, transparent 40%, rgba(0,0,0,.55) 100%)' }} />
    </div>
  );
}
