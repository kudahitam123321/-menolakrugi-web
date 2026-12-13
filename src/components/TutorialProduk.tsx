// components/TutorialProduk.tsx — Sub-tab "Tutorial" di menu Produk.
// TradingView: terbuka untuk semua. cTrader (indikator + cBot): terkunci kecuali pemilik indikator Lifetime aktif
// (syarat sama dengan request cTrader, lib/ctraderRequest).
import { useState } from 'react';
import { berhakCtrader } from '../lib/ctraderRequest';
import type { OrderIndikator } from '../lib/indikatorV5';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)', primaryTint: 'var(--lp-primary-tint)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};

interface Tutorial { id: string; judul: string; ket: string; video?: string; gambar?: string; ctrader?: boolean }

export const TUTORIAL: { grup: string; ikon: string; item: Tutorial[] }[] = [
  {
    grup: 'TradingView', ikon: '📈', item: [
      { id: 'tv-v5', judul: 'Pasang indikator SMC v5', ket: 'Buka link indikator dari admin → Tambah ke favorit → Indikator → Favorit.', video: 'https://youtu.be/bh779euyO8c' },
      { id: 'tv-v4', judul: 'Setting indikator SMC v4.x', ket: 'Penjelasan setting indikator versi sebelumnya.', video: 'https://youtu.be/4FTcwvapjhs' },
      { id: 'tv-scob', judul: 'Pakai SCOB POI untuk scalping', ket: 'Cara pakai indikator bonus SCOB POI (pagi & malam).', video: 'https://youtu.be/FMIF3R93j8Y' },
      { id: 'tv-alarm', judul: 'Pasang alarm v5', ket: 'Alarm pending order, order terisi, TP/SL kena — termasuk set zona waktu.', gambar: '/tutorial/alarm-tradingview.webp' },
    ],
  },
  {
    grup: 'cTrader', ikon: '🤖', item: [
      { id: 'ct-indi', judul: 'Pasang indikator di cTrader (PC)', ket: 'Klik 2x file .algo → ikon Indikator → pilih → atur zona waktu → Tambahkan ke Grafik.', gambar: '/tutorial/indikator-ctrader-pc.webp', ctrader: true },
      { id: 'ct-bot-pc', judul: 'Jalankan cBot di cTrader (PC)', ket: 'Menu Algo → cBot → XAUUSD m5 → jalankan di cloud.', gambar: '/tutorial/cbot-ctrader-pc.webp', ctrader: true },
      { id: 'ct-bot-hp', judul: 'Jalankan cBot lewat HP', ket: 'Simpan file .algo → My cTrader → Algo → Add instance → Start cBot.', gambar: '/tutorial/cbot-ctrader-hp.webp', ctrader: true },
    ],
  },
];

export default function TutorialProduk({ orders }: { orders: OrderIndikator[] }) {
  const bukaCtrader = !!berhakCtrader(orders);
  const [terbuka, setTerbuka] = useState<string | null>(null);

  return (
    <div style={{ display: 'grid', gap: 22, fontFamily: LP.sans }}>
      {TUTORIAL.map((g) => (
        <section key={g.grup}>
          <div style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 10, letterSpacing: 1, marginBottom: 10 }}>{g.ikon} TUTORIAL {g.grup.toUpperCase()}</div>
          <div style={{ display: 'grid', gap: 10 }}>
            {g.item.map((t) => {
              const kunci = !!t.ctrader && !bukaCtrader;
              const buka = terbuka === t.id && !kunci;
              return (
                <div key={t.id} data-tutorial={t.id} data-terkunci={kunci ? '1' : '0'}
                  style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 12, padding: 14, opacity: kunci ? 0.75 : 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' as const }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: LP.primaryTint, display: 'grid', placeItems: 'center', fontSize: 17, flexShrink: 0 }}>
                      {kunci ? '🔒' : t.video ? '▶️' : '🖼️'}
                    </div>
                    <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: LP.text }}>{t.judul}</div>
                      <div style={{ fontSize: 12, color: LP.muted, marginTop: 2, lineHeight: 1.5 }}>
                        {kunci ? 'Terkunci — khusus pemilik indikator paket Lifetime (versi cTrader).' : t.ket}
                      </div>
                    </div>
                    {!kunci && t.video && (
                      <a href={t.video} target="_blank" rel="noopener noreferrer"
                        style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: '#fff', background: LP.primary, padding: '8px 12px', borderRadius: 8, textDecoration: 'none', whiteSpace: 'nowrap' as const }}>
                        Tonton Video →
                      </a>
                    )}
                    {!kunci && t.gambar && (
                      <button onClick={() => setTerbuka(buka ? null : t.id)}
                        style={{ marginLeft: 'auto', fontFamily: LP.sans, fontSize: 12, fontWeight: 700, color: LP.primary, background: 'transparent', border: `1px solid ${LP.primary}`, padding: '7px 12px', borderRadius: 8, cursor: 'pointer', whiteSpace: 'nowrap' as const }}>
                        {buka ? 'Tutup' : 'Lihat Panduan'}
                      </button>
                    )}
                  </div>
                  {buka && t.gambar && (
                    <a href={t.gambar} target="_blank" rel="noopener noreferrer" title="Buka ukuran penuh">
                      <img src={t.gambar} alt={t.judul} loading="lazy" style={{ display: 'block', width: '100%', marginTop: 12, borderRadius: 8 }} />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
