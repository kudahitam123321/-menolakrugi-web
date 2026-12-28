// Cek filter & kontak member di admin (src/lib/memberAdmin.ts) + pencatatan last_seen.
// Pakai: node scripts/check-member-admin.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `member-admin-${process.pid}.mjs`);
execSync(`npx esbuild src/lib/memberAdmin.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const now = new Date('2026-12-28T10:00:00Z');
const lalu = menit => new Date(now.getTime() - menit * 60000).toISOString();
const M = [
  { id: 'a', last_seen: lalu(60 * 20), created_at: '2026-01-01' },
  { id: 'b', last_seen: lalu(2), created_at: '2026-01-02' },
  { id: 'c', last_seen: lalu(60 * 24 * 5), created_at: '2026-01-03' },
  { id: 'd', last_seen: null, created_at: '2026-01-04' },
  { id: 'e', last_seen: lalu(60 * 24 * 40), created_at: '2026-01-05' },
  { id: 'f', created_at: '2026-03-01' },
];
const id = k => L.saringMember(M, k, now).map(m => m.id).join('');
assert.equal(id('semua'), 'abcdef', 'semua: urutan asli tidak berubah');
assert.equal(id('aktif'), 'ba', 'aktif 24 jam, terbaru dulu');
assert.equal(id('aktif7'), 'bac');
assert.equal(id('aktif30'), 'bac');
assert.equal(id('belum'), 'fd', 'belum pernah login, pendaftar terbaru dulu');
assert.equal(L.bacaKelompok('aktif'), 'aktif');
assert.equal(L.bacaKelompok('pesanan'), 'semua');
assert.equal(L.bacaKelompok(undefined), 'semua');

assert.equal(L.lamaLalu(lalu(2), now), 'Online');
assert.equal(L.lamaLalu(lalu(45), now), '45 menit lalu');
assert.equal(L.lamaLalu(lalu(60 * 20), now), '20 jam lalu');
assert.equal(L.lamaLalu(lalu(60 * 24 * 5), now), '5 hari lalu');
assert.equal(L.lamaLalu(null, now), 'Belum pernah');

// Kontak: dari pesanan terbaru yang terisi, per kolom
const K = L.kontakDariPesanan([
  { member_id: 'a', created_at: '2026-05-01', no_hp: '0812', email_member: 'lama@x.id' },
  { member_id: 'a', created_at: '2026-07-01', no_hp: ' ', email_member: 'baru@x.id' },
  { member_id: null, created_at: '2026-07-01', no_hp: '0899' },
]);
assert.deepEqual(K.a, { wa: '0812', email: 'baru@x.id' });
assert.equal(Object.keys(K).length, 1);

assert.equal(L.linkWa('0812-3456-7890'), 'https://wa.me/6281234567890');
assert.equal(L.linkWa('+62 812 3456 7890'), 'https://wa.me/6281234567890');
assert.equal(L.linkWa('81234567890'), 'https://wa.me/6281234567890');
assert.equal(L.linkWa('+60 14-624 0000'), 'https://wa.me/60146240000', 'nomor luar negeri tetap');
assert.equal(L.linkWa('6262081234567890'), null, 'terlalu panjang');
assert.equal(L.linkWa('-'), null);
assert.equal(L.linkWa(undefined), null);

// supabase-js baru mengirim kalau ditunggu / .then(): update last_seen tidak boleh "menggantung"
const dash = readFileSync('src/pages/member/DashboardPage.tsx', 'utf8');
const baris = dash.split('\n').filter(b => b.includes('update({ last_seen'));
assert.equal(baris.length, 2);
for (const b of baris) assert.match(b, /\.then\(|await /, 'last_seen tidak terkirim: ' + b.trim());

console.log('OK check-member-admin');
