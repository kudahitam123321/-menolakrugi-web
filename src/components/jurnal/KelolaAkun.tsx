// Kelola akun trading member (jurnal multi akun). Akun utama = yang dihitung di Peringkat & Kompetisi.
// Equity akun utama selalu disalin ke journal_settings.equity_awal (dipakai kode peringkat).
import React, { useState } from 'react';
import { Star, Plus, Trash2, Check, X, Globe } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { JENIS_AKUN, type AkunTrading } from '../../lib/akunTrading';

const C = {
  panel: 'var(--mr-panel)', border: 'var(--mr-border)', border2: 'var(--mr-border2)',
  muted: 'var(--mr-muted)', text: 'var(--mr-text)', dim: 'var(--mr-dim)',
  mono: '"Geist Mono",monospace', sans: '"Geist",system-ui,sans-serif',
};
const HIJAU = '#4ade80';

const input: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', background: 'rgba(2,6,23,0.55)', border: `1px solid ${C.border2}`,
  color: C.text, padding: '8px 10px', fontSize: 13, fontFamily: C.sans, borderRadius: 8, outline: 'none',
};

interface Draft { nama: string; jenis: string; equity_awal: string }

async function salinEquityUtama(memberId: string, equity: number) {
  const { data } = await supabase.from('journal_settings').select('member_id').eq('member_id', memberId).maybeSingle();
  const r = data
    ? await supabase.from('journal_settings').update({ equity_awal: equity }).eq('member_id', memberId)
    : await supabase.from('journal_settings').insert({ member_id: memberId, equity_awal: equity, daily_target: 200, max_daily_loss: 100, monthly_target: 3000 });
  if (r.error) throw r.error;
}

export default function KelolaAkun({ memberId, akun, jumlahTrade, onBerubah }: {
  memberId: string;
  akun: AkunTrading[];
  jumlahTrade: Record<string, number>;
  onBerubah: () => Promise<void> | void;
}) {
  const [editId, setEditId] = useState<string | null>(null);   // 'baru' untuk akun baru
  const [draft, setDraft] = useState<Draft>({ nama: '', jenis: 'pribadi', equity_awal: '' });
  const [hapusId, setHapusId] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');

  const mulaiEdit = (a?: AkunTrading) => {
    setPesan('');
    if (a) { setEditId(a.id); setDraft({ nama: a.nama, jenis: a.jenis, equity_awal: String(a.equity_awal) }); }
    else { setEditId('baru'); setDraft({ nama: `Akun ${akun.length + 1}`, jenis: 'propfirm', equity_awal: '10000' }); }
  };

  const jalankan = async (kerja: () => Promise<void>) => {
    setSibuk(true); setPesan('');
    try { await kerja(); await onBerubah(); }
    catch (e: any) { setPesan('❌ ' + (e?.message || 'Gagal menyimpan')); }
    setSibuk(false);
  };

  const simpan = () => jalankan(async () => {
    const equity = parseFloat(draft.equity_awal);
    if (!draft.nama.trim()) throw new Error('Nama akun wajib diisi');
    if (!(equity > 0)) throw new Error('Equity awal harus lebih dari 0');
    const data = { nama: draft.nama.trim(), jenis: draft.jenis, equity_awal: equity };
    if (editId === 'baru') {
      const { error } = await supabase.from('trading_accounts').insert({ member_id: memberId, ...data, utama: akun.length === 0 });
      if (error) throw error;
      if (akun.length === 0) await salinEquityUtama(memberId, equity);
    } else {
      const { error } = await supabase.from('trading_accounts').update(data).eq('id', editId);
      if (error) throw error;
      if (akun.find(a => a.id === editId)?.utama) await salinEquityUtama(memberId, equity);
    }
    setEditId(null);
  });

  const jadikanUtama = (a: AkunTrading) => jalankan(async () => {
    // Index unik: maksimal satu akun utama → lepas yang lama dulu.
    const lepas = await supabase.from('trading_accounts').update({ utama: false }).eq('member_id', memberId).eq('utama', true);
    if (lepas.error) throw lepas.error;
    const { error } = await supabase.from('trading_accounts').update({ utama: true }).eq('id', a.id);
    if (error) throw error;
    await salinEquityUtama(memberId, Number(a.equity_awal));
  });

  // Jurnal publik: member lain bisa melihat jurnal akun ini (hanya lihat).
  const ubahPublik = (a: AkunTrading) => jalankan(async () => {
    const jadi = !a.publik;
    const { error } = await supabase.from('trading_accounts')
      .update({ publik: jadi, publik_at: jadi ? new Date().toISOString() : null }).eq('id', a.id);
    if (error) throw new Error(/publik/.test(error.message || '') ? 'Fitur publikasi jurnal belum aktif di database.' : error.message);
  });

  const hapus = (a: AkunTrading) => jalankan(async () => {
    const t = await supabase.from('trading_journals').delete().eq('account_id', a.id);
    if (t.error) throw t.error;
    const { error } = await supabase.from('trading_accounts').delete().eq('id', a.id);
    if (error) throw error;
    setHapusId(null);
  });

  const formEdit = (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) auto', gap: 8, alignItems: 'end' }} className="jr-akun-form">
      <label style={{ fontSize: 11, color: C.muted, fontFamily: C.sans }}>Nama akun
        <input value={draft.nama} onChange={e => setDraft(d => ({ ...d, nama: e.target.value }))} style={{ ...input, marginTop: 4 }} placeholder="mis. FTMO 10K" />
      </label>
      <label style={{ fontSize: 11, color: C.muted, fontFamily: C.sans }}>Jenis
        <select value={draft.jenis} onChange={e => setDraft(d => ({ ...d, jenis: e.target.value }))} style={{ ...input, marginTop: 4, cursor: 'pointer' }}>
          {JENIS_AKUN.map(j => <option key={j.id} value={j.id}>{j.label}</option>)}
        </select>
      </label>
      <label style={{ fontSize: 11, color: C.muted, fontFamily: C.sans }}>Equity awal ($)
        <input type="number" min="0" step="100" value={draft.equity_awal} onChange={e => setDraft(d => ({ ...d, equity_awal: e.target.value }))} style={{ ...input, marginTop: 4, fontFamily: C.mono }} />
      </label>
      <div style={{ display: 'flex', gap: 6 }}>
        <button onClick={simpan} disabled={sibuk} title="Simpan" style={{ ...tombol, background: 'var(--mr-gold)', color: '#fff', borderColor: 'transparent' }}><Check size={15} /></button>
        <button onClick={() => setEditId(null)} title="Batal" style={tombol}><X size={15} /></button>
      </div>
    </div>
  );

  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 14, padding: '18px 20px' }}>
      <style>{`@media (max-width: 640px) { .jr-akun-form { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div>
          <div style={{ fontFamily: C.sans, fontWeight: 700, fontSize: 15, color: C.text }}>Akun Trading</div>
          <div style={{ fontFamily: C.sans, fontSize: 12, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>
            Pisahkan jurnal per akun. <Star size={11} style={{ display: 'inline-block', verticalAlign: -1, color: '#fbbf24' }} fill="#fbbf24" /> Akun utama yang dihitung di Peringkat & Kompetisi.
          </div>
        </div>
        {editId !== 'baru' && (
          <button onClick={() => mulaiEdit()} style={{ ...tombol, width: 'auto', padding: '0 14px', gap: 6, color: HIJAU, borderColor: 'rgba(74,222,128,0.4)', background: 'rgba(22,163,74,0.14)' }}>
            <Plus size={14} /> Tambah akun
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {akun.map(a => (
          <div key={a.id} style={{ border: `1px solid ${a.utama ? 'rgba(251,191,36,0.45)' : C.border}`, background: a.utama ? 'rgba(251,191,36,0.06)' : 'rgba(255,255,255,0.02)', borderRadius: 10, padding: '12px 14px' }}>
            {editId === a.id ? formEdit : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: C.sans, fontWeight: 700, fontSize: 14, color: C.text }}>{a.nama}</span>
                    {a.utama && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, color: '#fbbf24', background: 'rgba(251,191,36,0.14)', padding: '2px 8px', borderRadius: 999 }}><Star size={10} fill="#fbbf24" /> UTAMA</span>}
                    {a.publik && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, color: '#60a5fa', background: 'rgba(96,165,250,0.14)', padding: '2px 8px', borderRadius: 999 }}><Globe size={10} /> PUBLIK</span>}
                  </div>
                  <div style={{ fontFamily: C.mono, fontSize: 11.5, color: C.muted, marginTop: 3 }}>
                    {JENIS_AKUN.find(j => j.id === a.jenis)?.label || a.jenis} · equity awal ${Number(a.equity_awal).toLocaleString('en-US')} · {jumlahTrade[a.id] || 0} trade
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {!a.utama && <button onClick={() => jadikanUtama(a)} disabled={sibuk} style={{ ...tombol, width: 'auto', padding: '0 12px', gap: 5, color: '#fbbf24', borderColor: 'rgba(251,191,36,0.35)' }}><Star size={13} /> Jadikan utama</button>}
                  <button onClick={() => ubahPublik(a)} disabled={sibuk}
                    title={a.publik ? 'Member lain tidak bisa melihat jurnal akun ini lagi' : 'Member lain bisa melihat jurnal akun ini (hanya lihat, termasuk nominal $)'}
                    style={{ ...tombol, width: 'auto', padding: '0 12px', gap: 5, color: '#60a5fa', borderColor: 'rgba(96,165,250,0.35)' }}>
                    <Globe size={13} /> {a.publik ? 'Tarik dari publik' : 'Publikasikan'}
                  </button>
                  <button onClick={() => mulaiEdit(a)} disabled={sibuk} style={{ ...tombol, width: 'auto', padding: '0 12px' }}>Ubah</button>
                  {!a.utama && <button onClick={() => setHapusId(a.id)} disabled={sibuk} title="Hapus akun" style={{ ...tombol, color: '#fca5a5', borderColor: 'rgba(248,113,113,0.35)' }}><Trash2 size={14} /></button>}
                </div>
              </div>
            )}
            {hapusId === a.id && (
              <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(248,113,113,0.35)', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: C.sans, fontSize: 12.5, color: C.text, flex: 1 }}>
                  Hapus akun <b>{a.nama}</b> beserta <b>{jumlahTrade[a.id] || 0} trade</b>-nya? Tidak bisa dikembalikan.
                </span>
                <button onClick={() => hapus(a)} disabled={sibuk} style={{ ...tombol, width: 'auto', padding: '0 12px', background: '#dc2626', color: '#fff', borderColor: 'transparent' }}>Ya, hapus</button>
                <button onClick={() => setHapusId(null)} style={{ ...tombol, width: 'auto', padding: '0 12px' }}>Batal</button>
              </div>
            )}
          </div>
        ))}
        {editId === 'baru' && (
          <div style={{ border: `1px dashed rgba(74,222,128,0.45)`, borderRadius: 10, padding: '12px 14px' }}>{formEdit}</div>
        )}
      </div>
      {pesan && <div style={{ fontFamily: C.sans, fontSize: 12, color: '#f87171', marginTop: 10 }}>{pesan}</div>}
    </div>
  );
}

const tombol: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 34, width: 34,
  borderRadius: 8, border: '1px solid var(--mr-border2)', background: 'rgba(255,255,255,0.04)',
  color: 'var(--mr-text)', fontFamily: '"Geist",system-ui,sans-serif', fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
};
