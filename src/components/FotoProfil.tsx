// components/FotoProfil.tsx — Avatar member (foto atau huruf awal) + form ganti/hapus foto profil.
import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BUCKET_FOTO, UKURAN_FOTO, cekFileFoto, inisial, namaFileFoto, pathDariUrl, potongKotak } from '../lib/fotoProfil';

/** Lingkaran/kotak avatar. Foto kalau ada (dan bisa dimuat), selain itu huruf awal nama. */
export function Avatar({ nama, foto, size = 32, radius = '50%', bg = 'var(--mr-gold)', color = '#fff', border, fontSize }: {
  nama?: string | null; foto?: string | null; size?: number; radius?: number | string;
  bg?: string; color?: string; border?: string; fontSize?: number;
}) {
  const [gagal, setGagal] = useState<string | null>(null);
  const pakaiFoto = !!foto && gagal !== foto;
  return (
    <div title={nama || undefined} style={{
      width: size, height: size, borderRadius: radius, flexShrink: 0, overflow: 'hidden', border,
      background: pakaiFoto ? 'rgba(255,255,255,.06)' : bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 800, fontSize: fontSize ?? Math.round(size * 0.42),
    }}>
      {pakaiFoto
        ? <img src={foto!} alt={nama || 'foto profil'} onError={() => setGagal(foto!)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : inisial(nama)}
    </div>
  );
}

/** File gambar → webp persegi 256×256 (potong tengah). */
async function kecilkan(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => {
      const i = new Image(); i.onload = () => ok(i); i.onerror = () => err(new Error('Foto tidak bisa dibaca.')); i.src = url;
    });
    const { sx, sy, s } = potongKotak(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas'); c.width = c.height = UKURAN_FOTO;
    c.getContext('2d')!.drawImage(img, sx, sy, s, s, 0, 0, UKURAN_FOTO, UKURAN_FOTO);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.85));
    if (!blob) throw new Error('Gagal memproses foto.');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

/** Hapus file foto lama di storage (abaikan error — file yatim tidak mengganggu). */
export async function hapusFileFoto(url: string | null | undefined) {
  const path = pathDariUrl(url);
  if (path) await supabase.storage.from(BUCKET_FOTO).remove([path]);
}

/** Kartu ganti foto profil untuk tab Pengaturan. onBerubah dipanggil dengan URL baru (null = dihapus). */
export function GantiFotoProfil({ memberId, nama, foto, onBerubah }: {
  memberId: string; nama: string; foto: string | null | undefined; onBerubah: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [proses, setProses] = useState(false);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);

  const unggah = async (file: File | undefined) => {
    if (!file) return;
    const err = cekFileFoto(file);
    if (err) { setPesan({ ok: false, teks: err }); return; }
    setProses(true); setPesan(null);
    try {
      const blob = await kecilkan(file);
      const path = namaFileFoto(memberId, Date.now());
      const { error: upErr } = await supabase.storage.from(BUCKET_FOTO).upload(path, blob, { contentType: 'image/webp', upsert: true });
      if (upErr) throw upErr;
      const url = supabase.storage.from(BUCKET_FOTO).getPublicUrl(path).data.publicUrl;
      const { error: dbErr } = await supabase.from('members').update({ foto_url: url }).eq('id', memberId);
      if (dbErr) { await supabase.storage.from(BUCKET_FOTO).remove([path]); throw dbErr; }
      await hapusFileFoto(foto);
      onBerubah(url);
      setPesan({ ok: true, teks: 'Foto profil tersimpan.' });
    } catch (e: any) {
      setPesan({ ok: false, teks: e?.message ? `Gagal menyimpan foto: ${e.message}` : 'Gagal menyimpan foto.' });
    } finally {
      setProses(false);
      if (input.current) input.current.value = '';
    }
  };

  const hapus = async () => {
    if (!foto || !confirm('Hapus foto profil?')) return;
    setProses(true); setPesan(null);
    const { error } = await supabase.from('members').update({ foto_url: null }).eq('id', memberId);
    if (error) { setPesan({ ok: false, teks: `Gagal menghapus: ${error.message}` }); setProses(false); return; }
    await hapusFileFoto(foto);
    onBerubah(null);
    setPesan({ ok: true, teks: 'Foto profil dihapus.' });
    setProses(false);
  };

  const tombol = { fontFamily: '"Geist Mono",monospace', fontSize: 11, fontWeight: 700, padding: '8px 12px', borderRadius: 6, cursor: proses ? 'wait' : 'pointer' } as const;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' as const }}>
      <Avatar nama={nama} foto={foto} size={72} />
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 8, minWidth: 0 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
          <button disabled={proses} onClick={() => input.current?.click()}
            style={{ ...tombol, background: 'var(--mr-gold)', color: '#000', border: 'none' }}>
            {proses ? 'MEMPROSES…' : foto ? 'GANTI FOTO' : 'UNGGAH FOTO'}
          </button>
          {foto && (
            <button disabled={proses} onClick={hapus}
              style={{ ...tombol, background: 'transparent', color: 'var(--mr-down)', border: '1px solid var(--mr-down)' }}>
              HAPUS
            </button>
          )}
        </div>
        <div style={{ fontSize: 11, color: 'var(--mr-dim)' }}>JPG/PNG/WEBP, maks 10 MB. Otomatis dipotong persegi. Tampil di Peringkat & Kompetisi.</div>
        {pesan && <div style={{ fontSize: 12, color: pesan.ok ? 'var(--mr-up)' : 'var(--mr-down)' }}>{pesan.teks}</div>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => unggah(e.target.files?.[0])} />
    </div>
  );
}

/** select members dengan kolom foto_url; kalau kolomnya belum ada (migration belum dijalankan), ulang tanpa foto. */
export async function ambilMemberDenganFoto(kolom: string) {
  const r = await supabase.from('members').select(`${kolom},foto_url`);
  return r.error ? supabase.from('members').select(kolom) : r;
}
