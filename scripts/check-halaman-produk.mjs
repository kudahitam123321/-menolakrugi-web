// Cek link lama (/promo, /pricing-*) → halaman /produk (src/lib/halamanProduk.ts).
// Pakai: node scripts/check-halaman-produk.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `produk-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/halamanProduk.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

assert.equal(L.alamatProduk('/promo', '', ''), '/produk');
assert.equal(L.alamatProduk('/black-friday', '', ''), '/produk');
assert.equal(L.alamatProduk('/pricing-indikator', '', ''), '/produk#indikator');
assert.equal(L.alamatProduk('/pricing-kelas', '', ''), '/produk#kelas');
// Hash dan parameter (mis. kode referral) ikut terbawa.
assert.equal(L.alamatProduk('/pricing-kelas', '', '#kurikulum'), '/produk#kurikulum');
assert.equal(L.alamatProduk('/pricing-indikator', '?ref=ABC', ''), '/produk?ref=ABC#indikator');
// Garis miring di akhir tetap dikenali.
assert.equal(L.alamatProduk('/promo/', '', ''), '/produk');
// Halaman lain tidak disentuh, termasuk gambar di folder /promo.
for (const p of ['/', '/produk', '/bayar', '/member', '/promo/natal-bg.webp', '/pricing']) assert.equal(L.alamatProduk(p, '', ''), null, p);
console.log('OK — halaman produk');
