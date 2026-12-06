// components/TombolKembali.tsx — Tombol mengambang "← Kembali" di pojok kiri bawah semua sub halaman publik.
// Datang dari halaman lain di situs ini → kembali ke halaman sebelumnya; dibuka langsung (link luar,
// tab baru) → ke landing page dan labelnya "← Beranda". Halaman statis di /public memakai salinan
// HTML-nya (lihat public/panduan-propfirm.html dan scripts/make-backtest-page.mjs).

import { ArrowLeft } from 'lucide-react';

function dariSitusIni(): boolean {
  try {
    return !!document.referrer && new URL(document.referrer).origin === window.location.origin && window.history.length > 1;
  } catch { return false; }
}

export default function TombolKembali() {
  const balik = dariSitusIni();
  return (
    <button
      type="button"
      data-tombol-kembali
      onClick={() => { if (balik) window.history.back(); else window.location.href = '/'; }}
      aria-label={balik ? 'Kembali ke halaman sebelumnya' : 'Kembali ke beranda'}
      style={{
        position: 'fixed', left: 16, bottom: 16, zIndex: 900, display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '9px 14px', borderRadius: 999, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(9,9,11,.82)',
        color: '#fff', fontFamily: '"Geist",system-ui,sans-serif', fontSize: 13, fontWeight: 600, cursor: 'pointer',
        boxShadow: '0 6px 18px rgba(0,0,0,.25)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <ArrowLeft size={15} /> {balik ? 'Kembali' : 'Beranda'}
    </button>
  );
}
