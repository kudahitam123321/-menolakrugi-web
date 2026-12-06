// src/pages/KomunitasPage.tsx — /komunitas: semua kanal komunitas Menolak Rugi.
// Tema malam & menu sama dengan landing; jumlah member Discord diambil live (useDiscordStat).
import React from 'react';
import LatarCahaya from '../components/LatarCahaya';
import { NavBar, NAV_CSS, SertifikatMember, BuktiHasil, Footer } from './LandingPage';
import { useDiscordStat, DISCORD_URL } from '../hooks/useDiscordStat';
import { WA_URL, WA_NUMBER } from '../constants';

const LP = {
  surface: 'var(--lp-surface)',
  text:    'var(--lp-text)',
  muted:   'var(--lp-muted)',
  border:  'var(--lp-border)',
  primary: 'var(--lp-primary)',
  sans: '"Geist",system-ui,sans-serif',
  mono: '"Geist Mono",monospace',
};

const DISCORD_BLUE = '#5865F2';

const IKON = {
  discord: 'M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.004.028.017.057.04.074a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.995a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z',
  telegram: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
  tiktok: 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.16 8.16 0 0 0 4.77 1.52V6.76a4.85 4.85 0 0 1-1-.07z',
  youtube: 'M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z',
  whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z',
};

function Ikon({ d, color, size = 26 }: { d: string; color: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden><path d={d} /></svg>;
}

const waTampil = `+62 ${WA_NUMBER.slice(1, 4)}-${WA_NUMBER.slice(4, 8)}-${WA_NUMBER.slice(8)}`;

const KANAL = [
  { id: 'telegram', nama: 'Telegram', label: 'Channel pengumuman', desc: 'Update cepat, pengumuman, dan info jadwal live supaya tidak ketinggalan.', href: 'https://t.me/+_azyX2h9oFhmNjNl', cta: 'Join channel', color: '#229ED9', ikon: IKON.telegram },
  { id: 'youtube', nama: 'YouTube', label: '@menolakrugi', desc: 'Video tutorial SMC, replay analisa, dan pembahasan setup.', href: 'https://youtube.com/@menolakrugi', cta: 'Subscribe', color: '#FF3B3B', ikon: IKON.youtube },
  { id: 'tiktok', nama: 'TikTok', label: '@menolakrugi', desc: 'Konten singkat edukasi SMC, analisa market, dan tips psikologi trading.', href: 'https://www.tiktok.com/@menolakrugi', cta: 'Follow', color: '#ff2d6f', ikon: IKON.tiktok },
  { id: 'whatsapp', nama: 'WhatsApp Admin', label: waTampil, desc: 'Pertanyaan membership, kendala akses, atau info kelas langsung ke admin.', href: WA_URL, cta: 'Chat admin', color: '#25D366', ikon: IKON.whatsapp },
];

const ISI_DISCORD = [
  'Diskusi market harian bareng member & mentor',
  'Tanya jawab langsung ke mentor',
  'Share setup dan jurnal untuk dievaluasi',
  'Notifikasi jadwal live trading',
];

function useIsMobile() {
  const [m, setM] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setM(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return m;
}

function KartuDiscord({ isMobile }: { isMobile: boolean }) {
  const stat = useDiscordStat();
  const [hover, setHover] = React.useState(false);
  return (
    <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr', gap: isMobile ? 20 : 32, textDecoration: 'none',
        padding: isMobile ? 22 : 32, borderRadius: 18, color: LP.text,
        background: `linear-gradient(135deg, ${DISCORD_BLUE}2e, rgba(2,6,23,0.72) 65%)`,
        border: `1px solid ${hover ? DISCORD_BLUE : `${DISCORD_BLUE}55`}`,
        boxShadow: hover ? `0 12px 40px ${DISCORD_BLUE}33` : 'none',
        backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        transition: 'border-color .2s, box-shadow .2s, transform .2s', transform: hover ? 'translateY(-2px)' : 'none',
      }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, background: `${DISCORD_BLUE}26`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Ikon d={IKON.discord} color={DISCORD_BLUE} size={30} />
          </div>
          <div>
            <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1.2, color: '#a5b4fc', fontWeight: 700 }}>KOMUNITAS UTAMA</div>
            <div style={{ fontSize: isMobile ? 22 : 26, fontWeight: 800, letterSpacing: -0.5 }}>Discord Menolak Rugi</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' as const }}>
          <span style={{ fontFamily: LP.mono, fontSize: 12, padding: '6px 12px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', border: `1px solid ${LP.border}` }}>
            <b style={{ color: '#fff' }}>{stat ? stat.member.toLocaleString('id-ID') : '…'}</b> member
          </span>
        </div>
        <div style={{ marginTop: 22, display: 'inline-flex', alignItems: 'center', gap: 8, background: DISCORD_BLUE, color: '#fff', fontWeight: 700, fontSize: 14, padding: '12px 22px', borderRadius: 10 }}>
          Gabung Discord gratis →
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
        {ISI_DISCORD.map((t) => (
          <div key={t} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, color: LP.text, lineHeight: 1.5 }}>
            <span style={{ color: '#a5b4fc', flexShrink: 0 }}>✓</span>{t}
          </div>
        ))}
      </div>
    </a>
  );
}

function KartuKanal({ k }: { k: typeof KANAL[number] }) {
  const [hover, setHover] = React.useState(false);
  return (
    <a href={k.href} target="_blank" rel="noopener noreferrer"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', flexDirection: 'column', gap: 12, padding: 20, borderRadius: 14, textDecoration: 'none', color: LP.text,
        background: 'rgba(2,6,23,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        border: `1px solid ${hover ? `${k.color}99` : LP.border}`,
        transition: 'border-color .2s, transform .2s', transform: hover ? 'translateY(-2px)' : 'none',
      }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 42, height: 42, borderRadius: 11, background: `${k.color}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Ikon d={k.ikon} color={k.color} size={22} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{k.nama}</div>
          <div style={{ fontFamily: LP.mono, fontSize: 11, color: LP.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.label}</div>
        </div>
      </div>
      <div style={{ fontSize: 13, color: LP.muted, lineHeight: 1.55, flex: 1 }}>{k.desc}</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: hover ? k.color : LP.text, transition: 'color .2s' }}>{k.cta} →</div>
    </a>
  );
}

export default function KomunitasPage() {
  const isMobile = useIsMobile();
  const stat = useDiscordStat();
  const pad = isMobile ? '0 16px' : '0 40px';

  return (
    <div className="mr-light-v2 mr-landing-malam" style={{ fontFamily: LP.sans, color: LP.text, background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', position: 'relative', overflowX: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <LatarCahaya video="blackhole" redup="kuat" />
      </div>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <style>{NAV_CSS}</style>
        <NavBar aktif="KOMUNITAS" />

        {/* Hero */}
        <section style={{ textAlign: 'center' as const, padding: isMobile ? '48px 20px 28px' : '80px 40px 40px' }}>
          <div style={{ fontFamily: LP.mono, color: '#4ade80', fontSize: 11, letterSpacing: 2, marginBottom: 14 }}>// KOMUNITAS MENOLAK RUGI</div>
          <h1 style={{ fontSize: isMobile ? 32 : 54, fontWeight: 800, letterSpacing: isMobile ? -1 : -2, lineHeight: 1.08, margin: 0 }}>
            Belajar lebih cepat<br /><span style={{ color: '#4ade80' }}>di dalam komunitas.</span>
          </h1>
          <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 17, lineHeight: 1.65, maxWidth: 560, margin: '16px auto 0' }}>
            {stat ? `${stat.member.toLocaleString('id-ID')} trader` : 'Ratusan trader'} sudah gabung untuk diskusi market, tanya mentor, dan saling evaluasi jurnal. Gratis, tinggal masuk.
          </p>
        </section>

        {/* Kanal */}
        <section style={{ maxWidth: 1000, margin: '0 auto', padding: pad }}>
          <KartuDiscord isMobile={isMobile} />
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)', gap: isMobile ? 12 : 16, marginTop: isMobile ? 12 : 16 }}>
            {KANAL.map((k) => <KartuKanal key={k.id} k={k} />)}
          </div>
        </section>

        <div style={{ height: isMobile ? 24 : 40 }} />
        <SertifikatMember />
        <BuktiHasil />

        {/* CTA */}
        <section style={{ maxWidth: 1000, margin: '0 auto', padding: isMobile ? '40px 16px 56px' : '56px 40px 80px' }}>
          <div style={{ textAlign: 'center' as const, padding: isMobile ? '28px 20px' : '40px', borderRadius: 18, background: 'linear-gradient(135deg, rgba(22,163,74,0.18), rgba(2,6,23,0.7) 70%)', border: '1px solid rgba(74,222,128,0.3)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
            <div style={{ fontFamily: LP.mono, color: '#4ade80', fontSize: 11, letterSpacing: 1.5, marginBottom: 10 }}>// MAU DIBIMBING LEBIH DALAM?</div>
            <h2 style={{ fontSize: isMobile ? 22 : 30, fontWeight: 800, letterSpacing: -0.6, margin: '0 0 10px' }}>Masuk kelas mentoring Menolak Rugi</h2>
            <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 15, lineHeight: 1.6, margin: '0 auto 24px', maxWidth: 520 }}>
              Materi SMC terstruktur, koreksi jurnal, dan sesi 1 on 1 dengan mentor. Mulai dari Trial dulu kalau mau coba.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexDirection: isMobile ? 'column' as const : 'row' as const }}>
              <a href="/signup?tier=trial" style={{ textDecoration: 'none', background: LP.primary, color: '#fff', fontWeight: 700, fontSize: 14, padding: '13px 24px', borderRadius: 10 }}>Coba Trial · Rp 99K →</a>
              <a href="/pricing-kelas" style={{ textDecoration: 'none', color: LP.text, fontWeight: 600, fontSize: 14, padding: '13px 24px', borderRadius: 10, border: `1px solid ${LP.border}`, background: 'rgba(255,255,255,0.04)' }}>Lihat semua kelas</a>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
}
