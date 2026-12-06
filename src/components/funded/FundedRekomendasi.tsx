// Sub-tab "Rekomendasi" menu Funded — prop firm pilihan mentor dari tabel brokers (jenis = 'propfirm').
import { useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { cariRuleFirm } from '../../lib/propfirmRules';
import { LP, kartu } from './lp';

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

export default function FundedRekomendasi({ firms }: { firms: FirmRekomendasi[] }) {
  if (firms.length === 0) {
    return (
      <div style={{ ...kartu, padding: '36px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: LP.text, marginBottom: 6 }}>Rekomendasi sedang disiapkan mentor</div>
        <div style={{ fontSize: 13, color: LP.muted }}>Sambil menunggu, bandingkan rules 9 prop firm di <a href="#funded/rules" style={{ color: LP.primary, fontWeight: 600 }}>tab Rules Prop Firm</a>.</div>
      </div>
    );
  }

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
            {rule?.catatan && <div style={{ fontSize: 12, color: '#b45309' }}>⚠ {rule.catatan}</div>}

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
