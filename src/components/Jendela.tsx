// Jendela (modal) dashboard yang selalu bisa di-scroll di HP.
// Dipasang langsung di akar dashboard (.mr-light-v2), bukan di dalam area konten: .mr-content-pad memakai
// isolation:isolate, jadi z-index setinggi apa pun di dalamnya tetap tertimpa bar atas & menu bawah.
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export default function Jendela({ children, lebar = 420, onTutup, label }: { children: ReactNode; lebar?: number; onTutup?: () => void; label: string }) {
  return createPortal(
    <div data-jendela role="dialog" aria-modal="true" aria-label={label}
      onClick={e => { if (e.target === e.currentTarget) onTutup?.(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(2,6,23,0.75)', display: 'flex', padding: 16, overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
      {/* margin:auto (bukan align-items:center) → di tengah kalau muat, mulai dari atas kalau lebih tinggi dari layar */}
      <div className="mr-jendela" style={{ margin: 'auto', width: '100%', maxWidth: lebar, boxSizing: 'border-box', border: '1px solid var(--lp-border)', borderRadius: 16, padding: 'clamp(18px, 5vw, 28px)' }}>
        {children}
      </div>
    </div>,
    document.querySelector('.mr-light-v2') ?? document.body,
  );
}
