// Indikator gratis khusus member kelas: sub-tab "Gratis Member" di menu Produk + kartu pintasan di Beranda dashboard.
// Isi (penjelasan, settingan, cara pakai) ada di lib/indikatorGratis.ts.
import { useState } from 'react';
import { AlertTriangle, ArrowRight, Bell, ExternalLink, Gift, PlayCircle, Settings2 } from 'lucide-react';
import { CARA_PASANG, CATATAN_PASANG, INDIKATOR_GRATIS, type IndikatorGratis } from '../lib/indikatorGratis';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)', primaryTint: 'var(--lp-primary-tint)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const HIJAU = '#4ade80';
const KUNING = '#fbbf24';

type Id = IndikatorGratis['id'];

/** Kartu di Beranda dashboard member kelas. */
export function KartuIndikatorGratis({ onBuka }: { onBuka: (id: Id) => void }) {
  return (
    <section data-kartu-gratis style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 12, padding: '16px 18px', fontFamily: LP.sans }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <Gift size={16} color={HIJAU} aria-hidden="true" />
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: LP.text }}>Indikator gratis untuk member kelas</h3>
      </div>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: LP.muted, lineHeight: 1.5 }}>Lengkap dengan cara pasang, settingan, dan cara pakainya.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
        {INDIKATOR_GRATIS.map((x) => (
          <button key={x.id} className="mr-gratis-pilih" onClick={() => onBuka(x.id)}
            style={{ textAlign: 'left', fontFamily: LP.sans, background: LP.primaryTint, border: `1px solid ${LP.border}`, borderRadius: 10, padding: '12px 14px', cursor: 'pointer', color: LP.text, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>{x.nama}<ArrowRight size={15} color={HIJAU} aria-hidden="true" /></span>
            <span style={{ fontSize: 12, color: LP.muted }}>{x.chart} · {x.pair}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const Kotak = ({ judul, ikon, children }: { judul: string; ikon?: React.ReactNode; children: React.ReactNode }) => (
  <section style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: 18, minWidth: 0 }}>
    <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: LP.text }}>{ikon}{judul}</h4>
    {children}
  </section>
);

const Langkah = ({ isi }: { isi: string[] }) => (
  <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 11 }}>
    {isi.map((t, i) => (
      <li key={t} style={{ display: 'grid', gridTemplateColumns: '24px minmax(0,1fr)', gap: 10, fontSize: 14, lineHeight: 1.55, color: LP.text }}>
        <span aria-hidden="true" style={{ fontFamily: LP.mono, fontSize: 12, fontWeight: 700, color: HIJAU, background: LP.primaryTint, borderRadius: 7, height: 24, display: 'grid', placeItems: 'center' }}>{i + 1}</span>
        <span>{t}</span>
      </li>
    ))}
  </ol>
);

const Poin = ({ isi }: { isi: string[] }) => (
  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8, fontSize: 14, lineHeight: 1.55, color: LP.text, listStyle: 'disc' }}>{isi.map((t) => <li key={t}>{t}</li>)}</ul>
);

/** Sub-tab "Gratis Member" di menu Produk. */
export function IndikatorGratisView({ dipilih, onPilih }: { dipilih: Id; onPilih: (id: Id) => void }) {
  const x = INDIKATOR_GRATIS.find((i) => i.id === dipilih) ?? INDIKATOR_GRATIS[0];
  const [gambarSetelan, setGambarSetelan] = useState<string | null>(null);
  const bukaSetelan = gambarSetelan === x.id;
  const tombol = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: LP.sans, fontSize: 14, fontWeight: 700, padding: '11px 18px', borderRadius: 10, textDecoration: 'none' } as const;

  return (
    <div data-gratis={x.id} style={{ display: 'grid', gap: 16, gridTemplateColumns: 'minmax(0,1fr)', fontFamily: LP.sans, color: LP.text }}>
      <div role="group" aria-label="Pilih indikator" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
        {INDIKATOR_GRATIS.map((i) => {
          const aktif = i.id === x.id;
          return (
            <button key={i.id} className="mr-gratis-pilih" aria-pressed={aktif} data-pilih={i.id} onClick={() => onPilih(i.id)}
              style={{ fontFamily: LP.sans, fontSize: 14, fontWeight: 700, padding: '12px 8px', borderRadius: 10, cursor: 'pointer', color: aktif ? '#fff' : LP.text, background: aktif ? LP.primary : LP.surface, border: `1px solid ${aktif ? LP.primary : LP.border}` }}>
              {i.nama}
            </button>
          );
        })}
      </div>

      <section style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: 18, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 20, alignItems: 'start' }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>{x.nama}</h3>
          <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.55, color: LP.text }}>{x.ringkas}</p>
          <dl style={{ margin: '0 0 16px', display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: '6px 14px', fontSize: 14 }}>
            <dt style={{ color: LP.muted }}>Dipakai di</dt><dd style={{ margin: 0, fontWeight: 600 }}>{x.chart}</dd>
            <dt style={{ color: LP.muted }}>Pair</dt><dd style={{ margin: 0, fontWeight: 600 }}>{x.pair}</dd>
            <dt style={{ color: LP.muted }}>Harga</dt><dd style={{ margin: 0, fontWeight: 600, color: HIJAU }}>Gratis untuk member kelas</dd>
          </dl>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <a href={x.link} target="_blank" rel="noopener noreferrer" style={{ ...tombol, color: '#fff', background: LP.primary }}>Buka di TradingView <ExternalLink size={15} aria-hidden="true" /></a>
            {x.video && <a href={x.video} target="_blank" rel="noopener noreferrer" style={{ ...tombol, color: LP.text, border: `1px solid ${LP.border}` }}><PlayCircle size={16} aria-hidden="true" /> Video cara pakai</a>}
          </div>
        </div>
        <figure style={{ margin: 0, minWidth: 0 }}>
          <a href={x.gambar} target="_blank" rel="noopener noreferrer" title="Buka ukuran penuh">
            <img src={x.gambar} alt={`Contoh tampilan ${x.nama} di TradingView`} style={{ display: 'block', borderRadius: 10, border: `1px solid ${LP.border}`, ...(x.gambarTegak ? { width: 'min(100%, 240px)', margin: '0 auto' } : { width: '100%' }) }} />
          </a>
          <figcaption style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.5, color: LP.muted, textAlign: x.gambarTegak ? 'center' : 'left' }}>{x.ketGambar}</figcaption>
        </figure>
      </section>

      <Kotak judul="Fungsinya"><Poin isi={x.fungsi} /></Kotak>

      <Kotak judul="Cara pasang">
        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 14 }}>
          {CARA_PASANG.map((l, i) => (
            <li key={l.judul} style={{ fontSize: 13.5, lineHeight: 1.55, color: LP.muted }}>
              <b style={{ display: 'block', fontSize: 14, color: LP.text, marginBottom: 3 }}><span style={{ color: HIJAU, fontFamily: LP.mono }}>{i + 1}.</span> {l.judul}</b>{l.isi}
            </li>
          ))}
        </ol>
        <p style={{ margin: '14px 0 0', paddingTop: 12, borderTop: `1px solid ${LP.border}`, fontSize: 13, lineHeight: 1.55, color: LP.muted }}>{CATATAN_PASANG}</p>
      </Kotak>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 16, alignItems: 'start' }}>
        <Kotak judul="Settingan" ikon={<Settings2 size={16} color={HIJAU} aria-hidden="true" />}>
          <dl data-setelan style={{ margin: 0 }}>
            {x.setelan.map((s) => (
              <div key={s.nama} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '2px 12px', padding: '9px 0', borderBottom: `1px solid ${LP.border}`, fontSize: 14 }}>
                <dt>{s.nama}</dt><dd style={{ margin: 0, fontWeight: 700, color: s.isi === 'Mati' ? LP.muted : HIJAU, textAlign: 'right' }}>{s.isi}</dd>
                {s.ket && <dd style={{ margin: 0, gridColumn: '1 / -1', fontSize: 12.5, color: LP.muted }}>{s.ket}</dd>}
              </div>
            ))}
          </dl>
          <p style={{ margin: '12px 0 0', fontSize: 13.5, lineHeight: 1.55, color: KUNING }}>{x.catatanSetelan}</p>
          {x.gambarSetelan && (
            <>
              <button onClick={() => setGambarSetelan(bukaSetelan ? null : x.id)} aria-expanded={bukaSetelan} data-gambar-setelan
                style={{ marginTop: 12, fontFamily: LP.sans, fontSize: 13, fontWeight: 700, color: LP.text, background: 'transparent', border: `1px solid ${LP.border}`, padding: '9px 14px', borderRadius: 8, cursor: 'pointer' }}>
                {bukaSetelan ? 'Tutup gambar' : 'Lihat gambar settingan'}
              </button>
              {bukaSetelan && <img src={x.gambarSetelan} alt={`Settingan ${x.nama} di TradingView`} style={{ display: 'block', width: 'min(100%, 437px)', marginTop: 12, borderRadius: 10, border: `1px solid ${LP.border}` }} />}
            </>
          )}
        </Kotak>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'minmax(0,1fr)' }}>
          <Kotak judul="Cara pakai"><Langkah isi={x.pakai} /></Kotak>
          {x.alert && <Kotak judul="Pasang alert" ikon={<Bell size={16} color={HIJAU} aria-hidden="true" />}><Poin isi={x.alert} /></Kotak>}
          <Kotak judul="Yang perlu diingat" ikon={<AlertTriangle size={16} color={KUNING} aria-hidden="true" />}><Poin isi={x.ingat} /></Kotak>
        </div>
      </div>
    </div>
  );
}
