// Badge rating Menolak Rugi untuk prop firm (data: REPUTASI di src/lib/propfirmRules.ts).
import { REPUTASI, WARNA_TINGKAT, fmtRating } from '../../lib/propfirmRules';

export default function RatingBadge({ id, lengkap = false }: { id: string; lengkap?: boolean }) {
  const r = REPUTASI[id];
  if (!r) return null;
  const c = WARNA_TINGKAT[r.tingkat];
  return (
    <span title={r.rekomendasi} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px', borderRadius: 99,
      border: `1px solid ${c}66`, background: `${c}1f`, color: c, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', fontFamily: '"Geist Mono",monospace' }}>
      {r.utama ? '⭐ ' : ''}{fmtRating(r.rating)}/10{lengkap && <span style={{ fontFamily: '"Geist",system-ui,sans-serif', fontWeight: 600 }}>· {r.rekomendasi}</span>}
    </span>
  );
}
