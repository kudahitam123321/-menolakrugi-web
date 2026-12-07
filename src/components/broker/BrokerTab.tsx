// Tab "Broker" di dashboard member: broker rekomendasi mentor (tabel brokers, jenis != 'propfirm'),
// langkah buka akun, pintasan ke menu Funded, dan prop firm rules dari admin (prop_firm_rules).
import { ExternalLink, Gift, ShieldCheck, Rocket, ClipboardList, Download, UserPlus, BadgeCheck, LineChart, ArrowRight } from 'lucide-react';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)', primaryTint: 'var(--lp-primary-tint)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const HIJAU = '#4ade80';
const UNGU = '#a855f7';

interface Broker { id: string; nama: string; jenis?: string | null; logo_url?: string | null; link?: string | null; diskon?: string | null; deskripsi?: string | null }
interface PropRule { id: string; judul?: string | null; deskripsi?: string | null; link?: string | null; file_url?: string | null }

const LANGKAH = [
  { ikon: UserPlus, judul: 'Buka akun lewat tombol', isi: 'Pakai tombol "Buka Akun" di kartu broker — itu link partner resmi Menolak Rugi.' },
  { ikon: BadgeCheck, judul: 'Verifikasi data (KYC)', isi: 'Upload KTP & bukti alamat di website broker sampai akun aktif.' },
  { ikon: LineChart, judul: 'Mulai dari demo / risk kecil', isi: 'Uji setup di demo dulu, lalu live dengan risk 0,2–0,5% per trade.' },
];

export default function BrokerTab({ brokers, propRules, isMobile, onBukaFunded }: {
  brokers: Broker[];
  propRules: PropRule[];
  isMobile: boolean;
  onBukaFunded: () => void;
}) {
  const daftar = brokers.filter(b => b.jenis !== 'propfirm');
  const rules = propRules.filter(r => r.judul);

  return (
    <div className="mr-content-pad" style={{ padding: isMobile ? 16 : 24, minHeight: '100%' }}>
      <style>{`
        .bk-kartu { transition: border-color .15s, transform .15s; }
        .bk-kartu:hover { border-color: rgba(74,222,128,0.45) !important; transform: translateY(-2px); }
        .bk-cta:hover { filter: brightness(1.1); }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: LP.mono, color: HIJAU, fontSize: 10, letterSpacing: 1, marginBottom: 6 }}>BROKER</div>
        <h2 style={{ fontFamily: LP.sans, fontSize: isMobile ? 20 : 24, fontWeight: 800, margin: '0 0 4px', color: LP.text }}>Broker Rekomendasi Mentor</h2>
        <p style={{ fontFamily: LP.sans, color: LP.muted, fontSize: 13, margin: 0, lineHeight: 1.6 }}>
          Broker yang dipakai dan diuji sendiri oleh mentor untuk trading XAUUSD.
        </p>
      </div>

      {/* Kartu broker */}
      {daftar.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14, marginBottom: 22 }}>
          {daftar.map(b => (
            <div key={b.id} className="bk-kartu" style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column' as const, gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 52, height: 52, borderRadius: 12, background: '#fff', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)' }}>
                  {b.logo_url
                    ? <img src={b.logo_url} alt={b.nama} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                    : <span style={{ fontFamily: LP.sans, fontWeight: 900, fontSize: 20, color: '#16a34a' }}>{b.nama?.[0]?.toUpperCase()}</span>}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: LP.sans, fontWeight: 800, fontSize: 17, color: LP.text }}>{b.nama}</div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: LP.mono, fontSize: 9.5, fontWeight: 700, color: HIJAU, marginTop: 3 }}>
                    <ShieldCheck size={11} /> PARTNER MENOLAK RUGI
                  </div>
                </div>
              </div>

              {b.deskripsi && (
                <div style={{ fontFamily: LP.sans, fontSize: 12.5, color: LP.text, lineHeight: 1.55, background: 'rgba(2,6,23,0.35)', borderLeft: `3px solid ${HIJAU}`, borderRadius: '0 8px 8px 0', padding: '8px 12px', flex: 1 }}>
                  <div style={{ fontFamily: LP.mono, fontSize: 9, color: LP.muted, letterSpacing: 0.8, marginBottom: 3 }}>CATATAN MENTOR</div>
                  {b.deskripsi.charAt(0).toUpperCase() + b.deskripsi.slice(1)}
                </div>
              )}

              {b.diskon && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', fontFamily: LP.mono, fontSize: 11, fontWeight: 700, color: '#fbbf24', background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.35)', borderRadius: 999, padding: '3px 10px' }}>
                  <Gift size={12} /> {b.diskon}
                </div>
              )}

              {b.link && (
                <a href={b.link} target="_blank" rel="noopener noreferrer" className="bk-cta"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: LP.mono, fontSize: 12, fontWeight: 800, color: '#fff', background: 'var(--mr-gold)', padding: '10px', borderRadius: 9, textDecoration: 'none', marginTop: 'auto' as const }}>
                  BUKA AKUN <ExternalLink size={13} />
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontFamily: LP.sans, color: LP.muted, fontSize: 13, padding: 24, background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, textAlign: 'center' as const, marginBottom: 22 }}>
          Belum ada rekomendasi broker.
        </div>
      )}

      {/* Cara buka akun */}
      <div style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: isMobile ? 16 : 20, marginBottom: 16 }}>
        <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: LP.muted, marginBottom: 12 }}>CARA BUKA AKUN</div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0,1fr))', gap: 12 }}>
          {LANGKAH.map((l, i) => (
            <div key={l.judul} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: HIJAU }}>
                <l.ikon size={16} />
              </div>
              <div>
                <div style={{ fontFamily: LP.sans, fontSize: 13.5, fontWeight: 700, color: LP.text }}>{i + 1}. {l.judul}</div>
                <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, lineHeight: 1.55, marginTop: 2 }}>{l.isi}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pintasan Funded */}
      <button onClick={onBukaFunded}
        style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left' as const, cursor: 'pointer', background: 'linear-gradient(135deg, rgba(168,85,247,0.14), rgba(15,23,42,0.5))', border: '1px solid rgba(168,85,247,0.35)', borderRadius: 14, padding: '14px 18px', marginBottom: rules.length ? 22 : 0 }}>
        <Rocket size={20} color={UNGU} style={{ flexShrink: 0 }} />
        <span style={{ flex: 1, fontFamily: LP.sans }}>
          <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: LP.text }}>Mau ambil akun funded?</span>
          <span style={{ display: 'block', fontSize: 12, color: LP.muted, marginTop: 2 }}>Rekomendasi prop firm, perbandingan rules, dan tips lolos ada di menu Funded.</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: LP.mono, fontSize: 10.5, fontWeight: 700, color: UNGU, flexShrink: 0 }}>BUKA <ArrowRight size={12} /></span>
      </button>

      {/* Prop firm rules dari admin */}
      {rules.length > 0 && (
        <div>
          <div style={{ fontFamily: LP.mono, color: LP.muted, fontSize: 10, letterSpacing: 1, marginBottom: 12 }}>PROP FIRM RULES</div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
            {rules.map(r => (
              <div key={r.id} style={{ background: LP.surface, border: `1px solid ${UNGU}33`, borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column' as const, gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ClipboardList size={20} color={UNGU} />
                  <div style={{ fontFamily: LP.sans, fontWeight: 700, fontSize: 14, color: LP.text }}>{r.judul}</div>
                </div>
                {r.deskripsi && <div style={{ fontFamily: LP.sans, color: LP.muted, fontSize: 12, lineHeight: 1.55 }}>{r.deskripsi}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' as const, flexWrap: 'wrap' as const }}>
                  {r.link && (
                    <a href={r.link} target="_blank" rel="noopener noreferrer"
                      style={{ fontFamily: LP.mono, fontSize: 10, fontWeight: 700, color: UNGU, textDecoration: 'none', border: `1px solid ${UNGU}55`, padding: '5px 12px', borderRadius: 6, background: `${UNGU}11` }}>
                      BUKA LINK ▸
                    </a>
                  )}
                  {r.file_url && (
                    <a href={r.file_url} target="_blank" rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: LP.mono, fontSize: 10, fontWeight: 700, color: LP.primary, textDecoration: 'none', border: `1px solid ${LP.primary}33`, padding: '5px 12px', borderRadius: 6, background: LP.primaryTint }}>
                      <Download size={11} /> DOWNLOAD
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mr-bottom-spacer" />
    </div>
  );
}
