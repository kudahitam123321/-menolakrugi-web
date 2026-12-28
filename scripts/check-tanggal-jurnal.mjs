// Cek tanggal jurnal: import Excel & tanggal bawaan form (src/lib/tanggalJurnal.ts).
// Pakai: node scripts/check-tanggal-jurnal.mjs
import { execSync, spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

// SheetJS menghitung selisih zona waktu sekali saat dimuat → tiap zona dicek di proses sendiri.
if (!process.env.CEK_TZ) {
  for (const tz of ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Kuala_Lumpur', 'UTC', 'America/New_York']) {
    const r = spawnSync(process.execPath, [process.argv[1]], { stdio: 'inherit', env: { ...process.env, TZ: tz, CEK_TZ: tz } });
    if (r.status !== 0) process.exit(r.status || 1);
  }
  console.log('OK tanggal jurnal');
  process.exit(0);
}
const tz = process.env.CEK_TZ;
const { default: XLSX } = await import('xlsx');

const out = join('node_modules', '.cache', 'bt-check', `tanggal-jurnal-${process.pid}.mjs`);
execSync(`npx esbuild src/lib/tanggalJurnal.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

/** Tulis sel Excel sungguhan, baca lagi persis seperti handleImport di JurnalPage. */
const lewatExcel = isi => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['TANGGAL'], [isi]]), 'JOURNAL');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return XLSX.utils.sheet_to_json(XLSX.read(buf, { type: 'array', cellDates: true }).Sheets.JOURNAL)[0].TANGGAL;
};
const serial = (y, m, d, jam = 0) => ({ t: 'n', v: Date.UTC(y, m - 1, d) / 86400000 + 25569 + jam / 24, z: 'dd/mm/yyyy' });

{
  assert.equal(Intl.DateTimeFormat().resolvedOptions().timeZone, tz, 'zona waktu proses');
  assert.equal(L.tanggalExcel(lewatExcel(serial(2026, 11, 30))), '2026-11-30', `${tz}: tanggal biasa`);
  assert.equal(L.tanggalExcel(lewatExcel(serial(2026, 12, 1))), '2026-12-01', `${tz}: awal bulan`);
  assert.equal(L.tanggalExcel(lewatExcel(serial(2027, 1, 1))), '2027-01-01', `${tz}: awal tahun`);
  assert.equal(L.tanggalExcel(lewatExcel(serial(2026, 12, 9, 6.5))), '2026-12-09', `${tz}: ada jam pagi`);
  assert.equal(L.tanggalExcel(lewatExcel(serial(2026, 12, 9, 23.5))), '2026-12-09', `${tz}: ada jam malam`);
}

// Teks: format Indonesia (hari dulu) dibaca benar, format ISO tetap
assert.equal(L.tanggalExcel(lewatExcel('2026-11-30')), '2026-11-30');
assert.equal(L.tanggalExcel('30/11/2026'), '2026-11-30');
assert.equal(L.tanggalExcel(' 1/12/2026 '), '2026-12-01', 'hari dulu, bukan 12 Januari');
assert.equal(L.tanggalExcel('01-12-2026'), '2026-12-01');
assert.equal(L.tanggalExcel('30 Nov 2026'), '30 Nov 2026', 'format lain diteruskan apa adanya');

// Tanggal hari ini memakai jam lokal: 06.30 WIB masih hari yang sama
if (tz === 'Asia/Jakarta') {
  assert.equal(L.tanggalLokal(new Date('2026-12-27T23:30:00Z')), '2026-12-28');
  assert.equal(L.tanggalLokal(new Date('2026-12-28T10:00:00Z')), '2026-12-28');
}

console.log('  ok', tz);
