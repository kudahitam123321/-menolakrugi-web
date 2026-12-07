// Cek logika dashboard admin (src/lib/adminTugas.ts): gabung tier beda huruf, pertumbuhan member, daftar tugas.
// Pakai: node scripts/check-admin-tugas.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `admin-tugas-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/adminTugas.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// 1. Tier yang cuma beda huruf besar-kecil/spasi digabung; nama ditampilkan dari versi terbanyak.
const d = L.gabungTier([{ tier: 'Gold' }, { tier: 'gold' }, { tier: 'Gold' }, { tier: ' platinum' }, { tier: 'Platinum' }, { tier: 'Platinum' }, { tier: null }]);
assert.deepEqual(d, [
  { label: 'Gold', value: 3 },
  { label: 'Platinum', value: 3 },
  { label: 'Tanpa tier', value: 1 },
]);

// 1b. Nama resmi "SMC Gold Mentorship" dan tulisan polos "gold" dihitung satu tier "Gold".
assert.deepEqual(L.gabungTier([{ tier: 'SMC Gold Mentorship' }, { tier: 'SMC Gold Mentorship' }, { tier: 'gold' }, { tier: 'SMC Platinum 1-on-1' }, { tier: 'platinum' }, { tier: 'SMC Trial' }]), [
  { label: 'Gold', value: 3 },
  { label: 'Platinum', value: 2 },
  { label: 'Trial', value: 1 },
]);

// 2. Pertumbuhan: jumlah daftar per hari, 30 hari, hari terakhir = hari ini (zona WIB).
const now = new Date('2026-12-07T05:00:00Z'); // 12.00 WIB
const g = L.daftarPerHari(['2026-12-07T01:00:00Z', '2026-12-06T18:00:00Z', '2026-12-06T16:00:00Z', '2026-11-01T00:00:00Z'], now, 30);
assert.equal(g.length, 30);
assert.equal(g[29].jumlah, 2);           // 01.00Z & 18.00Z(6 Des) = 7 Des WIB
assert.equal(g[28].jumlah, 1);           // 16.00Z 6 Des = 23.00 WIB 6 Des
assert.equal(g[29].tanggal, '2026-12-07');
assert.equal(g.reduce((s, x) => s + x.jumlah, 0), 3); // 1 Nov di luar 30 hari

// 3. Member baru bulan ini (bulan kalender WIB).
assert.equal(L.baruBulanIni(['2026-11-30T17:30:00Z', '2026-11-30T16:00:00Z', '2026-12-05T00:00:00Z'], now), 2);

// 4. Daftar tugas: hanya yang > 0, urut sesuai prioritas (pesanan dulu), total benar.
const t = L.daftarTugas({ pesanan: 8, advance: 1, klaim: 0, ulasan: 1, oneonone: 0, penarikan: 2 });
assert.deepEqual(t.map((x) => x.id), ['pesanan', 'penarikan', 'advance', 'ulasan']);
assert.equal(t[0].tab, 'produk');
assert.equal(t[0].sub, 'pesanan');
assert.equal(t.find((x) => x.id === 'advance').tab, 'approvals');
assert.equal(t.find((x) => x.id === 'penarikan').tab, 'referral');
assert.equal(L.totalTugas(t), 12);
assert.deepEqual(L.daftarTugas({ pesanan: 0, advance: 0, klaim: 0, ulasan: 0, oneonone: 0, penarikan: 0 }), []);

console.log('check-admin-tugas: semua lolos');
