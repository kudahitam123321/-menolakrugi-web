// Tab aktif dashboard member & admin panel disimpan di URL hash (/member#jurnal)
// supaya reload tetap di tab yang sama. Sub-tab memakai "/" (/member#funded/rules).
// Dicek: node scripts/check-tab-url.mjs

/** Hash → [tab utama, sub-tab] (sudah di-decode); null kalau hash rusak. */
function pecahHash(hash: string): [string, string] | null {
  let raw = (hash || '').replace(/^#/, '');
  try { raw = decodeURIComponent(raw); } catch { return null; }
  const i = raw.indexOf('/');
  return i < 0 ? [raw, ''] : [raw.slice(0, i), raw.slice(i + 1)];
}

/** Id tab dari hash URL kalau termasuk daftar tab yang valid; selain itu null. */
export function tabDariHash(hash: string, valid: readonly string[]): string | null {
  const p = pecahHash(hash);
  const id = p?.[0] ?? '';
  return id && valid.includes(id) ? id : null;
}

/** Sub-tab dari hash (bagian setelah "/") kalau valid; selain itu `def`. */
export function subTabDariHash(hash: string, validSub: readonly string[], def: string): string {
  const sub = pecahHash(hash)?.[1] ?? '';
  return sub && validSub.includes(sub) ? sub : def;
}

/** URL (path + query + hash) untuk tab aktif; tab/sub-tab default tidak memakai hash. */
export function urlUntukTab(pathname: string, search: string, tab: string, defaultTab: string, sub?: string, defaultSub?: string): string {
  if (!tab || tab === defaultTab) return pathname + (search || '');
  const subPart = sub && sub !== defaultSub ? '/' + encodeURIComponent(sub) : '';
  return pathname + (search || '') + '#' + encodeURIComponent(tab) + subPart;
}

/** Ganti URL di address bar tanpa menambah riwayat browser. */
export function simpanTabDiUrl(tab: string, defaultTab: string, sub?: string, defaultSub?: string): void {
  if (typeof window === 'undefined') return;
  const { pathname, search } = window.location;
  const url = urlUntukTab(pathname, search, tab, defaultTab, sub, defaultSub);
  if (url !== pathname + search + window.location.hash) window.history.replaceState(window.history.state, '', url);
}
