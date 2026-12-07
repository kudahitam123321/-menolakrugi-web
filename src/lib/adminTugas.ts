// Logika Dashboard admin: kotak "Perlu Tindakan", distribusi tier, pertumbuhan member.
// Cek: node scripts/check-admin-tugas.mjs

const ZONA = 'Asia/Jakarta';
const tglWib = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: ZONA }); // YYYY-MM-DD

/** Nama tier tanpa awalan "SMC " dan akhiran " Mentorship"/" 1-on-1" ("SMC Gold Mentorship" → "Gold"). */
export const bersihkanTier = (t: string) => t.trim().replace(/^SMC\s+/i, '').replace(/\s+(Mentorship|1-on-1)$/i, '').trim();

/** Gabungkan tier yang sama setelah dibersihkan, tanpa beda huruf besar-kecil ("SMC Gold Mentorship" + "gold").
 *  Label = penulisan yang paling sering dipakai. */
export function gabungTier(rows: { tier?: string | null }[]): { label: string; value: number }[] {
  const grup = new Map<string, { value: number; ejaan: Map<string, number> }>();
  for (const r of rows) {
    const asli = bersihkanTier(r.tier ?? '') || 'Tanpa tier';
    const kunci = asli.toLowerCase();
    const g = grup.get(kunci) ?? { value: 0, ejaan: new Map() };
    g.value += 1;
    g.ejaan.set(asli, (g.ejaan.get(asli) ?? 0) + 1);
    grup.set(kunci, g);
  }
  return [...grup.values()]
    .map((g) => {
      const [label] = [...g.ejaan.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
      return { label, value: g.value };
    })
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

/** Jumlah member daftar per hari (WIB) untuk `hari` hari terakhir, termasuk hari ini. */
export function daftarPerHari(createdAt: (string | null)[], now = new Date(), hari = 30): { tanggal: string; jumlah: number }[] {
  const hasil: { tanggal: string; jumlah: number }[] = [];
  for (let i = hari - 1; i >= 0; i--) hasil.push({ tanggal: tglWib(new Date(now.getTime() - i * 86400000)), jumlah: 0 });
  const idx = new Map(hasil.map((h, i) => [h.tanggal, i]));
  for (const c of createdAt) {
    if (!c) continue;
    const i = idx.get(tglWib(new Date(c)));
    if (i !== undefined) hasil[i].jumlah += 1;
  }
  return hasil;
}

/** Member yang daftar di bulan kalender ini (WIB). */
export function baruBulanIni(createdAt: (string | null)[], now = new Date()): number {
  const bulan = tglWib(now).slice(0, 7);
  return createdAt.filter((c) => c && tglWib(new Date(c)).slice(0, 7) === bulan).length;
}

export interface JumlahTunggu { pesanan: number; advance: number; klaim: number; ulasan: number; oneonone: number; penarikan: number }
export interface Tugas { id: keyof JumlahTunggu; label: string; ket: string; jumlah: number; tab: string; sub?: string; ikon: string; warna: string }

const URUTAN: Omit<Tugas, 'jumlah'>[] = [
  { id: 'pesanan',   label: 'Pesanan menunggu verifikasi', ket: 'Cek bukti bayar lalu aktifkan', tab: 'produk',    sub: 'pesanan', ikon: '🧾', warna: '#f59e0b' },
  { id: 'penarikan', label: 'Penarikan referral',          ket: 'Transfer lalu tandai selesai',  tab: 'referral',                    ikon: '💸', warna: '#22c55e' },
  { id: 'advance',   label: 'Request naik kelas',          ket: 'Cek jurnal lalu setujui/tolak', tab: 'approvals', sub: 'advance', ikon: '⬆',  warna: '#a855f7' },
  { id: 'oneonone',  label: 'Request 1-on-1',              ket: 'Atur jadwal atau tolak',        tab: 'approvals', sub: '1on1',    ikon: '🎯', warna: '#06b6d4' },
  { id: 'klaim',     label: 'Klaim partnership',           ket: 'Cek akun broker member',        tab: 'approvals', sub: 'klaim',   ikon: '🤝', warna: '#3b82f6' },
  { id: 'ulasan',    label: 'Ulasan member',               ket: 'Tampilkan atau tolak',          tab: 'approvals', sub: 'ulasan',  ikon: '⭐', warna: '#eab308' },
];

export function daftarTugas(j: JumlahTunggu): Tugas[] {
  return URUTAN.map((u) => ({ ...u, jumlah: j[u.id] || 0 })).filter((t) => t.jumlah > 0);
}

export const totalTugas = (t: Tugas[]) => t.reduce((s, x) => s + x.jumlah, 0);
