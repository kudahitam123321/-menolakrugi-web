// components/EventPromoProduk.tsx — Kartu detail event promo (mis. Christmas Sale) di tab Produk dashboard member:
// judul, bonus (Buy 1 Get 1), diskon per produk & paket, dan hitung mundur ke akhir event.
// Hanya tampil selama event berjalan (rincianEvent → null di luar itu). Isi dari tabel promo_event.

import React from 'react';
import { Gift, Clock, ArrowRight } from 'lucide-react';
import { fmtTanggalRilis, rincianEvent, temaEvent, type KeyPaket, type ProdukJual, type PromoEvent } from '../lib/indikatorV5';

const mono = '"Geist Mono",monospace';

function sisa(ms: number): string {
  if (ms <= 0) return 'berakhir';
  const h = Math.floor(ms / 86400000);
  const j = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h} hari ${j} jam` : `${j} jam ${m} menit`;
}

export default function EventPromoProduk({ event, produk, kelas, onPilih, menyatu }: {
  event: PromoEvent | null | undefined;
  produk: ProdukJual[];
  kelas?: boolean;
  /** Pilih produk + paket unggulan di katalog (tombol di kotak bonus). */
  onPilih?: (productId: string, plan: KeyPaket) => void;
  /** Halaman sudah berlatar tema event: kartu jadi kaca transparan tanpa gambar sendiri supaya menyatu. */
  menyatu?: boolean;
}) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const r = rincianEvent(event, produk, now, { kelas });
  if (!r) return null;
  const tema = temaEvent(r.nama);

  return (
    <div data-event-produk style={{ position: 'relative', overflow: 'hidden', borderRadius: 14, background: menyatu ? 'rgba(2,6,23,.35)' : tema.latar, border: menyatu ? '1px solid rgba(255,255,255,.14)' : 'none', backdropFilter: menyatu ? 'blur(6px)' : undefined, color: '#fff', padding: '20px 22px', boxShadow: '0 6px 20px rgba(2,6,23,.18)' }}>
      {tema.gambar && !menyatu && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: `url(${tema.gambar}) center / cover no-repeat`, opacity: 0.28 }} />}
      <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: 1, background: '#4ade80', color: '#052e16', padding: '3px 9px', borderRadius: 20 }}>
              {tema.ikon} EVENT BERJALAN · {r.nama.toUpperCase()}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: mono, fontSize: 11, color: '#cbd5e1' }}>
              <Clock size={12} /> sisa {sisa(r.selesai.getTime() - now.getTime())} · s/d {fmtTanggalRilis(r.selesai)}
            </span>
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.25 }}>{r.judul || r.nama}</div>
          {r.subjudul && <div style={{ fontSize: 13.5, color: '#dbe4f0', marginTop: 4, lineHeight: 1.5 }}>{r.subjudul}</div>}

          {r.diskon.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              {r.diskon.map((d) => (
                <div key={d.product_id} style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, padding: '8px 12px' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>{d.nama}</div>
                  <div style={{ fontFamily: mono, fontSize: 11, color: '#bbf7d0', marginTop: 2 }}>
                    {d.paket.map((x) => `${x.nama} -${x.diskon}%`).join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          )}
          {kelas && <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 8 }}>Harga di atas sudah termasuk diskon khusus member kelas.</div>}
        </div>

        {r.bonus && (
          <div style={{ flex: '0 1 300px', background: 'rgba(250,204,21,.12)', border: '1px solid rgba(250,204,21,.45)', borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: 1, color: '#fde68a' }}>
              <Gift size={13} /> BONUS EVENT
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, marginTop: 6, lineHeight: 1.45 }}>{r.bonus}</div>
            {r.unggulan && onPilih && (
              <button onClick={() => onPilih(r.unggulan!.product_id, r.unggulan!.plan)}
                style={{ marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#facc15', color: '#1c1917', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
                Pilih {r.unggulan.nama.replace(/^SMC by MenolakRugi/i, 'SMC')} {r.unggulan.paket} <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Ajakan ringkas di beranda dashboard selama event berjalan: bonus/judul event, diskon terbesar untuk member ini,
 *  sisa waktu, dan tombol ke tab Produk. Seluruh kartu bisa diklik. */
export function EventPromoHook({ event, produk, kelas, onBuka }: {
  event: PromoEvent | null | undefined;
  produk: ProdukJual[];
  kelas?: boolean;
  onBuka: () => void;
}) {
  const now = new Date();
  const r = rincianEvent(event, produk, now, { kelas });
  if (!r) return null;
  const tema = temaEvent(r.nama);
  const maks = Math.max(0, ...r.diskon.flatMap((d) => d.paket.map((x) => x.diskon)));
  return (
    <div data-event-hook role="button" tabIndex={0} onClick={onBuka} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onBuka(); } }}
      style={{ position: 'relative', overflow: 'hidden', cursor: 'pointer', borderRadius: 14, background: tema.latar, color: '#fff', padding: '16px 20px', boxShadow: '0 6px 20px rgba(2,6,23,.18)' }}>
      {tema.gambar && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: `url(${tema.gambar}) center / cover no-repeat`, opacity: 0.35 }} />}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: 1, background: '#4ade80', color: '#052e16', padding: '3px 9px', borderRadius: 20 }}>
              {tema.ikon} {r.nama.toUpperCase()}
            </span>
            {maks > 0 && <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, background: '#facc15', color: '#1c1917', padding: '3px 9px', borderRadius: 20 }}>DISKON HINGGA {maks}%</span>}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: mono, fontSize: 11, color: '#cbd5e1' }}>
              <Clock size={12} /> sisa {sisa(r.selesai.getTime() - now.getTime())}
            </span>
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.35 }}>
            {r.bonus ? <><Gift size={15} style={{ verticalAlign: -2, marginRight: 6, color: '#fde68a' }} />{r.bonus}</> : (r.judul || r.nama)}
          </div>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#facc15', color: '#1c1917', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
          Lihat Produk <ArrowRight size={14} />
        </span>
      </div>
    </div>
  );
}
