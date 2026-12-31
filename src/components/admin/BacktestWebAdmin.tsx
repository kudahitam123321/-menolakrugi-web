// Admin → Data Backtest: pilih jurnal mana yang tampil di /backtest dan mana yang disorot di landing page.
// Hanya jurnal milik admin (PEMILIK_BACKTEST) yang bisa dipilih; jurnal member tidak muncul di sini.
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ID_CONFIG_WEB, PEMILIK_BACKTEST, alamatBacktest, bacaConfigWeb, petaTeks, fmtPersen, fmtR, ringkasBacktest, tglPendek, type RingkasBacktest } from '../../lib/backtestWeb';
import { ambilTrade } from '../../hooks/useBacktestWeb';

const C = { panel: 'var(--ap-kartu, var(--mr-panel))', border: 'var(--mr-border)', border2: 'var(--mr-border2)', text: 'var(--mr-text)', muted: 'var(--mr-muted)', mono: '"Geist Mono",monospace', sans: '"Geist",system-ui,sans-serif' };
interface Akun { id: string; nama: string }

const tombol = (utama = false, mati = false): React.CSSProperties => ({ fontFamily: C.sans, fontSize: 13, fontWeight: 600, padding: '9px 14px', borderRadius: 8, cursor: mati ? 'default' : 'pointer', opacity: mati ? 0.4 : 1, color: utama ? '#fff' : C.text, background: utama ? '#16a34a' : 'rgba(255,255,255,0.05)', border: `1px solid ${utama ? '#16a34a' : C.border2}` });

export default function BacktestWebAdmin({ onLog }: { onLog?: (aksi: string, detail: string) => void }) {
  const [akun, setAkun] = useState<Akun[]>([]);
  const [ringkas, setRingkas] = useState<Record<string, RingkasBacktest>>({});
  const [pilih, setPilih] = useState<string[]>([]);
  const [utama, setUtama] = useState<string | null>(null);
  const [judul, setJudul] = useState<Record<string, string>>({});   // judul khusus website; kosong = nama jurnal
  const [ket, setKet] = useState<Record<string, string>>({});   // penjelasan di bawah judul halaman detail
  const [tampil, setTampil] = useState(true);
  const [status, setStatus] = useState<'memuat' | 'siap' | 'gagal' | 'menyimpan'>('memuat');
  const [ubah, setUbah] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; ok: boolean } | null>(null);

  useEffect(() => {
    let batal = false;
    (async () => {
      const [cfg, a] = await Promise.all([
        supabase.from('backtest_config').select('tampil,data').eq('id', ID_CONFIG_WEB).maybeSingle(),
        supabase.from('trading_accounts').select('id,nama').eq('member_id', PEMILIK_BACKTEST).order('created_at'),
      ]);
      if (cfg.error || a.error) throw cfg.error || a.error;
      if (batal) return;
      const daftar = (a.data || []) as Akun[], c = bacaConfigWeb(cfg.data), ada = c.jurnal.filter(id => daftar.some(x => x.id === id));
      setAkun(daftar); setPilih(ada); setJudul(c.nama); setKet(c.ket); setUtama(ada.includes(c.utama || '') ? c.utama : ada[0] ?? null); setTampil(cfg.data ? cfg.data.tampil === true : true); setStatus('siap');
      const t = await ambilTrade(daftar.map(x => x.id));
      if (!batal) setRingkas(Object.fromEntries(daftar.map(x => [x.id, ringkasBacktest(t.filter(b => b.account_id === x.id))])));
    })().catch(() => { if (!batal) setStatus(s => (s === 'memuat' ? 'gagal' : s)); });
    return () => { batal = true; };
  }, []);

  const atur = (ids: string[], u = utama) => { setPilih(ids); setUtama(u && ids.includes(u) ? u : ids[0] ?? null); setUbah(true); setPesan(null); };
  const geser = (i: number, arah: -1 | 1) => { const x = [...pilih]; [x[i], x[i + arah]] = [x[i + arah], x[i]]; atur(x); };

  async function simpan() {
    setStatus('menyimpan');
    const { data, error } = await supabase.from('backtest_config').upsert({
      id: ID_CONFIG_WEB, judul: 'Halaman Data Backtest', data: { jurnal: pilih, utama, nama: petaTeks(judul), ket: petaTeks(ket) }, tampil, updated_at: new Date().toISOString(),
    }).select('id');
    setStatus('siap');
    if (error || !data?.length) { setPesan({ teks: 'Gagal menyimpan: ' + (error?.message || 'tidak ada baris yang berubah'), ok: false }); return; }
    setUbah(false);
    setPesan({ teks: 'Tersimpan. Perubahan langsung tampil di website.', ok: true });
    onLog?.('Data Backtest', `${tampil ? 'Tampil' : 'Disembunyikan'}: ${pilih.length} jurnal`);
  }

  if (status === 'memuat' || status === 'gagal') return <div style={{ padding: 28, color: C.muted, fontFamily: C.sans, fontSize: 14 }}>{status === 'gagal' ? 'Data gagal dimuat. Buka ulang menu ini.' : 'Memuat jurnal backtest…'}</div>;
  const sisa = akun.filter(a => !pilih.includes(a.id));
  const info = (id: string) => { const r = ringkas[id]; return !r ? 'Memuat…' : !r.trade ? 'Belum ada trade' : `${fmtR(r.totalR)} · ${r.trade} trade · win rate ${fmtPersen(r.winRate)} · ${tglPendek(r.mulai)} – ${tglPendek(r.akhir)}`; };
  const nama = (id: string) => akun.find(a => a.id === id)?.nama || '';
  const baris: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '14px 16px', background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10 };

  return (
    <div data-admin-backtest style={{ padding: 28, maxWidth: 920, fontFamily: C.sans, color: C.text }}>
      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 6px' }}>Data Backtest</h1>
      <p style={{ color: C.muted, fontSize: 14, lineHeight: 1.6, margin: '0 0 20px' }}>
        Pilih jurnal yang boleh dilihat semua pengunjung di <a href="/backtest" target="_blank" rel="noopener" style={{ color: '#4ade80' }}>halaman Data Backtest</a>. Jurnal publik milik member tidak pernah ikut tampil. Judul dan penjelasan di sini hanya untuk website, nama jurnalnya tidak berubah.
      </p>

      <label style={{ ...baris, cursor: 'pointer', marginBottom: 22 }}>
        <input type="checkbox" checked={tampil} onChange={e => { setTampil(e.target.checked); setUbah(true); setPesan(null); }} style={{ width: 18, height: 18, accentColor: '#16a34a' }} />
        <span style={{ fontSize: 14, fontWeight: 600 }}>Tampilkan di landing page dan halaman Data Backtest</span>
      </label>

      <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px' }}>Ditampilkan ({pilih.length})</h2>
      <div style={{ display: 'grid', gap: 8, marginBottom: 24 }}>
        {!pilih.length && <div style={{ ...baris, color: C.muted, fontSize: 14 }}>Belum ada. Tambahkan jurnal dari daftar di bawah.</div>}
        {pilih.map((id, i) => (
          <div key={id} data-pilih={id} style={baris}>
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <input value={judul[id] ?? ''} placeholder={nama(id)} aria-label={`Judul di website untuk ${nama(id)}`} maxLength={80}
                onChange={e => { setJudul({ ...judul, [id]: e.target.value }); setUbah(true); setPesan(null); }}
                style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.border2}`, borderRadius: 8, color: C.text, padding: '8px 10px', fontFamily: C.sans, fontSize: 15, fontWeight: 700 }} />
              <div style={{ color: C.muted, fontSize: 12.5, marginTop: 6 }}>Jurnal: {nama(id)}</div>
              <div style={{ color: C.muted, fontSize: 12.5, marginTop: 2 }}>{info(id)}</div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, cursor: 'pointer', color: utama === id ? '#4ade80' : C.muted }}>
              <input type="radio" name="bt-utama" checked={utama === id} onChange={() => atur(pilih, id)} style={{ accentColor: '#16a34a' }} /> Sorot di landing page
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" aria-label={`Naikkan ${nama(id)}`} disabled={!i} onClick={() => geser(i, -1)} style={tombol(false, !i)}>↑</button>
              <button type="button" aria-label={`Turunkan ${nama(id)}`} disabled={i === pilih.length - 1} onClick={() => geser(i, 1)} style={tombol(false, i === pilih.length - 1)}>↓</button>
              <a href={alamatBacktest(id)} target="_blank" rel="noopener" style={{ ...tombol(), textDecoration: 'none' }}>Lihat</a>
              <button type="button" onClick={() => atur(pilih.filter(x => x !== id))} style={{ ...tombol(), color: '#f87171' }}>Sembunyikan</button>
            </div>
            <textarea value={ket[id] ?? ''} rows={3} maxLength={700} placeholder="Penjelasan singkat, tampil di bawah judul halaman detail" aria-label={`Penjelasan untuk ${nama(id)}`}
              onChange={e => { setKet({ ...ket, [id]: e.target.value }); setUbah(true); setPesan(null); }}
              style={{ flex: '1 1 100%', boxSizing: 'border-box', resize: 'vertical', background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.border2}`, borderRadius: 8, color: C.text, padding: '9px 10px', fontFamily: C.sans, fontSize: 13.5, lineHeight: 1.55 }} />
          </div>
        ))}
      </div>

      {sisa.length > 0 && <>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px' }}>Tidak ditampilkan ({sisa.length})</h2>
        <div style={{ display: 'grid', gap: 8, marginBottom: 24 }}>
          {sisa.map(a => {
            const kosong = !!ringkas[a.id] && !ringkas[a.id].trade;
            return (
              <div key={a.id} data-sisa={a.id} style={baris}>
                <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, overflowWrap: 'anywhere' }}>{a.nama}</div>
                  <div style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>{info(a.id)}</div>
                </div>
                <button type="button" disabled={kosong} onClick={() => atur([...pilih, a.id])} style={tombol(false, kosong)}>Tampilkan</button>
              </div>
            );
          })}
        </div>
      </>}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
        <button type="button" onClick={simpan} disabled={!ubah || status === 'menyimpan'} style={{ ...tombol(true, !ubah || status === 'menyimpan'), padding: '12px 22px', fontSize: 14 }}>{status === 'menyimpan' ? 'Menyimpan…' : 'Simpan'}</button>
        {pesan ? <span role="status" style={{ fontSize: 13.5, color: pesan.ok ? '#4ade80' : '#f87171' }}>{pesan.teks}</span> : ubah && <span style={{ fontSize: 13.5, color: C.muted }}>Ada perubahan yang belum disimpan.</span>}
      </div>
    </div>
  );
}
