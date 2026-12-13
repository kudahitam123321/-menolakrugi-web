// lib/fotoProfil.ts — Foto profil member (logika murni; upload/canvas ada di components/FotoProfil.tsx).
// Disimpan di bucket `materi` dengan prefix `fotoprofil_`, URL publiknya di kolom `members.foto_url`.
// Langsung tampil tanpa persetujuan (keputusan pemilik 13/12/2026); admin bisa menghapus dari tabel member.

export const BUCKET_FOTO = 'materi';
export const UKURAN_FOTO = 256;
export const MAKS_BYTE_FOTO = 10 * 1024 * 1024;
const TIPE_FOTO = ['image/jpeg', 'image/png', 'image/webp'];

/** null = boleh; selain itu pesan error untuk member. */
export function cekFileFoto(f: { type: string; size: number }): string | null {
  if (!TIPE_FOTO.includes(f.type)) return 'Format foto harus JPG, PNG, atau WEBP.';
  if (!f.size) return 'File foto kosong.';
  if (f.size > MAKS_BYTE_FOTO) return 'Ukuran foto maksimal 10 MB.';
  return null;
}

/** Potongan persegi di tengah gambar (untuk canvas drawImage). */
export function potongKotak(w: number, h: number): { sx: number; sy: number; s: number } {
  const s = Math.min(w, h);
  return { sx: Math.floor((w - s) / 2), sy: Math.floor((h - s) / 2), s };
}

export function namaFileFoto(memberId: string, now: number): string {
  return `fotoprofil_${memberId}_${now}.webp`;
}

/** Path file di bucket dari public URL foto profil, atau null kalau bukan file foto profil kita. */
export function pathDariUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(new RegExp(`/storage/v1/object/public/${BUCKET_FOTO}/(fotoprofil_[^?#]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function inisial(nama: string | null | undefined): string {
  return nama?.trim()?.[0]?.toUpperCase() || '?';
}
