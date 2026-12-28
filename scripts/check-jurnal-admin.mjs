// Cek daftar jurnal member di admin (src/lib/jurnalAdmin.ts).
// Pakai: node scripts/check-jurnal-admin.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `jurnal-admin-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/jurnalAdmin.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const members = [
  { id: 'd', nama: 'David', tier: 'Gold' },
  { id: 'r', nama: 'Roni', tier: 'Gold' },
  { id: 'k', nama: 'Kosong', tier: 'Trial' },
  { id: 'l', nama: 'Lama', tier: 'Bronze' },
];
const akun = [
  { id: 'd1', member_id: 'd', utama: true }, { id: 'd2', member_id: 'd', utama: false }, { id: 'd3', member_id: 'd', utama: false },
  { id: 'r1', member_id: 'r', utama: true }, { id: 'r2', member_id: 'r', utama: false },
];
const t = (member_id, account_id, hasil, pnl, rr, tanggal) => ({ member_id, account_id, hasil, pnl, rr, tanggal });
const trades = [
  t('d', 'd1', 'Take Profit', 300, 3, '2026-12-01'), t('d', 'd1', 'Stop Loss', -100, null, '2026-12-02'),
  t('d', 'd2', 'Take Profit', 900, 9, '2026-12-20'),
  t('r', 'r2', 'Stop Loss', -50, null, '2026-11-05'), t('r', 'r2', 'Take Profit', 80, 2, '2026-11-04'),
  t('l', null, 'Take Profit', 1000, 2, '2026-10-01'),
  t('hilang', null, 'Take Profit', 1, 1, '2026-10-01'),                       // member sudah dihapus → diabaikan
];
const rows = L.ringkasJurnalMember(members, trades, akun, { d: 1000, l: 5000 });
const by = Object.fromEntries(rows.map(r => [r.id, r]));

// Semua akun dihitung untuk jumlah, akun utama saja untuk statistik peringkat.
assert.equal(by.d.jurnal, 3); assert.equal(by.d.total, 3); assert.equal(by.d.utama, 2);
assert.equal(by.d.winRate, 50); assert.equal(by.d.avgRR, 3);
assert.equal(by.d.equityGain, 200); assert.equal(by.d.equityGainPct, 20);
assert.equal(by.d.terakhir, '2026-12-20', 'trade terakhir dari akun mana pun');

// Trade hanya di akun bukan utama → tetap muncul, tanpa peringkat.
assert.equal(by.r.total, 2); assert.equal(by.r.utama, 0); assert.equal(by.r.peringkat, null);
// Trade lama tanpa account_id = akun utama; member tanpa akun = 1 jurnal.
assert.equal(by.l.utama, 1); assert.equal(by.l.jurnal, 1);
assert.equal(by.l.equityGainPct, 20);

assert.equal(rows.length, 4, 'semua member ada, yang sudah dihapus tidak');
assert.deepEqual([by.d.peringkat, by.l.peringkat].sort(), [1, 2]);
assert.equal(rows[2].id, 'r', 'tanpa peringkat di bawah yang berperingkat');
assert.equal(rows[3].id, 'k');

// Pencarian: kosong → hanya yang punya trade; ada kata → semua member yang cocok.
assert.deepEqual(L.cariJurnal(rows, '').map(r => r.id).sort(), ['d', 'l', 'r']);
assert.deepEqual(L.cariJurnal(rows, ' KOS ').map(r => r.id), ['k']);
assert.deepEqual(L.cariJurnal(rows, 'zzz'), []);

// Akun yang pertama dibuka admin.
assert.equal(L.akunAwalAdmin(akun.slice(0, 3), trades.filter(x => x.member_id === 'd')), 'd1');
assert.equal(L.akunAwalAdmin(akun.slice(3), trades.filter(x => x.member_id === 'r')), 'semua', 'utama kosong, akun lain ada isinya');
assert.equal(L.akunAwalAdmin(akun.slice(3), []), 'r1', 'semua kosong → akun utama');
assert.equal(L.akunAwalAdmin([], [t('l', null)]), 'semua', 'belum punya akun');

console.log('✅ jurnalAdmin OK');
