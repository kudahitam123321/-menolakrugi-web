// Cek helper Midtrans (src/lib/midtrans.ts): signature webhook, id transaksi, arti status.
// Pakai: node scripts/check-midtrans.mjs
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `midtrans-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/midtrans.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// 1. Signature = SHA512(order_id + status_code + gross_amount + server_key), hex huruf kecil.
const harap = createHash('sha512').update('abc-1' + '200' + '1500000.00' + 'SB-Mid-server-xyz').digest('hex');
assert.equal(await L.signatureMidtrans('abc-1', '200', '1500000.00', 'SB-Mid-server-xyz'), harap);
assert.equal(await L.signatureCocok({ order_id: 'abc-1', status_code: '200', gross_amount: '1500000.00', signature_key: harap }, 'SB-Mid-server-xyz'), true);
assert.equal(await L.signatureCocok({ order_id: 'abc-1', status_code: '200', gross_amount: '1.00', signature_key: harap }, 'SB-Mid-server-xyz'), false);
assert.equal(await L.signatureCocok({ order_id: 'abc-1', status_code: '200', gross_amount: '1500000.00' }, 'SB-Mid-server-xyz'), false);

// 2. Id transaksi Midtrans: uuid order + penanda waktu, ≤ 50 karakter, bisa dibaca balik.
const uuid = '3f2b8c1e-9a4d-4e2f-8b7a-1c2d3e4f5a6b';
const id = L.idMidtrans(uuid, new Date('2026-12-07T05:00:00Z'));
assert.ok(id.length <= 50, id);
assert.ok(id.startsWith(uuid + '-'));
assert.notEqual(id, L.idMidtrans(uuid, new Date('2026-12-07T05:00:01Z')));
assert.equal(L.orderIdDariMidtrans(id), uuid);
assert.equal(L.orderIdDariMidtrans('bukan-id'), null);

// 3. Status → tindakan.
assert.equal(L.tindakanStatus({ transaction_status: 'settlement', gross_amount: '1500000.00' }, 1500000), 'aktifkan');
assert.equal(L.tindakanStatus({ transaction_status: 'settlement', gross_amount: '1000.00' }, 1500000), 'cek-manual');
assert.equal(L.tindakanStatus({ transaction_status: 'capture', fraud_status: 'accept', gross_amount: '1500000.00' }, 1500000), 'aktifkan');
assert.equal(L.tindakanStatus({ transaction_status: 'capture', fraud_status: 'challenge', gross_amount: '1500000.00' }, 1500000), 'cek-manual');
for (const s of ['pending', 'expire', 'cancel', 'deny', 'refund']) {
  assert.equal(L.tindakanStatus({ transaction_status: s, gross_amount: '1500000.00' }, 1500000), 'abaikan', s);
}

// 4. Alamat sandbox / produksi.
assert.match(L.basisMidtrans(false).snap, /sandbox/);
assert.doesNotMatch(L.basisMidtrans(true).api, /sandbox/);
assert.match(L.basisMidtrans(true).snapJs, /snap\.js$/);

console.log('check-midtrans: semua lolos');
