// Cek logika komisi & penarikan referral (src/lib/referral.ts).
// Pakai: node scripts/check-referral.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `referral-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/referral.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// Aturan pemilik
assert.equal(L.PERSEN_KOMISI, 10);
assert.equal(L.MIN_TARIK, 100000);

// hitungKomisi: 10%, dibulatkan ke rupiah
assert.equal(L.hitungKomisi(1500000), 150000);
assert.equal(L.hitungKomisi(299999), 30000);
for (const x of [0, null, undefined, -5, NaN]) assert.equal(L.hitungKomisi(x), 0, 'bukan nominal: ' + x);

// hitungSaldo: komisi − penarikan proses/selesai; ditolak tidak mengurangi
const komisi = [{ nominal: 150000 }, { nominal: 50000 }];
assert.equal(L.hitungSaldo(komisi, []), 200000);
assert.equal(L.hitungSaldo(komisi, [{ nominal: 120000, status: 'selesai' }]), 80000);
assert.equal(L.hitungSaldo(komisi, [{ nominal: 120000, status: 'proses' }]), 80000);
assert.equal(L.hitungSaldo(komisi, [{ nominal: 120000, status: 'ditolak' }]), 200000, 'ditolak = saldo kembali');

// bolehTarik
const rek = { tarik_jenis: 'bank', tarik_penyedia: 'BCA', tarik_nomor: '123', tarik_atas_nama: 'Budi' };
assert.equal(L.bolehTarik(100000, rek, []).ok, true);
assert.equal(L.bolehTarik(99999, rek, []).ok, false, 'di bawah minimal');
assert.match(L.bolehTarik(99999, rek, []).alasan, /100\.000/);
assert.equal(L.bolehTarik(200000, { ...rek, tarik_nomor: '' }, []).ok, false, 'data penarikan belum lengkap');
assert.equal(L.bolehTarik(200000, null, []).ok, false);
assert.equal(L.bolehTarik(200000, rek, [{ status: 'proses', nominal: 1 }]).ok, false, 'masih ada yang proses');
assert.equal(L.bolehTarik(200000, rek, [{ status: 'selesai', nominal: 1 }]).ok, true);

// kode referral dari URL: disimpan, dibaca kembali, kedaluwarsa 30 hari
const store = new Map();
const ls = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const t0 = Date.UTC(2026, 11, 7);
L.simpanRefDariUrl('?ref=budi1a2b', ls, t0);
assert.equal(L.bacaRef(ls, t0 + 86400000), 'budi1a2b');
assert.equal(L.bacaRef(ls, t0 + 31 * 86400000), '', 'lewat 30 hari');
L.simpanRefDariUrl('?x=1', ls, t0);
assert.equal(L.bacaRef(ls, t0), 'budi1a2b', 'tanpa ?ref tidak menghapus');
L.simpanRefDariUrl('?ref=%20', ls, t0);
assert.equal(L.bacaRef(ls, t0), 'budi1a2b', 'ref kosong diabaikan');

// pesan WA penarikan berisi data yang admin perlukan
const pesan = L.pesanWaTarik({ nama: 'Budi', nominal: 150000, ...rek });
for (const s of ['Budi', 'Rp150.000', 'BCA', '123', 'Budi']) assert.ok(pesan.includes(s), 'pesan memuat ' + s);

assert.equal(L.fmtRp(1500000), 'Rp1.500.000');

console.log('check-referral: OK');
