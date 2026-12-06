// Urutan video "Lanjutkan Belajar" di dashboard member: video kelas berikutnya yang BELUM selesai.
// Video yang sedang ditonton (status 'mulai') didahulukan, lalu urut kategori kelas dan `urutan`.
// Kategori advanced hanya untuk member advance. Video tanpa link (segera) dilewati.
// Dicek: node scripts/check-lanjutkan-belajar.mjs

export const URUTAN_KATEGORI = ['intro', 'basic', 'tips-basic', 'advanced', 'tips-advanced'];
const KATEGORI_ADVANCE = ['advanced', 'tips-advanced'];

export interface VideoKelas {
  id: string;
  kategori?: string | null;
  urutan?: number | null;
  youtube_url?: string | null;
}

export function antrianBelajar<T extends VideoKelas>(
  videos: T[],
  progress: Record<string, string>,
  isAdvance: boolean,
  limit = 4,
): T[] {
  return videos
    .filter((v) => {
      const k = v.kategori ?? '';
      if (!URUTAN_KATEGORI.includes(k)) return false;
      if (!isAdvance && KATEGORI_ADVANCE.includes(k)) return false;
      if (!v.youtube_url) return false;
      return progress[v.id] !== 'selesai';
    })
    .sort((a, b) =>
      Number(progress[b.id] === 'mulai') - Number(progress[a.id] === 'mulai')
      || URUTAN_KATEGORI.indexOf(a.kategori ?? '') - URUTAN_KATEGORI.indexOf(b.kategori ?? '')
      || (a.urutan ?? 0) - (b.urutan ?? 0))
    .slice(0, limit);
}
