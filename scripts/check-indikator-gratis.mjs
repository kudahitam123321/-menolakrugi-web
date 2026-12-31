// Cek data indikator gratis member kelas (src/lib/indikatorGratis.ts).
// Pakai: node scripts/check-indikator-gratis.mjs   (tambah --link untuk mengetes link TradingView)
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const muat = async (f) => {
  const out = join('node_modules', '.cache', 'bt-check', `${f}-${Date.now()}.mjs`);
  execSync(`npx esbuild src/lib/${f}.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
  return import(pathToFileURL(resolve(out)).href);
};
const G = await muat('indikatorGratis');
const V = await muat('indikatorV5');

assert.deepEqual(G.ID_GRATIS, ['scob-poi', 'scob-idm', 'adr-dashboard'], 'tiga indikator gratis');
assert.equal(G.CARA_PASANG.length, 4, '4 langkah pasang');
for (const x of G.INDIKATOR_GRATIS) {
  assert.match(x.link, /^https:\/\/id\.tradingview\.com\/script\/[A-Za-z0-9]+/, `${x.id}: link TradingView`);
  for (const g of [x.gambar, x.gambarSetelan].filter(Boolean)) assert.ok(existsSync(join('public', g)), `${x.id}: gambar ${g} ada`);
  for (const k of ['fungsi', 'setelan', 'pakai', 'ingat']) assert.ok(x[k].length > 0, `${x.id}: ${k} terisi`);
  const teks = JSON.stringify(x);
  assert.doesNotMatch(teks, /win ?rate|\d+([.,]\d+)?%|[+-]\d+([.,]\d+)?R\b|terbukti|pasti profit|spread/i, `${x.id}: tanpa angka backtest / klaim`);
}
const pilih = (id, nama) => G.INDIKATOR_GRATIS.find((x) => x.id === id).setelan.find((s) => s.nama === nama)?.isi;
assert.equal(pilih('scob-poi', 'HTF Timeframe'), '15 menit', 'HTF SCOB POI 15 menit');
assert.equal(pilih('scob-poi', 'Show HTF SCOB'), 'Nyala', 'HTF SCOB nyala');
assert.equal(pilih('scob-idm', 'TP minimal (R)'), '2', 'TP minimal 2R');
assert.equal(pilih('adr-dashboard', 'Timeframe chart'), 'Daily (1D)', 'ADR dibaca di Daily');

// Hanya member kelas berbayar yang melihatnya
for (const t of ['Bronze', 'smc silver', 'Gold', 'PLATINUM']) assert.equal(V.memberKelasBerbayar(t), true, `${t} dapat`);
for (const t of ['Trial', 'SMC Trial', 'Indikator Lifetime', '', null]) assert.equal(V.memberKelasBerbayar(t), false, `${t} tidak dapat`);
const dash = readFileSync('src/pages/member/DashboardPage.tsx', 'utf8');
assert.match(dash, /diskonKelas && <KartuIndikatorGratis/, 'kartu beranda dijaga tier kelas');
assert.match(dash, /viewProduk === 'gratis' && <IndikatorGratisView/, 'sub-tab gratis dijaga tier kelas');

if (process.argv.includes('--link')) {
  await Promise.all(G.INDIKATOR_GRATIS.map(async (x) => {
    const r = await fetch(x.link); assert.equal(r.status, 200, `${x.id}: link ${r.status}`);
  }));
  console.log('OK link TradingView');
}
console.log('OK check-indikator-gratis');
