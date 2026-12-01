// Kartu tautan ke panduan rules prop firm (halaman statis public/panduan-propfirm.html → /panduan-propfirm).
// Dipakai di dashboard member: tab Broker & Prop Firm dan tab Status Trading.
import { BookOpen, ExternalLink } from 'lucide-react';

export default function PanduanPropfirmLink() {
  return (
    <a
      href="/panduan-propfirm"
      target="_blank"
      rel="noopener"
      style={{
        display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none',
        background: 'var(--mr-panel)', border: '1px solid var(--mr-gold)', borderRadius: 12,
        padding: '14px 18px', marginBottom: 20, color: 'var(--mr-text)',
      }}
    >
      <BookOpen size={22} style={{ color: 'var(--mr-gold)', flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Panduan Rules Prop Firm</div>
        <div style={{ fontSize: 12, color: 'var(--mr-muted, #a8a29e)' }}>
          Drawdown, payout, news, dan larangan 8 prop firm dalam bahasa sederhana, lengkap dengan contoh kasus.
        </div>
      </div>
      <ExternalLink size={16} style={{ color: 'var(--mr-gold)', flexShrink: 0 }} />
    </a>
  );
}
