// Tanggal jurnal (YYYY-MM-DD) tanpa bergeser zona waktu.
// Jangan pakai toISOString() untuk ini: 00.00 WIB = 17.00 UTC hari sebelumnya, jadi tanggal mundur sehari.
// Cek: node scripts/check-tanggal-jurnal.mjs

const dua = (n: number) => String(n).padStart(2, '0');

/** Tanggal menurut jam lokal perangkat. */
export function tanggalLokal(d: Date): string {
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}

/**
 * Isi sel TANGGAL dari Excel → YYYY-MM-DD.
 * Date dari SheetJS (cellDates) bisa meleset beberapa detik, mis. 23.59.24 di hari sebelumnya, jadi digeser 1 menit dulu.
 * Teks DD/MM/YYYY atau DD-MM-YYYY dibaca hari dulu (format Indonesia). Teks lain diteruskan apa adanya.
 */
export function tanggalExcel(v: unknown): string {
  if (v instanceof Date) return tanggalLokal(new Date(v.getTime() + 60_000));
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  return m ? `${m[3]}-${dua(+m[2])}-${dua(+m[1])}` : s;
}
