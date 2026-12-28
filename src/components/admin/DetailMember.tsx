// Detail satu member di tabel admin: kontak, tanggal gabung, aktivitas, pesanan.
// Nomor WA & email diambil dari pesanan (tabel members tidak menyimpannya).
import type { CSSProperties, ReactNode } from 'react';
import { lamaLalu, linkWa, type Kontak } from '../../lib/memberAdmin';

const mono = '"Geist Mono",monospace';
const waktu = (iso?: string | null, jam = false) => !iso ? null : new Date(iso).toLocaleString('id-ID', {
  timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', ...(jam ? { hour: '2-digit', minute: '2-digit' } : {}),
}) + (jam ? ' WIB' : '');
const WARNA_STATUS: Record<string, string> = { aktif: 'var(--mr-up)', pending: '#f59e0b', dibayar: '#3b82f6' };
const tautan: CSSProperties = { color: 'var(--mr-up)', textDecoration: 'none', fontWeight: 700 };

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontFamily: mono, fontSize: 9, letterSpacing: 1, color: 'var(--mr-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13, color: 'var(--mr-text)', overflowWrap: 'anywhere' }}>
        {children || <span style={{ color: 'var(--mr-muted)' }}>Belum ada data</span>}
      </div>
    </div>
  );
}

export default function DetailMember({ member: m, kontak, orders }: { member: any; kontak?: Kontak; orders: any[] }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const wa: string | undefined = m.no_hp || kontak?.wa;
  const email: string | undefined = m.email || kontak?.email;
  const chat = linkWa(wa);
  return (
    <div data-detail-member={m.id} style={{ padding: '16px 20px 18px', background: 'var(--ap-kartu, var(--mr-panel))', borderBottom: '1px solid var(--mr-border)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: '14px 20px' }}>
        <Baris label="TANGGAL JOIN">{waktu(m.created_at)}</Baris>
        <Baris label="TERAKHIR AKTIF">{m.last_seen ? `${lamaLalu(m.last_seen)} (${waktu(m.last_seen, true)})` : 'Belum pernah login'}</Baris>
        <Baris label="NOMOR WA">{wa && <>{wa}{chat && <> · <a href={chat} target="_blank" rel="noreferrer" style={tautan}>Chat ↗</a></>}</>}</Baris>
        <Baris label="EMAIL">{email && <a href={`mailto:${email}`} style={{ ...tautan, fontWeight: 400 }}>{email}</a>}</Baris>
        <Baris label="ALAMAT">{m.alamat}</Baris>
        <Baris label="DISCORD">{m.discord_username}</Baris>
        <Baris label="STATUS FUNDED">{m.funded_status}</Baris>
        <Baris label="TRADINGVIEW">{/^https?:\/\//i.test(m.tradingview_url || '') ? <a href={m.tradingview_url} target="_blank" rel="noreferrer" style={tautan}>Buka chart ↗</a> : m.tradingview_url}</Baris>
      </div>
      <div style={{ fontFamily: mono, fontSize: 9, letterSpacing: 1, color: 'var(--mr-muted)', margin: '16px 0 6px' }}>PESANAN ({orders.length})</div>
      {orders.length === 0 && <div style={{ fontSize: 12, color: 'var(--mr-muted)' }}>Belum ada pesanan</div>}
      {orders.map(o => (
        <div key={o.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 14px', fontSize: 12, color: 'var(--mr-text)', padding: '4px 0' }}>
          <span style={{ fontWeight: 600 }}>{o.products?.nama || o.tier_member || 'Kelas'}{o.products?.nama && o.plan_type ? ` · ${o.plan_type}` : ''}</span>
          <span style={{ color: 'var(--mr-muted)' }}>{waktu(o.created_at)}</span>
          <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: WARNA_STATUS[o.status] || 'var(--mr-muted)' }}>{String(o.status || '').toUpperCase()}</span>
        </div>
      ))}
    </div>
  );
}
