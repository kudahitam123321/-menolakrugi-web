// Cek logika jurnal publik (src/lib/jurnalPublik.ts).
// Pakai: node scripts/check-jurnal-publik.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `jurnal-publik-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/jurnalPublik.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const t = (account_id, tanggal, hasil, rr, pnl) => ({ account_id, tanggal, hasil, rr, pnl, direction: 'Buy' });
const trades = [
  t('A', '2026-01-02', 'Take Profit', 3, 150),
  t(null, '2026-01-05', 'Stop Loss', -1, -50),   // trade lama → akun utama A
  t('A', '2026-01-07', 'No Entry', null, null),  // bukan trade
  t('A', '2026-01-08', 'Running', null, null),   // bukan trade
  t('B', '2026-02-01', 'Take Profit', 2, 100),   // akun lain
];

// ringkasPublik: hanya trade akun itu (NULL ikut utama), skip/running tidak dihitung, terakhir = tanggal trade terbaru
const rA = L.ringkasPublik({ id: 'A' }, trades, 'A');
assert.deepEqual([rA.trade, rA.tp, rA.sl, rA.totalR, rA.netPnl, rA.terakhir], [2, 1, 1, 2, 100, '2026-01-08'], 'akun utama A');
assert.equal(rA.winRate, 50);
const rB = L.ringkasPublik({ id: 'B' }, trades, 'A');
assert.deepEqual([rB.trade, rB.totalR, rB.terakhir], [1, 2, '2026-02-01'], 'akun B tidak ikut trade NULL');
const kosong = L.ringkasPublik({ id: 'Z' }, trades, 'A');
assert.deepEqual([kosong.trade, kosong.winRate, kosong.terakhir], [0, 0, null]);

// urutkanPublik
const kartu = [
  { id: 'x', publik_at: '2026-12-01T00:00:00Z', ringkas: { totalR: 5, terakhir: '2026-11-01' } },
  { id: 'y', publik_at: '2026-12-10T00:00:00Z', ringkas: { totalR: 1, terakhir: '2026-10-01' } },
  { id: 'z', publik_at: null, ringkas: { totalR: 9, terakhir: '2026-12-15' } },
];
assert.deepEqual(L.urutkanPublik(kartu, 'performa').map(k => k.id), ['z', 'x', 'y'], 'performa = total R');
assert.deepEqual(L.urutkanPublik(kartu, 'terbaru').map(k => k.id), ['z', 'y', 'x'], 'terbaru = max(publik_at, trade terakhir)');
assert.deepEqual(kartu.map(k => k.id), ['x', 'y', 'z'], 'tidak mengubah array asli');

// hitungPublikBaru: akun orang lain yang publik_at > seen; akun sendiri tidak dihitung; seen kosong = semua baru
const akun = [
  { member_id: 'me', publik_at: '2026-12-20T00:00:00Z' },
  { member_id: 'o1', publik_at: '2026-12-19T00:00:00Z' },
  { member_id: 'o2', publik_at: '2026-12-01T00:00:00Z' },
  { member_id: 'o3', publik_at: null },
];
assert.equal(L.hitungPublikBaru(akun, '2026-12-10T00:00:00Z', 'me'), 1);
assert.equal(L.hitungPublikBaru(akun, null, 'me'), 2, 'belum pernah buka → semua publik orang lain');

console.log('check-jurnal-publik: OK');
