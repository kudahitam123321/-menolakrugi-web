// Cek logika request indikator cTrader + cBot (src/lib/ctraderRequest.ts).
// Pakai: node scripts/check-ctrader-request.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `ctr-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/ctraderRequest.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const o = (plan_type, status, nama = 'SMC v4.2') => ({ plan_type, status, activated_at: null, created_at: '2026-11-01', products: { nama } });

// berhakCtrader: order indikator Lifetime yang aktif, produk apa pun
assert.equal(L.berhakCtrader([o('lifetime', 'aktif')])?.products.nama, 'SMC v4.2', 'v4.x lifetime aktif');
assert.equal(L.berhakCtrader([o('bulanan', 'aktif'), o('lifetime', 'aktif', 'SMC v5')])?.products.nama, 'SMC v5', 'pilih yang lifetime');
assert.equal(L.berhakCtrader([o('lifetime', 'pending')]), null, 'lifetime belum aktif');
assert.equal(L.berhakCtrader([o('tahunan', 'aktif')]), null, 'tahunan');
assert.equal(L.berhakCtrader([o('bulanan', 'aktif')]), null, 'bulanan');
assert.equal(L.berhakCtrader([o(null, 'aktif')]), null, 'bukan order indikator');
assert.equal(L.berhakCtrader([]), null, 'kosong');

// punyaOrderIndikator: kartu hanya tampil untuk pembeli indikator
assert.equal(L.punyaOrderIndikator([o('bulanan', 'aktif')]), true);
assert.equal(L.punyaOrderIndikator([o(null, 'aktif')]), false);

// parseAkunCtrader: angka 4–12 digit, maks 2 akun, pemisah koma/spasi/garis miring
assert.deepEqual(L.parseAkunCtrader('5502786'), { akun: ['5502786'], error: null });
assert.deepEqual(L.parseAkunCtrader(' 5502786, 1133049 '), { akun: ['5502786', '1133049'], error: null });
assert.deepEqual(L.parseAkunCtrader('5502786 / 1133049'), { akun: ['5502786', '1133049'], error: null });
assert.deepEqual(L.parseAkunCtrader('5502786,5502786').akun, ['5502786'], 'duplikat dibuang');
assert.ok(L.parseAkunCtrader('').error, 'kosong');
assert.ok(L.parseAkunCtrader('12a4567').error, 'ada huruf');
assert.ok(L.parseAkunCtrader('123').error, 'terlalu pendek');
assert.ok(L.parseAkunCtrader('1234567890123').error, 'terlalu panjang');
assert.ok(L.parseAkunCtrader('1111111,2222222,3333333').error, 'lebih dari 2 akun');

// pesanWaCtrader
const p = L.pesanWaCtrader({ nama: 'Endri', email: 'e@x.com', produk: 'SMC v5', akun: ['5502786', '1133049'] });
assert.match(p, /cTrader/);
assert.match(p, /Nama: Endri/);
assert.match(p, /SMC v5 \(Lifetime\)/);
assert.match(p, /5502786, 1133049/);
assert.doesNotMatch(p, /undefined/);
assert.match(L.pesanWaCtrader({ akun: ['5502786'] }), /Nama: -/);

console.log('OK — check-ctrader-request');
