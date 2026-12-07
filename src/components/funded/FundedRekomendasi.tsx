// Sub-tab "Rekomendasi" menu Funded — prop firm pilihan mentor dari tabel brokers (jenis = 'propfirm').
import { useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { cariRuleFirm, PERINGKAT, REPUTASI, WARNA_TINGKAT } from '../../lib/propfirmRules';
import { LP, kartu } from './lp';
import RatingBadge from './RatingBadge';

export interface FirmRekomendasi {
  id: string;
  nama: string;
  logo_url?: string | null;
  link?: string | null;
  diskon?: string | null;
  deskripsi?: string | null;
}

function TombolSalin({ teks }: { teks: string }) {
  const [ok, setOk] = useState(false);
  const salin = async () => {
    try { await navigator.clipboard.writeText(teks); setOk(true); setTimeout(() => setOk(false), 1500); } catch { /* clipboard ditolak browser */ }
  };
  return (
    <button onClick={salin} title="Salin kode"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: `1px dashed ${LP.primary}`, background: LP.primaryTint, color: LP.primary,
        borderRadius: 8, padding: '5px 10px', fontFamily: LP.mono, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
      {teks} {ok ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

function KartuMentor({ firms }: { firms: FirmRekomendasi[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
      {firms.map((f) => {
        const rule = cariRuleFirm(f.nama);
        return (
          <div key={f.id} style={{ ...kartu, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {f.logo_url || rule
                ? <img src={f.logo_url || rule!.logo} alt="" width={42} height={42} style={{ borderRadius: 10, border: `1px solid ${LP.border}`, background: '#fff', objectFit: 'contain', flexShrink: 0 }} />
                : <div style={{ width: 42, height: 42, borderRadius: 10, background: LP.primaryTint, color: LP.primary, display: 'grid', placeItems: 'center', fontWeight: 800 }}>{f.nama?.[0]?.toUpperCase()}</div>}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: LP.text }}>{f.nama}</div>
                {rule && <div style={{ fontSize: 11.5, color: LP.muted }}>Acuan: {rule.programAcuan}</div>}
                {rule && <div style={{ marginTop: 4 }}><RatingBadge id={rule.id} lengkap /></div>}
              </div>
            </div>

            {f.deskripsi && <div style={{ fontSize: 13.5, color: LP.muted, lineHeight: 1.6 }}>{f.deskripsi}</div>}

            {rule && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
                {[['Target', rule.target], ['Daily', rule.dailyDD], ['Max DD', rule.maxDD]].map(([k, v]) => (
                  <div key={k} style={{ background: LP.bg, borderRadius: 8, padding: '7px 8px' }}>
                    <div style={{ fontSize: 10, color: LP.muted, fontFamily: LP.mono, textTransform: 'uppercase' }}>{k}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: LP.text }}>{v}</div>
                  </div>
                ))}
              </div>
            )}
            {rule?.catatan && <div style={{ fontSize: 12, color: '#d97706' }}>⚠ {rule.catatan}</div>}

            {f.diskon && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5, color: LP.muted }}>
                Kode diskon: <TombolSalin teks={f.diskon} />
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
              {f.link && (
                <a href={f.link} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: LP.primary, color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 13, padding: '9px 14px', borderRadius: 8 }}>
                  Daftar <ExternalLink size={14} />
                </a>
              )}
              {rule && (
                <a href="#funded/rules" style={{ display: 'inline-flex', alignItems: 'center', fontSize: 13, fontWeight: 600, color: LP.primary, textDecoration: 'none', padding: '9px 6px' }}>
                  Lihat rules →
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const judul = { fontFamily: LP.mono, fontSize: 10.5, letterSpacing: 1, color: LP.primary, textTransform: 'uppercase' as const, marginBottom: 8 };

export default function FundedRekomendasi({ firms }: { firms: FirmRekomendasi[] }) {
  const idMentor = new Set(firms.map((f) => cariRuleFirm(f.nama)?.id).filter(Boolean));
  return (
    <div>
      <div style={judul}>Pilihan mentor</div>
      {firms.length > 0
        ? <KartuMentor firms={firms} />
        : <div style={{ ...kartu, padding: '20px', fontSize: 13, color: LP.muted }}>Rekomendasi mentor sedang disiapkan. Sambil menunggu, lihat peringkat di bawah.</div>}

      <div style={{ ...judul, marginTop: 28 }}>Peringkat 9 prop firm untuk trader Indonesia</div>
      <p style={{ fontSize: 13, color: LP.muted, margin: '0 0 12px', lineHeight: 1.6 }}>
        Rating 1–10 dari Menolak Rugi: skor Trustpilot, rekam jejak payout, pola keluhan pemakai, dan apakah Indonesia boleh memakai layanannya.
        Patokan utamanya: kalau tidak melanggar rules, apakah payout dibayar tanpa kendala.
      </p>
      <div style={{ ...kartu, overflow: 'hidden' }}>
        {PERINGKAT.map((f, i) => {
          const r = REPUTASI[f.id];
          const c = WARNA_TINGKAT[r.tingkat];
          return (
            <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: i < PERINGKAT.length - 1 ? `1px solid ${LP.border}` : 'none', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: LP.mono, fontSize: 12, color: LP.muted, width: 18 }}>{i + 1}</span>
              <img src={f.logo} alt="" width={30} height={30} style={{ borderRadius: 7, border: `1px solid ${LP.border}`, background: '#fff', objectFit: 'contain', flexShrink: 0 }} />
              <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: LP.text }}>
                  {f.nama}{r.utama && ' ⭐'}
                  {idMentor.has(f.id) && <span style={{ marginLeft: 6, fontSize: 10, fontFamily: LP.mono, color: LP.primary, border: `1px solid ${LP.primary}`, borderRadius: 4, padding: '1px 5px' }}>PILIHAN MENTOR</span>}
                </div>
                <div style={{ fontSize: 12, color: c, fontWeight: 600 }}>{r.rekomendasi}{r.peringatan && <span style={{ color: '#ef4444' }}> · ⚠ {r.peringatan}</span>}</div>
              </div>
              <div style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 70, height: 6, borderRadius: 99, background: LP.border, overflow: 'hidden' }}>
                  <div style={{ width: `${r.rating * 10}%`, height: '100%', background: c }} />
                </div>
                <span style={{ fontFamily: LP.mono, fontWeight: 700, fontSize: 14, color: LP.text, minWidth: 44, textAlign: 'right' }}>{String(r.rating).replace('.', ',')}</span>
                <a href={`/panduan-propfirm#${r.repAnchor}`} target="_blank" rel="noopener" title="Baca ulasan lengkap"
                  style={{ color: LP.primary, display: 'inline-flex' }}><ExternalLink size={14} /></a>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 12, color: LP.muted, marginTop: 10 }}>
        Rating dicek 6 Desember 2026. Ulasan lengkap per firm ada di{' '}
        <a href="/panduan-propfirm" target="_blank" rel="noopener" style={{ color: LP.primary, fontWeight: 600 }}>Panduan Rules Prop Firm</a>.
      </div>
    </div>
  );
}
