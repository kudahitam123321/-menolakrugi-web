// components/LatarCahaya.tsx — Latar video "cosmic gateway" (gerbang portal di orbit) untuk halaman login &
// pembayaran. Dipasang sebagai anak pertama elemen root yang diberi `isolation: isolate` + background
// transparan (kelas .mr-cahaya): latar ini position fixed dengan zIndex -1, jadi selalu di belakang konten
// tanpa perlu membungkus ulang isi halaman.
// Layar tegak (HP) memakai potongan tegak video supaya portal tetap di tengah.
// Pengguna dengan "kurangi gerakan" (prefers-reduced-motion) hanya mendapat gambar diam (poster).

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

/** redup: 'ringan' untuk login (gambar terlihat jelas), 'kuat' untuk halaman berisi form/teks kecil. */
export default function LatarCahaya({ redup = 'kuat' }: { redup?: 'ringan' | 'kuat' }) {
  const tegak = useMedia('(max-aspect-ratio: 4/5)');
  const diam = useMedia('(prefers-reduced-motion: reduce)');
  const nama = tegak ? 'gerbang-mobile' : 'gerbang';
  const poster = `/latar/${nama}.jpg`;

  // Diredupkan lewat filter langsung pada video/poster (bukan lapisan gelap di atasnya): di sebagian
  // browser lapisan video dikomposit di atas elemen lain, jadi lapisan gelap tidak selalu kelihatan.
  const filter = redup === 'kuat' ? 'brightness(.32) saturate(.9)' : tegak ? 'brightness(.55)' : 'brightness(.68)';
  const isi: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter };

  return (
    <div aria-hidden="true" data-latar-cahaya style={{ position: 'fixed', inset: 0, zIndex: -1, overflow: 'hidden', background: '#05060a', pointerEvents: 'none' }}>
      <img src={poster} alt="" style={isi} />
      {!diam && <video key={nama} src={`/latar/${nama}.mp4`} poster={poster} autoPlay muted loop playsInline preload="auto" style={isi} />}
    </div>
  );
}
