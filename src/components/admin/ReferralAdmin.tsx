// Admin → Referral: penarikan saldo (proses/selesai/ditolak), komisi yang sudah masuk, dan daftar undangan.
// Komisi dibuat otomatis oleh buatKomisiUntukOrder() (src/lib/referralKomisi.ts) saat admin mengaktifkan order.
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { PERSEN_KOMISI, MIN_TARIK, fmtRp, labelJenis, type PenarikanRow, type KomisiRow, type UndanganRow } from '../../lib/referral';

type Notify = (msg: string, type?: 'ok' | 'err') => void;

const K = { panel: '#0d0d0d', border: '#1f1f1f', dim: '#555', text: '#e7e5e4', hijau: '#16a34a', mono: 'monospace' };
const WARNA_STATUS: Record<string, string> = { proses: '#eab308', selesai: '#16a34a', ditolak: '#ef4444' };

export default function ReferralAdmin({ notify, adminName }: { notify: Notify; adminName?: string }) {
  const [penarikan, setPenarikan] = useState<PenarikanRow[]>([]);
  const [komisi, setKomisi] = useState<KomisiRow[]>([]);
  const [undangan, setUndangan] = useState<UndanganRow[]>([]);
  const [filter, setFilter] = useState<'proses' | 'selesai' | 'ditolak'>('proses');
  const [galat, setGalat] = useState('');

  const muat = useCallback(async () => {
    const [p, k, u] = await Promise.all([
      supabase.from('referral_penarikan').select('*, member:members(nama)').order('created_at', { ascending: false }),
      supabase.from('referral_komisi').select('*, referrer:members!referral_komisi_referrer_id_fkey(nama), member:members!referral_komisi_member_id_fkey(nama)').order('created_at', { ascending: false }),
      supabase.from('referrals').select('*, referrer:members!referrals_referrer_id_fkey(nama)').order('created_at', { ascending: false }),
    ]);
    setGalat(p.error ? 'Tabel referral belum ada — jalankan supabase-referral-komisi-migration.sql di Supabase.' : '');
    setPenarikan((p.data || []) as PenarikanRow[]); setKomisi((k.data || []) as KomisiRow[]); setUndangan((u.data || []) as UndanganRow[]);
  }, []);

  useEffect(() => {
    muat();
    const ch = supabase.channel('admin-referral')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'referral_penarikan' }, () => muat())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [muat]);

  const selesai = async (p: PenarikanRow) => {
    if (!confirm(`Sudah transfer ${fmtRp(p.nominal)} ke ${p.penyedia} ${p.nomor} a.n. ${p.atas_nama}?`)) return;
    const { error } = await supabase.from('referral_penarikan').update({ status: 'selesai', selesai_at: new Date().toISOString(), catatan_admin: adminName ? `Ditransfer oleh ${adminName}` : null }).eq('id', p.id);
    if (error) notify('Error: ' + error.message, 'err'); else { notify('Penarikan ditandai selesai ✅'); muat(); }
  };
  const tolak = async (p: PenarikanRow) => {
    const alasan = window.prompt('Alasan penolakan (dilihat member), mis. "Nomor rekening tidak ditemukan":');
    if (alasan === null) return;
    const { error } = await supabase.from('referral_penarikan').update({ status: 'ditolak', selesai_at: new Date().toISOString(), catatan_admin: alasan || 'Ditolak admin' }).eq('id', p.id);
    if (error) notify('Error: ' + error.message, 'err'); else { notify('Penarikan ditolak, saldo kembali ke member'); muat(); }
  };
  const salin = (t: string) => { navigator.clipboard.writeText(t).then(() => notify('Tersalin: ' + t)).catch(() => {}); };

  const daftar = penarikan.filter(p => p.status === filter);
  const totalKomisi = komisi.reduce((s, k) => s + Number(k.nominal || 0), 0);
  const totalDitarik = penarikan.filter(p => p.status === 'selesai').reduce((s, p) => s + Number(p.nominal || 0), 0);
  const nProses = penarikan.filter(p => p.status === 'proses').length;
  const kartu = (l: string, v: string | number, c: string) => (
    <div style={{ background: K.panel, border: `1px solid ${K.border}`, borderRadius: 8, padding: '14px 16px', textAlign: 'center' as const }}>
      <div style={{ fontFamily: K.mono, color: '#666', fontSize: 9, marginBottom: 6 }}>{l}</div>
      <div style={{ fontFamily: K.mono, fontSize: 20, fontWeight: 700, color: c }}>{v}</div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 900 }}>
      <div style={{ fontFamily: K.mono, color: '#22ab94', fontSize: 11, letterSpacing: 1 }}>// PROGRAM REFERRAL</div>
      {galat && <div style={{ background: '#2a0a0a', border: '1px solid #ef444466', color: '#fca5a5', padding: '12px 16px', borderRadius: 8, fontSize: 12 }}>{galat}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
        {kartu('PENARIKAN PROSES', nProses, nProses ? '#eab308' : K.text)}
        {kartu('TOTAL KOMISI', fmtRp(totalKomisi), K.hijau)}
        {kartu('SUDAH DITRANSFER', fmtRp(totalDitarik), '#22ab94')}
        {kartu('UNDANGAN', undangan.length, K.text)}
      </div>

      {/* Penarikan */}
      <div style={{ background: K.panel, border: `1px solid ${K.border}`, borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderBottom: `1px solid ${K.border}`, flexWrap: 'wrap' as const }}>
          <span style={{ fontFamily: K.mono, color: '#888', fontSize: 10, letterSpacing: 1, marginRight: 'auto' }}>PENARIKAN SALDO</span>
          {(['proses', 'selesai', 'ditolak'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ fontFamily: K.mono, fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 4, cursor: 'pointer',
              color: filter === f ? '#000' : WARNA_STATUS[f], background: filter === f ? WARNA_STATUS[f] : 'transparent', border: `1px solid ${WARNA_STATUS[f]}66` }}>
              {f.toUpperCase()} ({penarikan.filter(p => p.status === f).length})
            </button>
          ))}
        </div>
        {daftar.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center' as const, fontFamily: K.mono, color: '#444', fontSize: 12 }}>Tidak ada penarikan {filter}.</div>
        ) : daftar.map(p => (
          <div key={p.id} style={{ padding: '14px 16px', borderBottom: '1px solid #151515', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' as const }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{p.member?.nama || '—'} <span style={{ fontFamily: K.mono, color: K.hijau, marginLeft: 6 }}>{fmtRp(p.nominal)}</span></div>
              <div style={{ fontFamily: K.mono, fontSize: 11, color: '#aaa', marginTop: 4, lineHeight: 1.7 }}>
                {labelJenis(p.jenis)} <b style={{ color: K.text }}>{p.penyedia}</b> ·{' '}
                <span onClick={() => salin(p.nomor)} title="Klik untuk salin" style={{ color: '#3b82f6', cursor: 'pointer', textDecoration: 'underline dotted' }}>{p.nomor}</span>
                {' '}· a.n. <b style={{ color: K.text }}>{p.atas_nama}</b>
              </div>
              <div style={{ fontFamily: K.mono, fontSize: 10, color: K.dim, marginTop: 2 }}>
                Diajukan {new Date(p.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                {p.catatan_admin ? ` · ${p.catatan_admin}` : ''}
              </div>
            </div>
            {p.status === 'proses' && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => selesai(p)} style={{ fontFamily: K.mono, fontSize: 10, fontWeight: 700, color: '#000', background: K.hijau, border: 'none', padding: '7px 12px', borderRadius: 4, cursor: 'pointer' }}>✓ SUDAH TRANSFER</button>
                <button onClick={() => tolak(p)} style={{ fontFamily: K.mono, fontSize: 10, fontWeight: 700, color: '#ef4444', background: 'transparent', border: '1px solid #ef444466', padding: '7px 12px', borderRadius: 4, cursor: 'pointer' }}>TOLAK</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Komisi */}
      <div style={{ background: K.panel, border: `1px solid ${K.border}`, borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ fontFamily: K.mono, color: '#888', fontSize: 10, letterSpacing: 1, padding: '12px 16px', borderBottom: `1px solid ${K.border}` }}>KOMISI MASUK ({komisi.length})</div>
        {komisi.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center' as const, fontFamily: K.mono, color: '#444', fontSize: 12 }}>Belum ada komisi.</div>
        ) : komisi.map(k => (
          <div key={k.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr 0.8fr', gap: 10, padding: '10px 16px', borderBottom: '1px solid #151515', fontSize: 12, alignItems: 'center' }}>
            <span><b>{k.referrer?.nama || '—'}</b></span>
            <span style={{ color: '#888' }}>mengundang {k.member?.nama || '—'}</span>
            <span style={{ fontFamily: K.mono, color: K.hijau }}>+{fmtRp(k.nominal)} <span style={{ color: K.dim, fontSize: 10 }}>({k.persen}% × {fmtRp(k.total_bayar)})</span></span>
            <span style={{ fontFamily: K.mono, color: K.dim, fontSize: 10 }}>{new Date(k.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
        ))}
      </div>

      {/* Undangan */}
      <div style={{ background: K.panel, border: `1px solid ${K.border}`, borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ fontFamily: K.mono, color: '#888', fontSize: 10, letterSpacing: 1, padding: '12px 16px', borderBottom: `1px solid ${K.border}` }}>UNDANGAN ({undangan.length})</div>
        {undangan.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center' as const, fontFamily: K.mono, color: '#444', fontSize: 12 }}>Belum ada undangan.</div>
        ) : undangan.map(r => (
          <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 0.8fr 0.8fr', gap: 10, padding: '10px 16px', borderBottom: '1px solid #151515', fontSize: 12, alignItems: 'center' }}>
            <span><b>{r.referrer?.nama || '—'}</b></span>
            <span style={{ color: '#888' }}>{r.referred_name || '—'}</span>
            <span style={{ fontFamily: K.mono, color: K.dim, fontSize: 10 }}>{new Date(r.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
            <span style={{ fontFamily: K.mono, fontSize: 10, fontWeight: 700, color: r.status === 'rewarded' ? K.hijau : '#888' }}>{r.status === 'rewarded' ? '💰 KOMISI MASUK' : '⏳ BELUM BAYAR'}</span>
          </div>
        ))}
      </div>

      <div style={{ background: '#0a0c00', border: '1px solid #1a3020', borderRadius: 8, padding: '14px 18px' }}>
        <div style={{ fontFamily: K.mono, color: K.hijau, fontSize: 10, marginBottom: 6 }}>// CARA KERJA</div>
        <div style={{ fontSize: 12, color: '#888', lineHeight: 1.8 }}>
          1. Teman daftar/beli lewat link <span style={{ color: '#22ab94', fontFamily: K.mono }}>menolakrugi.com/...?ref=KODE</span> → tercatat di Undangan.<br />
          2. Saat Abang set order-nya <b>AKTIF</b>, komisi {PERSEN_KOMISI}% dari nominal bayar otomatis masuk saldo pengundang (hanya pembayaran pertama).<br />
          3. Member klik <b>Tarik</b> (minimal {fmtRp(MIN_TARIK)}) → muncul di Penarikan PROSES + member mengirim WA ke admin.<br />
          4. Transfer ke rekening yang tertera → klik <b>SUDAH TRANSFER</b>. Data salah → <b>TOLAK</b> dengan alasan, saldo kembali.
        </div>
      </div>
    </div>
  );
}
