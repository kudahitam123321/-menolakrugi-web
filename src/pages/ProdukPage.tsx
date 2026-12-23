// pages/ProdukPage.tsx — Satu halaman untuk semua produk (/produk): indikator, kelas, kurikulum, cara beli, FAQ.
// Menggantikan /promo, /pricing-indikator, dan /pricing-kelas (link lama diarahkan ke sini, lib/halamanProduk).
// Harga indikator lewat paketDariProduk() dan harga kelas lewat usePricingEvent(), sama dengan /bayar dan /signup.
import React from 'react';
import { Check, ChevronDown } from 'lucide-react';
import BadgeTradingView from '../components/BadgeTradingView';
import LatarCahaya from '../components/LatarCahaya';
import LatarEvent from '../components/LatarEvent';
import KurikulumKelas from '../components/produk/KurikulumKelas';
import { TabelPerbandingan, versiDari } from '../components/IndikatorPerbandingan';
import { useBacktestConfig, useLandingPreview, usePricingEvent, useProdukDijual, useProdukIndikator } from '../hooks';
import type { LandingPreviewConfig } from '../hooks';
import {
  bisaTradingViewGratis, bonusDiKartu, bonusKelas, diskonMaksEvent, diskonMaksKelas, eventBerjalan, eventTampil, fmtTanggalRilis,
  hargaKelasEvent, labelPromo, paketDariProduk, sisaWaktu, temaEvent, terbaruDari, type PaketProduk,
} from '../lib/indikatorV5';

const LP = {
  bg: 'var(--lp-bg)', surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)', hijau: '#4ade80', sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const LEBAR = 1120;
const KURS_USD = 18000; // Rp per 1 USD — estimasi harga untuk pembeli luar Indonesia
const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const hargaPaket = (k: PaketProduk) => Math.round(k.harga_asli * (1 - k.diskon / 100));

const BAGIAN = [
  { id: 'indikator', l: 'Indikator' },
  { id: 'kelas', l: 'Kelas' },
  { id: 'kurikulum', l: 'Kurikulum' },
  { id: 'cara-beli', l: 'Cara Beli' },
  { id: 'tanya', l: 'Tanya Jawab' },
];

const ISI_V5 = ['Khusus XAUUSD M5, tinggal ikuti label entry', '3 setup otomatis: entry, SL, dan TP tergambar di chart', 'Label order siap pasang + kalkulator lot', 'Alarm ke HP saat limit dipasang, terisi, atau batal'];
const ISI_V4 = ['Bebas pair & timeframe, analisa sendiri', 'Market structure: VH/VL, BOS/CHoCH, internal structure', 'POI Order Block & FVG di chart', 'Zona entry Fibonacci + kotak TP/SL'];

const FEATURE_ROWS: { label: string; included: Record<string, boolean> }[] = [
  { label: 'Materi SMC Basic Modul', included: { trial: true, bronze: true, gold: true, platinum: true } },
  { label: 'Private Discord', included: { trial: true, bronze: true, gold: true, platinum: true } },
  { label: 'Mentor Outlook', included: { trial: true, bronze: true, gold: true, platinum: true } },
  { label: 'Live Diskusi Via Discord', included: { trial: true, bronze: true, gold: true, platinum: true } },
  { label: 'Materi SMC Advanced Modul', included: { trial: false, bronze: false, gold: true, platinum: true } },
  { label: 'Koreksi Jurnal Trading', included: { trial: false, bronze: false, gold: true, platinum: true } },
  { label: 'Claim 1 on 1 Live dengan Mentor (Seminggu Sekali)', included: { trial: false, bronze: false, gold: true, platinum: true } },
  { label: 'Claim 1 on 1 Live Lebih dari Seminggu Sekali', included: { trial: false, bronze: false, gold: false, platinum: true } },
  { label: 'Gratis Akses Indikator SMC 3 Bulan', included: { trial: false, bronze: false, gold: false, platinum: true } },
];

const LANGKAH = [
  { j: 'Pilih produk', d: 'Klik Beli pada paket indikator, atau Pilih pada kelas.' },
  { j: 'Isi data & bayar', d: 'Isi data diri, lalu bayar lewat transfer bank atau QRIS sesuai nominal.' },
  { j: 'Konfirmasi WhatsApp', d: 'Kirim bukti bayar ke admin lewat tombol yang muncul.' },
  { j: 'Langsung dipakai', d: 'Setelah diverifikasi, akun kelas aktif atau link indikator dikirim ke WhatsApp kamu.' },
];

const FAQ: { q: string; a: string; event?: boolean }[] = [
  { q: 'Kapan akun saya aktif?', a: 'Setelah bukti pembayaran kami terima dan cocok. Biasanya di hari yang sama.' },
  { q: 'Apa beda v4.3 dan v5?', a: 'v4.3 bebas pair & timeframe, tapi analisa top-down masih manual. v5 khusus XAUUSD M5: tinggal ikuti label entry yang muncul, lengkap dengan SL, TP, lot, dan alarm ke HP. Lihat tabel perbandingan di bagian Indikator.' },
  { q: 'Perlu akun TradingView berbayar?', a: 'Untuk v4.3 wajib TradingView minimal paket Essential (berbayar). Untuk v5, akun TradingView gratis pun sudah bisa dipakai.' },
  { q: 'Saya sudah punya indikator lama, apakah bisa ikut promo?', event: true, a: 'Bisa. Harga promo berlaku untuk semua pembeli. Pemilik v4.3 paket Lifetime yang dibeli sebelum v5 rilis juga bisa klaim v5 gratis dari dashboard (menu Produk); khusus member kelas mentoring, v4.3 Lifetime yang dibeli kapan pun tetap bisa klaim. Paket Bulanan/Tahunan tidak termasuk klaim gratis.' },
  { q: 'Saya sudah member kelas, bagaimana kalau mau naik kelas?', a: 'Login ke dashboard lalu klik tombol upgrade. Kamu cukup membayar selisih harga dengan kelas yang sekarang.' },
  { q: 'Setelah promo selesai harga jadi berapa?', event: true, a: 'Harga kembali ke harga biasa. Harga promo hanya berlaku untuk pembayaran selama periode event.' },
];

function useMobile() {
  const [m, setM] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setM(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return m;
}

function Hitung({ target }: { target: Date }) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const s = sisaWaktu(target, now) || { hari: 0, jam: 0, menit: 0, detik: 0 };
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
      {([[s.hari, 'HARI'], [s.jam, 'JAM'], [s.menit, 'MENIT'], [s.detik, 'DETIK']] as [number, string][]).map(([n, l]) => (
        <div key={l} style={{ background: 'rgba(2,6,23,.55)', border: '1px solid rgba(255,255,255,.18)', borderRadius: 10, padding: '9px 0', width: 64, textAlign: 'center' }}>
          <div style={{ fontFamily: LP.mono, fontSize: 24, fontWeight: 700, color: '#fff' }}>{String(n).padStart(2, '0')}</div>
          <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 0.6, color: '#cbd5e1' }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

function Judul({ id, judul, sub }: { id: string; judul: string; sub: string }) {
  return (
    <div id={id} style={{ textAlign: 'center', margin: '0 auto 24px', scrollMarginTop: 76 }}>
      <h2 style={{ fontSize: 'clamp(24px, 4vw, 34px)', fontWeight: 800, letterSpacing: -0.8, margin: 0 }}>{judul}</h2>
      <p style={{ color: LP.muted, fontSize: 15, lineHeight: 1.6, margin: '8px auto 0', maxWidth: 560 }}>{sub}</p>
    </div>
  );
}

function Lipat({ id, judul, buka, onUbah, children }: { id?: string; judul: string; buka?: boolean; onUbah?: (b: boolean) => void; children: React.ReactNode }) {
  return (
    <details id={id} open={buka} onToggle={(e) => onUbah?.((e.target as HTMLDetailsElement).open)} className="mr-produk-lipat"
      style={{ marginTop: 16, border: `1px solid ${LP.border}`, borderRadius: 14, background: LP.surface, scrollMarginTop: 76 }}>
      <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '15px 18px', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        {judul}<ChevronDown className="mr-produk-panah" size={18} color="#4ade80" style={{ flexShrink: 0 }} />
      </summary>
      <div style={{ padding: '4px 16px 18px' }}>{children}</div>
    </details>
  );
}

const Pita = ({ children }: { children: React.ReactNode }) => (
  <div style={{ position: 'absolute', top: -12, left: 20, background: '#16a34a', color: '#fff', fontFamily: LP.mono, fontSize: 10, fontWeight: 700, letterSpacing: 0.8, padding: '4px 12px', borderRadius: 20, whiteSpace: 'nowrap' }}>{children}</div>
);

const Isi = ({ children }: { children: React.ReactNode }) => (
  <li style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.45 }}>
    <Check size={16} color="#4ade80" style={{ flexShrink: 0, marginTop: 2 }} /><span>{children}</span>
  </li>
);

interface KartuIndikator { id?: string; nama: string; pita?: string; promo?: string; utama?: boolean; backtest?: boolean; isi: string[]; paket: (PaketProduk & { nanti?: number; bonus?: string })[] }

/** Satu produk = satu kartu; paket Bulanan/Tahunan/Lifetime jadi baris dengan tombol beli sendiri. */
function KartuProduk({ k, tombol, mobile }: { k: KartuIndikator; tombol: string; mobile: boolean }) {
  return (
    <div data-produk-indikator={k.id ?? 'preorder'} style={{ position: 'relative', background: LP.surface, border: k.utama ? '2px solid #16a34a' : `1px solid ${LP.border}`, borderRadius: 18, padding: mobile ? '24px 16px 18px' : '28px 24px 22px', display: 'flex', flexDirection: 'column' }}>
      {k.pita && <Pita>{k.pita}</Pita>}
      <h3 style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.3, margin: '0 0 10px' }}>{k.nama}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {k.id && <BadgeTradingView nama={k.nama} gelap />}
        {k.promo && <span style={{ background: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.4)', padding: '4px 10px', fontSize: 12, fontWeight: 600, borderRadius: 14 }}>{k.promo}</span>}
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0 20px', display: 'grid', gap: 8 }}>{k.isi.map((t) => <Isi key={t}>{t}</Isi>)}</ul>
      {k.backtest && (
        <a href="/backtest-indikator" data-produk-backtest style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4, marginBottom: 10, padding: '14px 16px', borderRadius: 12, background: 'rgba(74,222,128,.1)', color: LP.text, textDecoration: 'none' }}>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Datanya bisa kamu cek sendiri</span>
          <span style={{ fontSize: 13, color: LP.muted, lineHeight: 1.5 }}>Semua parameter v5 dikunci dari riset backtest XAUUSD M5. Daftar trade, win rate, dan hasilnya terbuka.</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: LP.hijau, marginTop: 4 }}>Lihat data backtest v5 →</span>
        </a>
      )}
      <div style={{ marginTop: 'auto', display: 'grid', gap: 10 }}>
        {k.paket.map((p) => {
          const harga = hargaPaket(p);
          return (
            <div key={p.key} data-paket={p.key} style={{ display: 'flex', alignItems: 'center', gap: 12, border: `1px solid ${LP.border}`, borderRadius: 12, padding: mobile ? '12px' : '12px 14px', background: 'rgba(2,6,23,.45)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, color: LP.muted, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  {p.nama}
                  {p.diskon > 0 && <b style={{ background: '#dc2626', color: '#fff', fontSize: 11, padding: '1px 7px', borderRadius: 6 }}>-{p.diskon}%</b>}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}>
                  <span data-harga style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.5 }}>{rp(harga)}</span>
                  {p.diskon > 0 && <s style={{ fontSize: 13, color: LP.muted }}>{rp(p.harga_asli)}</s>}
                  <span style={{ fontSize: 12, color: LP.muted }}>≈ ${(harga / KURS_USD).toFixed(0)}</span>
                </div>
                {p.nanti !== undefined && p.nanti < harga && <div style={{ fontSize: 12, color: LP.hijau, fontWeight: 600, marginTop: 2 }}>Saat promo: {rp(p.nanti)}</div>}
                {p.bonus && <div style={{ fontSize: 12, color: LP.hijau, marginTop: 3, lineHeight: 1.4 }}>🎁 {p.bonus}</div>}
              </div>
              <a href={k.id ? `/bayar?produk=${k.id}&plan=${p.key}` : `/bayar?plan=${p.key}`} aria-label={`${tombol} ${k.nama} ${p.nama}`}
                style={{ flexShrink: 0, background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: 14, padding: '11px 18px', borderRadius: 10, textDecoration: 'none' }}>{tombol}</a>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function paketDariConfig(c: LandingPreviewConfig): PaketProduk[] {
  return [
    { key: 'bulanan', nama: c.plan1_nama, harga_asli: c.plan1_harga_asli, diskon: c.plan1_diskon },
    { key: 'tahunan', nama: c.plan2_nama, harga_asli: c.plan2_harga_asli, diskon: c.plan2_diskon },
    { key: 'lifetime', nama: c.plan3_nama, harga_asli: c.plan3_harga_asli, diskon: c.plan3_diskon },
  ];
}

export default function ProdukPage() {
  const mobile = useMobile();
  const { preview } = useLandingPreview();
  const { preorder, tanggalRilis, loading: loadPre } = useProdukIndikator();
  const { produk, loading: loadProduk } = useProdukDijual();
  const { tiers, tiersAsli, event: ev, loading: loadKelas } = usePricingEvent();
  const { config: backtest } = useBacktestConfig();
  const [kurikulum, setKurikulum] = React.useState(false);

  const now = new Date();
  const event = eventTampil(ev, now) ? ev : null;
  const berjalan = eventBerjalan(event, now);
  const mulai = event ? new Date(event.mulai) : now;
  const tema = event ? temaEvent(event.nama) : null;
  const gambar = (mobile ? tema?.gambarMobile : tema?.gambar) ?? null;
  const maks = Math.max(diskonMaksEvent(event, produk), diskonMaksKelas(event));

  const dijual = preorder ? [] : produk.filter((p) => paketDariProduk(p, now, event).length > 0);
  const terbaru = terbaruDari(dijual);
  const siap = !loadPre && !loadProduk && !loadKelas && (dijual.length > 0 || !!preview);

  // Produk unggulan event paling depan; tanpa event, produk terbaru.
  const depan = event?.unggulan?.product_id ?? terbaru;
  const kartu: KartuIndikator[] = dijual.length
    ? [...dijual].sort((a, b) => Number(b.id === depan) - Number(a.id === depan)).map((p) => ({
        id: p.id, nama: p.nama, utama: p.id === depan, backtest: !!backtest && bisaTradingViewGratis(p.nama), isi: bisaTradingViewGratis(p.nama) ? ISI_V5 : ISI_V4,
        pita: berjalan && p.id === event?.unggulan?.product_id ? 'PENAWARAN TERBAIK' : p.id === terbaru ? 'TERBARU' : undefined,
        promo: berjalan ? undefined : labelPromo(p, now, event),
        paket: paketDariProduk(p, now, event).map((k) => {
          const nanti = event && !berjalan ? paketDariProduk(p, mulai, event).find((x) => x.key === k.key) : undefined;
          const unggulan = p.id === event?.unggulan?.product_id && k.key === event?.unggulan?.plan;
          return { ...k, nanti: nanti && hargaPaket(nanti), bonus: event && bonusDiKartu(event, unggulan) ? event.bonus ?? undefined : undefined };
        }),
      }))
    : preview ? [{
        nama: preorder ? 'SMC by MenolakRugi v5' : 'Indikator SMC', pita: preorder ? 'PRE-ORDER · HARGA EARLY-BIRD' : undefined, utama: true, backtest: preorder && !!backtest,
        isi: preorder ? ['Langsung dapat v4.3 hari ini', 'Otomatis upgrade ke v5 saat rilis', ...ISI_V5.slice(1)] : ISI_V4,
        paket: paketDariConfig(preview),
      }] : [];
  const baru = dijual.find((p) => p.id === terbaru);
  const lama = dijual.find((p) => p.id !== baru?.id);

  // Datang dengan #kelas / #kurikulum: gulir setelah data termuat (sebelumnya bagiannya belum ada).
  const keBagian = React.useCallback((id: string) => {
    if (id === 'kurikulum') setKurikulum(true);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
  }, []);
  React.useEffect(() => {
    if (!siap) return;
    const baca = () => { const id = window.location.hash.slice(1); if (BAGIAN.some((b) => b.id === id)) keBagian(id); };
    baca();
    window.addEventListener('hashchange', baca);
    return () => window.removeEventListener('hashchange', baca);
  }, [siap, keBagian]);

  const bungkus: React.CSSProperties = { maxWidth: LEBAR, margin: '0 auto', padding: mobile ? '0 16px' : '0 32px' };

  return (
    <div className="mr-light-v2 mr-landing-malam" data-halaman="produk" style={{ fontFamily: LP.sans, color: LP.text, background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', position: 'relative' }}>
      <style>{`.mr-produk-lipat summary::-webkit-details-marker{display:none}.mr-produk-lipat[open]>summary .mr-produk-panah{transform:rotate(180deg)}
        .mr-produk-tab{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}.mr-produk-tab::-webkit-scrollbar{display:none}
        .mr-produk-tab a{color:#cbd5e1;text-decoration:none;font-size:14px;font-weight:600;padding:9px 13px;border-radius:9px;white-space:nowrap}.mr-produk-tab a:hover{background:rgba(74,222,128,.14);color:#4ade80}`}</style>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}><LatarCahaya video="blackhole" redup="kuat" /></div>

      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,6,23,.88)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderBottom: `1px solid ${LP.border}` }}>
        <div style={{ ...bungkus, display: 'flex', alignItems: 'center', gap: mobile ? 6 : 24, minHeight: 58 }}>
          <a href="/" aria-label="Menolak Rugi, ke beranda" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: LP.text, fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
            <img src="/logo.png" alt="" style={{ width: 30, height: 30, objectFit: 'contain' }} />{!mobile && 'MENOLAK RUGI'}
          </a>
          <nav className="mr-produk-tab" aria-label="Bagian halaman">
            {BAGIAN.map((b) => <a key={b.id} href={`#${b.id}`} onClick={() => keBagian(b.id)}>{b.l}</a>)}
          </nav>
        </div>
      </header>

      {!siap ? (
        <div style={{ position: 'relative', padding: '120px 20px', textAlign: 'center', color: LP.muted }}>Memuat produk…</div>
      ) : (
      <main style={{ ...bungkus, position: 'relative', zIndex: 1, paddingTop: 24, paddingBottom: 96 }}>
        <section data-produk-hero={event ? 'event' : preorder ? 'preorder' : 'biasa'} style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, textAlign: 'center', padding: event ? (mobile ? '36px 16px 32px' : '52px 32px 44px') : (mobile ? '28px 0 0' : '36px 0 0'), marginBottom: mobile ? 44 : 52, ...(event ? { background: gambar ? '#0b1f4d' : 'radial-gradient(ellipse at top, #1e293b 0%, #020617 75%)', textShadow: '0 2px 12px rgba(0,0,0,.6)', color: '#fff' } : {}) }}>
          {gambar && <LatarEvent gambar={gambar} gelap={0.6} kepadatan={mobile ? 0.8 : 1.2} radius={20} />}
          <div style={{ position: 'relative', zIndex: 1 }}>
            {event && <div style={{ fontSize: 14, fontWeight: 700, color: LP.hijau, marginBottom: 10 }}>{tema?.ikon} {event.nama}</div>}
            <h1 style={{ fontSize: 'clamp(30px, 5.4vw, 52px)', fontWeight: 800, letterSpacing: -1.2, lineHeight: 1.12, margin: 0 }}>
              {event ? event.judul || `Diskon hingga ${maks}%` : preorder ? 'Indikator v5 segera rilis' : 'Indikator & Kelas SMC'}
            </h1>
            <p style={{ fontSize: mobile ? 15 : 18, lineHeight: 1.55, margin: '12px auto 0', maxWidth: 640, color: event ? '#e2e8f0' : LP.muted }}>
              {event ? event.subjudul || `Diskon hingga ${maks}%` : preorder ? 'Pre-order sekarang dengan harga early-bird, langsung dapat v4.3 hari ini.' : 'Pakai indikatornya untuk eksekusi, atau belajar membaca market langsung dengan mentor.'}
            </p>
            {event?.bonus && <p style={{ fontSize: 15, margin: '8px 0 0', color: LP.hijau, fontWeight: 600 }}>🎁 {event.bonus}</p>}
            {bonusKelas(event, undefined, now) && <p data-bonus-kelas="hero" style={{ fontSize: 15, lineHeight: 1.5, margin: '10px auto 0', maxWidth: 640, color: LP.hijau, fontWeight: 600 }}>🎁 {bonusKelas(event, undefined, now)}</p>}
            {event && <>
              <div style={{ fontSize: 14, color: '#e2e8f0', margin: '22px 0 10px' }}>{berjalan ? `Berakhir ${fmtTanggalRilis(new Date(event.selesai))}` : `Dimulai ${fmtTanggalRilis(mulai)}`}</div>
              <Hitung target={berjalan ? new Date(event.selesai) : mulai} />
            </>}
            {!event && preorder && tanggalRilis && <>
              <div style={{ fontSize: 14, color: LP.muted, margin: '22px 0 10px' }}>Rilis {fmtTanggalRilis(tanggalRilis)}</div>
              <Hitung target={tanggalRilis} />
            </>}
          </div>
        </section>

        <section style={{ marginBottom: mobile ? 56 : 72 }}>
          <Judul id="indikator" judul="Indikator SMC" sub="Dipasang di TradingView. Pilih versinya, lalu paketnya." />
          <div style={{ display: 'grid', gridTemplateColumns: mobile || kartu.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(400px, 1fr))', gap: 22, ...(kartu.length === 1 ? { maxWidth: 560, margin: '0 auto' } : {}) }}>
            {kartu.map((k) => <KartuProduk key={k.id ?? k.nama} k={k} mobile={mobile} tombol={preorder ? 'Pre-order' : 'Beli'} />)}
          </div>
          <p style={{ textAlign: 'center', color: LP.muted, fontSize: 13, margin: '14px 0 0' }}>Paket Tahunan dan Lifetime termasuk akses Discord private Menolak Rugi.</p>
          {baru && lama && (
            <Lipat judul={`Bandingkan ${versiDari(lama.nama)} dan ${versiDari(baru.nama)}`}>
              <TabelPerbandingan embedded gelap namaLama={versiDari(lama.nama)} namaBaru={versiDari(baru.nama)} />
            </Lipat>
          )}
        </section>

        <section style={{ marginBottom: mobile ? 56 : 72 }}>
          <Judul id="kelas" judul="Kelas Mentoring" sub="Mulai dari Trial untuk mencoba, atau langsung Gold/Platinum untuk mentoring intensif." />
          <div style={{ display: 'grid', gridTemplateColumns: mobile ? '1fr' : 'repeat(auto-fit, minmax(240px, 1fr))', gap: mobile ? 22 : 16 }}>
            {tiers.map((t) => {
              const asli = tiersAsli.find((x) => x.id === t.id);
              const nanti = event && !berjalan && asli ? hargaKelasEvent(asli, event, mulai) : null;
              const coret = t.original_price && t.original_price > t.price ? t.original_price : null;
              const diskon = t.promo_diskon ?? (coret ? Math.round((1 - t.price / coret) * 100) : 0);
              return (
                <div key={t.id} data-produk-kelas={t.id} style={{ position: 'relative', background: LP.surface, border: t.is_featured ? '2px solid #16a34a' : `1px solid ${LP.border}`, borderRadius: 18, padding: '28px 20px 20px', display: 'flex', flexDirection: 'column' }}>
                  {t.is_featured && <Pita>PALING DIREKOMENDASIKAN</Pita>}
                  <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{t.name}</h3>
                  <p style={{ fontSize: 13, color: LP.muted, lineHeight: 1.5, margin: '5px 0 14px', minHeight: mobile ? 0 : 39 }}>{t.pitch}</p>
                  <div style={{ fontSize: 13, color: LP.muted, minHeight: 20 }}>
                    {coret && <><s>{rp(coret)}</s> <b style={{ background: '#dc2626', color: '#fff', fontSize: 11, padding: '1px 7px', borderRadius: 6, marginLeft: 4 }}>-{diskon}%</b></>}
                  </div>
                  <div data-harga style={{ fontSize: 27, fontWeight: 800, letterSpacing: -0.8 }}>{rp(t.price)}</div>
                  <div style={{ fontSize: 13, color: LP.muted }}>{t.period}</div>
                  {nanti && <div style={{ fontSize: 12, color: LP.hijau, fontWeight: 600, marginTop: 3 }}>Saat promo: {rp(nanti.harga)}</div>}
                  {bonusKelas(event, t.id, now) && <div data-bonus-kelas={t.id} style={{ marginTop: 12, fontSize: 13, fontWeight: 600, lineHeight: 1.45, color: '#4ade80', background: 'rgba(34,197,94,.12)', border: '1px solid rgba(34,197,94,.35)', borderRadius: 10, padding: '9px 11px' }}>🎁 {bonusKelas(event, t.id, now)}</div>}
                  <a href={`/signup?tier=${t.id}`} style={{ marginTop: 14, textAlign: 'center', background: t.is_featured ? '#16a34a' : 'rgba(255,255,255,.08)', border: t.is_featured ? '1px solid #16a34a' : '1px solid rgba(255,255,255,.22)', color: '#fff', fontWeight: 700, fontSize: 14, padding: '12px', borderRadius: 10, textDecoration: 'none' }}>Pilih {t.tag}</a>
                  <ul style={{ listStyle: 'none', padding: 0, margin: '18px 0 0', display: 'grid', gap: 8 }}>
                    {FEATURE_ROWS.filter((r) => r.included[t.id]).map((r) => <Isi key={r.label}>{r.label}</Isi>)}
                  </ul>
                </div>
              );
            })}
          </div>
          <Lipat id="kurikulum" judul="Lihat isi kurikulum Basic dan Advanced" buka={kurikulum} onUbah={setKurikulum}>
            {kurikulum && <KurikulumKelas />}
          </Lipat>
        </section>

        <section style={{ marginBottom: mobile ? 56 : 72 }}>
          <Judul id="cara-beli" judul="Cara Beli" sub="Sama untuk indikator dan kelas." />
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: mobile ? '1fr' : 'repeat(4, 1fr)', gap: 12 }}>
            {LANGKAH.map((s, i) => (
              <li key={s.j} style={{ border: `1px solid ${LP.border}`, borderRadius: 14, background: LP.surface, padding: 16 }}>
                <div style={{ fontFamily: LP.mono, fontWeight: 800, color: LP.hijau, fontSize: 18 }}>{i + 1}</div>
                <div style={{ fontWeight: 700, fontSize: 15, margin: '4px 0' }}>{s.j}</div>
                <div style={{ fontSize: 13, color: LP.muted, lineHeight: 1.55 }}>{s.d}</div>
              </li>
            ))}
          </ol>
        </section>

        <section style={{ maxWidth: 760, margin: '0 auto' }}>
          <Judul id="tanya" judul="Tanya Jawab" sub="Belum ketemu jawabannya? Hubungi admin lewat WhatsApp." />
          {FAQ.filter((f) => !f.event || event).map((f) => (
            <Lipat key={f.q} judul={f.q}><div style={{ fontSize: 14, color: LP.muted, lineHeight: 1.65 }}>{f.a}</div></Lipat>
          ))}
        </section>
      </main>
      )}
    </div>
  );
}
