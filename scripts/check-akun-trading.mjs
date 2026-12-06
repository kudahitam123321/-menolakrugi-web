// Cek logika jurnal multi akun (src/lib/akunTrading.ts).
// Pakai: node scripts/check-akun-trading.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `akun-trading-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/akunTrading.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const A = { id: 'A', member_id: 'm', nama: 'Akun 1', jenis: 'pribadi', equity_awal: 1000, utama: true };
const B = { id: 'B', member_id: 'm', nama: 'FTMO', jenis: 'propfirm', equity_awal: 10000, utama: false };
const trades = [
  { id: 1, account_id: 'A' },
  { id: 2, account_id: null },     // trade lama → milik akun utama
  { id: 3, account_id: 'B' },
  { id: 4 },                        // tanpa kolom → milik akun utama
];

// akunUtama
assert.equal(L.akunUtama([B, A]).id, 'A');
assert.equal(L.akunUtama([B]).id, 'B', 'tanpa tanda utama → akun pertama');
assert.equal(L.akunUtama([]), null);

// tradeAkun
assert.deepEqual(L.tradeAkun(trades, 'A', 'A').map(t => t.id), [1, 2, 4], 'NULL ikut akun utama');
assert.deepEqual(L.tradeAkun(trades, 'B', 'A').map(t => t.id), [3]);
assert.deepEqual(L.tradeAkun(trades, L.SEMUA_AKUN, 'A').map(t => t.id), [1, 2, 3, 4]);

// equityAwalAkun
assert.equal(L.equityAwalAkun([A, B], 'B', 5000), 10000);
assert.equal(L.equityAwalAkun([A, B], L.SEMUA_AKUN, 5000), 11000, 'semua akun = jumlah');
assert.equal(L.equityAwalAkun([], L.SEMUA_AKUN, 5000), 5000, 'mode lama = journal_settings');
assert.equal(L.equityAwalAkun([A], 'X', 5000), 5000, 'akun tak dikenal = cadangan');

// saringAkunUtama (peringkat)
assert.deepEqual(L.saringAkunUtama(trades, new Set(['A'])).map(t => t.id), [1, 2, 4], 'akun non-utama tidak dihitung');

// tradeAkunUtama: fallback sebelum migrasi
const db = (akun) => ({ from: () => ({ select: () => ({ eq: () => Promise.resolve(akun) }) }) });
const ok = (rows) => Promise.resolve({ data: rows, error: null });
const gagal = Promise.resolve({ data: null, error: { message: 'column does not exist' } });

let r = await L.tradeAkunUtama(db({ data: [{ id: 'A' }], error: null }), () => ok(trades));
assert.deepEqual(r.data.map(t => t.id), [1, 2, 4], 'setelah migrasi: hanya akun utama');

r = await L.tradeAkunUtama(db({ data: null, error: { message: 'no table' } }), () => ok(trades));
assert.deepEqual(r.data.map(t => t.id), [1, 2, 3, 4], 'tabel akun belum ada: semua trade');

const panggil = [];
r = await L.tradeAkunUtama(db({ data: null, error: {} }), (k) => { panggil.push(k); return k ? gagal : ok([{ id: 9 }]); });
assert.deepEqual(panggil, [',account_id', ''], 'kolom belum ada: ulang tanpa account_id');
assert.deepEqual(r.data, [{ id: 9 }]);

console.log('check-akun-trading: OK');
