// components/RequestCtrader.tsx — Kartu "Indikator + cBot versi cTrader" di menu Produk.
// Pemilik indikator Lifetime mengisi nomor akun cTrader, lalu diteruskan ke WhatsApp admin dengan pesan siap kirim.
// Tidak ada data yang disimpan — admin membuat file .algo terkunci ke akun itu dan mengirimnya manual.
import { useState } from 'react';
import { berhakCtrader, parseAkunCtrader, pesanWaCtrader, punyaOrderIndikator, MAKS_AKUN_CTRADER } from '../lib/ctraderRequest';
import type { OrderIndikator } from '../lib/indikatorV5';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)', primaryTint: 'var(--lp-primary-tint)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const WA_ADMIN = 'https://wa.me/6281242224939';

type Order = OrderIndikator & { products?: { nama?: string } | null };

const tombolGaya = { marginLeft: 'auto', fontFamily: LP.sans, fontSize: 13, fontWeight: 700, color: '#fff', background: LP.primary, border: 'none', padding: '9px 14px', borderRadius: 8, cursor: 'pointer', whiteSpace: 'nowrap' as const };

export default function RequestCtrader({ orders, member, onTutorial }: {
  orders: Order[]; member?: { nama?: string; email?: string } | null; onTutorial?: () => void;
}) {
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!punyaOrderIndikator(orders)) return null;
  const dasar = berhakCtrader(orders);

  const kirim = () => {
    const { akun, error: e } = parseAkunCtrader(teks);
    if (e) { setError(e); return; }
    setError(null);
    const pesan = pesanWaCtrader({ nama: member?.nama, email: member?.email, produk: dasar?.products?.nama, akun });
    window.open(`${WA_ADMIN}?text=${encodeURIComponent(pesan)}`, '_blank');
  };

  return (
    <div data-ctrader-status={dasar ? 'berhak' : 'tidak-berhak'} style={{ background: LP.surface, border: '1px solid rgba(22,163,74,.35)', borderRadius: 14, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', fontFamily: LP.sans }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' as const }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: LP.primaryTint, display: 'grid', placeItems: 'center', fontSize: 20, flexShrink: 0 }}>🤖</div>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: LP.text }}>Indikator + cBot versi cTrader</div>
          <div style={{ fontSize: 12, color: LP.muted, marginTop: 2, lineHeight: 1.5 }}>
            {dasar
              ? 'Gratis untuk pemilik paket Lifetime. File dikunci ke nomor akun cTrader kamu.'
              : 'Khusus pemilik indikator paket Lifetime. File dikunci ke nomor akun cTrader kamu.'}
          </div>
        </div>
        {dasar && onTutorial && (
          <button onClick={onTutorial} style={{ ...tombolGaya, marginLeft: 'auto', color: LP.primary, background: 'transparent', border: `1px solid ${LP.primary}` }}>Tutorial Pasang</button>
        )}
        {!buka && (
          <button onClick={() => setBuka(true)} style={{ ...tombolGaya, marginLeft: dasar && onTutorial ? 0 : 'auto' }}>Request cTrader →</button>
        )}
      </div>

      {buka && !dasar && (
        <div style={{ marginTop: 14, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10, padding: '12px 14px' }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: '#b91c1c' }}>Kamu belum memenuhi syarat.</div>
          <div style={{ fontSize: 12, color: '#7f1d1d', marginTop: 6, lineHeight: 1.6 }}>
            Indikator + cBot cTrader khusus untuk pemilik indikator <b>paket Lifetime</b> yang masih aktif. Paket Bulanan/Tahunan belum termasuk.
            Upgrade ke Lifetime lewat katalog di bawah, atau hubungi admin lewat menu Bantuan.
          </div>
        </div>
      )}

      {buka && dasar && (
        <div style={{ marginTop: 14, borderTop: `1px solid ${LP.border}`, paddingTop: 14 }}>
          <label htmlFor="akun-ctrader" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: LP.text, marginBottom: 6 }}>
            Nomor akun cTrader (maks. {MAKS_AKUN_CTRADER}, pisahkan dengan koma — mis. akun demo + live)
          </label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' as const }}>
            <input id="akun-ctrader" inputMode="numeric" value={teks} placeholder="contoh: 5502786, 1133049"
              onChange={(e) => { setTeks(e.target.value); setError(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter') kirim(); }}
              style={{ flex: '1 1 220px', fontFamily: LP.mono, fontSize: 14, padding: '9px 12px', borderRadius: 8, border: `1px solid ${error ? '#ef4444' : LP.border}`, background: 'transparent', color: LP.text, outline: 'none' }} />
            <button onClick={kirim} style={{ ...tombolGaya, marginLeft: 0 }}>Kirim ke Admin via WA →</button>
          </div>
          {error && <div role="alert" style={{ fontSize: 12, color: '#ef4444', marginTop: 6 }}>{error}</div>}
          <div style={{ fontSize: 11, color: LP.muted, marginTop: 8, lineHeight: 1.6 }}>
            Nomor akun terlihat di cTrader pada baris akun: Live • Nama • <b>nomor akun</b> • Broker. Admin akan mengirim file .algo indikator + cBot lewat WhatsApp.
            Indikator dipasang lewat cTrader di laptop/PC; cBot bisa dijalankan dari HP.
          </div>
        </div>
      )}
    </div>
  );
}
