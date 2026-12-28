// Kartu evaluasi di jurnal member versi admin: evaluasi satu jurnal (akunId) atau keseluruhan member (tanpa akunId).
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { simpanEvaluasi, fmtTanggalEvaluasi } from '../../lib/riwayatEvaluasi';
import type { JournalReview } from '../../lib/koreksiJurnal';
import RiwayatEvaluasi from './RiwayatEvaluasi';

const mono = '"Geist Mono",monospace';
const tombol = (utama: boolean): React.CSSProperties => ({
  fontFamily: '"Geist",system-ui,sans-serif', fontSize: 12.5, fontWeight: 600, padding: '8px 14px', borderRadius: 8, cursor: 'pointer',
  border: `1px solid ${utama ? 'var(--mr-gold)' : 'var(--mr-border2)'}`, background: utama ? 'var(--mr-gold)' : 'transparent', color: utama ? '#fff' : 'var(--mr-text)',
});

export default function EvaluasiAdmin({ memberId, akunId, judul, ket, review, nonaktif, onSimpan }: {
  memberId: string; akunId?: string; judul: string; ket: string;
  review: JournalReview | null;
  /** Tabel evaluasi per jurnal belum ada di database. */
  nonaktif?: boolean;
  onSimpan: (r: JournalReview) => void;
}) {
  const [mode, setMode] = useState<'baru' | 'edit' | null>(null);
  const [teks, setTeks] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [err, setErr] = useState('');
  const ada = !!review?.catatan?.trim();

  const buka = (m: 'baru' | 'edit') => { setTeks(m === 'edit' ? review?.catatan || '' : ''); setErr(''); setMode(m); };
  const simpan = async () => {
    if (!mode) return;
    setSibuk(true); setErr('');
    const r = await simpanEvaluasi(supabase, { memberId, akunId, catatan: teks, mode, lama: review, oleh: 'Admin' });
    setSibuk(false);
    if (r.error || !r.review) { setErr(r.error || 'Gagal menyimpan.'); return; }
    onSimpan(r.review); setMode(null);
  };

  return (
    <div data-evaluasi-admin={akunId ? 'jurnal' : 'member'} style={{ background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.3)', borderRadius: 12, padding: '14px 16px', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>📋 {judul}</span>
        <span style={{ fontSize: 12, color: 'var(--mr-muted)' }}>{ket}</span>
        {ada && review?.updated_at && !mode && (
          <span style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--mr-muted)', marginLeft: 'auto' }}>{review.oleh || 'Admin'} · {fmtTanggalEvaluasi(review.updated_at)}</span>
        )}
      </div>
      {nonaktif ? (
        <div style={{ fontSize: 12.5, color: '#fbbf24', lineHeight: 1.6 }}>Belum aktif di database. Jalankan supabase-journal-akun-reviews-migration.sql sekali di Supabase.</div>
      ) : mode ? (
        <>
          <div style={{ fontSize: 12, color: 'var(--mr-muted)', marginBottom: 8, lineHeight: 1.5 }}>
            {mode === 'edit' ? 'Memperbaiki evaluasi terbaru, tidak menambah riwayat.'
              : ada ? 'Evaluasi yang lama pindah ke "Evaluasi sebelumnya" dan tetap bisa dibaca member.' : 'Member dapat notifikasi begitu disimpan.'}
          </div>
          <textarea value={teks} onChange={e => setTeks(e.target.value)} rows={8} autoFocus aria-label={judul}
            placeholder="Yang sudah bagus, setup yang diteruskan, masalah dan solusinya..."
            style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(22,163,74,0.4)', borderRadius: 8, color: 'var(--mr-text)', padding: '10px 12px', fontSize: 13, lineHeight: 1.6, fontFamily: '"Geist",system-ui,sans-serif', resize: 'vertical', outline: 'none' }} />
          {err && <div style={{ fontSize: 12, color: 'var(--mr-down)', marginTop: 6 }}>{err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button onClick={simpan} disabled={sibuk} style={{ ...tombol(true), opacity: sibuk ? 0.6 : 1 }}>{sibuk ? 'Menyimpan...' : 'Simpan & kirim ke member'}</button>
            <button onClick={() => setMode(null)} disabled={sibuk} style={tombol(false)}>Batal</button>
          </div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 260, overflowY: 'auto', color: ada ? 'var(--mr-text)' : 'var(--mr-muted)' }}>
            {ada ? review!.catatan : 'Belum ada evaluasi.'}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button onClick={() => buka('baru')} style={tombol(true)}>{ada ? '+ Evaluasi baru' : '+ Tulis evaluasi'}</button>
            {ada && <button onClick={() => buka('edit')} style={tombol(false)}>Perbaiki</button>}
          </div>
        </>
      )}
      {!nonaktif && <RiwayatEvaluasi memberId={memberId} akunId={akunId} muat={review?.updated_at ? Date.parse(review.updated_at) : 0} />}
    </div>
  );
}
