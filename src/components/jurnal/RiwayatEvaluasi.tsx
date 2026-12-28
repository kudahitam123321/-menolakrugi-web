import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { urutRiwayat, riwayatUntuk, fmtTanggalEvaluasi, type EvaluasiRiwayat } from '../../lib/riwayatEvaluasi';

// Daftar evaluasi sebelumnya (journal_review_riwayat), bisa dibuka satu per satu.
// akunId diisi = riwayat evaluasi jurnal itu saja; kosong = evaluasi keseluruhan.
// Dipakai di tab Jurnal member dan di jurnal member versi admin. Tabel belum ada (migrasi belum jalan) → tidak tampil.
export default function RiwayatEvaluasi({ memberId, akunId, muat = 0 }: { memberId: string; akunId?: string; muat?: number }) {
  const [rows, setRows] = useState<EvaluasiRiwayat[]>([]);
  const [buka, setBuka] = useState<string | null>(null);
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    let batal = false;
    supabase.from('journal_review_riwayat').select('*').eq('member_id', memberId)
      .then(({ data, error }) => { if (!batal) setRows(error ? [] : urutRiwayat(riwayatUntuk((data || []) as EvaluasiRiwayat[], akunId))); });
    return () => { batal = true; };
  }, [memberId, akunId, muat]);

  if (!rows.length) return null;
  const mono = '"Geist Mono",monospace';
  return (
    <div data-riwayat-evaluasi style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #16a34a22' }}>
      <button onClick={() => setTampil(t => !t)}
        style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontFamily: mono, fontSize: 11, color: 'var(--mr-gold)', letterSpacing: 0.5 }}>
        {tampil ? '▾' : '▸'} EVALUASI SEBELUMNYA ({rows.length})
      </button>
      {tampil && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
          {rows.map((r, i) => {
            const id = r.id || String(i);
            const terbuka = buka === id;
            return (
              <div key={id} style={{ border: '1px solid #16a34a22', borderRadius: 6, background: 'rgba(22,163,74,0.04)' }}>
                <button onClick={() => setBuka(terbuka ? null : id)}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', gap: 8, background: 'transparent', border: 'none', padding: '8px 10px', cursor: 'pointer', textAlign: 'left' }}>
                  <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--mr-text)' }}>{terbuka ? '▾' : '▸'} {fmtTanggalEvaluasi(r.dibuat_at)}</span>
                  <span style={{ fontFamily: mono, fontSize: 9, color: 'var(--mr-muted, #888)' }}>{r.oleh || 'Mentor'}</span>
                </button>
                {terbuka && (
                  <div style={{ padding: '0 10px 10px', fontSize: 12, color: 'var(--mr-text)', lineHeight: 1.7, whiteSpace: 'pre-wrap', opacity: 0.9 }}>{r.catatan}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
