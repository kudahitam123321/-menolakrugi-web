// Cek harga minimum sah sebuah order (src/lib/hargaOrder.ts) — dipakai server sebelum menagih lewat Midtrans.
// Pakai: node scripts/check-harga-order.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `harga-order-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/hargaOrder.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const now = new Date('2026-12-07T05:00:00Z');
const produk = { id: 'v5', nama: 'v5', harga_bulanan: 300000, diskon_bulanan: 10, harga_tahunan: 0, harga_lifetime: 3000000, diskon_lifetime: 40, diskon_hingga: null };
const event = {
  aktif: true, nama: 'Harbolnas', judul: null, subjudul: null, bonus: null, unggulan: null,
  mulai: '2026-12-01T00:00:00+07:00', selesai: '2026-12-31T23:59:59+07:00',
  diskon: { v5: { lifetime: 50 }, _kelas: { lifetime: 60 }, _tier: { gold: 50 } },
};
const tiers = [
  { id: 'trial', name: 'SMC Trial', price: 150000, original_price: null, sort_order: 1 },
  { id: 'gold', name: 'SMC Gold Mentorship', price: 2000000, original_price: 4000000, sort_order: 3 },
  { id: 'platinum', name: 'SMC Platinum 1-on-1', price: 5000000, original_price: 8000000, sort_order: 4 },
];
const indi = (o = {}) => ({ order: { plan_type: 'lifetime', product_id: 'v5', tier_member: 'Indikator Lifetime', kode_diskon: null, ...o },
  memberTier: 'Indikator Lifetime', produk, landing: null, event: null, tiersAsli: tiers, kode: null, now });

// 1. Indikator: diskon produk saja.
assert.deepEqual(L.hargaMinimumOrder(indi()), { harga: 1800000, jenis: 'indikator' });
// 1b. Event lebih besar dari diskon produk.
assert.equal(L.hargaMinimumOrder({ ...indi(), event }).harga, 1500000);
// 1c. Member kelas berbayar dapat diskon _kelas (60%).
assert.equal(L.hargaMinimumOrder({ ...indi(), event, memberTier: 'SMC Gold Mentorship' }).harga, 1200000);
// 1d. Kode diskon lebih besar dari paket → kode dipakai; lebih kecil → paket.
const kode70 = { kode: 'X70', diskon: 70, aktif: true, berlaku_hingga: null };
assert.equal(L.hargaMinimumOrder({ ...indi({ kode_diskon: 'X70' }), kode: kode70 }).harga, 900000);
assert.equal(L.hargaMinimumOrder({ ...indi({ kode_diskon: 'X10' }), kode: { ...kode70, kode: 'X10', diskon: 10 } }).harga, 1800000);
// 1e. Kode kedaluwarsa / nonaktif diabaikan.
assert.equal(L.hargaMinimumOrder({ ...indi({ kode_diskon: 'X70' }), kode: { ...kode70, berlaku_hingga: '2026-12-01T00:00:00Z' } }).harga, 1800000);
assert.equal(L.hargaMinimumOrder({ ...indi({ kode_diskon: 'X70' }), kode: { ...kode70, aktif: false } }).harga, 1800000);
// 1f. Paket landing (halaman /bayar lama) lebih murah → dipakai.
const landing = { plan3_harga_asli: 2500000, plan3_diskon: 40 };
assert.equal(L.hargaMinimumOrder({ ...indi(), landing }).harga, 1500000);
// 1g. Paket tanpa harga di produk & landing → error.
assert.ok('error' in L.hargaMinimumOrder(indi({ plan_type: 'tahunan' })));

// 2. Kelas: event (_tier gold 50% dari 4.000.000 = 2.000.000, tidak lebih murah dari price) → price.
const kelas = (o = {}) => ({ order: { plan_type: null, product_id: null, tier_member: 'gold', kode_diskon: null, ...o },
  memberTier: 'SMC Trial', produk: null, landing: null, event: null, tiersAsli: tiers, kode: null, now });
assert.deepEqual(L.hargaMinimumOrder(kelas()), { harga: 2000000, jenis: 'kelas' });
// 2b. Kupon 60% dari harga asli 4.000.000 = 1.600.000 < 2.000.000.
assert.equal(L.hargaMinimumOrder({ ...kelas({ kode_diskon: 'K60' }), kode: { kode: 'K60', diskon: 60, aktif: true, berlaku_hingga: null } }).harga, 1600000);
// 2c. Event platinum tidak ada → harga biasa.
assert.equal(L.hargaMinimumOrder({ ...kelas({ tier_member: 'platinum' }), event }).harga, 5000000);
// 2d. Tier tidak dikenal → error.
assert.ok('error' in L.hargaMinimumOrder(kelas({ tier_member: 'emas' })));

// 3. Upgrade gold → platinum: 5.000.000 − 2.000.000; kode kupon diabaikan.
assert.deepEqual(L.hargaMinimumOrder({ ...kelas({ tier_member: 'platinum', kode_diskon: 'UPGRADE:gold' }), kode: kode70 }), { harga: 3000000, jenis: 'upgrade' });
// 3b. Upgrade dari trial = bayar penuh.
assert.equal(L.hargaMinimumOrder(kelas({ tier_member: 'gold', kode_diskon: 'UPGRADE:trial' })).harga, 2000000);

// 3c. Event memotong harga kelas lama juga: gold 70% → platinum 70% = 2.400.000 − 1.200.000 (bukan 2.400.000 − 2.000.000).
const event70 = { ...event, diskon: { ...event.diskon, _tier: { gold: 70, platinum: 70 } } };
assert.equal(L.hargaMinimumOrder({ ...kelas({ tier_member: 'platinum', kode_diskon: 'UPGRADE:gold' }), event: event70 }).harga, 1200000);

// 4. Tagihan: angka dari browser tidak bisa menurunkan harga.
assert.equal(L.tagihanOrder(1000, 1500000), 1500000);
assert.equal(L.tagihanOrder(null, 900), 900);
assert.equal(L.tagihanOrder(2000000, 1500000), 2000000);

// 5. kodeBerlaku.
assert.equal(L.kodeBerlaku(kode70, now), true);
assert.equal(L.kodeBerlaku(null, now), false);

console.log('check-harga-order: semua lolos');
