// Cek urutan "Lanjutkan Belajar" di dashboard member (src/lib/lanjutkanBelajar.ts).
// Pakai: node scripts/check-lanjutkan-belajar.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `lanjut-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/lanjutkanBelajar.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const yt = 'https://youtu.be/abc';
const v = (id, kategori, urutan, youtube_url = yt) => ({ id, kategori, urutan, youtube_url });
const vids = [
  v('b2', 'basic', 2), v('b1', 'basic', 1),
  v('tb1', 'tips-basic', 1),
  v('a1', 'advanced', 1), v('a2', 'advanced', 2), v('a3', 'advanced', 3), v('a4', 'advanced', 4), v('a5', 'advanced', 5),
  v('ta1', 'tips-advanced', 1),
  v('s1', 'advanced', 6, null),           // segera: belum ada link
  v('lain', 'materi-lain', 1),            // kategori di luar kelas
];
const ids = (r) => r.map((x) => x.id);

// Basic & tips basic selesai → video advanced berikutnya, urut
const selesaiBasic = { b1: 'selesai', b2: 'selesai', tb1: 'selesai', a1: 'selesai' };
assert.deepEqual(ids(L.antrianBelajar(vids, selesaiBasic, true)), ['a2', 'a3', 'a4', 'a5'], 'lanjut ke advanced yang belum selesai');

// Video yang sudah selesai tidak pernah muncul
assert.ok(!ids(L.antrianBelajar(vids, selesaiBasic, true)).includes('b1'), 'basic selesai tidak muncul');

// Member baru: mulai dari basic urutan 1
assert.deepEqual(ids(L.antrianBelajar(vids, {}, false)), ['b1', 'b2', 'tb1'], 'non-advance: hanya kelas terbuka, urut kategori lalu urutan');

// Bukan advance: kategori advanced tidak masuk
assert.ok(!ids(L.antrianBelajar(vids, {}, false)).some((id) => id.startsWith('a') || id.startsWith('ta')), 'advanced terkunci tidak muncul');

// Video yang sedang ditonton (mulai) didahulukan
assert.deepEqual(ids(L.antrianBelajar(vids, { ...selesaiBasic, a4: 'mulai' }, true)), ['a4', 'a2', 'a3', 'a5'], 'mulai didahulukan');

// Video tanpa link (segera) dan kategori lain dilewati
const r = ids(L.antrianBelajar(vids, {}, true, 20));
assert.ok(!r.includes('s1') && !r.includes('lain'), 'segera & kategori lain dilewati');
assert.equal(r.length, 9, 'semua video kelas yang punya link');

// Semua selesai → kosong (komponen jatuh ke riwayat tonton)
const semua = Object.fromEntries(vids.map((x) => [x.id, 'selesai']));
assert.deepEqual(L.antrianBelajar(vids, semua, true), [], 'semua selesai → kosong');
assert.deepEqual(L.antrianBelajar([], {}, true), [], 'tanpa video');

console.log('OK check-lanjutkan-belajar');
