// Cek logika menu Funded (src/lib/funded.ts).
// Pakai: node scripts/check-funded.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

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

console.log('OK check-funded');
