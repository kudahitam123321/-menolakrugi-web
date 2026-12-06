// pages/PricingIndikatorPage.tsx — Halaman pricing Indikator SMC
// URL: /pricing-indikator
// Dipindah dari komponen ProductPreview ("Preview Platform") di LandingPage.tsx

import React from 'react';
import LatarCahaya from '../components/LatarCahaya';
import BadgeTradingView from '../components/BadgeTradingView';
import { useLandingPreview, useProdukIndikator, useProdukDijual, usePromoEvent } from '../hooks';
import { RiwayatDataCard, TabelPerbandingan, versiDari } from '../components/IndikatorPerbandingan';
import { fmtTanggalRilis, sisaWaktu, paketDariProduk, labelPromo, terbaruDari, type PaketProduk } from '../lib/indikatorV5';
import type { LandingPreviewConfig } from '../hooks';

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

const KURS_USD = 18000; // Rp per 1 USD — dipakai buat estimasi harga USD di kartu pricing

function paketDariConfig(config: LandingPreviewConfig): PaketProduk[] {
  return [
    { nama: config.plan1_nama, harga_asli: config.plan1_harga_asli, diskon: config.plan1_diskon, key: 'bulanan' },
    { nama: config.plan2_nama, harga_asli: config.plan2_harga_asli, diskon: config.plan2_diskon, key: 'tahunan' },
    { nama: config.plan3_nama, harga_asli: config.plan3_harga_asli, diskon: config.plan3_diskon, key: 'lifetime' },
  ];
}

function ProductPreview({ paket, preorder, produkId, judul, badge, promo, intro = true }: {
  paket: PaketProduk[]; preorder: boolean; produkId?: string; judul?: string; badge?: string; promo?: string; intro?: boolean;
}) {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n);

  // Satu paket saja (mis. v5 hanya Lifetime) → kartu itu yang ditonjolkan.
  const plans = paket.map((p) => ({ ...p, featured: paket.length === 1 || p.key === 'tahunan' }));
  const kolom = Math.min(Math.max(plans.length, 1), 3);

  return (
    <section style={{ background: LP.bg, padding: preorder || !intro ? (isMobile ? '8px 20px 40px' : '8px 40px 56px') : (isMobile ? '48px 20px' : '72px 40px') }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        {judul && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' as const, marginBottom: 24, paddingTop: 8, borderTop: `1px solid ${LP.border}` }}>
            <h2 style={{ fontSize: isMobile ? 20 : 26, letterSpacing: -0.5, fontWeight: 800, color: LP.text, margin: '16px 0 0' }}>{judul}</h2>
            {badge && (
              <span style={{ marginTop: 16, background: LP.primary, color: '#fff', padding: '4px 10px', fontSize: 10, letterSpacing: 0.8, fontWeight: 700, borderRadius: 20, fontFamily: LP.mono }}>{badge}</span>
            )}
            <span style={{ marginTop: 16 }}><BadgeTradingView nama={judul} gelap /></span>
            {promo && (
              <span style={{ marginTop: 16, background: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.4)', padding: '3px 10px', fontSize: 10, letterSpacing: 0.8, fontWeight: 700, borderRadius: 20, fontFamily: LP.mono }}>{promo}</span>
            )}
          </div>
        )}
        {!intro ? null : preorder ? (
          <div style={{ textAlign: 'center' as const, marginBottom: 28, fontFamily: LP.mono, color: LP.primary, fontSize: 11, letterSpacing: 1 }}>// PRE-ORDER · HARGA EARLY-BIRD</div>
        ) : (
        <div style={{ textAlign: 'center' as const, marginBottom: 32 }}>
          <div style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 11, letterSpacing: 0.8 }}>// PREVIEW PLATFORM</div>
          <h2 style={{ fontSize: isMobile ? 24 : 40, letterSpacing: -1, lineHeight: 1.15, margin: '14px 0 12px', fontWeight: 800, color: LP.text }}>
            Belum Paham SMC? Tidak Masalah.
          </h2>
          <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 16, lineHeight: 1.6, margin: '0 auto', maxWidth: 560 }}>
            Indikator ini membantu Anda membaca struktur market dengan lebih mudah.{' '}
            <span style={{ color: LP.primary, fontWeight: 600 }}>Benefit untuk langganan tahunan dan lifetime: akses ke Discord private Menolak Rugi.</span>
          </p>
        </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : `repeat(${kolom}, 1fr)`, ...(kolom === 1 ? { maxWidth: 380, margin: '0 auto' } : {}), gap: 16 }}>
          {plans.map((plan) => {
            const hargaDiskon = plan.diskon > 0 ? Math.round(plan.harga_asli * (1 - plan.diskon / 100)) : plan.harga_asli;
            const hemat = plan.harga_asli - hargaDiskon;
            return (
              <div key={plan.key} style={{
                borderRadius: LP.radius, padding: '26px 22px', background: LP.surface,
                border: plan.featured ? `2px solid ${LP.primary}` : `1px solid ${LP.border}`,
                boxShadow: plan.featured ? LP.shadowMd : LP.shadowSm,
                display: 'flex', flexDirection: 'column' as const, position: 'relative',
              }}>
                {(plan.featured || (preorder && plan.diskon > 0)) && (
                  <div style={{ position: 'absolute', top: -12, left: 20, display: 'flex', gap: 6 }}>
                    {plan.featured && (
                      <span style={{ background: LP.primary, color: '#fff', padding: '4px 12px', fontSize: 10, letterSpacing: 0.6, fontWeight: 700, borderRadius: 20 }}>{paket.length === 1 ? 'SEKALI BAYAR, SELAMANYA' : 'PALING POPULER'}</span>
                    )}
                    {preorder && plan.diskon > 0 && (
                      <span style={{ background: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.4)', padding: '3px 10px', fontSize: 10, letterSpacing: 0.6, fontWeight: 700, borderRadius: 20 }}>EARLY-BIRD -{plan.diskon}%</span>
                    )}
                  </div>
                )}
                <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 16, marginTop: (plan.featured || (preorder && plan.diskon > 0)) ? 8 : 0, color: LP.text }}>{plan.nama}</div>
                <div style={{ marginBottom: 4 }}>
                  {plan.diskon > 0 && (
                    <div style={{ fontFamily: LP.mono, fontSize: 12, color: LP.muted, marginBottom: 4 }}><s>Rp {fmt(plan.harga_asli)}</s></div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                    <span style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 14 }}>Rp</span>
                    <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1, lineHeight: 1, color: LP.text }}>{fmt(hargaDiskon)}</span>
                  </div>
                  <div style={{ fontFamily: LP.mono, fontSize: 11, color: LP.muted, marginTop: 2 }}>≈ ${(hargaDiskon / KURS_USD).toFixed(2)}</div>
                  {plan.diskon > 0 && (
                    <div style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 11, marginTop: 6, background: LP.primaryTint, display: 'inline-block', padding: '2px 8px', borderRadius: 4 }}>
                      Hemat {plan.diskon}% · Rp {fmt(hemat)}
                    </div>
                  )}
                </div>
                {preorder && (
                  <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0 0', fontSize: 13, color: LP.muted, lineHeight: 1.9 }}>
                    {['v4.3 langsung hari ini', 'v5 otomatis saat rilis', ...(plan.key !== 'bulanan' ? ['Discord private Menolak Rugi'] : [])].map((t) => (
                      <li key={t}><span style={{ color: LP.primary, fontWeight: 700 }}>✓</span> {t}</li>
                    ))}
                  </ul>
                )}
                <div style={{ flex: 1 }} />
                <button
                  onClick={() => { window.location.href = produkId ? `/bayar?produk=${produkId}&plan=${plan.key}` : `/bayar?plan=${plan.key}`; }}
                  style={{
                    marginTop: 24, fontFamily: LP.sans, padding: '13px 0', fontSize: 13, fontWeight: 700, width: '100%', cursor: 'pointer', borderRadius: 8,
                    background: plan.featured ? LP.primary : 'transparent',
                    color: plan.featured ? '#fff' : LP.primary,
                    border: plan.featured ? 'none' : `1px solid ${LP.primary}`,
                  }}>
                  {preorder ? 'Pre-order' : 'Pilih'} {plan.nama} →
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const LANGKAH_PEMBELIAN = [
  { judul: 'Pilih Plan Indikator', desc: 'Pilih paket Bulanan, Tahunan, atau Lifetime sesuai kebutuhanmu.' },
  { judul: 'Isi Data Diri & Bayar', desc: 'Isi nama, email, nomor WhatsApp, lalu pilih metode pembayaran dan transfer sesuai nominal yang tertera.' },
  { judul: 'Konfirmasi via WhatsApp', desc: 'Setelah submit, kirim bukti transfer ke admin lewat tombol konfirmasi WhatsApp yang muncul.' },
  { judul: 'Verifikasi Admin', desc: 'Admin memeriksa dan memverifikasi pembayaranmu.' },
  { judul: 'Terima Link Indikator', desc: 'Admin mengirim link indikator ke WhatsApp kamu setelah pembayaran terverifikasi.' },
  { judul: 'Pasang & Mulai Pakai', desc: 'Buka link di TradingView, lalu tambahkan indikator ke chart XAUUSD M5.' },
];

function LangkahPembelian({ preorder }: { preorder: boolean }) {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  return (
    <section style={{ background: LP.surface, borderTop: `1px solid ${LP.border}`, padding: isMobile ? '48px 20px' : '72px 40px' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div style={{ textAlign: 'center' as const, marginBottom: 32 }}>
          <div style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 11, letterSpacing: 0.8 }}>// CARA PEMBELIAN</div>
          <h3 style={{ fontSize: isMobile ? 20 : 26, fontWeight: 800, margin: '10px 0 0', color: LP.text }}>Gampang, Cuma 6 Langkah</h3>
        </div>
        <div>
          {LANGKAH_PEMBELIAN.map((step, i) => (
            <div key={step.judul} style={{ display: 'flex', gap: 16, position: 'relative' as const, paddingBottom: i < LANGKAH_PEMBELIAN.length - 1 ? 24 : 0 }}>
              {i < LANGKAH_PEMBELIAN.length - 1 && (
                <div style={{ position: 'absolute', left: 15, top: 34, bottom: 0, width: 2, background: LP.border }} />
              )}
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: LP.primaryTint, color: LP.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0, zIndex: 1, fontFamily: LP.mono }}>
                {i + 1}
              </div>
              <div style={{ paddingBottom: 4 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: LP.text, marginBottom: 4 }}>{step.judul}</div>
                <div style={{ color: LP.muted, fontSize: 13, lineHeight: 1.6 }}>
                  {step.desc}
                  {i === 4 && preorder && (
                    <>{' '}<b style={{ color: LP.text }}>Pre-order: link v4.3 dikirim sekarang, link v5 dikirim saat rilis.</b></>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return isMobile;
}

const ORANYE = '#d97706';

function StripPemilikLama({ tanggalRilis }: { tanggalRilis: Date | null }) {
  const isMobile = useIsMobile();
  return (
    <div style={{ padding: isMobile ? '20px 20px 0' : '24px 40px 0' }}>
      <div style={{
        maxWidth: 900, margin: '0 auto', padding: '14px 18px', borderRadius: 14, fontSize: 14, lineHeight: 1.5, color: LP.text,
        background: 'linear-gradient(90deg,rgba(22,163,74,.10),rgba(22,163,74,.04))', border: '1px solid rgba(22,163,74,.35)',
      }}>
        ✅ <b style={{ color: 'var(--lp-primary-hover)' }}>Sudah pakai v4.3 &amp; masih aktif?</b> Kamu otomatis dapat v5 <b style={{ color: 'var(--lp-primary-hover)' }}>gratis</b> saat rilis {fmtTanggalRilis(tanggalRilis)} — tidak perlu beli lagi.
      </div>
    </div>
  );
}

function HitungMundur({ tanggalRilis }: { tanggalRilis: Date | null }) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const sisa = tanggalRilis ? sisaWaktu(tanggalRilis, now) : null;
  if (!sisa) {
    return <div style={{ marginTop: 18, fontFamily: LP.mono, fontSize: 13, fontWeight: 700, color: ORANYE }}>Segera rilis</div>;
  }
  const kotak: [number, string][] = [[sisa.hari, 'HARI'], [sisa.jam, 'JAM'], [sisa.menit, 'MENIT'], [sisa.detik, 'DETIK']];
  return (
    <>
      <div style={{ display: 'inline-flex', gap: 8, marginTop: 18 }}>
        {kotak.map(([v, l]) => (
          <div key={l} style={{ background: LP.text, color: '#fff', borderRadius: 10, padding: '8px 10px', minWidth: 58, textAlign: 'center' as const }}>
            <b data-cd={l} style={{ display: 'block', fontSize: 20, letterSpacing: -0.5 }}>{String(v).padStart(2, '0')}</b>
            <span style={{ fontFamily: LP.mono, fontSize: 9, opacity: 0.7 }}>{l}</span>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: LP.mono, fontSize: 11, color: LP.muted, marginTop: 8 }}>
        Harga early-bird berakhir saat rilis · {fmtTanggalRilis(tanggalRilis)}
      </div>
    </>
  );
}

function HeroV5({ preorder, tanggalRilis }: { preorder: boolean; tanggalRilis: Date | null }) {
  const isMobile = useIsMobile();
  return (
    <section style={{ textAlign: 'center' as const, padding: isMobile ? '36px 20px 8px' : '48px 40px 12px' }}>
      <div style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 11, letterSpacing: 1 }}>
        // SMC BY MENOLAKRUGI · VERSI 5{preorder && <> · <span style={{ color: ORANYE }}>COMING SOON</span></>}
      </div>
      <h1 style={{ fontSize: isMobile ? 26 : 40, letterSpacing: -1, lineHeight: 1.15, margin: '12px auto 0', fontWeight: 800, color: LP.text, maxWidth: 760 }}>
        Bukan cuma baca struktur — langsung tahu kapan entry.
      </h1>
      {!preorder && (
        <div style={{ marginTop: 14 }}><BadgeTradingView nama="v5" besar gelap /></div>
      )}
      {preorder && (
        <>
          <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 16, lineHeight: 1.6, margin: '12px auto 0', maxWidth: 560 }}>
            Pre-order sekarang dengan harga early-bird. <b style={{ color: LP.text }}>Langsung dapat v4.3 hari ini</b>, lalu otomatis upgrade ke v5 saat rilis.
          </p>
          <HitungMundur tanggalRilis={tanggalRilis} />
        </>
      )}
    </section>
  );
}

const IKON = {
  setup: <path d="M3 17l6-6 4 4 8-8M14 7h7v7" />,
  label: <><path d="M20 12l-8 8-9-9V3h8z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
  lot: <><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h8" /></>,
  alarm: <><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 01-3.4 0" /></>,
};
const FITUR_V5: { ikon: keyof typeof IKON; judul: string; desc: React.ReactNode }[] = [
  { ikon: 'setup', judul: '3 Setup Otomatis', desc: 'Follow Trend, Counter Trend, dan SCOB POI — entry, SL & TP langsung tergambar di chart.' },
  { ikon: 'label', judul: 'Label Order Siap Pasang', desc: <><span style={{ fontFamily: LP.mono, fontSize: 11, color: LP.text }}>📌 SELL LIMIT · SL · TP 3R</span> lengkap jam WITA, otomatis ✅ Terisi / ✖ Batal.</> },
  { ikon: 'lot', judul: 'Kalkulator Lot Otomatis', desc: 'Isi saldo, leverage & risk % — lot muncul di label dan alarm, ada peringatan margin.' },
  { ikon: 'alarm', judul: 'Alarm Lengkap ke HP', desc: 'Saat limit dipasang, terisi, digeser, atau dibatalkan — lengkap dengan alasannya.' },
];

function FiturV5() {
  const isMobile = useIsMobile();
  return (
    <section style={{ padding: isMobile ? '24px 20px 20px' : '28px 40px 24px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        {FITUR_V5.map((f) => (
          <div key={f.judul} style={{ border: `1px solid ${LP.border}`, borderRadius: 14, padding: 18, background: LP.surface, boxShadow: LP.shadowSm }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: LP.primaryTint, color: LP.primary, display: 'grid', placeItems: 'center', marginBottom: 12 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">{IKON[f.ikon]}</svg>
            </div>
            <div style={{ fontWeight: 700, fontSize: 14, color: LP.text, marginBottom: 6 }}>{f.judul}</div>
            <div style={{ fontSize: 12, color: LP.muted, lineHeight: 1.5 }}>{f.desc}</div>
          </div>
        ))}
      </div>
      <div style={{ maxWidth: 900, margin: '12px auto 0', fontFamily: LP.mono, fontSize: 11, color: LP.muted, textAlign: 'center' as const }}>
        Dioptimalkan untuk XAUUSD timeframe M5.
      </div>
    </section>
  );
}





export default function PricingIndikatorPage() {
  const { preview } = useLandingPreview();
  const { preorder, tanggalRilis } = useProdukIndikator();
  const { produk: dijual } = useProdukDijual();
  const { event } = usePromoEvent();
  const now = new Date();
  const terbaru = terbaruDari(dijual);
  const blokProduk = dijual.filter((p) => paketDariProduk(p, now, event).length > 0);

  return (
    <div className="mr-light-v2 mr-landing-malam" style={{ fontFamily: LP.sans, color: LP.text, background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', position: 'relative', overflowX: 'hidden' }}>
      {/* Latar malam yang sama dengan landing (black hole), diam di belakang seluruh halaman. */}
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <LatarCahaya video="blackhole" redup="kuat" />
      </div>
      <div style={{ position: 'relative', zIndex: 1 }}>
      <div style={{ borderBottom: `1px solid ${LP.border}`, padding: '14px 32px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: LP.text, fontWeight: 800, letterSpacing: 0.3, fontSize: 14 }}>
          <img src="/logo.png" alt="MR" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          MENOLAK RUGI
        </a>
      </div>
      {preview ? (
        preorder ? (
          <>
            <StripPemilikLama tanggalRilis={tanggalRilis} />
            <HeroV5 preorder tanggalRilis={tanggalRilis} />
            <FiturV5 />
            <RiwayatDataCard />
            <ProductPreview paket={paketDariConfig(preview)} preorder />
            <LangkahPembelian preorder />
          </>
        ) : (
          blokProduk.length > 0 ? (
          <>
            <HeroV5 preorder={false} tanggalRilis={null} />
            {blokProduk.map((p) => (
              <React.Fragment key={p.id}>
                <ProductPreview paket={paketDariProduk(p, now, event)} preorder={false} produkId={p.id} judul={p.nama}
                  badge={p.id === terbaru ? 'TERBARU' : undefined} promo={labelPromo(p, now, event)} intro={false} />
                {(p.id === terbaru || (!terbaru && p === blokProduk[0])) && <>
                  <FiturV5 />
                  <RiwayatDataCard />
                </>}
              </React.Fragment>
            ))}
            {blokProduk.length > 1 && (() => {
              const baru = blokProduk.find((x) => x.id === terbaru) ?? blokProduk[0];
              const lama = blokProduk.find((x) => x.id !== baru.id)!;
              return <TabelPerbandingan namaLama={versiDari(lama.nama)} namaBaru={versiDari(baru.nama)} />;
            })()}
            <LangkahPembelian preorder={false} />
          </>
          ) : (
          <>
            <ProductPreview paket={paketDariConfig(preview)} preorder={false} />
            <FiturV5 />
            <RiwayatDataCard />
            <LangkahPembelian preorder={false} />
          </>
          )
        )
      ) : (
        <div style={{ padding: 60, textAlign: 'center' as const, color: LP.muted, fontFamily: LP.mono, fontSize: 13 }}>Memuat...</div>
      )}
      </div>
    </div>
  );
}
