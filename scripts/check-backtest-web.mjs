// Cek hitungan halaman publik Data Backtest (src/lib/backtestWeb.ts).
// Pakai: node scripts/check-backtest-web.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `backtest-web-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/backtestWeb.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// Config: yang tidak dipilih admin tidak pernah tampil
const mati = { tampil: false, jurnal: [], utama: null, nama: {}, ket: {} };
assert.deepEqual(L.bacaConfigWeb(null), mati, 'baris belum ada → tidak tampil');
assert.deepEqual(L.bacaConfigWeb({ tampil: true, data: { trades: [], settings: [] } }), mati, 'data default tabel → tidak tampil');
assert.deepEqual(L.bacaConfigWeb({ tampil: true, data: { jurnal: 'abc' } }), mati, 'data rusak → tidak tampil');
assert.equal(L.bacaConfigWeb({ tampil: false, data: { jurnal: ['a'] } }).tampil, false, 'dimatikan admin');
assert.deepEqual(L.bacaConfigWeb({ tampil: true, data: { jurnal: ['b', 'a', 'b', 3], utama: 'a' } }), { tampil: true, jurnal: ['b', 'a'], utama: 'a', nama: {}, ket: {} }, 'urutan dijaga, ganda dibuang');
assert.equal(L.bacaConfigWeb({ tampil: true, data: { jurnal: ['b', 'a'], utama: 'z' } }).utama, 'b', 'utama yang tidak dipilih → jurnal pertama');
assert.deepEqual(L.bacaConfigWeb({ tampil: true, data: { jurnal: ['a'], nama: { a: ' SCOB IDM Market Gold ', b: '  ', c: 5 } } }).nama, { a: 'SCOB IDM Market Gold' }, 'judul website dirapikan, kosong/rusak dibuang');
assert.deepEqual(L.bacaConfigWeb({ tampil: true, data: { jurnal: ['a'], ket: { a: ' Penjelasan ', b: '', c: null } } }).ket, { a: 'Penjelasan' }, 'penjelasan dirapikan, kosong/rusak dibuang');

// R asli
assert.equal(L.rAsli({ hasil: 'Stop Loss', rr: -0.35 }), -0.35, 'SL sebagian');
assert.equal(L.rAsli({ hasil: 'Stop Loss', rr: 3 }), -1, 'SL dengan RR target = -1R');
assert.equal(L.rAsli({ hasil: 'Stop Loss', rr: null }), -1, 'SL tanpa RR');
assert.equal(L.rAsli({ hasil: 'No Entry', rr: 3 }), 0, 'No Entry');

const t = (tanggal, hasil, rr, x = {}) => ({ id: tanggal + hasil, account_id: 'A', tanggal, created_at: tanggal, hasil, rr, pnl: 0, direction: 'Buy', pair: 'XAUUSD', setup: 'S1', sesi: 'Asia', ...x });
const rows = [
  t('2026-02-03', 'Stop Loss', -1), t('2026-01-05', 'Take Profit', 3), t('2026-01-06', 'Stop Loss', -1), t('2026-01-07', 'Stop Loss', -0.5),
  t('2026-01-08', 'No Entry', 5), t('2026-02-01', 'SL Profit', 0.5, { pair: 'US30', setup: 'S2' }), t('2026-02-04', 'Stop Loss', null),
];
const r = L.ringkasBacktest(rows);
assert.deepEqual([r.trade, r.menang, r.kalah, r.skip], [6, 2, 4, 1], 'jumlah trade');
assert.equal(r.totalR, 0, 'total R');
assert.equal(r.ddR, 3, 'drawdown dari puncak 3R ke 0R');
assert.equal(r.slBeruntun, 2, 'SL beruntun');
assert.equal(r.profitFactor, 1, 'profit factor');
assert.equal(Math.round(r.winRate), 33, 'win rate');
assert.deepEqual([r.bulan, r.bulanPlus], [2, 1], 'bulan plus');
assert.deepEqual([r.mulai, r.akhir], ['2026-01-05', '2026-02-04'], 'periode');
assert.deepEqual(r.pair, ['XAUUSD', 'US30'], 'pair terbanyak dulu');
assert.deepEqual(r.seri.map(s => s.total), [3, 2, 1.5, 2, 1, 0], 'kurva urut tanggal');
assert.equal(L.ringkasBacktest([]).trade, 0, 'kosong aman');
assert.equal(L.ringkasBacktest([t('2026-01-05', 'Take Profit', 2)]).profitFactor, null, 'tanpa rugi → tanpa profit factor');
assert.deepEqual(L.perKelompokR(rows, x => x.setup).map(g => [g.kunci, g.trade, g.totalR]), [['S2', 1, 0.5], ['S1', 5, -0.5]], 'per setup');
assert.deepEqual(L.perBulan(rows).map(g => [g.kunci, g.totalR]), [['2026-01', 1.5], ['2026-02', -1.5]], 'per bulan urut waktu');

// Alamat
const id = '4bd1486c-1c1c-4f61-a4f1-7e784e8e365e';
assert.equal(L.idDariAlamat(L.alamatBacktest(id), [id]), id, 'bolak-balik');
assert.equal(L.idDariAlamat('/backtest/4bd1486c/', [id]), id, 'garis miring di akhir');
assert.equal(L.idDariAlamat('/backtest/cdf77aa0', [id]), null, 'jurnal yang tidak ditampilkan admin tidak bisa dibuka');
assert.equal(L.idDariAlamat('/backtest', [id]), null, 'halaman daftar');
assert.equal(L.tglPendek('2026-08-01'), '1 Agu 2026'); assert.equal(L.tglPendek('2026-08'), 'Agu 2026'); assert.equal(L.tglPendek(null), '—');
assert.equal(L.fmtR(176.7), '+176,7R'); assert.equal(L.fmtR(-0.35), '−0,35R'); assert.equal(L.fmtR(0), '0R');
console.log('OK check-backtest-web');
