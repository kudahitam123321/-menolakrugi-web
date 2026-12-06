// pages/LandingPage.tsx — Landing Page Menolak Rugi (Direction A · Terminal)
// Data: member count + jumlah jurnal + testimonials dari Supabase.
// Pricing dari DB (dengan fallback hardcode jika tabel belum ada).

import React, { useState } from 'react';
import { Menu, X, Star, ChevronDown, MessageCircle, Send, Music2, Youtube, Phone } from 'lucide-react';

import { MRLogo, CandleChart } from '../components/mr';
import { useApprovedTestimonials, useLandingPreview, useProdukDijual, useProdukIndikator, usePromoEvent } from '../hooks';
import { diskonMaksEvent, eventBerjalan, eventTampil, fmtTanggalRilis, sisaWaktu, temaEvent, type PromoEvent } from '../lib/indikatorV5';
import LatarCahaya from '../components/LatarCahaya';
import { useDiscordStat, bulatkanMember } from '../hooks/useDiscordStat';
import type { Testimonial } from '../types/mr.types';
import { supabase } from '../lib/supabase';
import { tradeAkunUtama } from '../lib/akunTrading';

// ─── Landing v2 design tokens ──────────────────────────────────────────────────

const LP = {
  bg:            'var(--lp-bg)',
  surface:       'var(--lp-surface)',
  text:          'var(--lp-text)',
  muted:         'var(--lp-muted)',
  border:        'var(--lp-border)',
  primary:       'var(--lp-primary)',
  primaryHover:  'var(--lp-primary-hover)',
  primaryTint:   'var(--lp-primary-tint)',
  danger:        'var(--lp-danger)',
  sans: '"Geist",system-ui,sans-serif',
  mono: '"Geist Mono",monospace',
  radius:   16,
  radiusSm: 10,
  shadowSm: '0 1px 3px rgba(0,0,0,0.06)',
  shadowMd: '0 8px 24px rgba(0,0,0,0.08)',
};

// ─── Static data ──────────────────────────────────────────────────────────────

const FAQ = [
  { q: 'Apa itu SMC dan kenapa beda dari indikator biasa?', a: 'Smart Money Concept membaca jejak likuiditas dan order pelaku institusi — bukan lagi soal indikator lagging. Kamu belajar struktur market, BOS, order block, dan inducement supaya entry punya konteks, bukan tebak-tebakan.' },
  { q: 'Saya pemula total, bisa ikut?', a: 'Bisa. Mulai dari Trial atau Bronze: materi fondasi (struktur, candle, baca chart) disusun untuk yang belum pernah trading sebelumnya. Begitu nyaman, upgrade ke Gold buat masuk mentoring.' },
  { q: 'Berapa lama sampai bisa konsisten profit?', a: 'Tidak ada janji minggu-1 langsung profit. Rata-rata member butuh 2–6 bulan untuk konsisten — tergantung disiplin journaling dan jam terbang chart. Sistem kami fokus mengganti kebiasaan, bukan jual mimpi.' },
  { q: 'Apakah ada garansi uang kembali?', a: 'Trial bisa berhenti kapan saja. Untuk Bronze ke atas tidak ada refund, karena akses materi langsung terbuka selamanya — tapi kamu bisa upgrade ke tier lebih tinggi dengan kredit harga yang sudah dibayar.' },
  { q: 'Mentor-nya siapa, dan latar belakangnya apa?', a: 'Mentor utama adalah trader SMC dengan funded account aktif di beberapa prop firm. Setiap minggu mentor share setup live, bukan cuma teori — dan resultnya bisa kamu lihat di channel Mentor Result.' },
  { q: 'Saya kerja kantoran, kapan sesi live-nya?', a: 'Sesi live disusun di sore/malam WIB (Senin & Kamis 20.00–22.00) dan ada rekaman semua sesi yang bisa diakses kapanpun.' },
];



// ─── Sub-components ───────────────────────────────────────────────────────────

/** CSS responsif menu atas; dipakai juga oleh halaman lain yang memakai <NavBar />. */
export const NAV_CSS = `
  .mr-nav-links { display: flex; }
  @media (max-width: 1365px) { .mr-nav-item { padding: 8px 8px !important; font-size: 13.5px !important; } }
  @media (max-width: 1279px) {
    .mr-nav-topbar { padding-left: 20px !important; padding-right: 20px !important; }
    .mr-nav-item { padding: 8px 6px !important; font-size: 13px !important; }
  }
  @media (max-width: 1119px) { .mr-nav-item { padding: 8px 3px !important; font-size: 12px !important; } }
  @media (max-width: 1023px) {
    .mr-nav-links { display: none !important; }
    .mr-mobile-nav-right { display: flex !important; }
  }
  @media (max-width: 767px) { .mr-nav-topbar { padding: 10px 16px !important; } }
`;

export function NavBar({ aktif = 'KELAS' }: { aktif?: string } = {}) {
  const [active, setActive]       = React.useState(aktif);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [menuOpen, setMenuOpen]   = React.useState(false);
  const [scrolled, setScrolled]   = React.useState(false);

  React.useEffect(() => {
    const member = localStorage.getItem('mr_member') || sessionStorage.getItem('mr_member');
    if (member) { try { JSON.parse(member); setIsLoggedIn(true); } catch {} }
  }, []);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { preorder } = useProdukIndikator();
  const { event } = usePromoEvent();
  const NAV_ITEMS: { l: string; key: string; href: string; badge?: string }[] = [
    ...(eventTampil(event) ? [{ l: event!.nama, key: 'PROMO', href: '/promo', badge: eventBerjalan(event) ? 'LIVE' : 'SEGERA' }] : []),
    { l: 'Kelas',       key: 'KELAS',       href: '/pricing-kelas' },
    { l: 'Kurikulum',   key: 'KURIKULUM',   href: '/pricing-kelas#kurikulum' },
    { l: 'Komunitas',   key: 'KOMUNITAS',   href: '/komunitas' },
    ...(preorder ? [{ l: 'Indikator v5', key: 'INDIKATOR', href: '/pricing-indikator', badge: 'SEGERA' }] : []),
    { l: 'Partnership', key: 'PARTNERSHIP', href: '/partnership' },
    { l: 'Prop Firm',   key: 'PROPFIRM',    href: '/panduan-propfirm' },
    { l: 'Tips Funded', key: 'TIPSFUNDED',  href: '/tips-lolos-funded' },
    { l: 'Kalender',    key: 'KALENDER',    href: '/calendar' },
    { l: 'Panduan',     key: 'PANDUAN',     href: '/panduan' },
  ];
  const badgeEl = (t?: string) => t ? (
    <span style={{ marginLeft: 6, background: '#d97706', color: '#fff', fontSize: 9, fontWeight: 700, letterSpacing: 0.4, padding: '2px 6px', borderRadius: 10, verticalAlign: 'middle' }}>{t}</span>
  ) : null;

  return (
    <>
    <nav className='mr-nav-topbar' style={{
      background: scrolled ? 'var(--lp-nav-scrolled, rgba(255,255,255,0.85))' : LP.surface,
      backdropFilter: scrolled ? 'blur(12px)' : 'none',
      WebkitBackdropFilter: scrolled ? 'blur(12px)' : 'none',
      padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      position: 'sticky', top: 0, zIndex: 50, borderBottom: `1px solid ${LP.border}`,
      transition: 'background 0.2s, box-shadow 0.2s',
      boxShadow: scrolled ? LP.shadowSm : 'none',
    }}>
      <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
        <div style={{ width: 34, height: 34, flexShrink: 0 }}>
          <img src="/logo.png" alt="MR" style={{ width: '100%', height: '100%', objectFit: 'contain' }}/>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <span style={{ fontWeight: 800, letterSpacing: 0.3, fontSize: 14, color: LP.text }}>MENOLAK RUGI</span>
          <span style={{ color: LP.muted, fontSize: 9, marginTop: 2, fontFamily: LP.mono, letterSpacing: 1 }}>SMC EDUCATION</span>
        </div>
      </a>

      <div className='mr-nav-links' style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {NAV_ITEMS.map(item => {
          const isActive = active === item.key;
          return (
            <a key={item.key} href={item.href} onClick={() => setActive(item.key)} className='mr-nav-item'
              style={{ padding: '8px 14px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 500,
                color: isActive ? LP.primary : item.badge ? LP.text : LP.muted, background: isActive ? LP.primaryTint : 'transparent', transition: 'all .15s', whiteSpace: 'nowrap' as const }}>
              {item.l}{badgeEl(item.badge)}
            </a>
          );
        })}
      </div>

      <div className='mr-nav-links' style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {isLoggedIn ? (
          <button onClick={() => window.location.href = '/member'}
            style={{ fontFamily: LP.sans, fontSize: 13, fontWeight: 600, color: '#fff', padding: '9px 18px', border: 'none', background: LP.primary, cursor: 'pointer', borderRadius: 8 }}>
            Dashboard
          </button>
        ) : (
          <>
          <button onClick={() => window.location.href = '/login'}
            style={{ fontFamily: LP.sans, fontSize: 13, fontWeight: 500, color: LP.text, padding: '9px 16px', border: 'none', background: 'transparent', cursor: 'pointer', whiteSpace: 'nowrap' as const }}>
            Masuk
          </button>
          <button onClick={() => window.location.href = '/signup'}
            style={{ fontFamily: LP.sans, fontSize: 13, fontWeight: 600, color: '#fff', padding: '9px 18px', border: 'none', background: LP.primary, cursor: 'pointer', borderRadius: 8, whiteSpace: 'nowrap' as const }}>
            Mulai Sekarang
          </button>
          </>
        )}
      </div>

      <div className='mr-mobile-nav-right' style={{ display: 'none', alignItems: 'center', gap: 8 }}>
        <button onClick={() => window.location.href = isLoggedIn ? '/member' : '/signup'}
          style={{ fontFamily: LP.sans, fontSize: 13, fontWeight: 600, color: '#fff', padding: '9px 14px', border: 'none', background: LP.primary, cursor: 'pointer', borderRadius: 8, whiteSpace: 'nowrap' as const }}>
          {isLoggedIn ? 'Dashboard' : 'Mulai'}
        </button>
        <button onClick={() => setMenuOpen(o => !o)} aria-label="Buka menu"
          style={{ width: 38, height: 38, background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Menu size={18} color={LP.text} />
        </button>
      </div>
    </nav>

    {menuOpen && (
      <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', flexDirection: 'column' as const }}>
        <div style={{ flex: 1, background: 'rgba(15,23,42,0.4)' }} onClick={() => setMenuOpen(false)}/>
        <div style={{ background: LP.surface, borderTop: `1px solid ${LP.border}`, padding: '20px 24px 32px', borderRadius: '16px 16px 0 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <span style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 11, letterSpacing: 1 }}>MENU</span>
            <button onClick={() => setMenuOpen(false)} aria-label="Tutup menu" style={{ background: 'none', border: 'none', color: LP.muted, cursor: 'pointer', padding: 4, display: 'flex' }}>
              <X size={22} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 6, marginBottom: 20 }}>
            {NAV_ITEMS.map(item => (
              <a key={item.key} href={item.href} onClick={() => setMenuOpen(false)}
                style={{ padding: '14px 16px', background: LP.bg, borderRadius: 10, textDecoration: 'none', color: LP.text, fontSize: 15, fontWeight: 600, border: `1px solid ${LP.border}` }}>
                {item.l}{badgeEl(item.badge)}
              </a>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 10 }}>
            {!isLoggedIn && (
              <button onClick={() => window.location.href = '/login'}
                style={{ width: '100%', fontFamily: LP.sans, fontSize: 14, fontWeight: 600, color: LP.text, padding: '14px', background: LP.bg, border: `1px solid ${LP.border}`, cursor: 'pointer', borderRadius: 10 }}>
                Masuk
              </button>
            )}
            <button onClick={() => window.location.href = isLoggedIn ? '/member' : '/signup'}
              style={{ width: '100%', fontFamily: LP.sans, fontSize: 14, fontWeight: 700, color: '#fff', padding: '14px', background: LP.primary, border: 'none', cursor: 'pointer', borderRadius: 10 }}>
              {isLoggedIn ? 'Buka Dashboard →' : 'Mulai Sekarang →'}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}


function useInView(threshold = 0.15) {
  const [node, setNode] = React.useState<HTMLDivElement | null>(null);
  const [inView, setInView] = React.useState(false);
  const ref = React.useCallback((el: HTMLDivElement | null) => setNode(el), []);
  React.useEffect(() => {
    if (!node) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { threshold, rootMargin: '0px 0px 300px 0px' });
    obs.observe(node);
    return () => obs.disconnect();
  }, [node, threshold]);
  return { ref, inView };
}

function useFadeUp(delay = 0) {
  const { ref, inView } = useInView(0.12);
  const animStyle: React.CSSProperties = {
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateY(0)' : 'translateY(28px)',
    transition: `opacity 0.65s ease ${delay}ms, transform 0.65s ease ${delay}ms`,
  };
  return { ref, animStyle };
}

// Angka bukti di hero — dihitung langsung dari database (bukan angka karangan).
function useAngkaHero() {
  const [angka, setAngka] = React.useState<{ member: number; jurnal: number } | null>(null);
  React.useEffect(() => {
    (async () => {
      const hitung = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
      const [member, jurnal] = await Promise.all([
        hitung(supabase.from('members').select('id', { count: 'exact', head: true })),
        hitung(supabase.from('trading_journals').select('id', { count: 'exact', head: true })),
      ]);
      setAngka({ member, jurnal });
    })().catch(() => setAngka(null));
  }, []);
  return angka;
}

/** Sorotan event promo yang sedang berjalan: menjelaskan ke pengunjung baru "lagi ada event apa", isinya apa,
 *  dan sampai kapan, sebelum judul hero. Semua teks dari promo_event (admin). */
function EventSorotan({ event, diskon, isMobile }: { event: PromoEvent; diskon: number; isMobile: boolean }) {
  const tema = temaEvent(event.nama);
  const selesai = React.useMemo(() => new Date(event.selesai), [event.selesai]);
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const s = sisaWaktu(selesai, now);
  const adaKelas = !!event.diskon?._tier;
  const poin = [
    diskon > 0 ? { ikon: '💸', teks: <>Diskon hingga <b style={{ color: '#4ade80' }}>{diskon}%</b> untuk {adaKelas ? 'indikator & kelas mentoring' : 'indikator SMC'}</> } : null,
    event.bonus ? { ikon: '🎁', teks: <>{event.bonus}</> } : null,
    { ikon: '⏰', teks: <>Berlaku sampai <b>{fmtTanggalRilis(selesai)}</b>, setelah itu harga kembali normal</> },
  ].filter(Boolean) as { ikon: string; teks: React.ReactNode }[];
  const kotak = (n: number, l: string) => (
    <div style={{ minWidth: isMobile ? 52 : 60, padding: isMobile ? '6px 4px' : '8px 6px', borderRadius: 10, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)' }}>
      <div style={{ fontFamily: LP.mono, fontWeight: 800, fontSize: isMobile ? 20 : 24, lineHeight: 1 }}>{String(n).padStart(2, '0')}</div>
      <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 3, letterSpacing: 0.4 }}>{l}</div>
    </div>
  );

  return (
    <a href="/promo" data-event-sorotan style={{ textDecoration: 'none', color: '#fff', textAlign: 'left' as const, maxWidth: 1040, margin: isMobile ? '0 auto 28px' : '0 auto 40px', borderRadius: 20, padding: isMobile ? '18px 16px' : '28px 34px', display: isMobile ? 'block' : 'grid', gridTemplateColumns: '1fr auto', columnGap: 36, alignItems: 'center', background: `linear-gradient(135deg, ${tema.latar} 0%, rgba(22,101,52,0.92) 100%)`, border: '2px solid #4ade80', boxShadow: '0 0 0 6px rgba(74,222,128,0.12), 0 20px 50px rgba(0,0,0,0.45)', textShadow: 'none' }}>
      <div>
      <div style={{ display: 'flex', flexWrap: 'wrap' as const, alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#dc2626', color: '#fff', fontFamily: LP.mono, fontWeight: 800, fontSize: 11, letterSpacing: 0.8, padding: '4px 10px', borderRadius: 99 }}>
          <span className="mr-blink">●</span> EVENT SEDANG BERJALAN
        </span>
        <span style={{ fontSize: 13, color: '#cbd5e1', fontWeight: 600 }}>{tema.ikon} {event.nama}</span>
      </div>
      <div style={{ fontSize: isMobile ? 24 : 36, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.5, marginBottom: 12 }}>{event.judul || event.nama}</div>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#86efac', letterSpacing: 0.6, marginBottom: 6 }}>APA YANG KAMU DAPAT?</div>
      <ul style={{ listStyle: 'none', margin: '0 0 14px', padding: 0, display: 'grid', gap: 7 }}>
        {poin.map((p, i) => (
          <li key={i} style={{ display: 'flex', gap: 10, fontSize: isMobile ? 14 : 15, lineHeight: 1.45, color: '#f1f5f9' }}>
            <span style={{ flexShrink: 0 }}>{p.ikon}</span><span>{p.teks}</span>
          </li>
        ))}
      </ul>
      </div>
      <div style={{ display: 'flex', flexDirection: isMobile ? 'row' as const : 'column' as const, flexWrap: 'wrap' as const, alignItems: isMobile ? 'center' : 'stretch', justifyContent: 'space-between', gap: isMobile ? 12 : 16, paddingLeft: isMobile ? 0 : 32, borderLeft: isMobile ? 'none' : '1px solid rgba(255,255,255,0.15)' }}>
        {s && (
          <div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginBottom: 5, fontWeight: 600 }}>Promo berakhir dalam</div>
            <div style={{ display: 'flex', gap: 6, textAlign: 'center' as const }}>
              {kotak(s.hari, 'HARI')}{kotak(s.jam, 'JAM')}{kotak(s.menit, 'MENIT')}{kotak(s.detik, 'DETIK')}
            </div>
          </div>
        )}
        <span style={{ flex: isMobile ? '1 1 100%' : '0 0 auto', textAlign: 'center' as const, background: '#4ade80', color: '#052e16', fontWeight: 800, fontSize: isMobile ? 15 : 16, padding: isMobile ? '12px 20px' : '14px 22px', borderRadius: 12 }}>
          Lihat semua promo →
        </span>
      </div>
    </a>
  );
}

function Hero({ malam = false }: { malam?: boolean }) {
  const { preorder } = useProdukIndikator();
  const { event } = usePromoEvent();
  const { produk: dijual } = useProdukDijual();
  const angka = useAngkaHero();
  const promo = !preorder && eventTampil(event);
  const berjalan = !preorder && eventBerjalan(event);
  const tema = berjalan ? temaEvent(event!.nama) : null;
  const diskon = promo ? diskonMaksEvent(event, dijual) : 0;
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  const gambar = (isMobile ? tema?.gambarMobile : tema?.gambar) ?? null;
  const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n);

  const statistik = angka ? [
    { nilai: `${fmt(angka.member)}+`, label: 'Member bergabung' },
    { nilai: `${fmt(angka.jurnal)}+`, label: 'Trade tercatat di jurnal' },
  ] : null;

  return (
    <section data-hero={malam ? 'malam' : 'gelap'} style={{ position: 'relative', overflow: 'hidden', background: malam ? 'transparent' : 'radial-gradient(ellipse at top, #13233f 0%, #020617 70%)', color: '#fff' }}>
      <div style={{ position: 'relative', zIndex: 1, padding: isMobile ? '44px 20px 48px' : '72px 40px 80px', textShadow: gambar ? '0 2px 14px rgba(0,0,0,0.55)' : undefined }}>
        <div style={{ maxWidth: isMobile ? 720 : 1080, margin: '0 auto', textAlign: 'center' as const }}>
          {berjalan && <EventSorotan event={event!} diskon={diskon} isMobile={isMobile} />}
          <div className='mr-anim-badge' style={{ fontFamily: LP.mono, display: 'inline-flex', gap: 8, alignItems: 'center', padding: '6px 14px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(6px)', color: '#cbd5e1', fontSize: 11, letterSpacing: 0.6, marginBottom: 24 }}>
            <span className="mr-blink" style={{ color: '#4ade80' }}>●</span>
            LIVE · SMART MONEY CONCEPT EDUCATION
          </div>
          <h1 className='mr-hero-h1' style={{ fontSize: isMobile ? 36 : 64, lineHeight: 1.05, letterSpacing: -1.5, margin: '0 0 22px', fontWeight: 800 } as React.CSSProperties}>
            <span className='mr-anim-h1-1' style={{ display: 'block', color: '#4ade80' }}>Berhenti trading tanpa arah.</span>
            <span className='mr-anim-h1-2' style={{ display: 'block', color: '#fff' }}>Mulai pahami market structure.</span>
          </h1>
          <p className='mr-anim-desc' style={{ fontSize: isMobile ? 15 : 18, color: '#cbd5e1', lineHeight: 1.65, maxWidth: 560, margin: '0 auto 28px' }}>
            Smart Money Concept yang kami gunakan langsung di <b style={{ color: '#fff' }}>funded account</b>. Belajar membaca arah market lewat struktur yang jelas — dari trend, BOS, CHoCH, sampai validasi entry.
          </p>

          {statistik && (
            <div className='mr-anim-desc' data-hero-angka style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', maxWidth: 480, margin: '0 auto 28px', borderRadius: LP.radius, border: '1px solid rgba(255,255,255,0.14)', background: 'rgba(2,6,23,0.55)', backdropFilter: 'blur(8px)', overflow: 'hidden' }}>
              {statistik.map((x, i) => (
                <div key={x.label} style={{ padding: isMobile ? '14px 6px' : '18px 12px', borderLeft: i ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                  <div style={{ fontFamily: LP.mono, fontSize: isMobile ? 20 : 28, fontWeight: 800, color: '#fff' }}>{x.nilai}</div>
                  <div style={{ fontSize: isMobile ? 10.5 : 12, color: '#94a3b8', marginTop: 4, lineHeight: 1.3 }}>{x.label}</div>
                </div>
              ))}
              <div style={{ gridColumn: '1 / -1', borderTop: '1px solid rgba(255,255,255,0.1)', padding: '8px 12px', fontFamily: LP.mono, fontSize: 10.5, color: '#64748b', letterSpacing: 0.4 }}>
                <span className="mr-blink" style={{ color: '#4ade80' }}>●</span> Data langsung dari platform Menolak Rugi
              </div>
            </div>
          )}

          <div className='mr-anim-cta' style={{ maxWidth: 520, margin: '0 auto' }}>
            {promo && !berjalan && (
              <a href="/promo" data-hero-promo style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 14px 12px 18px', marginBottom: 10, borderRadius: 14, border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(2,6,23,0.6)', backdropFilter: 'blur(8px)', color: '#fff', textDecoration: 'none', textAlign: 'left' as const, fontSize: isMobile ? 13 : 14, fontWeight: 600 }}>
                <span>{tema?.ikon ?? '🖤'} {event!.bonus || `${event!.nama}: diskon hingga ${diskon}%`}</span>
                <span style={{ flexShrink: 0, background: '#fff', color: '#052e16', fontFamily: LP.mono, fontWeight: 800, fontSize: 12, padding: '5px 10px', borderRadius: 8 }}>-{diskon}%</span>
              </a>
            )}
            <button onClick={() => window.location.href = promo ? '/promo' : '/pricing-indikator'} data-hero-indikator={promo ? 'promo' : 'biasa'}
              style={{ width: '100%', fontFamily: LP.sans, background: '#4ade80', color: '#052e16', fontWeight: 800, padding: '16px 24px', fontSize: 16, borderRadius: 14, border: 'none', cursor: 'pointer', boxShadow: '0 10px 30px rgba(74,222,128,0.35)', position: 'relative' as const }}>
              {preorder ? 'Pre-order Indikator v5 →' : promo ? 'Ambil promo sekarang →' : 'Beli Indikator →'}
              {preorder && (
                <span style={{ position: 'absolute' as const, top: -9, right: -8, background: '#d97706', color: '#fff', fontSize: 9, fontWeight: 700, letterSpacing: 0.4, padding: '2px 7px', borderRadius: 10 }}>EARLY-BIRD</span>
              )}
            </button>
            <button onClick={() => window.location.href = '/pricing-kelas'}
              style={{ width: '100%', marginTop: 10, fontFamily: LP.sans, background: 'rgba(255,255,255,0.06)', color: '#fff', fontWeight: 700, padding: '14px 24px', fontSize: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer' }}>
              Lihat Kelas Mentoring
            </button>
          </div>
          <div data-hero-tv-gratis style={{ marginTop: 16, textAlign: 'center' as const, fontSize: 13, color: '#94a3b8' }}>
            <span style={{ color: '#4ade80', fontWeight: 700 }}>✓ Indikator v5 jalan di akun TradingView GRATIS</span> — tidak perlu langganan.
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroPreview({ videoId }: { videoId: string | null }) {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);

  return (
    <section className='mr-anim-desc' style={{ position: 'relative', background: LP.bg, paddingBottom: isMobile ? 40 : 64, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: '0 0 40% 0', background: LP.bg }} />
      <div style={{ position: 'relative', maxWidth: 1120, margin: '0 auto', padding: isMobile ? '0 16px' : '0 40px' }}>
        <div style={{ borderRadius: LP.radius, border: `1px solid ${LP.border}`, background: LP.surface, boxShadow: '0 30px 80px rgba(15,23,42,0.14)', overflow: 'hidden' }}>
          <div style={{ display: 'flex', gap: 6, padding: '14px 18px', borderBottom: `1px solid ${LP.border}` }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#eab308' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#22c55e' }} />
          </div>
          {videoId ? (
            <div style={{ position: 'relative', paddingBottom: '56.25%', background: '#000' }}>
              <iframe
                src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=1&modestbranding=1`}
                allow="autoplay; encrypted-media"
                allowFullScreen
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none', display: 'block' }}
              />
            </div>
          ) : (
            <div style={{ padding: isMobile ? 16 : 28 }}>
              <CandleChart width={1040} height={isMobile ? 220 : 360} density={isMobile ? 26 : 40} showBOS />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// Sertifikat payout / lolos funded member — pita berjalan ala "verified payouts" (gambar dari landing_gallery).
export function SertifikatMember() {
  const [images, setImages] = React.useState<{ url: string; caption?: string }[]>([]);
  const [buka, setBuka] = React.useState<string | null>(null);
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  const { ref: refHdr, animStyle: hdrStyle } = useFadeUp();

  React.useEffect(() => {
    supabase.from('landing_gallery').select('url,caption,urutan').eq('active', true).order('urutan').then(({ data }) => {
      if (data && data.length > 0) setImages(data);
    });
  }, []);
  React.useEffect(() => {
    if (!buka) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setBuka(null); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [buka]);

  // Kecepatan tetap dalam px/detik, apa pun jumlah & lebar gambarnya.
  const pitaRef = React.useRef<HTMLDivElement>(null);
  const [durasi, setDurasi] = React.useState(120);
  React.useEffect(() => {
    const el = pitaRef.current;
    if (!el) return;
    const ukur = () => setDurasi(Math.max(20, el.scrollWidth / 2 / (isMobile ? 35 : 55)));
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, [images.length, isMobile]);

  if (images.length === 0) return null;
  const tinggi = isMobile ? 190 : 270;
  const baris = [...images, ...images];

  return (
    <section data-sertifikat style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(to bottom, transparent, #030805 22%, #030805 78%, transparent)', padding: isMobile ? '56px 0 52px' : '84px 0 76px' }}>
      <style>{`
        @keyframes sm-jalan { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        [data-sertifikat-pita]:hover { animation-play-state: paused !important; }
        [data-sertifikat-kartu] { transition: transform .25s ease, box-shadow .25s ease; }
        [data-sertifikat-kartu]:hover { transform: translateY(-6px) scale(1.03); box-shadow: 0 18px 40px rgba(0,0,0,.6), 0 0 0 1px rgba(74,222,128,.5); }
        @media (prefers-reduced-motion: reduce) { [data-sertifikat-pita] { animation: none !important; } }
      `}</style>
      {/* Cahaya hijau di belakang judul */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: isMobile ? 120 : 170, width: isMobile ? 520 : 1100, height: isMobile ? 260 : 360, transform: 'translate(-50%,-50%)', background: 'radial-gradient(ellipse at center, rgba(74,222,128,.32), rgba(22,163,74,.12) 45%, transparent 72%)', filter: 'blur(10px)', pointerEvents: 'none' }} />
      <div ref={refHdr} style={{ ...hdrStyle, position: 'relative', textAlign: 'center', padding: '0 20px', marginBottom: isMobile ? 32 : 48 }}>
        <div style={{ fontSize: isMobile ? 34 : 64, fontWeight: 800, letterSpacing: isMobile ? -1 : -2.5, lineHeight: 1.05, color: '#4ade80' }}>
          Bukti nyata, bukan janji.
        </div>
        <div style={{ marginTop: 12, fontSize: isMobile ? 16 : 26, fontWeight: 600, color: '#F1F5F9', lineHeight: 1.4 }}>
          Lolos challenge &amp; cair payout, langsung dari member kami
          <span aria-hidden="true" style={{ display: 'inline-flex', verticalAlign: 'middle', marginLeft: isMobile ? 6 : 10, alignItems: 'center', justifyContent: 'center', width: isMobile ? 20 : 28, height: isMobile ? 20 : 28, borderRadius: '50%', background: '#facc15', color: '#030805', fontSize: isMobile ? 12 : 16, fontWeight: 900 }}>✓</span>
        </div>
      </div>

      <div style={{ position: 'relative', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)' }}>
        <div ref={pitaRef} data-sertifikat-pita style={{ display: 'flex', gap: isMobile ? 12 : 18, width: 'max-content', padding: '10px 0', animation: `sm-jalan ${durasi}s linear infinite` }}>
          {baris.map((img, i) => (
            <button key={i} type="button" data-sertifikat-kartu onClick={() => setBuka(img.url)} aria-label={`Lihat sertifikat ${(i % images.length) + 1}`}
              aria-hidden={i >= images.length ? true : undefined} tabIndex={i >= images.length ? -1 : 0}
              style={{ flexShrink: 0, height: tinggi, padding: 0, border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, overflow: 'hidden', background: '#0b1410', cursor: 'zoom-in', boxShadow: '0 10px 28px rgba(0,0,0,.5)' }}>
              <img src={img.url} alt={img.caption || 'Sertifikat member'} loading="lazy" style={{ height: '100%', width: 'auto', display: 'block' }} />
            </button>
          ))}
        </div>
      </div>

      <div style={{ position: 'relative', padding: '0 20px', marginTop: isMobile ? 28 : 40 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'left', background: 'rgba(245,158,11,.10)', border: '1px solid rgba(252,211,77,.35)', borderRadius: 14, padding: isMobile ? '16px 18px' : '20px 26px' }}>
          <div style={{ color: '#fcd34d', fontWeight: 700, fontSize: isMobile ? 15 : 17, marginBottom: 8 }}>⚠️ Baca ini sebelum membandingkan dirimu dengan mereka</div>
          <p style={{ margin: '0 0 10px', color: '#E2E8F0', fontSize: isMobile ? 14 : 15, lineHeight: 1.65 }}>
            Proses setiap orang berbeda. Ada member yang lolos dalam beberapa minggu, ada yang butuh berbulan-bulan, gagal beberapa kali, dan baru lolos setelah benar-benar membenahi cara tradingnya. Sertifikat di atas adalah hasil akhirnya, bukan gambaran seberapa cepat kamu akan sampai ke sana.
          </p>
          <p style={{ margin: 0, color: '#E2E8F0', fontSize: isMobile ? 14 : 15, lineHeight: 1.65 }}>
            Trading itu tidak mudah. Butuh dedikasi, waktu untuk belajar dan backtest, disiplin mengikuti SOP walau sedang bosan atau emosi, dan kesiapan menerima loss. Tidak ada indikator, kelas, atau mentor yang bisa menjamin kamu lolos. Yang bisa kami berikan adalah ilmu, sistem, dan lingkungan untuk berproses. Sisanya ditentukan oleh konsistensi kamu sendiri.
          </p>
          <p style={{ margin: '10px 0 0', color: '#E2E8F0', fontSize: isMobile ? 14 : 15, lineHeight: 1.65 }}>
            Dan ingat: sepowerful apa pun mentoringnya, kalau kamu cuma berharap disuapi dan tidak punya keinginan untuk mengevaluasi diri sendiri, <strong style={{ color: '#fff' }}>sampai kapan pun kamu tidak akan berkembang</strong>. Mentor bisa menunjukkan jalan dan membantu mengevaluasi jurnalmu, tapi hanya kalau kamu mau membuka diri: rajin isi jurnal, jujur soal kesalahan, dan benar-benar menjalankan koreksinya.
          </p>
          <p style={{ margin: '12px 0 0', paddingTop: 12, borderTop: '1px solid rgba(252,211,77,.25)', color: '#86efac', fontWeight: 600, fontSize: isMobile ? 14 : 15, lineHeight: 1.65 }}>
            💪 Kabar baiknya: kalau kamu bersungguh-sungguh, intens belajar, dan aktif berdiskusi, jalannya pasti akan jauh lebih mudah. Jangan gengsi atau sungkan bertanya kepada mentor maupun sesama trader. Pertanyaan yang kamu tahan hari ini bisa jadi kesalahan yang terulang di akun challenge besok.
          </p>
        </div>
      </div>

      {buka && (
        <div role="dialog" aria-modal="true" onClick={() => setBuka(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(2,6,23,.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, cursor: 'zoom-out' }}>
          <img src={buka} alt="Sertifikat member" style={{ maxWidth: '100%', maxHeight: '90vh', borderRadius: 12, boxShadow: '0 20px 60px rgba(0,0,0,.6)' }} />
          <button type="button" aria-label="Tutup" onClick={() => setBuka(null)} style={{ position: 'absolute', top: 16, right: 16, width: 40, height: 40, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,.12)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={20} /></button>
        </div>
      )}
    </section>
  );
}

function Komunitas() {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);

  const { ref: refHdr, animStyle: hdrStyle } = useFadeUp();
  const discord = useDiscordStat();

  return (
    <section style={{ background: LP.bg, padding: isMobile ? '48px 20px' : '72px 40px' }}>
      <div ref={refHdr} style={{ ...hdrStyle, maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 11, letterSpacing: 1.5, marginBottom: 10 }}>// KOMUNITAS</div>
        <h2 style={{ fontSize: isMobile ? 26 : 40, fontWeight: 800, letterSpacing: -1, margin: '0 0 12px', color: LP.text }}>
          Belajar lebih cepat di dalam komunitas.
        </h2>
        <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 16, lineHeight: 1.6, maxWidth: 520, margin: '0 0 32px' }}>
          Bergabung dengan {discord ? `${bulatkanMember(discord.member)} trader` : 'ratusan trader'} Indonesia di Discord. Share setup, diskusi market live, dan tumbuh bersama member yang serius setiap hari.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' as const }}>
          <a href="https://discord.gg/d2Tpf6sGMr" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
            <button style={{ fontFamily: LP.sans, background: '#5865F2', color: '#fff', fontWeight: 700, padding: '14px 24px', fontSize: 13, borderRadius: 10, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
              <MessageCircle size={18} />
              Gabung Discord
            </button>
          </a>
          <a href="https://t.me/+_azyX2h9oFhmNjNl" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
            <button style={{ fontFamily: LP.sans, background: LP.surface, color: LP.text, fontWeight: 600, padding: '14px 24px', fontSize: 13, borderRadius: 10, border: `1px solid ${LP.border}`, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Send size={18} />
              Telegram Channel
            </button>
          </a>
        </div>
        <div style={{ fontFamily: LP.mono, fontSize: 11, color: LP.muted, marginTop: 16 }}>
          Gratis · Aktif setiap hari{discord ? ` · ${discord.member.toLocaleString('id-ID')} member` : ''}
        </div>
      </div>
    </section>
  );
}

function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  const { ref: refTmHdr, animStyle: tmHdrStyle } = useFadeUp();
  const [cur, setCur] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const total = testimonials.length;
  const perView = isMobile ? 1 : 3;
  const maxIdx = Math.max(0, total - perView);
  const avgRating = total ? (testimonials.reduce((a: number, t: any) => a + (t.bintang || t.rating || 5), 0) / total).toFixed(1) : '5.0';

  React.useEffect(() => {
    if (paused || total <= perView) return;
    const t = setInterval(() => setCur(c => c >= maxIdx ? 0 : c + 1), 3500);
    return () => clearInterval(t);
  }, [paused, total, perView, maxIdx]);

  return (
    <section style={{ padding: isMobile ? '48px 0' : '72px 0', background: LP.surface, borderTop: `1px solid ${LP.border}`, borderBottom: `1px solid ${LP.border}` }}>
      <div ref={refTmHdr} style={{ ...tmHdrStyle, textAlign: 'center' as const, marginBottom: isMobile ? 28 : 40, padding: '0 24px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: LP.primaryTint, padding: '5px 16px', borderRadius: 20, marginBottom: 16 }}>
          <Star size={13} fill={LP.primary} color={LP.primary} />
          <span style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 10, letterSpacing: 1.5 }}>APA KATA MEMBER KAMI</span>
        </div>
        <h2 style={{ fontSize: isMobile ? 26 : 40, fontWeight: 800, letterSpacing: -1, margin: '0 0 12px', color: LP.text }}>
          Bukan sekadar klaim. Bukti nyata dari member.
        </h2>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 2 }}>{[1,2,3,4,5].map(s => <Star key={s} size={16} fill={LP.primary} color={LP.primary} />)}</div>
          <span style={{ fontFamily: LP.mono, fontWeight: 700, color: LP.primary, fontSize: 15 }}>{avgRating}</span>
          <span style={{ color: LP.muted, fontSize: 13 }}>· {total} ulasan</span>
        </div>
      </div>

      <div style={{ position: 'relative' }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div style={{ overflow: 'hidden', padding: isMobile ? '12px 24px' : '12px 60px' }}>
          <div style={{ display: 'flex', gap: 16, transition: 'transform 0.6s cubic-bezier(0.25,0.46,0.45,0.94)', transform: `translateX(calc(-${cur} * ${isMobile ? 'calc(100% + 16px)' : 'calc(33.333% + 5.5px)'}))` }}>
            {testimonials.map((t: any) => {
              const stars = t.bintang || t.rating || 5;
              return (
                <div key={t.id} style={{ flexShrink: 0, width: isMobile ? '100%' : 'calc(33.333% - 11px)', background: LP.bg, border: `1px solid ${LP.border}`, borderRadius: LP.radius, padding: '24px 22px', display: 'flex', flexDirection: 'column' as const, gap: 16, minHeight: 260, boxShadow: LP.shadowSm }}>
                  <div style={{ display: 'flex', gap: 3 }}>
                    {[1,2,3,4,5].map(s => <Star key={s} size={13} fill={stars >= s ? LP.primary : 'none'} color={stars >= s ? LP.primary : LP.border} />)}
                  </div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.75, color: LP.text, margin: 0, flex: 1, display: '-webkit-box', WebkitLineClamp: 6, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>
                    "{t.ulasan || t.teks || t.content || ''}"
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 14, borderTop: `1px solid ${LP.border}` }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: LP.primaryTint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: LP.primary, flexShrink: 0 }}>
                      {(t.nama || t.nama_akun || '?')[0]?.toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const, color: LP.text }}>{t.nama || t.nama_akun}</div>
                      <div style={{ fontFamily: LP.mono, fontSize: 9, color: LP.primary, marginTop: 3, letterSpacing: 0.5 }}>
                        {(t.kelas || t.tier || 'Member').replace('SMC ', '').replace(' Mentorship', '').toUpperCase()}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {total > perView && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 24 }}>
            {Array.from({ length: maxIdx + 1 }).map((_, i) => (
              <button key={i} onClick={() => setCur(i)}
                style={{ width: cur === i ? 22 : 6, height: 6, borderRadius: 4, background: cur === i ? LP.primary : LP.border, border: 'none', cursor: 'pointer', padding: 0 }} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}


export function BuktiHasil() {
  const [entries, setEntries] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);

  React.useEffect(() => {
    (async () => {
      try {
        const [
          { data: members },
          { data: journals },
          { data: settings },
        ] = await Promise.all([
          supabase.from('members').select('id,nama,tier'),
          tradeAkunUtama(supabase, k => supabase.from('trading_journals').select('member_id,hasil,pnl' + k)),
          supabase.from('journal_settings').select('member_id,equity_awal'),
        ]);

        if (!journals || journals.length === 0) { setLoading(false); return; }

        const memberMap: Record<string, { nama: string; tier: string }> = {};
        (members || []).forEach((m: any) => {
          memberMap[m.id] = { nama: m.nama || 'Anon', tier: m.tier || 'trial' };
        });

        const eqMap: Record<string, number> = {};
        (settings || []).forEach((s: any) => { eqMap[s.member_id] = s.equity_awal || 10000; });

        const agg: Record<string, { tp: number; sl: number; total: number; pnl: number }> = {};
        journals.forEach((j: any) => {
          const mid = j.member_id;
          if (!mid) return;
          if (!agg[mid]) agg[mid] = { tp: 0, sl: 0, total: 0, pnl: 0 };
          agg[mid].total++;
          agg[mid].pnl += (j.pnl || 0);
          if (j.hasil === 'Take Profit') agg[mid].tp++;
          if (j.hasil === 'Stop Loss')   agg[mid].sl++;
        });

        const sorted = Object.entries(agg)
          .map(([id, e]) => {
            const ea  = eqMap[id] || 10000;
            const m   = memberMap[id] || { nama: 'Anon', tier: 'trial' };
            const winRate = (e.tp + e.sl) > 0 ? (e.tp / (e.tp + e.sl)) * 100 : 0;
            const gainPct = (e.pnl / ea) * 100;
            return { ...e, ...m, winRate, gainPct };
          })
          .sort((a, b) => b.gainPct - a.gainPct)
          .slice(0, 3);

        setEntries(sorted);
      } catch (e) {
        console.error('[BuktiHasil] error:', e);
      }
      setLoading(false);
    })();
  }, []);

  const { ref: refLb, animStyle: lbStyle } = useFadeUp();
  const { ref: refFeat, animStyle: featStyle } = useFadeUp(150);

  const FEATURES = [
    { title: 'Mentor Review',       desc: 'Review setup & journaling langsung oleh mentor aktif.' },
    { title: 'Live Session',        desc: 'Live market, Q&A, dan pembahasan real time.' },
    { title: 'Active Community',    desc: 'Komunitas trader aktif saling support & sharing.' },
    { title: 'Trade Journal',       desc: 'Bangun kebiasaan journaling & evaluasi setiap trade.' },
    { title: 'Execution Focus',     desc: 'Disiplin eksekusi & risk management yang kuat.' },
    { title: 'Funding Journey',     desc: 'Bimbingan menuju akun funded & payout konsisten.' },
  ];

  if (loading || entries.length === 0) return null;

  return (
    <section style={{ padding: isMobile ? '48px 20px' : '72px 40px', background: LP.surface, borderTop: `1px solid ${LP.border}`, borderBottom: `1px solid ${LP.border}` }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>

        <div ref={refLb} style={{ ...lbStyle, marginBottom: 40 }}>
          <div style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 11, letterSpacing: 1.5, marginBottom: 10 }}>// BUKTI HASIL</div>
          <h2 style={{ fontSize: isMobile ? 26 : 40, fontWeight: 800, letterSpacing: -1, margin: '0 0 12px', color: LP.text }}>Bukan klaim kosong.</h2>
          <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 16, lineHeight: 1.6, maxWidth: 520, margin: '0 0 28px' }}>
            Top performer dari member yang aktif journaling setiap hari — win rate & equity gain riil, bukan testimoni tempelan.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 10 }}>
            {entries.map((e, i) => {
              const wr = Math.round(e.winRate);
              const gainPct: number = e.gainPct;
              const tierKey = (e.tier || 'trial').toLowerCase().replace('smc ', '').replace(' mentorship', '').replace(' 1 on 1', '');
              return (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: isMobile ? '32px 1fr auto auto' : '40px 1fr auto auto', gap: '0 16px', alignItems: 'center', padding: isMobile ? '14px 16px' : '18px 22px', background: LP.bg, border: `1px solid ${LP.border}`, borderRadius: LP.radiusSm, boxShadow: i === 0 ? LP.shadowMd : LP.shadowSm }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: LP.primaryTint, color: LP.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, fontFamily: LP.mono }}>{i + 1}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: isMobile ? 14 : 16, color: LP.text }}>{e.nama.split(' ')[0]}</div>
                    <div style={{ fontFamily: LP.mono, fontSize: 10, color: LP.muted, letterSpacing: 0.5, marginTop: 2 }}>{tierKey.toUpperCase()}</div>
                  </div>
                  <div style={{ textAlign: 'right' as const }}>
                    <div style={{ fontFamily: LP.mono, fontSize: isMobile ? 16 : 20, fontWeight: 700, color: LP.text }}>{wr}%</div>
                    <div style={{ fontFamily: LP.mono, fontSize: 9, color: LP.muted }}>WIN RATE</div>
                  </div>
                  <div style={{ textAlign: 'right' as const }}>
                    <div style={{ fontFamily: LP.mono, fontSize: isMobile ? 16 : 20, fontWeight: 700, color: gainPct >= 0 ? LP.primary : LP.danger }}>{gainPct >= 0 ? '+' : ''}{gainPct.toFixed(1)}%</div>
                    <div style={{ fontFamily: LP.mono, fontSize: 9, color: LP.muted }}>EQUITY GAIN</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div ref={refFeat} style={{ ...featStyle, borderTop: `1px solid ${LP.border}`, paddingTop: 32 }}>
          <h3 style={{ fontSize: isMobile ? 20 : 26, fontWeight: 700, margin: '0 0 20px', color: LP.text }}>Bukan cuma belajar — kamu masuk environment trader aktif.</h3>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 14 }}>
            {FEATURES.map(f => (
              <div key={f.title} style={{ background: LP.bg, border: `1px solid ${LP.border}`, borderRadius: LP.radiusSm, padding: '20px 18px' }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: LP.text, marginBottom: 6 }}>{f.title}</div>
                <div style={{ color: LP.muted, fontSize: 13, lineHeight: 1.55 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}


function FaqSection() {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  const [open, setOpen] = useState(0);
  const { ref: refFaq, animStyle: faqStyle } = useFadeUp();
  return (
    <section ref={refFaq} style={{ ...faqStyle, padding: isMobile ? '40px 20px' : '64px 40px', background: LP.bg, display: isMobile ? 'block' : 'grid', gridTemplateColumns: '340px 1fr', gap: 40, maxWidth: 1200, margin: '0 auto' }}>
      <div>
        <div style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 11, letterSpacing: 0.8 }}>// HELP DESK</div>
        <h2 style={{ fontSize: isMobile ? 22 : 36, letterSpacing: -0.8, lineHeight: 1.15, margin: '14px 0 16px', fontWeight: 800, color: LP.text }}>Pertanyaan yang paling sering muncul.</h2>
        <p style={{ color: LP.muted, fontSize: 14, lineHeight: 1.55 }}>Masih ada yang ngeganjel? Ping admin di Telegram, balasannya rata-rata di bawah 2 jam.</p>
        <a href="https://t.me/+_azyX2h9oFhmNjNl" target="_blank" rel="noreferrer">
          <button style={{ fontFamily: LP.sans, marginTop: 16, padding: '11px 18px', border: `1px solid ${LP.border}`, borderRadius: 8, fontSize: 13, fontWeight: 600, background: LP.surface, color: LP.text, cursor: 'pointer' }}>Tanya Admin →</button>
        </a>
      </div>
      <div style={{ borderTop: `1px solid ${LP.border}` }}>
        {FAQ.map((f, i) => {
          const isOpen = i === open;
          return (
            <div key={i} style={{ borderBottom: `1px solid ${LP.border}` }}>
              <button onClick={() => setOpen(isOpen ? -1 : i)} style={{ width: '100%', textAlign: 'left' as const, padding: '18px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, background: 'none', border: 'none', color: LP.text, cursor: 'pointer' }}>
                <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: -0.2 }}>{f.q}</span>
                <ChevronDown size={18} color={isOpen ? LP.primary : LP.muted} style={{ transition: 'transform .2s', transform: isOpen ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
              </button>
              {isOpen && <div style={{ paddingBottom: 20, color: LP.muted, fontSize: 14, lineHeight: 1.65 }}>{f.a}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CTA() {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  const { ref: refCta, animStyle: ctaStyle } = useFadeUp();

  return (
    <section style={{ padding: isMobile ? '56px 20px' : '96px 40px', background: LP.primary, textAlign: 'center' as const }}>
      <div ref={refCta} style={{ ...ctaStyle, maxWidth: 700, margin: '0 auto' }}>
        <h2 style={{ fontSize: isMobile ? 30 : 52, letterSpacing: -1.5, lineHeight: 1.1, margin: '0 0 24px', fontWeight: 800, color: '#fff' }}>
          Pasar buka Senin pagi. Kamu udah siap, atau masih nebak?
        </h2>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' as const }}>
          <button onClick={() => window.location.href = '/signup?tier=gold'}
            style={{ fontFamily: LP.sans, background: '#fff', color: LP.primary, padding: '16px 28px', fontSize: 14, fontWeight: 700, borderRadius: 10, border: 'none', cursor: 'pointer' }}>
            Mulai dengan Gold →
          </button>
          <button onClick={() => window.location.href = '/signup?tier=trial'}
            style={{ fontFamily: LP.sans, border: '1px solid rgba(255,255,255,0.4)', padding: '16px 28px', fontSize: 14, fontWeight: 600, borderRadius: 10, background: 'transparent', color: '#fff', cursor: 'pointer' }}>
            Coba Trial · Rp 99K
          </button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  const SOCIALS = [
    { label: 'Discord',  href: 'https://discord.gg/d2Tpf6sGMr',           Icon: MessageCircle },
    { label: 'Telegram', href: 'https://t.me/+_azyX2h9oFhmNjNl',          Icon: Send },
    { label: 'TikTok',   href: 'https://www.tiktok.com/@menolakrugi',     Icon: Music2 },
    { label: 'YouTube',  href: 'https://youtube.com/@menolakrugi',        Icon: Youtube },
    { label: 'WhatsApp', href: 'https://wa.me/6281242224939',             Icon: Phone },
  ];
  return (
    <footer style={{ padding: isMobile ? '40px 20px 24px' : '56px 40px 32px', background: LP.surface, borderTop: `1px solid ${LP.border}` }}>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : '1.4fr repeat(3, 1fr)', gap: isMobile ? 24 : 32, marginBottom: 36 }}>
        <div>
          <MRLogo size={36} />
          <div style={{ fontWeight: 800, marginTop: 12, letterSpacing: -0.4, color: LP.text }}>MENOLAK RUGI</div>
          <div style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 11, marginTop: 6, letterSpacing: 0.6 }}>SMC EDUCATION · EST. 2023</div>
          <p style={{ color: LP.muted, fontSize: 13, marginTop: 14, maxWidth: 280, lineHeight: 1.55 }}>Belajar Smart Money Concept tanpa ribet — sampai konsisten, bukan sampai materi habis.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' as const }}>
            {SOCIALS.map(s => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 8, border: `1px solid ${LP.border}`, color: LP.muted, transition: 'color .15s, border-color .15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = LP.primary as string; (e.currentTarget as HTMLElement).style.borderColor = LP.primary as string; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = LP.muted as string; (e.currentTarget as HTMLElement).style.borderColor = LP.border as string; }}>
                <s.Icon size={16} />
              </a>
            ))}
          </div>
        </div>
        {[
          { h: 'KELAS', links: [
            { l: 'Trial',    href: '/signup?tier=trial' },
            { l: 'Bronze',   href: '/signup?tier=bronze' },
            { l: 'Gold',     href: '/signup?tier=gold' },
            { l: 'Platinum', href: '/signup?tier=platinum' },
          ]},
          { h: 'BELAJAR', links: [
            { l: 'Kurikulum',   href: '/pricing-kelas#kurikulum' },
            { l: 'Panduan',     href: '/panduan' },
            { l: 'Rules Prop Firm', href: '/panduan-propfirm' },
            { l: 'Komunitas',   href: 'https://discord.gg/d2Tpf6sGMr' },
            { l: 'Kalender',    href: '/calendar' },
            { l: 'Partnership', href: '/partnership' },
          ]},
          { h: 'BANTUAN', links: [
            { l: 'FAQ',               href: '/#faq' },
            { l: 'Kontak Admin (WA)', href: 'https://wa.me/6281242224939' },
            { l: 'Telegram Channel',  href: 'https://t.me/+_azyX2h9oFhmNjNl' },
            { l: 'YouTube',           href: 'https://youtube.com/@menolakrugi' },
          ]},
        ].map(c => (
          <div key={c.h}>
            <div style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 10, letterSpacing: 0.8, marginBottom: 12 }}>{c.h}</div>
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
              {c.links.map(item => (
                <a key={item.l} href={item.href} target={item.href.startsWith('http') ? '_blank' : '_self'} rel="noopener noreferrer"
                  style={{ fontSize: 14, color: LP.muted, textDecoration: 'none', transition: 'color .15s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = LP.primary as string}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = LP.muted as string}>
                  {item.l}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: LP.mono, display: 'flex', justifyContent: 'space-between', paddingTop: 20, borderTop: `1px solid ${LP.border}`, color: LP.muted, fontSize: 11, flexWrap: 'wrap' as const, gap: 8 }}>
        <span>© 2026 Menolak Rugi · All rights reserved</span>
        <span>Trading mengandung risiko. Past performance ≠ future result.</span>
        <span>WA: 6281242224939</span>
      </div>
    </footer>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function LandingPage() {
  const { testimonials } = useApprovedTestimonials(12);
  const { preview }      = useLandingPreview();

  // Landing selalu bertema malam dengan latar video black hole (di belakang seluruh halaman).

  const heroVideoId = preview?.yt_url
    ? (preview.yt_url.match(/(?:youtu\.be\/|[?&]v=)([^&?/\s]+)/)?.[1] ?? null)
    : null;

  return (
    <div className="mr-light-v2 mr-landing-malam" data-landing="malam" style={{ fontFamily: LP.sans, color: LP.text, background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', overflowX: 'hidden', position: 'relative' }}>
      {/* Latar video black hole, diam di belakang seluruh halaman. */}
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <LatarCahaya video="blackhole" redup="ringan" />
      </div>
      <div style={{ position: 'relative', zIndex: 1 }}>
      <style>{NAV_CSS + `
        .mr-curriculum-grid { grid-template-columns: 1fr 1fr; }
        @media (max-width: 767px) {
          .mr-hero-h1 { font-size: 38px !important; letter-spacing: -1.5px !important; line-height: 1.08 !important; }
          .mr-curriculum-grid { grid-template-columns: 1fr !important; }
        }
        @keyframes mr-fadeup {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes mr-fadein {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .mr-anim-badge { animation: mr-fadein  0.4s ease both; }
        .mr-anim-h1-1  { animation: mr-fadeup  0.6s ease 0.12s both; }
        .mr-anim-h1-2  { animation: mr-fadeup  0.6s ease 0.24s both; }
        .mr-anim-desc  { animation: mr-fadeup  0.6s ease 0.58s both; }
        .mr-anim-cta   { animation: mr-fadeup  0.6s ease 0.68s both; }
        @keyframes mr-blink { 0%,49%{opacity:1}50%,100%{opacity:0} }
        .mr-blink { animation: mr-blink 1s steps(1) infinite; }
      `}</style>

      <NavBar />

      {/* 3 — Hero */}
      <Hero malam />

      {/* 4.2 — Hero preview (video/chart) */}
      <HeroPreview videoId={heroVideoId} />

      {/* 4.3 — Sertifikat member (pita berjalan), tepat di bawah video */}
      <SertifikatMember />

      <BuktiHasil />

      {/* 7 — Komunitas */}
      <Komunitas />

      {/* 9 — Testimonial */}
      {testimonials.length > 0 && <Testimonials testimonials={testimonials} />}

      {/* 11 — FAQ */}
      <FaqSection />

      {/* 12 — CTA */}
      <CTA />

      {/* 13 — Footer */}
      <Footer />
      </div>
    </div>
  );
}
