// Sidebar panel admin: kaca melayang (desktop), bisa diciutkan jadi ikon, ada "Cari menu",
// dan jadi laci geser di HP/tablet (< 1024px) yang dibuka dari tombol ☰ di bar atas.
import { useEffect, useRef, useState } from 'react';

export interface ItemSidebar { id: string; label: string; icon: string }
export interface GrupSidebar { h: string | null; items: ItemSidebar[] }

const HIJAU = '#4ade80';
const KACA_SIDEBAR: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,0.09), rgba(255,255,255,0.025) 40%, rgba(255,255,255,0.04))',
  backdropFilter: 'blur(18px) saturate(150%)', WebkitBackdropFilter: 'blur(18px) saturate(150%)',
  border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16,
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 40px rgba(0,0,0,0.35)',
};
const POLOS: React.CSSProperties = { background: 'var(--mr-sidebar)', borderRight: '1px solid var(--mr-border)' };

function filterMenu(grup: GrupSidebar[], q: string): GrupSidebar[] {
  const k = q.trim().toLowerCase();
  if (!k) return grup;
  return grup.map(g => ({ ...g, items: g.items.filter(i => i.label.toLowerCase().includes(k) || i.id.includes(k)) })).filter(g => g.items.length);
}

export default function AdminSidebar({ grup, active, badge, onPilih, onLogout, kaca, kecil, setKecil, laciBuka, setLaciBuka }: {
  grup: GrupSidebar[]; active: string; badge: (id: string) => number; onPilih: (id: string) => void; onLogout: () => void;
  kaca: boolean; kecil: boolean; setKecil: (v: boolean) => void; laciBuka: boolean; setLaciBuka: (v: boolean) => void;
}) {
  const [q, setQ] = useState('');
  const [hp, setHp] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  const kotakCari = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const h = (e: MediaQueryListEvent) => setHp(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  // Laci HP: tutup dengan Esc
  useEffect(() => {
    if (!laciBuka) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setLaciBuka(false); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [laciBuka, setLaciBuka]);

  const ciut = kecil && !hp; // di HP laci selalu lebar penuh
  const tampil = filterMenu(grup, q);
  const pilih = (id: string) => { onPilih(id); setQ(''); if (hp) setLaciBuka(false); };

  const isi = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: ciut ? '12px 8px 6px' : '12px 12px 6px', display: 'flex', gap: 6, alignItems: 'center' }}>
        {ciut ? (
          <button onClick={() => { setKecil(false); setTimeout(() => kotakCari.current?.focus(), 50); }} title="Cari menu"
            style={{ width: '100%', height: 34, borderRadius: 9, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', color: '#cbd5e1', cursor: 'pointer' }}>🔍</button>
        ) : (
          <input ref={kotakCari} value={q} onChange={e => setQ(e.target.value)} placeholder="Cari menu…"
            onKeyDown={e => { if (e.key === 'Enter' && tampil[0]?.items[0]) pilih(tampil[0].items[0].id); if (e.key === 'Escape') setQ(''); }}
            style={{ flex: 1, minWidth: 0, height: 34, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 9, padding: '0 10px', color: '#f1f5f9', fontSize: 12.5, outline: 'none' }} />
        )}
        {hp && <button onClick={() => setLaciBuka(false)} aria-label="Tutup menu" style={{ width: 34, height: 34, borderRadius: 9, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: '#cbd5e1', cursor: 'pointer', fontSize: 16 }}>✕</button>}
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', padding: '2px 0 8px' }}>
        {tampil.length === 0 && <div style={{ padding: '14px 16px', fontSize: 12, color: '#94a3b8' }}>Menu tidak ditemukan.</div>}
        {tampil.map((g, gi) => (
          <div key={gi} style={{ paddingTop: g.h ? 10 : 2 }}>
            {g.h && (ciut
              ? <div style={{ margin: '4px 14px 6px', borderTop: '1px solid rgba(255,255,255,0.1)' }} />
              : <div style={{ fontFamily: '"Geist Mono",monospace', color: '#8b9bb4', fontSize: 9, letterSpacing: 2, padding: '0 18px 6px' }}>{g.h}</div>)}
            {g.items.map(item => {
              const isA = active === item.id;
              const n = badge(item.id);
              return (
                <button key={item.id} onClick={() => pilih(item.id)} title={ciut ? `${item.label}${n ? ` (${n})` : ''}` : undefined}
                  className='ap-sidebar-item'
                  style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, width: ciut ? 'calc(100% - 12px)' : 'calc(100% - 10px)', margin: ciut ? '1px 6px' : '1px 10px 1px 0',
                    padding: ciut ? '10px 0' : '9px 14px', justifyContent: ciut ? 'center' : 'flex-start', border: 'none',
                    borderLeft: ciut ? 'none' : `3px solid ${isA ? HIJAU : 'transparent'}`, borderRadius: ciut ? 10 : '0 10px 10px 0',
                    background: isA ? 'linear-gradient(90deg, rgba(74,222,128,0.2), rgba(74,222,128,0.06))' : 'transparent',
                    color: isA ? HIJAU : '#cbd5e1', cursor: 'pointer', fontSize: 13, fontWeight: isA ? 600 : 400, textAlign: 'left' }}>
                  <span style={{ width: 20, textAlign: 'center', flexShrink: 0, fontSize: 15 }}>{item.icon}</span>
                  {!ciut && <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
                  {n > 0 && (ciut
                    ? <span style={{ position: 'absolute', top: 5, right: 8, width: 8, height: 8, borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 0 2px rgba(2,6,23,0.8)' }} />
                    : <span style={{ fontFamily: '"Geist Mono",monospace', fontSize: 10, fontWeight: 800, background: '#ef4444', color: '#fff', borderRadius: 10, minWidth: 20, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px' }}>{n > 99 ? '99+' : n}</span>)}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', padding: ciut ? '8px 6px' : '8px 10px', display: 'flex', flexDirection: ciut ? 'column' : 'row', gap: 6 }}>
        <button onClick={onLogout} title="Logout"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: ciut ? 'center' : 'flex-start', gap: 8, padding: '8px 10px', background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', fontSize: 13, borderRadius: 8 }}>
          <span>⏻</span>{!ciut && 'Logout'}
        </button>
        {!hp && (
          <button onClick={() => setKecil(!kecil)} title={kecil ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
            style={{ padding: '8px 10px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer', fontSize: 13, borderRadius: 8 }}>
            {kecil ? '»' : '«'}
          </button>
        )}
      </div>
    </div>
  );

  if (hp) {
    return laciBuka ? (
      <div onClick={() => setLaciBuka(false)} style={{ position: 'fixed', inset: 0, zIndex: 150, background: 'rgba(0,0,0,0.5)' }}>
        <aside onClick={e => e.stopPropagation()}
          style={{ position: 'absolute', top: 8, bottom: 8, left: 8, width: 'min(280px, 84vw)', ...(kaca ? { ...KACA_SIDEBAR, background: 'rgba(2,6,23,0.82)' } : { ...POLOS, borderRadius: 12 }), overflow: 'hidden' }}>
          {isi}
        </aside>
      </div>
    ) : null;
  }

  return (
    <aside style={{ width: ciut ? 64 : 228, flexShrink: 0, transition: 'width .2s ease', overflow: 'hidden',
      ...(kaca ? { ...KACA_SIDEBAR, margin: '10px 0 10px 10px' } : POLOS) }}>
      {isi}
    </aside>
  );
}
