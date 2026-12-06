// Cek statistik jurnal gaya backtest (src/lib/jurnalStats.ts).
// Pakai: node scripts/check-jurnal-stats.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `jurnal-stats-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/jurnalStats.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

const t = (tanggal, direction, hasil, pnl, created_at = '') => ({ tanggal, direction, hasil, pnl, created_at });
// Sengaja tidak urut: hasil harus diurutkan per tanggal.
const list = [
  t('2026-11-03', 'Sell', 'Stop Loss', -50),
  t('2026-11-02', 'Buy', 'Take Profit', 100),
  t('2026-11-04', 'Buy', 'Take Profit', 200),
  t('2026-11-04', 'Buy', 'Miss Entry', null, 'z'),
  t('2026-11-05', 'Sell', 'Stop Loss', -150),
];

// Kurva equity: 1000 → 1100 → 1050 → 1250 → 1250 (miss) → 1100
const seri = L.seriEquity(list, 1000);
assert.deepEqual(seri.map(s => s.equity), [1100, 1050, 1250, 1250, 1100], 'equity urut per tanggal');
assert.equal(seri[0].ddPersen, 0, 'puncak baru = drawdown 0');
assert.ok(Math.abs(seri[1].ddPersen - (-50 / 1100 * 100)) < 1e-9, 'drawdown dari puncak 1100');
assert.ok(Math.abs(seri[4].ddPersen - (-150 / 1250 * 100)) < 1e-9, 'drawdown dari puncak 1250');

// Max drawdown: turun 150 dari 1250 = 12%
const dd = L.maxDrawdown(list, 1000);
assert.equal(dd.nominal, 150);
assert.ok(Math.abs(dd.persen - 12) < 1e-9, 'max DD 12%');
assert.deepEqual(L.maxDrawdown([], 1000), { persen: 0, nominal: 0 }, 'tanpa trade = 0');

// Expectancy: Miss Entry tidak dihitung → (100 - 50 + 200 - 150) / 4 = 25
assert.equal(L.expectancy(list), 25);
assert.equal(L.expectancy([]), 0);

// BUY vs SELL: win rate TP/(TP+SL), Miss Entry dilewati
const arah = L.kelompokkan(list, L.arahDari, ['BUY', 'SELL']);
assert.deepEqual(arah.map(g => [g.kunci, g.trade, g.pnl, g.winRate]), [['BUY', 2, 300, 100], ['SELL', 2, -200, 0]]);

// Urutan kunci tetap, kunci tanpa data dibuang
assert.deepEqual(L.kelompokkan(list, L.arahDari, ['SELL', 'BUY', 'X']).map(g => g.kunci), ['SELL', 'BUY']);

// Hari: 2026-11-02 = Senin (tanpa geser zona waktu)
assert.equal(L.hariDari('2026-11-02'), 'Senin');
assert.equal(L.hariDari('2026-11-08'), 'Minggu');
assert.equal(L.hariDari(''), '—');

console.log('check-jurnal-stats: OK');
