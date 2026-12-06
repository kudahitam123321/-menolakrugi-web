// pages/PartnershipPage.tsx — Alur Partnership (intro → pilih broker → konfirmasi).
// Tema malam & menu sama dengan landing. Daftar broker diambil dari tabel `brokers` (jenis 'broker'),
// jadi link referal dan logonya cukup diatur di Admin → Broker.
import React, { useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import LatarCahaya from '../components/LatarCahaya';
import { NavBar, NAV_CSS, Footer } from './LandingPage';
import { WA_URL } from '../constants';

const LP = {
  surface: 'var(--lp-surface)',
  text:    'var(--lp-text)',
  muted:   'var(--lp-muted)',
  border:  'var(--lp-border)',
  primary: 'var(--lp-primary)',
  sans: '"Geist",system-ui,sans-serif',
  mono: '"Geist Mono",monospace',
};
const HIJAU = '#4ade80';
const KACA: React.CSSProperties = { background: 'rgba(2,6,23,0.62)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', border: `1px solid ${LP.border}`, borderRadius: 16 };
const TOMBOL: React.CSSProperties = { width: '100%', background: LP.primary, color: '#fff', fontWeight: 700, padding: '14px', fontSize: 15, border: 'none', cursor: 'pointer', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: LP.sans };

interface Broker { nama: string; link: string; logo_url: string | null; deskripsi: string | null }

/** Kode referal dari link afiliasi broker (refid=…, aff_id=…, atau /a/<kode>). */
function kodeReferal(link: string): string | null {
  const m = /[?&](?:refid|aff_id|ref)=([^&#]+)/i.exec(link) || /\/a\/([^/?#]+)/.exec(link);
  return m ? decodeURIComponent(m[1]) : null;
}

function useBrokers() {
  const [brokers, setBrokers] = useState<Broker[] | null>(null);
  React.useEffect(() => {
    supabase.from('brokers').select('nama,link,logo_url,deskripsi,urutan').eq('jenis', 'broker').order('urutan')
      .then(({ data }) => setBrokers((data as Broker[]) ?? []));
  }, []);
  return brokers;
}

function useIsMobile() {
  const [m, setM] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const h = (e: MediaQueryListEvent) => setM(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return m;
}

function Wrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="mr-light-v2 mr-landing-malam" style={{ fontFamily: LP.sans, color: LP.text, background: '#020617', minHeight: '100vh', WebkitFontSmoothing: 'antialiased', position: 'relative', overflowX: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <LatarCahaya video="blackhole" redup="kuat" />
      </div>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <style>{NAV_CSS}</style>
        <NavBar aktif="PARTNERSHIP" />
        {children}
        <Footer />
      </div>
    </div>
  );
}

const LANGKAH = ['Daftar di broker partner', 'Isi form konfirmasi', 'Akses kelas diaktifkan'];

function Langkah({ aktif }: { aktif: 1 | 2 | 3 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
      {[1, 2, 3].map((n) => (
        <React.Fragment key={n}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 26, height: 26, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: LP.mono, fontSize: 12, fontWeight: 700,
              background: n <= aktif ? LP.primary : 'rgba(255,255,255,0.06)', color: n <= aktif ? '#fff' : LP.muted, border: n <= aktif ? 'none' : `1px solid ${LP.border}` }}>{n < aktif ? '✓' : n}</span>
          </div>
          {n < 3 && <div style={{ flex: 1, height: 2, borderRadius: 2, background: n < aktif ? LP.primary : 'rgba(255,255,255,0.1)' }} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function Kembali({ ke }: { ke: string }) {
  return <a href={ke} style={{ display: 'inline-block', color: LP.muted, fontSize: 13, textDecoration: 'none', marginBottom: 18, fontFamily: LP.mono }}>← Kembali</a>;
}

// ── STEP 1: Intro ─────────────────────────────────────────────────────────────
function StepIntro() {
  const isMobile = useIsMobile();
  const brokers = useBrokers();
  return (
    <Wrap>
      <section style={{ maxWidth: 1000, margin: '0 auto', padding: isMobile ? '44px 16px 56px' : '80px 40px 80px' }}>
        <div style={{ textAlign: 'center' as const, marginBottom: isMobile ? 28 : 44 }}>
          <div style={{ fontFamily: LP.mono, color: HIJAU, fontSize: 11, letterSpacing: 2, marginBottom: 14 }}>// PARTNERSHIP BROKER</div>
          <h1 style={{ fontSize: isMobile ? 32 : 54, fontWeight: 800, letterSpacing: isMobile ? -1 : -2, lineHeight: 1.08, margin: 0 }}>
            Akses kelas <span style={{ color: HIJAU }}>gratis</span><br />lewat broker partner.
          </h1>
          <p style={{ color: LP.muted, fontSize: isMobile ? 14 : 17, lineHeight: 1.65, maxWidth: 560, margin: '16px auto 0' }}>
            Buka akun trading di salah satu broker partner Menolak Rugi lewat link kami, lalu konfirmasi. Tidak ada biaya kelas yang perlu kamu bayar.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: isMobile ? 12 : 16 }}>
          {LANGKAH.map((t, i) => (
            <div key={t} style={{ ...KACA, padding: isMobile ? 18 : 22, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <span style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(74,222,128,0.14)', color: HIJAU, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: LP.mono, fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{t}</div>
                <div style={{ color: LP.muted, fontSize: 13, lineHeight: 1.55, marginTop: 4 }}>
                  {i === 0 ? 'Wajib lewat link referal kami supaya akunmu bisa diverifikasi.' : i === 1 ? 'Kirim nama, nomor akun broker, dan bukti pendaftaran.' : 'Admin memverifikasi maksimal 1×24 jam, akses dikirim via WhatsApp.'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ ...KACA, marginTop: isMobile ? 16 : 24, padding: isMobile ? 20 : 28, display: 'flex', flexDirection: isMobile ? 'column' as const : 'row' as const, alignItems: isMobile ? 'stretch' : 'center', gap: 20,
          background: 'linear-gradient(135deg, rgba(22,163,74,0.2), rgba(2,6,23,0.7) 70%)', border: '1px solid rgba(74,222,128,0.3)' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: LP.mono, fontSize: 11, letterSpacing: 1, color: HIJAU, marginBottom: 8 }}>BROKER PARTNER</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' as const }}>
              {(brokers ?? []).map((b) => (
                <span key={b.nama} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px 6px 6px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', border: `1px solid ${LP.border}`, fontSize: 13, fontWeight: 600 }}>
                  {b.logo_url && <img src={b.logo_url} alt="" style={{ width: 22, height: 22, borderRadius: 6, objectFit: 'contain', background: '#fff' }} />}
                  {b.nama}
                </span>
              ))}
              {brokers === null && <span style={{ color: LP.muted, fontSize: 13 }}>Memuat…</span>}
            </div>
          </div>
          <a href="/partnership/broker" style={{ ...TOMBOL, width: isMobile ? '100%' : 'auto', padding: '14px 28px', textDecoration: 'none', whiteSpace: 'nowrap' as const }}>Mulai sekarang →</a>
        </div>
      </section>
    </Wrap>
  );
}

// ── STEP 2: Pilih Broker ──────────────────────────────────────────────────────
function StepBroker() {
  const isMobile = useIsMobile();
  const brokers = useBrokers();
  const [clicked, setClicked] = useState<string | null>(null);
  return (
    <Wrap>
      <section style={{ maxWidth: 680, margin: '0 auto', padding: isMobile ? '32px 16px 56px' : '56px 24px 80px' }}>
        <Kembali ke="/partnership" />
        <Langkah aktif={1} />
        <h1 style={{ fontSize: isMobile ? 26 : 34, fontWeight: 800, letterSpacing: -1, margin: '0 0 8px' }}>Pilih broker partner</h1>
        <p style={{ color: LP.muted, fontSize: 15, lineHeight: 1.6, margin: '0 0 24px' }}>Daftar lewat salah satu link di bawah. Setelah selesai, kembali ke halaman ini untuk konfirmasi.</p>

        <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
          {brokers === null && <div style={{ ...KACA, padding: 24, color: LP.muted, textAlign: 'center' as const }}>Memuat broker…</div>}
          {(brokers ?? []).map((b) => {
            const kode = kodeReferal(b.link);
            const dipilih = clicked === b.nama;
            return (
              <div key={b.nama} style={{ ...KACA, padding: isMobile ? 18 : 22, border: `1px solid ${dipilih ? HIJAU : LP.border}`, boxShadow: dipilih ? '0 0 24px rgba(74,222,128,0.18)' : 'none', transition: 'all .2s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                    {b.logo_url ? <img src={b.logo_url} alt={b.nama} style={{ width: '86%', height: '86%', objectFit: 'contain' }} /> : <span style={{ color: '#000', fontWeight: 800 }}>{b.nama.slice(0, 3)}</span>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 18 }}>{b.nama}</div>
                    {b.deskripsi && <div style={{ color: LP.muted, fontSize: 13, marginTop: 2 }}>{b.deskripsi.charAt(0).toUpperCase() + b.deskripsi.slice(1)}</div>}
                  </div>
                  {kode && (
                    <div style={{ textAlign: 'right' as const, flexShrink: 0 }}>
                      <div style={{ fontFamily: LP.mono, fontSize: 10, color: LP.muted }}>Kode referal</div>
                      <div style={{ fontFamily: LP.mono, fontSize: 13, color: HIJAU, fontWeight: 700 }}>{kode}</div>
                    </div>
                  )}
                </div>
                <button onClick={() => { setClicked(b.nama); window.open(b.link, '_blank', 'noopener'); }} style={{ ...TOMBOL, padding: '12px', fontSize: 14 }}>
                  Daftar via {b.nama} ↗
                </button>
              </div>
            );
          })}
        </div>

        <div style={{ ...KACA, padding: '14px 18px', marginBottom: 20, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(251,191,36,0.3)', display: 'flex', gap: 10 }}>
          <span aria-hidden>⚠️</span>
          <div style={{ fontSize: 13, color: LP.text, lineHeight: 1.6 }}><b style={{ color: '#fbbf24' }}>Penting:</b> wajib daftar lewat link di atas. Akun yang dibuat tanpa link referal kami tidak bisa diverifikasi.</div>
        </div>

        {clicked
          ? <a href="/partnership/confirm" style={{ ...TOMBOL, textDecoration: 'none' }}>Saya sudah daftar, lanjutkan →</a>
          : <div style={{ textAlign: 'center' as const, color: LP.muted, fontSize: 13, fontFamily: LP.mono }}>Klik salah satu broker di atas untuk mendaftar dulu</div>}
      </section>
    </Wrap>
  );
}

// ── STEP 3: Konfirmasi & Sukses ───────────────────────────────────────────────
function StepConfirm() {
  const isMobile = useIsMobile();
  const brokers = useBrokers();
  const [form, setForm] = useState({ nama: '', email: '', whatsapp: '', broker: '', nomorAkun: '' });
  const [file, setFile] = useState<File | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoad] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof form) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.05)', border: `1px solid ${LP.border}`, color: LP.text, padding: '12px 14px', fontSize: 14, outline: 'none', fontFamily: LP.sans, borderRadius: 10 };
  const fokus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = HIJAU; };
  const lepas = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--lp-border)'; };
  const label: React.CSSProperties = { fontSize: 13, color: LP.text, fontWeight: 600, display: 'block', marginBottom: 6 };

  async function handleSubmit() {
    if (!form.nama || !form.email || !form.whatsapp || !form.broker || !form.nomorAkun) { setError('Semua field wajib diisi.'); return; }
    setLoad(true); setError('');
    try {
      let screenshotUrl: string | null = null;
      if (file) {
        const ext = file.name.split('.').pop();
        const p = `partnership/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('uploads').upload(p, file, { upsert: true });
        if (!upErr) { const { data } = supabase.storage.from('uploads').getPublicUrl(p); screenshotUrl = data.publicUrl; }
      }
      const { error: dbErr } = await supabase.from('partnership_claims').insert({
        nama_lengkap: form.nama,
        broker: form.broker,
        status: 'pending',
        email: form.email,
        whatsapp: form.whatsapp,
        nomor_akun: form.nomorAkun,
        screenshot_url: screenshotUrl,
        catatan: `No. Akun: ${form.nomorAkun} | WA: ${form.whatsapp} | Email: ${form.email}`,
      });
      if (dbErr) throw new Error(dbErr.message || JSON.stringify(dbErr));
      const msg = encodeURIComponent(`🔔 Klaim Partnership Baru!\n\nNama: ${form.nama}\nBroker: ${form.broker}\nNo. Akun: ${form.nomorAkun}\nWA: ${form.whatsapp}\nEmail: ${form.email}`);
      window.open(`${WA_URL}?text=${msg}`, '_blank');
      setSuccess(true);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : (e as any)?.message || 'Terjadi kesalahan. Coba lagi.';
      setError(msg);
    }
    finally { setLoad(false); }
  }

  if (success) return (
    <Wrap>
      <section style={{ maxWidth: 560, margin: '0 auto', padding: isMobile ? '48px 16px 56px' : '80px 24px', textAlign: 'center' as const }}>
        <Langkah aktif={3} />
        <div style={{ width: 76, height: 76, background: 'rgba(74,222,128,0.12)', border: `2px solid ${HIJAU}`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '8px auto 24px', boxShadow: '0 0 30px rgba(74,222,128,0.25)' }}>
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={HIJAU} strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h1 style={{ fontSize: isMobile ? 26 : 32, fontWeight: 800, margin: '0 0 10px', letterSpacing: -0.8 }}>Data berhasil dikirim!</h1>
        <p style={{ color: LP.muted, fontSize: 15, lineHeight: 1.65, margin: '0 0 28px' }}>Terima kasih. Tim kami akan memverifikasi akun broker kamu.</p>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 12, marginBottom: 28, textAlign: 'left' as const }}>
          {[{ t: 'Verifikasi data', d: 'Admin mengecek data dan bukti pendaftaran.' }, { t: 'Maks. 1×24 jam', d: 'Setelah data diterima.' }, { t: 'Akses via WhatsApp', d: 'Info akses kelas dikirim ke WhatsApp kamu.' }].map(s => (
            <div key={s.t} style={{ ...KACA, padding: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{s.t}</div>
              <div style={{ fontSize: 12.5, color: LP.muted, lineHeight: 1.5 }}>{s.d}</div>
            </div>
          ))}
        </div>
        <a href="/komunitas" style={{ ...TOMBOL, textDecoration: 'none' }}>Sambil menunggu, gabung komunitas →</a>
      </section>
    </Wrap>
  );

  return (
    <Wrap>
      <section style={{ maxWidth: 680, margin: '0 auto', padding: isMobile ? '32px 16px 56px' : '56px 24px 80px' }}>
        <Kembali ke="/partnership/broker" />
        <Langkah aktif={2} />
        <div style={{ ...KACA, padding: isMobile ? 20 : 32 }}>
          <h1 style={{ fontSize: isMobile ? 24 : 30, fontWeight: 800, letterSpacing: -0.8, margin: '0 0 8px' }}>Konfirmasi pendaftaran</h1>
          <p style={{ color: LP.muted, fontSize: 14, lineHeight: 1.6, margin: '0 0 24px' }}>Lengkapi data di bawah. Akses diaktifkan setelah admin memverifikasi akun broker kamu.</p>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16, marginBottom: 16 }}>
            {[
              { l: 'Nama lengkap', k: 'nama' as const, ph: 'Masukkan nama lengkap', type: 'text' },
              { l: 'Email', k: 'email' as const, ph: 'email@contoh.com', type: 'email' },
              { l: 'Nomor WhatsApp', k: 'whatsapp' as const, ph: '08xxxxxxxxxx', type: 'tel' },
            ].map(f => (
              <div key={f.k}>
                <label style={label}>{f.l} <span style={{ color: HIJAU }}>*</span></label>
                <input type={f.type} value={form[f.k]} onChange={e => set(f.k)(e.target.value)} placeholder={f.ph} style={inp} onFocus={fokus} onBlur={lepas} />
              </div>
            ))}
            <div>
              <label style={label}>Broker yang dipakai <span style={{ color: HIJAU }}>*</span></label>
              <select value={form.broker} onChange={e => set('broker')(e.target.value)} style={{ ...inp, appearance: 'none', cursor: 'pointer', color: form.broker ? LP.text : LP.muted } as React.CSSProperties} onFocus={fokus} onBlur={lepas}>
                <option value="" style={{ color: '#000' }}>-- Pilih broker --</option>
                {(brokers ?? []).map(b => {
                  const kode = kodeReferal(b.link);
                  return <option key={b.nama} value={b.nama} style={{ color: '#000' }}>{b.nama}{kode ? ` (Kode: ${kode})` : ''}</option>;
                })}
              </select>
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={label}>Nomor akun broker <span style={{ color: HIJAU }}>*</span></label>
            <input value={form.nomorAkun} onChange={e => set('nomorAkun')(e.target.value)} placeholder="Nomor akun dari dashboard broker kamu" style={inp} onFocus={fokus} onBlur={lepas} />
            <div style={{ fontSize: 12, color: LP.muted, marginTop: 6 }}>Cek di dashboard broker setelah berhasil daftar.</div>
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={label}>Screenshot bukti pendaftaran <span style={{ color: LP.muted, fontWeight: 400 }}>(opsional, mempercepat verifikasi)</span></label>
            <div onClick={() => fileRef.current?.click()} style={{ border: `2px dashed ${file ? HIJAU : 'rgba(255,255,255,0.16)'}`, borderRadius: 12, padding: '26px', textAlign: 'center' as const, cursor: 'pointer', background: file ? 'rgba(74,222,128,0.06)' : 'rgba(255,255,255,0.03)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={file ? HIJAU : 'currentColor'} strokeWidth="1.5" style={{ display: 'block', margin: '0 auto 8px', color: 'var(--lp-muted)' }}><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/></svg>
              <div style={{ color: file ? HIJAU : LP.text, fontSize: 14 }}>{file ? file.name : 'Klik untuk upload gambar (JPG, PNG)'}</div>
              <div style={{ color: LP.muted, fontSize: 12, marginTop: 4 }}>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Maks. 5 MB'}</div>
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => setFile(e.target.files?.[0] ?? null)} />
          </div>
          {error && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 14 }}>⚠ {error}</div>}
          <button onClick={handleSubmit} disabled={loading} style={{ ...TOMBOL, padding: '15px', fontSize: 16, opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Mengirim…' : 'Kirim & klaim akses gratis'}
          </button>
          <div style={{ textAlign: 'center' as const, marginTop: 12, color: LP.muted, fontSize: 12 }}>
            Data diteruskan ke WhatsApp admin untuk verifikasi (maks. 1×24 jam).
          </div>
        </div>
      </section>
    </Wrap>
  );
}

export default function PartnershipPage({ step }: { step: 'intro' | 'broker' | 'confirm' }) {
  if (step === 'broker')  return <StepBroker />;
  if (step === 'confirm') return <StepConfirm />;
  return <StepIntro />;
}
