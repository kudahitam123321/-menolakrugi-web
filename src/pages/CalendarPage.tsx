// pages/CalendarPage.tsx — Kalender Ekonomi publik (/calendar).
// Tampilan mengikuti halaman publik lain (NavBar + Footer landing, tema malam). Isi kalender = widget TradingView.
import React, { useEffect, useRef, memo } from 'react';
import { AlertTriangle, Clock, Activity, LineChart } from 'lucide-react';
import { NavBar, NAV_CSS, Footer } from './LandingPage';
import LatarCahaya from '../components/LatarCahaya';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const HIJAU = '#4ade80';

function useIsMobile() {
  const [m, setM] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setM(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return m;
}

// Widget kalender TradingView (isi di dalam iframe tidak bisa diubah gayanya).
const KalenderWidget = memo(function KalenderWidget() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      colorTheme: 'dark', isTransparent: true, locale: 'id',
      countryFilter: 'us,eu,gb', importanceFilter: '0,1', width: '100%', height: '100%',
    });
    el.appendChild(script);
    return () => { el.querySelectorAll('script, iframe').forEach((n) => n.remove()); };
  }, []);
  return (
    <div className="tradingview-widget-container" ref={box} style={{ width: '100%', height: '100%' }}>
      <div className="tradingview-widget-container__widget" style={{ width: '100%', height: '100%' }} />
    </div>
  );
});

const TIPS = [
  { Icon: AlertTriangle, warna: '#ef4444', judul: 'High impact', isi: 'NFP, CPI, FOMC. Harga bisa bergerak puluhan pips dalam hitungan detik. Jangan entry 15 menit sebelum rilis.' },
  { Icon: Activity, warna: '#f59e0b', judul: 'Medium impact', isi: 'GDP, Retail Sales, PMI. Dampaknya lebih kecil, tapi tetap cek jadwal sebelum pasang posisi.' },
  { Icon: LineChart, warna: HIJAU, judul: 'Cara SMC', isi: 'Jangan menebak arah sebelum berita. Tunggu market bereaksi, lalu baca struktur dan cari POI setelahnya.' },
];

export default function CalendarPage() {
  const isMobile = useIsMobile();
  const sekarang = new Date();
  const hari = sekarang.toLocaleDateString('id-ID', { weekday: 'long' });
  const tanggal = sekarang.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const pad = isMobile ? '0 16px' : '0 40px';

  return (
    <div className="mr-light-v2 mr-landing-malam" style={{ fontFamily: LP.sans, color: LP.text, background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', position: 'relative', overflowX: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <LatarCahaya video="blackhole" redup="kuat" />
      </div>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <style>{NAV_CSS}</style>
        <NavBar aktif="KALENDER" />

        {/* Hero */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '40px 16px 20px' : '64px 40px 28px', display: 'flex', flexDirection: isMobile ? 'column' as const : 'row' as const, alignItems: isMobile ? 'flex-start' : 'flex-end', justifyContent: 'space-between', gap: 20 }}>
          <div>
            <div style={{ fontFamily: LP.mono, color: HIJAU, fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>// KALENDER EKONOMI</div>
            <h1 style={{ fontSize: isMobile ? 32 : 48, fontWeight: 800, letterSpacing: isMobile ? -1 : -1.6, lineHeight: 1.08, margin: 0 }}>
              Cek jadwal berita<br /><span style={{ color: HIJAU }}>sebelum entry.</span>
            </h1>
            <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 16, lineHeight: 1.65, maxWidth: 560, margin: '14px 0 0' }}>
              Rilis data besar seperti NFP, CPI, dan FOMC bisa menyapu SL dalam hitungan detik. Lihat jadwalnya di sini dan atur rencana trading kamu.
            </p>
          </div>
          <div style={{ flexShrink: 0, background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: '14px 18px', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', minWidth: isMobile ? undefined : 220 }}>
            <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: LP.muted }}>HARI INI</div>
            <div style={{ fontWeight: 700, fontSize: 18, marginTop: 4, textTransform: 'capitalize' as const }}>{hari}</div>
            <div style={{ fontSize: 13.5, color: LP.muted }}>{tanggal}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 12, color: LP.muted }}>
              <Clock size={13} color={HIJAU} /> Jam mengikuti zona {zona}
            </div>
          </div>
        </section>

        {/* Kalender */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: pad }}>
          <div style={{ background: 'rgba(2,6,23,0.72)', border: `1px solid ${LP.border}`, borderRadius: 16, overflow: 'hidden', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '8px 16px', alignItems: 'center', justifyContent: 'space-between', padding: isMobile ? '12px 14px' : '14px 20px', borderBottom: `1px solid ${LP.border}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: HIJAU, boxShadow: `0 0 8px ${HIJAU}` }} />
                Jadwal rilis data
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' as const, fontFamily: LP.mono, fontSize: 11, color: LP.muted }}>
                <span><span style={{ color: '#ef4444' }}>●</span> High</span>
                <span><span style={{ color: '#f59e0b' }}>●</span> Medium</span>
                <span>US · EU · GB</span>
              </div>
            </div>
            <div style={{ height: isMobile ? 560 : 700, padding: isMobile ? 4 : 8 }}>
              <KalenderWidget />
            </div>
            <div style={{ padding: '8px 20px', borderTop: `1px solid ${LP.border}`, fontSize: 11, color: LP.muted, textAlign: 'right' as const }}>
              Data dari{' '}
              <a href="https://id.tradingview.com/economic-calendar/" target="_blank" rel="noopener nofollow" style={{ color: LP.muted }}>TradingView</a>
            </div>
          </div>
        </section>

        {/* Tips */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '24px 16px 0' : '32px 40px 0' }}>
          <div style={{ fontFamily: LP.mono, color: HIJAU, fontSize: 11, letterSpacing: 1.5, marginBottom: 12 }}>// CARA MEMBACA</div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: isMobile ? 12 : 16 }}>
            {TIPS.map(({ Icon, warna, judul, isi }) => (
              <div key={judul} style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: '18px 20px', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', background: `${warna}22`, marginBottom: 12 }}>
                  <Icon size={18} color={warna} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{judul}</div>
                <div style={{ fontSize: 13.5, color: LP.muted, lineHeight: 1.6 }}>{isi}</div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '40px 16px 56px' : '56px 40px 80px' }}>
          <div style={{ textAlign: 'center' as const, padding: isMobile ? '28px 20px' : '40px', borderRadius: 18, background: 'linear-gradient(135deg, rgba(22,163,74,0.18), rgba(2,6,23,0.7) 70%)', border: '1px solid rgba(74,222,128,0.3)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
            <div style={{ fontFamily: LP.mono, color: HIJAU, fontSize: 11, letterSpacing: 1.5, marginBottom: 10 }}>// BERITA BUKAN MUSUH</div>
            <h2 style={{ fontSize: isMobile ? 22 : 30, fontWeight: 800, letterSpacing: -0.6, margin: '0 0 10px' }}>Belajar baca struktur setelah berita</h2>
            <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 15, lineHeight: 1.6, margin: '0 auto 24px', maxWidth: 520 }}>
              Di kelas Menolak Rugi kamu belajar SMC dari dasar: struktur, POI, dan kapan sebaiknya tidak entry.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexDirection: isMobile ? 'column' as const : 'row' as const }}>
              <a href="/pricing-kelas" style={{ textDecoration: 'none', background: LP.primary, color: '#fff', fontWeight: 700, fontSize: 14, padding: '13px 24px', borderRadius: 10 }}>Lihat kelas →</a>
              <a href="/komunitas" style={{ textDecoration: 'none', color: LP.text, fontWeight: 600, fontSize: 14, padding: '13px 24px', borderRadius: 10, border: `1px solid ${LP.border}`, background: 'rgba(255,255,255,0.04)' }}>Gabung komunitas gratis</a>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
}
