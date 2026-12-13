// Cek logika foto profil member (src/lib/fotoProfil.ts).
// Pakai: node scripts/check-foto-profil.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `foto-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/fotoProfil.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// cekFileFoto: jpg/png/webp, maks 10 MB (dikecilkan ke 256×256 sebelum upload)
assert.equal(L.cekFileFoto({ type: 'image/jpeg', size: 3_000_000 }), null);
assert.equal(L.cekFileFoto({ type: 'image/png', size: 10 * 1024 * 1024 }), null);
assert.equal(L.cekFileFoto({ type: 'image/webp', size: 1000 }), null);
assert.ok(L.cekFileFoto({ type: 'image/gif', size: 1000 }), 'gif ditolak');
assert.ok(L.cekFileFoto({ type: 'application/pdf', size: 1000 }), 'pdf ditolak');
assert.ok(L.cekFileFoto({ type: 'image/jpeg', size: 10 * 1024 * 1024 + 1 }), 'kebesaran');
assert.ok(L.cekFileFoto({ type: 'image/jpeg', size: 0 }), 'kosong');

// potongKotak: potongan persegi di tengah
assert.deepEqual(L.potongKotak(800, 600), { sx: 100, sy: 0, s: 600 });
assert.deepEqual(L.potongKotak(600, 800), { sx: 0, sy: 100, s: 600 });
assert.deepEqual(L.potongKotak(500, 500), { sx: 0, sy: 0, s: 500 });
assert.deepEqual(L.potongKotak(801, 600), { sx: 100, sy: 0, s: 600 });

// namaFileFoto: prefix fotoprofil_, id member, timestamp (supaya cache browser ikut ganti)
assert.equal(L.namaFileFoto('abc-123', 1700000000000), 'fotoprofil_abc-123_1700000000000.webp');

// pathDariUrl: ambil path storage dari public URL (untuk hapus file lama)
const u = 'https://x.supabase.co/storage/v1/object/public/materi/fotoprofil_abc_1.webp';
assert.equal(L.pathDariUrl(u), 'fotoprofil_abc_1.webp');
assert.equal(L.pathDariUrl('https://x.supabase.co/storage/v1/object/public/materi/fotoprofil_abc_1.webp?t=5'), 'fotoprofil_abc_1.webp');
assert.equal(L.pathDariUrl('https://example.com/a.png'), null, 'bukan dari bucket materi');
assert.equal(L.pathDariUrl('https://x.supabase.co/storage/v1/object/public/materi/brokerlogo_1.png'), null, 'bukan file foto profil');
assert.equal(L.pathDariUrl(null), null);

// inisial
assert.equal(L.inisial('ahmad ageng'), 'A');
assert.equal(L.inisial('  '), '?');
assert.equal(L.inisial(undefined), '?');

console.log('OK — check-foto-profil');
