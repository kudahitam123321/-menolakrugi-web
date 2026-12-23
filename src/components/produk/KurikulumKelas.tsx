// components/produk/KurikulumKelas.tsx — Isi kurikulum Basic & Advanced, dipakai di /produk#kurikulum.
import React from 'react';
import { supabase } from '../../lib/supabase';

const LP = {
  bg: 'var(--lp-bg)', surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  mono: '"Geist Mono",monospace', radius: 16, radiusSm: 10, shadowSm: '0 1px 3px rgba(0,0,0,0.06)',
};

interface ModulKelas { mod: string; title: string; items: string[]; bonus?: boolean }

// ── BASIC CLASS ───────────────────────────────────────────────────────────
const BASIC_MODULES: ModulKelas[] = [
  {
    mod: 'B1', title: 'Valid Market Structure',
    items: ['Valid Pullback', 'Valid High & Low', 'BOS (Break of Structure)', 'CHoCH (Change of Character)', 'Inducement Dasar'],
  },
  {
    mod: 'B2', title: 'Liquidity',
    items: ['Imbalance', 'EQH & EQL', 'Liquidity Pool', 'Cara Market Mengambil Likuiditas'],
  },
  {
    mod: 'B3', title: 'Point of Interest (POI)',
    items: ['Order Flow', 'Order Block', 'High Probability POI', 'Cara Memilih POI Valid'],
  },
  {
    mod: 'B4', title: 'Simple SMC',
    items: ['Penyatuan Structure + Liquidity + POI', 'Simple Entry Model', 'Basic Market Narrative', 'Top Down Analysis Simple'],
  },
  {
    mod: 'BONUS', title: 'Bonus Basic Tips',
    items: ['Tips membaca market lebih sederhana', 'Cara menghindari entry FOMO', 'Kesalahan umum trader SMC', 'Cara membangun bias harian', 'Penyebab psikologi trading rusak', 'Latihan mapping market structure', 'Rekaman sesi 1 on 1 dengan mentor'],
    bonus: true,
  },
];

// ── ADVANCED CLASS ─────────────────────────────────────────────────────────
const ADVANCED_MODULES: ModulKelas[] = [
  {
    mod: 'A1', title: 'Internal Structure',
    items: ['Internal BOS', 'Internal CHoCH', 'Internal Liquidity', 'Refinement Structure'],
  },
  {
    mod: 'A2', title: 'Top Down Analysis',
    items: ['HTF to LTF Narrative', 'HTF Bias', 'Multi Timeframe Mapping'],
  },
  {
    mod: 'A3', title: 'Konfirmasi Entry',
    items: ['SCOB', 'Mchoch', 'Flip', 'Stack Konfirmasi Model', 'Fractal Entry'],
  },
  {
    mod: 'A4', title: 'IFC',
    items: ['Institutional Funding Candle'],
  },
  {
    mod: 'A5', title: 'Liquidity Optional',
    items: ['PDH-PDL', 'Session'],
  },
  {
    mod: 'A6', title: 'Trading Plan',
    items: ['Risk Management'],
  },
  {
    mod: 'A7', title: 'Simple Trading Plan',
    items: ['Template Trading Plan', 'Daily Execution Workflow', 'Journaling & Review', 'Rekaman sesi backtest Simple Trading Plan'],
  },
  {
    mod: 'A8', title: 'Advanced Tips & Deep Discussion',
    items: ['POI Counter', 'Ketika POI tertembus', 'Case Study', 'Real Market Breakdown', 'Advanced Narrative', 'Psychology & Consistency'],
  },
];

export default function KurikulumKelas() {
  const [isMobile, setIsMobile] = React.useState(() => window.matchMedia('(max-width: 767px)').matches);
  React.useEffect(() => { const mq = window.matchMedia('(max-width: 767px)'); const h = (e: MediaQueryListEvent) => setIsMobile(e.matches); mq.addEventListener('change',h); return ()=>mq.removeEventListener('change',h); }, []);
  // Jumlah video asli per jalur (video "COMING SOON" tidak dihitung).
  const [jmlVideo, setJmlVideo] = React.useState<{ basic: number; advanced: number } | null>(null);
  React.useEffect(() => {
    supabase.from('videos').select('judul,kategori').then(({ data }) => {
      if (!data) return;
      const ada = data.filter((v: { judul: string | null; kategori: string | null }) => !/coming soon/i.test(v.judul || ''));
      setJmlVideo({
        basic: ada.filter((v: { judul: string | null; kategori: string | null }) => v.kategori === 'basic' || v.kategori === 'tips-basic').length,
        advanced: ada.filter((v: { judul: string | null; kategori: string | null }) => v.kategori === 'advanced' || v.kategori === 'tips-advanced').length,
      });
    });
  }, []);

  function Jalur({ label, sub, akses, color, modules, jml }: { label: string; sub: string; akses: string; color: string; modules: ModulKelas[]; jml?: number }) {
    const totalMateri = modules.reduce((n, m) => n + m.items.length, 0);
    return (
      <div style={{ background: LP.bg, border: `1px solid ${LP.border}`, borderRadius: LP.radius, overflow: 'hidden', boxShadow: LP.shadowSm, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: isMobile ? '20px 18px' : '24px 26px', background: `linear-gradient(135deg, ${color}1f, ${color}05 70%)`, borderBottom: `1px solid ${LP.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' as const }}>
            <span style={{ fontFamily: LP.mono, fontSize: 11, fontWeight: 700, letterSpacing: 1, color: '#fff', background: color, padding: '4px 10px', borderRadius: 999 }}>{label}</span>
            <span style={{ fontFamily: LP.mono, fontSize: 11, color, fontWeight: 600 }}>{akses}</span>
          </div>
          <div style={{ fontSize: isMobile ? 19 : 22, fontWeight: 800, color: LP.text, marginTop: 12, letterSpacing: -0.4 }}>{sub}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' as const }}>
            {[`${modules.length} modul`, `${totalMateri} materi`, ...(jml ? [`${jml} video`] : [])].map(t => (
              <span key={t} style={{ fontFamily: LP.mono, fontSize: 11, color: LP.text, background: LP.surface, border: `1px solid ${LP.border}`, padding: '4px 10px', borderRadius: 999 }}>{t}</span>
            ))}
          </div>
        </div>
        <div style={{ padding: isMobile ? 14 : 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {modules.map((m, i) => <Modul key={i} mod={m} color={m.bonus ? '#d97706' : color} />)}
        </div>
      </div>
    );
  }

  function Modul({ mod, color }: { mod: ModulKelas; color: string }) {
    const [hover, setHover] = React.useState(false);
    return (
      <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        style={{ border: `1px solid ${hover ? color : LP.border}`, borderRadius: LP.radiusSm, padding: '14px 16px', background: hover ? `${color}0a` : LP.surface, transition: 'border-color .2s, background .2s, transform .2s', transform: hover ? 'translateY(-1px)' : 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: LP.mono, fontSize: 11, fontWeight: 700, color, background: `${color}17`, minWidth: 44, height: 26, padding: '0 8px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 7, flexShrink: 0 }}>{mod.mod}</span>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: LP.text }}>{mod.title}</span>
          <span style={{ fontFamily: LP.mono, fontSize: 10, color: LP.muted, flexShrink: 0 }}>{mod.items.length} materi</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 6, marginTop: 10, paddingLeft: isMobile ? 0 : 56 }}>
          {mod.items.map((it: string, i: number) => (
            <span key={i} style={{ fontSize: 12, color: LP.text, background: LP.bg, border: `1px solid ${LP.border}`, padding: '4px 10px', borderRadius: 999, lineHeight: 1.4 }}>{it}</span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 16 : 24, alignItems: 'start' }}>
      <Jalur label="BASIC CLASS" sub="Smart Money Concept Foundation" akses="Semua tier" color="#16a34a" modules={BASIC_MODULES} jml={jmlVideo?.basic} />
      <Jalur label="ADVANCED CLASS" sub="Market Narrative & Execution" akses="Gold & Platinum" color="#7c3aed" modules={ADVANCED_MODULES} jml={jmlVideo?.advanced} />
    </div>
  );
}
