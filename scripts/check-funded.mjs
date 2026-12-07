// Cek logika menu Funded (src/lib/funded.ts).
// Pakai: node scripts/check-funded.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const out = join('node_modules', '.cache', 'bt-check', `funded-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/funded.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// hitungRisikoChallenge — nilai acuan spec
const r = L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0.5, rr: 3 });
assert.deepEqual(r, { tp: 6, lossKeDaily: 9, lossKeMaxDD: 19, dailyStop: 2.5, level: 'aman' }, 'nilai acuan spec');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 1, rr: 2 }).level, 'tipis', 'risk 1% → tipis');
assert.equal(L.hitungRisikoChallenge({ target: 10, daily: 5, maxDD: 10, risk: 2, rr: 2 }).level, 'agresif', 'risk 2% → agresif');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0.3, rr: 3 }).lossKeDaily, 16, 'risk 0,3 tanpa error pembulatan');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0, rr: 3 }), null, 'risk 0');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: -1, rr: 3 }), null, 'risk negatif');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: NaN, rr: 3 }), null, 'input kosong');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0.5, rr: 0 }), null, 'rr 0');
assert.equal(L.hitungRisikoChallenge({ target: -8, daily: 5, maxDD: 10, risk: 0.5, rr: 3 }), null, 'target negatif');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 0, maxDD: 10, risk: 0.5, rr: 3 }), null, 'daily 0');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 0, risk: 0.5, rr: 3 }), null, 'maxDD 0');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 1e-320, rr: 3 }), null, 'risk subnormal → tidak Infinity');

// propfirmRules — data 9 firm harus cocok dengan public/panduan-propfirm.html
const outR = join('node_modules', '.cache', 'bt-check', `pfrules-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/propfirmRules.ts --bundle --format=esm --platform=node --log-level=error --outfile="${outR}"`, { stdio: 'inherit' });
const R = await import(pathToFileURL(resolve(outR)).href);
const html = readFileSync('public/panduan-propfirm.html', 'utf8');
assert.equal(R.PROPFIRM_RULES.length, 9, '9 firm');
assert.deepEqual(R.PROPFIRM_RULES.map((f) => f.anchor), ['fp-program', 'p-program', 't5-program', 'hp-program', 'of-program', 'sl-program', 'tf-program', 'to-program', 'fn-program'], 'urutan & anchor');
for (const f of R.PROPFIRM_RULES) {
  assert.ok(html.includes(`id="${f.anchor}"`), `anchor ada di panduan: ${f.anchor}`);
  assert.ok(existsSync('public' + f.logo), `logo ada: ${f.logo}`);
  for (const k of ['programAcuan', 'target', 'dailyDD', 'maxDD', 'batasWaktu', 'news', 'weekend', 'consistency', 'payout']) assert.ok(f[k]?.trim(), `${f.id}.${k} terisi`);
  assert.ok(f.cocokUntuk.length > 0, `${f.id}.cocokUntuk terisi`);
}
assert.equal(R.PROPFIRM_RULES.reduce((s, f) => s + f.jumlahProgram, 0), 47, 'total program = 47');
assert.equal(R.cariRuleFirm('FUNDINGPIPS')?.id, 'fundingpips', 'cari case-insensitive');
assert.equal(R.cariRuleFirm('Top One Trader')?.id, 'topone', 'cari nama panjang');
assert.equal(R.cariRuleFirm('TopOne')?.id, 'topone', 'cari nama pendek');
assert.equal(R.cariRuleFirm('Sure Leverage Funding')?.id, 'sureleverage', 'cari SLF');
assert.equal(R.cariRuleFirm('Funded Next')?.id, 'fundednext', 'cari FundedNext');
assert.equal(R.cariRuleFirm('Exness'), null, 'broker bukan prop firm');
assert.ok(!R.cariRuleFirm('Sure Leverage Funding').cocokUntuk.includes('swing'), 'SLF: aturan weekend tidak disebut → bukan swing');
assert.ok(R.cariRuleFirm('OneFunded').catatan.includes('$100K: 2%'), 'OneFunded: exposure $100K 2%');
assert.equal(R.cariRuleFirm(''), null, 'nama kosong');


// Rating: harus sama dengan tabel "Ringkasan rating prop firm" di panduan
const baris = [...html.matchAll(/href="#([a-z0-9]+-rep)">([^<]+)<\/a>[\s\S]*?<td><b>([0-9,]+)<\/b>\/10<\/td><td><span class="rep-pill rec-([a-z]+)">([^<]+)</g)];
assert.equal(baris.length, 9, 'tabel rating 9 baris');
for (const [, rep, nama, nilai, tingkat, teks] of baris) {
  const f = R.PROPFIRM_RULES.find((x) => R.REPUTASI[x.id].repAnchor === rep);
  assert.ok(f, 'firm untuk ' + rep);
  const r = R.REPUTASI[f.id];
  assert.equal(r.rating, Number(nilai.replace(',', '.')), 'rating ' + nama);
  assert.equal(r.tingkat, tingkat, 'tingkat ' + nama);
  assert.equal(r.rekomendasi, teks.trim(), 'rekomendasi ' + nama);
}
assert.deepEqual(R.PERINGKAT.map((f) => f.id).slice(0, 2), ['fundingpips', 'the5ers'], 'urutan peringkat');
assert.equal(R.fmtRating(9.5), '9,5');

console.log('OK check-funded');
