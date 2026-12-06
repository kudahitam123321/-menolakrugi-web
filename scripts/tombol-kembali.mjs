// Tombol mengambang "← Kembali" untuk halaman statis di /public (salinan HTML dari src/components/TombolKembali.tsx).
// Datang dari situs ini → halaman sebelumnya; dibuka langsung → beranda. Dipakai make-backtest-page.mjs,
// dan bisa dipasang ulang ke halaman statis lain: node scripts/tombol-kembali.mjs public/<file>.html
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const TOMBOL_KEMBALI = `<button type="button" id="mr-kembali" data-tombol-kembali aria-label="Kembali ke beranda" style="position:fixed;left:16px;bottom:16px;z-index:900;display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(9,9,11,.82);color:#fff;font:600 13px/1 Geist,Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg><span>Beranda</span></button>
<style>@media print{#mr-kembali{display:none!important}}</style>
<script>(function(){var b=document.getElementById('mr-kembali'),r=false;try{r=!!document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1}catch(e){}
if(r){b.lastChild.textContent='Kembali';b.setAttribute('aria-label','Kembali ke halaman sebelumnya')}
b.onclick=function(){if(r)history.back();else location.href='/'}})();</script>
`;

/** Pasang tombol sebelum </body>; tombol lama (bila ada) diganti. */
export function pasangTombolKembali(html) {
  const bersih = html.replace(/<button type="button" id="mr-kembali"[\s\S]*?<\/script>\n/, '');
  if (!bersih.includes('</body>')) throw new Error('tidak ada </body>');
  return bersih.replace('</body>', TOMBOL_KEMBALI + '</body>');
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  for (const f of process.argv.slice(2)) {
    writeFileSync(f, pasangTombolKembali(readFileSync(f, 'utf8')));
    console.log('tombol kembali →', f);
  }
}
