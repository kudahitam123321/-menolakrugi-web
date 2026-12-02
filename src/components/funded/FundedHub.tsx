// Menu "Funded" di dashboard member: 4 sub-tab (Panduan, Rules, Rekomendasi, Status Saya).
// Sub-tab aktif disimpan di URL hash oleh DashboardPage (#funded/rules). Spec:
// docs/superpowers/specs/2026-12-02-menu-funded-dashboard-design.md
import type { ReactNode } from 'react';
import { BookOpen, Table2, Star, Rocket, Lock } from 'lucide-react';
import FundedPanduan from './FundedPanduan';
import FundedRules from './FundedRules';
import FundedRekomendasi, { type FirmRekomendasi } from './FundedRekomendasi';
import { LP, kartu } from './lp';

export type SubFunded = 'panduan' | 'rules' | 'rekomendasi' | 'status';
export const SUB_FUNDED: readonly SubFunded[] = ['panduan', 'rules', 'rekomendasi', 'status'];

const TAB: { id: SubFunded; label: string; Icon: typeof BookOpen }[] = [
  { id: 'panduan', label: 'Panduan', Icon: BookOpen },
  { id: 'rules', label: 'Rules Prop Firm', Icon: Table2 },
  { id: 'rekomendasi', label: 'Rekomendasi', Icon: Star },
  { id: 'status', label: 'Status Saya', Icon: Rocket },
];

interface Props {
  sub: SubFunded;
  onSub: (s: SubFunded) => void;
  firms: FirmRekomendasi[];
  statusContent: ReactNode;
  statusTerkunci: boolean;
}

export default function FundedHub({ sub, onSub, firms, statusContent, statusTerkunci }: Props) {
  return (
    <div className="mr-content-pad" style={{ padding: 24, background: LP.bg, minHeight: '100%' }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: LP.mono, color: LP.primary, fontSize: 10, letterSpacing: 1, marginBottom: 6 }}>FUNDED</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 4px', color: LP.text }}>Pusat Funded</h2>
        <p style={{ color: LP.muted, fontSize: 13, margin: 0 }}>Cara lolos challenge, rules prop firm, rekomendasi mentor, dan status funded kamu.</p>
      </div>

      <div role="tablist" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, marginBottom: 20, borderBottom: `1px solid ${LP.border}` }}>
        {TAB.map(({ id, label, Icon }) => {
          const on = sub === id;
          return (
            <button key={id} role="tab" aria-selected={on} onClick={() => onSub(id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: LP.sans, fontSize: 13.5,
                fontWeight: on ? 700 : 500, color: on ? LP.primary : LP.muted, background: 'transparent', border: 'none',
                borderBottom: `2px solid ${on ? LP.primary : 'transparent'}`, padding: '8px 10px', marginBottom: -1 }}>
              <Icon size={15} />{label}{id === 'status' && statusTerkunci && <Lock size={12} />}
            </button>
          );
        })}
      </div>

      {sub === 'panduan' && <FundedPanduan />}
      {sub === 'rules' && <FundedRules />}
      {sub === 'rekomendasi' && <FundedRekomendasi firms={firms} />}
      {sub === 'status' && (statusTerkunci ? (
        <div style={{ ...kartu, padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🔒</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: LP.text, marginBottom: 8 }}>Status Saya khusus member kelas</div>
          <div style={{ fontSize: 13.5, color: LP.muted, maxWidth: 440, margin: '0 auto 18px', lineHeight: 1.6 }}>
            Status funded (Demo, Phase 1, Phase 2, Master, Payout) terhubung ke role dan nickname di Discord member kelas SMC.
          </div>
          <a href="/pricing-kelas" style={{ display: 'inline-block', background: LP.primary, color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 14, padding: '10px 18px', borderRadius: 8 }}>
            Lihat kelas SMC
          </a>
        </div>
      ) : statusContent)}
    </div>
  );
}
