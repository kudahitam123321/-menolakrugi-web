// Pencarian cepat member di panel admin (tombol di bar atas / Ctrl+K).
// Pilih hasil → buka tab Member dengan nama sudah terisi di kotak cari.
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';

export interface HasilMember { id: string; nama: string; discord_username?: string | null; tier?: string | null; is_active?: boolean | null; last_seen?: string | null }

export default function CariMember({ onTutup, onPilih }: { onTutup: () => void; onPilih: (m: HasilMember) => void }) {
  const [q, setQ] = useState('');
  const [hasil, setHasil] = useState<HasilMember[]>([]);
  const [muat, setMuat] = useState(false);
  const [sorot, setSorot] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { input.current?.focus(); }, []);

  useEffect(() => {
    const kata = q.trim().replace(/[%,()]/g, ' ').trim();
    if (kata.length < 2) { setHasil([]); return; }
    let batal = false;
    setMuat(true);
    const t = setTimeout(async () => {
      const { data } = await supabase.from('members')
        .select('id,nama,discord_username,tier,is_active,last_seen')
        .or(`nama.ilike.%${kata}%,discord_username.ilike.%${kata}%`)
        .order('last_seen', { ascending: false, nullsFirst: false })
        .limit(8);
      if (!batal) { setHasil((data as HasilMember[]) || []); setSorot(0); setMuat(false); }
    }, 250);
    return () => { batal = true; clearTimeout(t); };
  }, [q]);

  const tombol = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onTutup();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSorot(s => Math.min(s + 1, hasil.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSorot(s => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && hasil[sorot]) onPilih(hasil[sorot]);
  };

  return (
    <div onClick={onTutup} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '12vh' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(560px, 92vw)', background: '#0b0b14', border: '1px solid #26263a', borderRadius: 14, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.6)', fontFamily: '"Geist",system-ui,sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid #1a1a2a' }}>
          <span style={{ fontSize: 16 }}>🔍</span>
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} onKeyDown={tombol} placeholder="Ketik nama atau username Discord member…"
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#e7e5e4', fontSize: 15 }} />
          <span style={{ fontFamily: '"Geist Mono",monospace', fontSize: 10, color: '#8888aa', border: '1px solid #26263a', borderRadius: 4, padding: '2px 6px' }}>ESC</span>
        </div>
        <div style={{ maxHeight: 360, overflowY: 'auto' }}>
          {q.trim().length < 2 && <div style={{ padding: '18px 16px', fontSize: 13, color: '#8888aa' }}>Minimal 2 huruf. Enter untuk membuka, ↑↓ untuk memilih.</div>}
          {q.trim().length >= 2 && !muat && hasil.length === 0 && <div style={{ padding: '18px 16px', fontSize: 13, color: '#8888aa' }}>Tidak ada member dengan nama/Discord itu.</div>}
          {hasil.map((m, i) => (
            <button key={m.id} onClick={() => onPilih(m)} onMouseEnter={() => setSorot(i)}
              style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '11px 16px', border: 'none', borderBottom: '1px solid #14141f', background: i === sorot ? 'rgba(22,163,74,0.14)' : 'transparent', color: '#e7e5e4', cursor: 'pointer' }}>
              <span style={{ width: 32, height: 32, borderRadius: 8, background: '#1a1a2a', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>{m.nama?.[0]?.toUpperCase() || '?'}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.nama}</span>
                <span style={{ display: 'block', fontSize: 11.5, color: '#8888aa', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.discord_username ? `Discord: ${m.discord_username}` : 'Discord belum terhubung'}</span>
              </span>
              <span style={{ fontFamily: '"Geist Mono",monospace', fontSize: 10.5, color: '#a3a3c2', border: '1px solid #26263a', borderRadius: 4, padding: '2px 6px', whiteSpace: 'nowrap' }}>{m.tier || '—'}</span>
              {m.is_active === false && <span style={{ fontSize: 10.5, color: '#f59e0b' }}>nonaktif</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
