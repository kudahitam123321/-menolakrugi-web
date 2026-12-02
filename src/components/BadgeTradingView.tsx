// Badge syarat akun TradingView per produk indikator: v5 ke atas "GRATIS" (hijau), v4.x butuh Essential (abu).
// Aturannya di bisaTradingViewGratis() (src/lib/indikatorV5.ts), dicek node scripts/check-indikator-v5.mjs.
import { bisaTradingViewGratis, syaratTradingView } from '../lib/indikatorV5';

export default function BadgeTradingView({ nama, besar = false }: { nama: string | null | undefined; besar?: boolean }) {
  const gratis = bisaTradingViewGratis(nama);
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999, whiteSpace: 'nowrap',
      padding: besar ? '7px 14px' : '4px 10px', fontSize: besar ? 14 : 12, fontWeight: gratis ? 700 : 500,
      background: gratis ? '#dcfce7' : '#f5f5f4', color: gratis ? '#166534' : '#57534e',
      border: `1px solid ${gratis ? '#86efac' : '#e7e5e4'}`,
    }}>
      <span aria-hidden>{gratis ? '✓' : 'ⓘ'}</span>{syaratTradingView(nama)}
    </span>
  );
}
