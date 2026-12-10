// Tombol "Bayar Otomatis" (Midtrans Snap). Tidak tampil kalau /api/bayar/konfig belum aktif (mis. npm run dev, kunci belum diisi).
// Alur: (opsional) sebelumBayar → POST /api/bayar/buat → popup Snap → cek status order tiap 3 detik sampai aktif.
// Spec: docs/superpowers/specs/2026-12-07-bayar-otomatis-midtrans-design.md
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';

interface SnapCallbacks { onSuccess?: () => void; onPending?: () => void; onError?: () => void; onClose?: () => void }
declare global { interface Window { snap?: { pay: (token: string, cb: SnapCallbacks) => void } } }

interface Konfig { aktif: boolean; client_key?: string; snap_js?: string }

let konfigCache: Promise<Konfig> | null = null;
function ambilKonfig(): Promise<Konfig> {
  konfigCache ??= fetch('/api/bayar/konfig').then((r) => r.json()).catch(() => ({ aktif: false }));
  return konfigCache;
}

function muatSnap(k: Konfig): Promise<void> {
  if (window.snap) return Promise.resolve();
  return new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = k.snap_js!;
    s.setAttribute('data-client-key', k.client_key!);
    s.onload = () => ok();
    s.onerror = () => gagal(new Error('Gagal memuat Midtrans.'));
    document.head.appendChild(s);
  });
}

type Tahap = 'siap' | 'proses' | 'cek' | 'lunas' | 'lama';

export default function TombolBayarOtomatis({ orderId, sebelumBayar, onLunas, pesanLunas = 'Pembayaran berhasil — akun kamu sudah aktif.' }: {
  orderId: string | null;
  /** Jalan sebelum transaksi dibuat (mis. menyimpan kode kupon). false = batal. */
  sebelumBayar?: () => Promise<boolean>;
  onLunas?: () => void;
  pesanLunas?: string;
}) {
  const [konfig, setKonfig] = useState<Konfig | null>(null);
  const [tahap, setTahap] = useState<Tahap>('siap');
  const [pesan, setPesan] = useState('');
  const pemutar = useRef<number | null>(null);

  useEffect(() => { let hidup = true; ambilKonfig().then((k) => { if (hidup) setKonfig(k); }); return () => { hidup = false; }; }, []);
  useEffect(() => () => { if (pemutar.current) window.clearInterval(pemutar.current); }, []);

  if (!konfig?.aktif || !orderId) return null;

  function mulaiCek() {
    setTahap('cek'); setPesan('Menunggu konfirmasi pembayaran…');
    let n = 0;
    if (pemutar.current) window.clearInterval(pemutar.current);
    pemutar.current = window.setInterval(async () => {
      n += 1;
      const { data } = await supabase.from('orders').select('status').eq('id', orderId!).maybeSingle();
      if (data?.status === 'aktif') {
        window.clearInterval(pemutar.current!); pemutar.current = null;
        setTahap('lunas'); setPesan(pesanLunas); onLunas?.();
      } else if (n >= 40) {
        window.clearInterval(pemutar.current!); pemutar.current = null;
        setTahap('lama'); setPesan('Pembayaran sedang diproses. Akun aktif otomatis dalam beberapa menit setelah lunas — halaman ini boleh ditutup.');
      }
    }, 3000);
  }

  async function bayar() {
    setTahap('proses'); setPesan('');
    try {
      if (sebelumBayar && !(await sebelumBayar())) { setTahap('siap'); return; }
      const [res] = await Promise.all([
        fetch('/api/bayar/buat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: orderId }) }),
        muatSnap(konfig!),
      ]);
      const hasil = await res.json().catch(() => ({})) as { token?: string; error?: string };
      if (!res.ok || !hasil.token) throw new Error(hasil.error || 'Gagal membuat transaksi.');
      window.snap!.pay(hasil.token, {
        onSuccess: mulaiCek,
        onPending: mulaiCek,
        onError: () => { setTahap('siap'); setPesan('Pembayaran gagal. Coba lagi atau pakai transfer manual.'); },
        onClose: () => setTahap((t) => (t === 'proses' ? 'siap' : t)),
      });
    } catch (e) {
      setTahap('siap'); setPesan(e instanceof Error ? e.message : 'Terjadi kesalahan.');
    }
  }

  const hijau = tahap === 'lunas';
  return (
    <div style={{ marginBottom: 14 }}>
      {tahap !== 'lunas' && (
        <button onClick={bayar} disabled={tahap !== 'siap' && tahap !== 'lama'}
          style={{ width: '100%', padding: '14px 16px', borderRadius: 10, border: 'none', cursor: tahap === 'siap' || tahap === 'lama' ? 'pointer' : 'wait',
            background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontFamily: '"Geist",system-ui,sans-serif', textAlign: 'center' as const,
            boxShadow: '0 8px 24px rgba(34,197,94,0.25)', opacity: tahap === 'proses' || tahap === 'cek' ? 0.75 : 1 }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{tahap === 'proses' ? 'Menyiapkan pembayaran…' : tahap === 'cek' ? 'Menunggu konfirmasi…' : 'Bayar Otomatis →'}</div>
          <div style={{ fontSize: 11.5, opacity: 0.9, marginTop: 3 }}>QRIS · Virtual Account · GoPay · ShopeePay — akun aktif otomatis setelah lunas</div>
        </button>
      )}
      {pesan && (
        <div role="status" style={{ marginTop: 10, padding: '10px 14px', borderRadius: 8, fontSize: 13, lineHeight: 1.5,
          background: hijau ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.05)', border: `1px solid ${hijau ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.12)'}`,
          color: hijau ? '#4ade80' : 'var(--mr-text)' }}>
          {hijau ? '✅ ' : ''}{pesan}
        </div>
      )}
    </div>
  );
}
