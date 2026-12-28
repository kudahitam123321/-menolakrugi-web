// Kotak koreksi admin untuk satu trade, tampil di detail trade (di bawah catatan, di atas foto).
import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export interface NilaiKoreksi { admin_note: string | null; admin_note_by: string; admin_note_at: string | null }

export default function KoreksiAdmin({ tradeId, nilai, onSimpan }: {
  tradeId: string; nilai: string; onSimpan: (n: NilaiKoreksi) => void;
}) {
  const [teks, setTeks] = useState(nilai);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const berubah = teks.trim() !== nilai.trim();

  const simpan = async () => {
    setSibuk(true); setPesan('');
    const isi = teks.trim();
    const n: NilaiKoreksi = { admin_note: isi || null, admin_note_by: 'Admin', admin_note_at: isi ? new Date().toISOString() : null };
    const { error } = await supabase.from('trading_journals').update(n).eq('id', tradeId);
    setSibuk(false);
    if (error) { setPesan('Gagal menyimpan: ' + error.message); return; }
    onSimpan(n);
    setPesan(isi ? '✅ Koreksi terkirim ke member.' : '✅ Koreksi dihapus.');
  };

  return (
    <div data-koreksi-admin style={{ background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.35)', borderRadius: 8, padding: '10px 12px', marginTop: 12 }}>
      <div style={{ fontFamily: '"Geist Mono",monospace', fontSize: 9, color: 'var(--mr-gold)', letterSpacing: 1, marginBottom: 6 }}>KOREKSI TRADE INI</div>
      <textarea value={teks} onChange={e => { setTeks(e.target.value); setPesan(''); }} rows={3} aria-label="Koreksi trade ini"
        placeholder="Tulis koreksi untuk trade ini..."
        style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.35)', border: '1px solid var(--mr-border2)', borderRadius: 7, color: 'var(--mr-text)', padding: '8px 10px', fontSize: 13, lineHeight: 1.6, fontFamily: '"Geist",system-ui,sans-serif', resize: 'vertical', outline: 'none' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
        <button onClick={simpan} disabled={sibuk || !berubah}
          style={{ fontFamily: '"Geist",system-ui,sans-serif', fontSize: 12.5, fontWeight: 600, padding: '7px 14px', borderRadius: 8, border: 'none', background: 'var(--mr-gold)', color: '#fff', cursor: sibuk || !berubah ? 'default' : 'pointer', opacity: sibuk || !berubah ? 0.45 : 1 }}>
          {sibuk ? 'Menyimpan...' : nilai.trim() && !teks.trim() ? 'Hapus koreksi' : 'Simpan koreksi'}
        </button>
        {pesan && <span style={{ fontSize: 12, color: pesan.startsWith('✅') ? 'var(--mr-up)' : 'var(--mr-down)' }}>{pesan}</span>}
      </div>
    </div>
  );
}
