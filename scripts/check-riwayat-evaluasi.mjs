// Cek simpan evaluasi jurnal + riwayat (src/lib/riwayatEvaluasi.ts) dengan database tiruan di memori.
// Pakai: node scripts/check-riwayat-evaluasi.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `riwayat-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/riwayatEvaluasi.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// Tiruan kecil supabase-js: from().insert/upsert(); gagal=true membuat tabel itu mengembalikan error.
function dbTiruan(tabel, gagal = {}) {
  return {
    tabel,
    from(nama) {
      const t = (tabel[nama] ||= []);
      const jalan = (fn) => ({ then: (ok, ng) => Promise.resolve(gagal[nama] ? { data: null, error: { message: `tabel ${nama} tidak ada` } } : (fn(), { data: null, error: null })).then(ok, ng) });
      return {
        insert: (p) => jalan(() => t.push(...[].concat(p))),
        upsert: (p) => jalan(() => { const i = t.findIndex((r) => r.member_id === p.member_id); if (i >= 0) t[i] = p; else t.push(p); }),
      };
    },
  };
}

const M = 'm1';
const lama = { catatan: 'evaluasi 28 Nov', oleh: 'Mentor', updated_at: '2026-11-28T10:00:00.000Z' };
const now = new Date('2026-12-11T03:00:00.000Z');

// 1) Evaluasi baru: yang lama masuk riwayat, journal_reviews berisi yang baru.
{
  const db = dbTiruan({ journal_reviews: [{ member_id: M, ...lama }] });
  const r = await L.simpanEvaluasi(db, { memberId: M, catatan: '  evaluasi 11 Des  ', mode: 'baru', lama, oleh: 'Mentor', now });
  assert.equal(r.error, null);
  assert.deepEqual(db.tabel.journal_review_riwayat, [{ member_id: M, catatan: 'evaluasi 28 Nov', oleh: 'Mentor', dibuat_at: lama.updated_at }]);
  assert.deepEqual(db.tabel.journal_reviews, [{ member_id: M, catatan: 'evaluasi 11 Des', oleh: 'Mentor', updated_at: now.toISOString() }]);
  assert.deepEqual(r.review, db.tabel.journal_reviews[0]);
}
// 2) Edit (perbaiki salah ketik): tidak menambah riwayat.
{
  const db = dbTiruan({ journal_reviews: [{ member_id: M, ...lama }] });
  const r = await L.simpanEvaluasi(db, { memberId: M, catatan: 'evaluasi 28 Nov (typo dibetulkan)', mode: 'edit', lama, oleh: 'Mentor', now });
  assert.equal(r.error, null);
  assert.equal(db.tabel.journal_review_riwayat, undefined);
  assert.equal(db.tabel.journal_reviews[0].catatan, 'evaluasi 28 Nov (typo dibetulkan)');
}
// 3) Evaluasi baru tanpa evaluasi lama (atau lama kosong): tidak ada riwayat.
{
  const db = dbTiruan({});
  await L.simpanEvaluasi(db, { memberId: M, catatan: 'pertama', mode: 'baru', lama: null, oleh: 'Mentor', now });
  await L.simpanEvaluasi(db, { memberId: 'm2', catatan: 'pertama', mode: 'baru', lama: { catatan: '   ', updated_at: null }, oleh: 'Mentor', now });
  assert.equal(db.tabel.journal_review_riwayat, undefined);
  assert.equal(db.tabel.journal_reviews.length, 2);
}
// 4) Tabel riwayat belum ada (migrasi belum jalan): evaluasi lama JANGAN ditimpa, kembalikan error.
{
  const db = dbTiruan({ journal_reviews: [{ member_id: M, ...lama }] }, { journal_review_riwayat: true });
  const r = await L.simpanEvaluasi(db, { memberId: M, catatan: 'baru', mode: 'baru', lama, oleh: 'Mentor', now });
  assert.match(r.error, /riwayat/i);
  assert.equal(db.tabel.journal_reviews[0].catatan, 'evaluasi 28 Nov');
  assert.equal(r.review, null);
}
// 5) Lama tanpa updated_at: dibuat_at diisi waktu sekarang (kolom wajib).
{
  const db = dbTiruan({});
  await L.simpanEvaluasi(db, { memberId: M, catatan: 'baru', mode: 'baru', lama: { catatan: 'x', oleh: null, updated_at: null }, oleh: 'Mentor', now });
  assert.equal(db.tabel.journal_review_riwayat[0].dibuat_at, now.toISOString());
}
// 6) Catatan kosong ditolak.
{
  const db = dbTiruan({});
  const r = await L.simpanEvaluasi(db, { memberId: M, catatan: '  ', mode: 'baru', lama: null, oleh: 'Mentor', now });
  assert.ok(r.error);
  assert.equal(db.tabel.journal_reviews, undefined);
}
// 8) Evaluasi per jurnal (akunId): tabel sendiri, riwayat membawa account_id, evaluasi keseluruhan tidak tersentuh.
{
  const db = dbTiruan({ journal_reviews: [{ member_id: M, catatan: 'keseluruhan' }] });
  const r = await L.simpanEvaluasi(db, { memberId: M, akunId: 'A1', catatan: ' jurnal 5k ', mode: 'baru', lama, oleh: 'Admin', now });
  assert.equal(r.error, null);
  assert.deepEqual(db.tabel.journal_akun_reviews, [{ account_id: 'A1', member_id: M, catatan: 'jurnal 5k', oleh: 'Admin', updated_at: now.toISOString() }]);
  assert.equal(db.tabel.journal_review_riwayat[0].account_id, 'A1');
  assert.deepEqual(db.tabel.journal_reviews, [{ member_id: M, catatan: 'keseluruhan' }]);
}
// 9) Evaluasi keseluruhan: riwayat tanpa kolom account_id (tetap jalan sebelum migrasi).
{
  const db = dbTiruan({});
  await L.simpanEvaluasi(db, { memberId: M, catatan: 'baru', mode: 'baru', lama, oleh: 'Admin', now });
  assert.ok(!('account_id' in db.tabel.journal_review_riwayat[0]));
}
// 10) Riwayat dipisah per jurnal; tanpa akunId hanya yang keseluruhan.
assert.deepEqual(L.riwayatUntuk([{ id: 1, account_id: null }, { id: 2, account_id: 'A1' }, { id: 3 }]).map(r => r.id), [1, 3]);
assert.deepEqual(L.riwayatUntuk([{ id: 1, account_id: null }, { id: 2, account_id: 'A1' }], 'A1').map(r => r.id), [2]);
// 7) urutRiwayat: terbaru dulu.
assert.deepEqual(
  L.urutRiwayat([{ dibuat_at: '2026-11-01T00:00:00Z' }, { dibuat_at: '2026-11-28T00:00:00Z' }, { dibuat_at: '2026-11-10T00:00:00Z' }]).map((r) => r.dibuat_at.slice(5, 10)),
  ['11-28', '11-10', '11-01'],
);

console.log('check-riwayat-evaluasi: semua OK');
