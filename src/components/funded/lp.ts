// Token gaya terang dashboard member (sama dengan konstanta LP di member/DashboardPage.tsx).
export const LP = {
  bg: 'var(--lp-bg)',
  surface: 'var(--lp-surface)',
  text: 'var(--lp-text)',
  muted: 'var(--lp-muted)',
  border: 'var(--lp-border)',
  primary: 'var(--lp-primary)',
  primaryTint: 'var(--lp-primary-tint)',
  danger: 'var(--lp-danger)',
  sans: '"Geist",system-ui,sans-serif',
  mono: '"Geist Mono",monospace',
  shadowSm: '0 1px 3px rgba(0,0,0,0.06)',
};

export const kartu = {
  background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 12, boxShadow: LP.shadowSm,
} as const;

export const labelMono = {
  fontFamily: LP.mono, color: LP.primary, fontSize: 10, letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase' as const,
};
