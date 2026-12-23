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

// Performa per setup: R dari kolom rr, status butuh minimal 5 trade.
const ps = (setup, hasil, rr, pnl) => ({ tanggal: '2026-12-01', direction: 'Buy', setup, hasil, rr, pnl });
const perf = L.performaSetup([
  ps('Counter H1 – Stack', 'Stop Loss', -1, -50),
  ps(' Counter H1 – Stack ', 'Take Profit', 1.5, 75),
  ps('Simple SMC – Entry', 'Take Profit', 2, 100),
  ps('Simple SMC – Entry', 'Take Profit', 2, 100),
  ps('Simple SMC – Entry', 'Stop Loss', -1, -50),
  ps('Simple SMC – Entry', 'Break Even', 0, 0),
  ps('Simple SMC – Entry', 'Stop Loss', -1, -50),
  ps('Simple SMC – Entry', 'Miss Entry', null, null),
  ps('', 'Stop Loss', -1, -50),
]);
const smc = perf.find(g => g.kunci === 'Simple SMC – Entry');
assert.equal(smc.trade, 5, 'Miss Entry tidak dihitung');
assert.equal(smc.tp, 2); assert.equal(smc.sl, 2); assert.equal(smc.lain, 1);
assert.equal(smc.totalR, 2);
assert.equal(smc.rataR, 0.4);
assert.equal(smc.winRate, 50);
assert.equal(smc.status, 'berhasil', 'rata R > 0 dengan >= 5 trade');
const cnt = perf.find(g => g.kunci === 'Counter H1 – Stack');
assert.equal(cnt.trade, 2, 'nama setup di-trim');
assert.equal(cnt.status, 'sampel', 'kurang dari 5 trade');
assert.ok(perf.find(g => g.kunci === 'Tanpa setup'), 'setup kosong dikelompokkan');
assert.equal(perf[0].kunci, 'Simple SMC – Entry', 'urut dari total R terbesar');
const gagal = L.performaSetup(Array.from({ length: 5 }, () => ps('X', 'Stop Loss', -1, -50)));
assert.equal(gagal[0].status, 'gagal');

// ── Simulasi Break Even ──
const sb = (hasil, rr, mfe_r = null, r_balik_entry = null) => ({ tanggal: '2026-11-01', direction: 'Buy', hasil, rr, pnl: 0, mfe_r, r_balik_entry });
const slMfe = sb('Stop Loss', -1, 1.5);
assert.equal(L.rDenganBE(slMfe, 1), 0, 'SL yang sempat +1.5R kena BE di 1R');
assert.equal(L.rDenganBE(slMfe, 2), -1, 'BE 2R belum terpicu');
const tpBalik = sb('Take Profit', 3, 3, 1.2);
assert.equal(L.rDenganBE(tpBalik, 1), 0, 'TP yang balik ke entry setelah 1.2R jadi BE');
assert.equal(L.rDenganBE(tpBalik, 1.5), 3, 'BE 1.5R tidak terpicu');
assert.equal(L.rDenganBE(sb('Take Profit', 3, 3, 0), 0.5), 3, 'tidak pernah balik ke entry');
assert.equal(L.rDenganBE(sb('Stop Loss', -1), 1), null, 'tanpa data running');
const sim = L.simulasiBE([slMfe, tpBalik, sb('Take Profit', 2, 2, 0), sb('Stop Loss', -1), sb('No Entry', null, 2, 2)], 1);
assert.equal(sim.trade, 4, 'No Entry tidak dihitung');
assert.equal(sim.rAsli, 3);
assert.equal(sim.rBE, 1, '0 + 0 + 2 - 1');
assert.equal(sim.tpKeBE, 1); assert.equal(sim.slKeBE, 1); assert.equal(sim.tanpaData, 1);
assert.equal(sim.wrAsli, 50);
assert.equal(sim.wrBE, 50, 'TP/(TP+SL) — BE tidak dihitung');

// Trade yang ditulis Break Even: pakai hasil "kalau SL tidak digeser" (hasil_skenario) supaya R BE-nya bisa diubah-ubah
const be = (hasil_skenario, rr_skenario, mfe_r, r_balik_entry) => ({ ...sb('Break Even', 0, mfe_r, r_balik_entry), hasil_skenario, rr_skenario });
const beSL = be('Stop Loss', null, 4, null);          // jalan 4R, balik, akhirnya SL
const beTP = be('Take Profit', 3.6, 3.7, 1.3);        // sempat 1.3R, balik ke entry, lalu TP 3.6R
assert.equal(L.rDenganBE(beSL, 3), 0, 'BE 3R terpicu');
assert.equal(L.rDenganBE(beSL, 5), -1, 'BE 5R tidak terpicu → hasil tanpa BE = SL');
assert.equal(L.rDenganBE(beTP, 1), 0, 'BE 1R terpicu sebelum TP');
assert.equal(L.rDenganBE(beTP, 2), 3.6, 'BE 2R tidak terpicu → TP');
assert.equal(L.rDenganBE(sb('Break Even', 0, 4, 0), 5), null, 'BE tanpa hasil polos: tidak bisa disimulasikan');
const simB = L.simulasiBE([beSL, beTP, sb('Break Even', 0, 4, 0)], 2);
assert.deepEqual([simB.trade, simB.rAsli, simB.rTanpaBE, simB.rBE, simB.slKeBE, simB.tpKeBE, simB.tanpaData], [3, 0, 2.6, 3.6, 1, 0, 1], 'BE 2R');
assert.equal(L.simulasiBE([beSL, beTP], 1).tpKeBE, 1, 'TP yang hilang karena BE 1R');
// Trade biasa tidak terpengaruh kolom skenario (jejak "Jadikan Entry")
assert.equal(L.rDenganBE({ ...sb('Stop Loss', -1, 0.5), hasil_skenario: 'Take Profit', rr_skenario: 5 }, 1), -1);
// Simulasi TP: BE yang tidak sampai X dihitung pakai hasil polosnya, bukan 0
const tpB = L.simulasiTP([beSL, beTP], 5);
assert.deepEqual([tpB.menang, tpB.takDiketahui, tpB.rSim], [0, 1, -1], 'TP 5R: beSL jadi SL, beTP tidak diketahui');
assert.deepEqual([L.simulasiTP([beSL, beTP], 3).menang, L.simulasiTP([beSL, beTP], 3).rSim], [2, 6], 'TP 3R');

// ── Ringkasan setup yang di-skip ──
const sk = (setup, hasil, hasil_skenario, rr_skenario) => ({ tanggal: '2026-11-01', direction: 'Buy', hasil, pnl: null, setup, hasil_skenario, rr_skenario });
const rs = L.ringkasSkip([
  sk('Skip – A', 'No Entry', 'Take Profit', 3),
  sk('Skip – A', 'No Entry', 'Stop Loss', null),
  sk('Skip – B', 'Miss Entry', 'Take Profit', 2),
  sk('Skip – C', 'No Entry', null, null),
  sk('Simple SMC', 'Take Profit', 'Take Profit', 5),
]);
const gA = rs.grup.find(g => g.kunci === 'Skip – A');
assert.deepEqual([gA.jumlah, gA.tp, gA.sl, gA.winRate, gA.totalR], [2, 1, 1, 50, 2], 'SL tanpa rr = -1');
assert.equal(rs.grup.length, 2, 'skip tanpa skenario & trade nyata diabaikan');
assert.equal(rs.total.jumlah, 3); assert.equal(rs.total.totalR, 4);

// Review: SL dengan r_balik_entry 0 tetap pakai mfe_r (SL pasti lewat entry)
assert.equal(L.rDenganBE(sb('Stop Loss', -1, 1.5, 0), 1), 0, 'SL balik=0 tapi mfe 1.5 → BE');
// Review: SL skenario yang diketik positif tetap rugi
const rsPos = L.ringkasSkip([sk('Skip – D', 'No Entry', 'Stop Loss', 1)]);
assert.equal(rsPos.total.totalR, -1, 'SL skenario +1 dibaca -1R');

// Kelompok entry: bandingkan cara entry dalam 1 range/POI (spec 2026-12-20)
const kb = (kelompok, tanggal, setup, hasil, rr, hasil_skenario = null, rr_skenario = null) => ({ kelompok, tanggal, setup, hasil, rr, hasil_skenario, rr_skenario, pnl: null });
const bk = L.bandingKelompok([
  kb('M5 A', '2026-01-10', 'Entry', 'Stop Loss', -1),
  kb('M5 A ', '2026-01-11', 'Deep', 'Take Profit', 4.6),
  kb('M5 A', '2026-01-11', 'SCOB', 'No Entry', null, 'Take Profit', 3.9),
  kb('M5 B', '2026-02-01', 'Entry', 'Take Profit', 3.8),
  kb('M5 B', '2026-02-01', 'Deep', 'Stop Loss', -1),
  kb('M5 B', '2026-02-02', 'SCOB', 'No Entry', null, 'Stop Loss', 1),
  kb('', '2026-02-03', 'Entry', 'Take Profit', 3),
  kb('M5 B', '2026-02-03', 'Entry', 'Running', null),
]);
const cE = bk.cara.find(c => c.cara === 'Entry');
assert.deepEqual([cE.kelompok, cE.trade, cE.tp, cE.sl, cE.totalR, cE.winRate], [2, 2, 1, 1, 2.8, 50], 'Entry di 2 kelompok, tanpa kelompok & Running diabaikan');
const cS = bk.cara.find(c => c.cara === 'SCOB');
assert.deepEqual([cS.trade, cS.skip, cS.rSkenario], [0, 2, 2.9], 'skip pakai R skenario, SL positif = -1');
assert.equal(bk.cara[0].cara, 'Deep', 'urut total R: Deep 3.6 > Entry 2.8');
assert.deepEqual(bk.kelompok.map(k => k.kelompok), ['M5 B', 'M5 A'], 'kelompok terbaru dulu, spasi di-trim');
assert.equal(bk.kelompok[1].baris.length, 3);
assert.deepEqual(L.bandingKelompok([kb(null, '2026-01-01', 'Entry', 'Take Profit', 3)]), { cara: [], kelompok: [] });

// Simulasi TP tetap pakai mfe_r (spec 2026-12-20 tag + simulasi TP)
const tr = (hasil, rr, mfe_r) => ({ tanggal: '2026-01-01', direction: 'Buy', hasil, rr, mfe_r, pnl: null });
const listTP = [
  tr('Take Profit', 3.8, null),   // x=2 → +2 ; x=4 → tak diketahui
  tr('Stop Loss', -1, 2.6),       // x=2 → +2 ; x=3 → -1
  tr('Stop Loss', -1, 0.4),       // -1
  tr('Stop Loss', -1, null),      // tak diketahui
  tr('Break Even', 0, 1.2),       // x=1 → +1 ; x=2 → 0
  tr('No Entry', null, 3),        // bukan trade
];
const s2 = L.simulasiTP(listTP, 2);
assert.deepEqual([s2.trade, s2.menang, s2.takDiketahui, s2.rSim, s2.rAsliSama, s2.rAsli], [5, 2, 1, 3, 1.8, 0.8], 'TP 2R');
assert.equal(s2.wrSim, 50, 'WR sim = menang / diketahui');
const s4 = L.simulasiTP(listTP, 4);
assert.deepEqual([s4.menang, s4.takDiketahui, s4.rSim], [0, 2, -2], 'TP 4R: TP 3.8 tidak diketahui');

// Tag: cocokTag (semua tag filter harus ada) + performaTag
assert.equal(L.cocokTag({ tags: ['SCOB M5', 'Searah H1'] }, ['Searah H1']), true);
assert.equal(L.cocokTag({ tags: ['SCOB M5'] }, ['SCOB M5', 'Searah H1']), false);
assert.equal(L.cocokTag({ tags: null }, []), true, 'filter kosong = semua');
const tg = (tags, hasil, rr) => ({ tanggal: '2026-01-01', direction: 'Buy', hasil, rr, pnl: null, tags });
const pt = L.performaTag([tg(['SCOB M5', 'Searah H1'], 'Take Profit', 3), tg(['SCOB M5'], 'Stop Loss', -1), tg(null, 'Take Profit', 2)]);
const pS = pt.find(g => g.kunci === 'SCOB M5');
assert.deepEqual([pS.trade, pS.tp, pS.sl, pS.totalR], [2, 1, 1, 2], 'per tag');
assert.equal(pt.some(g => g.kunci === 'Tanpa setup'), false, 'baris tanpa tag tidak muncul');

// "Kalau cuma pakai 1 cara": per tag cara entry di dalam kelompok
const bc = (kelompok, tags, hasil, rr, hasil_skenario = null, rr_skenario = null) => ({ kelompok, tags, hasil, rr, hasil_skenario, rr_skenario, tanggal: '2026-01-01', setup: 'x', pnl: null });
const cara = L.bandingCara([
  bc('A', ['Agresif Entry'], 'No Entry', null, 'Stop Loss', -1),
  bc('A', ['Agresif Deep'], 'No Entry', null, 'Take Profit', 4.6),
  bc('A', ['SCOB HTF M15', 'Searah H1'], 'Take Profit', 3.9),
  bc('B', ['Agresif Entry'], 'Take Profit', 3.8),
  bc('B', ['SCOB HTF M15'], 'Take Profit', 3.8),
  bc(null, ['Agresif Entry'], 'Take Profit', 3),
  bc('C', ['Searah H1'], 'Stop Loss', -1),
]);
const cA = cara.find(c => c.cara === 'Agresif Entry'), cS2 = cara.find(c => c.cara === 'SCOB HTF M15'), cD = cara.find(c => c.cara === 'Agresif Deep');
assert.deepEqual([cA.kelompok, cA.totalR, cA.menang, cA.trade, cA.skip], [2, 2.8, 1, 1, 1], 'Agresif Entry: menang seri di B');
assert.deepEqual([cS2.kelompok, cS2.totalR, cS2.menang], [2, 7.7, 1], 'SCOB HTF M15');
assert.deepEqual([cD.kelompok, cD.totalR, cD.menang], [1, 4.6, 1], 'Deep menang di A');
assert.equal(cara[0].cara, 'SCOB HTF M15', 'urut total R');
// Kelompok dengan 1 cara saja tidak dihitung sebagai 'terbaik' (tidak ada pembanding)
const solo = L.bandingCara([bc('Z', ['SCOB M5'], 'Stop Loss', -1)]);
assert.deepEqual([solo[0].menang, solo[0].dibandingkan], [0, 0], 'cara sendirian tidak menang');
assert.equal(cA.dibandingkan, 2, 'Agresif Entry dibandingkan di A dan B');
assert.equal(cara.some(c => c.cara === 'Searah H1'), false, 'tag konteks bukan cara entry');

// Simulasi modal & risk: SL = -risk, TP = +RR x risk; No Entry/Running tidak ikut, Break Even = 0.
const sm = (tanggal, hasil, rr = null) => ({ tanggal, direction: 'Buy', hasil, rr, pnl: 999 });
const dekat = (a, b, pesan) => assert.ok(Math.abs(a - b) < 1e-6, `${pesan}: ${a} != ${b}`);
const smList = [sm('2026-01-03', 'Stop Loss'), sm('2026-01-01', 'Stop Loss', 1), sm('2026-01-02', 'Take Profit', 3), sm('2026-01-02', 'No Entry')];
const tetap = L.simulasiModal(smList, 1000, 1, 'tetap');
assert.deepEqual(tetap.seri.map(x => x.equity), [990, 1020, 1010], 'risk tetap: selalu 1% dari modal awal');
assert.deepEqual([tetap.trade, tetap.akhir, tetap.tanpaRR, tetap.habisDi], [3, 1010, 0, null], 'ringkasan risk tetap');
dekat(tetap.persen, 1, 'pertumbuhan %'); dekat(tetap.ddPersen, 1, 'drawdown % terdalam'); dekat(tetap.ddNominal, 10, 'drawdown $ terdalam');
const comp = L.simulasiModal(smList, 1000, 1, 'compounding');
[990, 1019.7, 1009.503].forEach((v, i) => dekat(comp.seri[i].equity, v, 'compounding: 1% dari equity berjalan'));
// Modal habis (risk tetap terlalu besar): berhenti di $0, trade setelahnya tidak dihitung.
const habis = L.simulasiModal([sm('2026-01-01', 'Stop Loss'), sm('2026-01-02', 'Stop Loss'), sm('2026-01-03', 'Take Profit', 5)], 1000, 60, 'tetap');
assert.deepEqual([habis.akhir, habis.trade, habis.habisDi, habis.ddPersen], [0, 2, '2026-01-02', 100], 'modal habis');
// TP tanpa RR tidak bisa dihitung: dilaporkan, bukan diam-diam dianggap impas. Break Even = 0R. SL beruntun terpanjang.
const cat = L.simulasiModal([sm('2026-01-01', 'Take Profit'), sm('2026-01-02', 'Break Even', 2), sm('2026-01-03', 'Stop Loss'), sm('2026-01-04', 'Break Even'), sm('2026-01-05', 'Stop Loss'), sm('2026-01-06', 'Stop Loss')], 1000, 1, 'tetap');
assert.deepEqual([cat.tanpaRR, cat.trade, cat.akhir, cat.slBeruntun], [1, 5, 970, 2], 'tanpa RR, BE, dan SL beruntun');
// Isian tidak valid atau belum ada trade: null.
assert.equal(L.simulasiModal(smList, 0, 1, 'tetap'), null); assert.equal(L.simulasiModal(smList, 1000, NaN, 'tetap'), null); assert.equal(L.simulasiModal([sm('2026-01-01', 'No Entry')], 1000, 1, 'tetap'), null);

console.log('check-jurnal-stats: OK');
