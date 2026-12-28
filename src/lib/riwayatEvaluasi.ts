// Evaluasi keseluruhan jurnal + riwayatnya.
// journal_reviews = evaluasi terbaru (1 baris per member, dipakai notifikasi & badge).
// journal_akun_reviews = evaluasi terbaru per jurnal/akun (1 baris per account_id). Migration: supabase-journal-akun-reviews-migration.sql
// journal_review_riwayat = evaluasi-evaluasi sebelumnya; account_id kosong = keseluruhan. Migration: supabase-journal-review-riwayat-migration.sql
// Cek: node scripts/check-riwayat-evaluasi.mjs

export interface EvaluasiTerbaru { member_id?: string; catatan?: string | null; oleh?: string | null; updated_at?: string | null }
export interface EvaluasiRiwayat { id?: string; member_id?: string; account_id?: string | null; catatan: string; oleh?: string | null; dibuat_at: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from(t: string): any };

/**
 * mode 'baru'  → evaluasi lama (kalau ada isinya) dipindah ke riwayat dulu, baru ditimpa.
 * mode 'edit'  → hanya memperbaiki evaluasi terbaru, tanpa menambah riwayat.
 * akunId diisi → evaluasi untuk satu jurnal (akun) saja; kosong → evaluasi keseluruhan member.
 * Kalau menyimpan ke riwayat gagal, evaluasi lama TIDAK ditimpa.
 */
export async function simpanEvaluasi(
  db: Db,
  o: { memberId: string; akunId?: string; catatan: string; mode: 'baru' | 'edit'; lama: EvaluasiTerbaru | null; oleh: string; now?: Date },
): Promise<{ review: { member_id: string; account_id?: string; catatan: string; oleh: string; updated_at: string } | null; error: string | null }> {
  const catatan = o.catatan.trim();
  if (!catatan) return { review: null, error: 'Evaluasi masih kosong.' };
  const now = (o.now || new Date()).toISOString();
  const akun = o.akunId ? { account_id: o.akunId } : {};

  if (o.mode === 'baru' && (o.lama?.catatan || '').trim()) {
    const { error } = await db.from('journal_review_riwayat').insert({
      ...akun,
      member_id: o.memberId,
      catatan: (o.lama!.catatan || '').trim(),
      oleh: o.lama!.oleh ?? null,
      dibuat_at: o.lama!.updated_at || now,
    });
    if (error) return { review: null, error: `Gagal menyimpan evaluasi lama ke riwayat: ${error.message} (sudah jalankan supabase-journal-review-riwayat-migration.sql?)` };
  }

  const review = { ...akun, member_id: o.memberId, catatan, oleh: o.oleh, updated_at: now };
  const { error } = await db.from(o.akunId ? 'journal_akun_reviews' : 'journal_reviews').upsert(review);
  if (error) return { review: null, error: `Gagal menyimpan: ${error.message}` };
  return { review, error: null };
}

/** Riwayat milik satu jurnal (akunId), atau yang keseluruhan saja kalau akunId kosong. */
export function riwayatUntuk<T extends { account_id?: string | null }>(rows: T[], akunId?: string): T[] {
  return rows.filter(r => (r.account_id || '') === (akunId || ''));
}

export function urutRiwayat<T extends { dibuat_at: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => Date.parse(b.dibuat_at) - Date.parse(a.dibuat_at));
}

export function fmtTanggalEvaluasi(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
}
