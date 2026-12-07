// Program referral: komisi 10% dari pembayaran pertama member yang diundang, jadi saldo yang bisa ditarik.
// Spec: docs/superpowers/specs/2026-12-07-referral-komisi-penarikan-design.md · cek: node scripts/check-referral.mjs

export const PERSEN_KOMISI = 10;
export const MIN_TARIK = 100000;
const KUNCI_REF = 'mr_ref';
const UMUR_REF_MS = 30 * 86400000;

export interface DataTarik {
  tarik_jenis?: string | null;      // 'bank' | 'ewallet'
  tarik_penyedia?: string | null;   // BCA, BRI, DANA, OVO, ...
  tarik_nomor?: string | null;
  tarik_atas_nama?: string | null;
}
export interface Penarikan { nominal: number; status: string }
export interface PenarikanRow extends Penarikan {
  id: string; member_id: string; jenis: string; penyedia: string; nomor: string; atas_nama: string;
  catatan_admin?: string | null; created_at: string; member?: { nama: string } | null;
}
export interface KomisiRow {
  id: string; referrer_id: string; member_id: string; nominal: number; total_bayar: number; persen: number; created_at: string;
  referrer?: { nama: string } | null; member?: { nama: string } | null;
}
export interface UndanganRow {
  id: string; referrer_id: string; referred_name?: string | null; referred_member_id?: string | null; status: string; created_at: string;
  referrer?: { nama: string } | null;
}

export const fmtRp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

export function hitungKomisi(totalBayar: number | null | undefined): number {
  const n = Number(totalBayar);
  return Number.isFinite(n) && n > 0 ? Math.round(n * PERSEN_KOMISI / 100) : 0;
}

/** Saldo = total komisi − penarikan yang sedang diproses atau sudah selesai (ditolak = saldo kembali). */
export function hitungSaldo(komisi: { nominal: number }[], penarikan: Penarikan[]): number {
  const masuk = komisi.reduce((s, k) => s + Number(k.nominal || 0), 0);
  const keluar = penarikan.filter(p => p.status === 'proses' || p.status === 'selesai').reduce((s, p) => s + Number(p.nominal || 0), 0);
  return Math.max(0, masuk - keluar);
}

export function dataTarikLengkap(d: DataTarik | null | undefined): boolean {
  return !!(d && d.tarik_jenis && d.tarik_penyedia?.trim() && d.tarik_nomor?.trim() && d.tarik_atas_nama?.trim());
}

export function bolehTarik(saldo: number, data: DataTarik | null | undefined, penarikan: Penarikan[]): { ok: boolean; alasan: string } {
  if (penarikan.some(p => p.status === 'proses')) return { ok: false, alasan: 'Masih ada penarikan yang sedang diproses.' };
  if (!dataTarikLengkap(data)) return { ok: false, alasan: 'Lengkapi data penarikan (bank / e-wallet) dulu.' };
  if (saldo < MIN_TARIK) return { ok: false, alasan: `Minimal penarikan ${fmtRp(MIN_TARIK)}.` };
  return { ok: true, alasan: '' };
}

type Simpanan = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Simpan ?ref=KODE dari URL halaman mana pun (berlaku 30 hari), supaya tetap terbawa sampai /signup atau /bayar. */
export function simpanRefDariUrl(search: string, ls: Simpanan = localStorage, now = Date.now()) {
  const kode = new URLSearchParams(search).get('ref')?.trim();
  if (!kode) return;
  try { ls.setItem(KUNCI_REF, JSON.stringify({ kode, t: now })); } catch { /* storage penuh/diblokir */ }
}

export function bacaRef(ls: Simpanan = localStorage, now = Date.now()): string {
  try {
    const v = JSON.parse(ls.getItem(KUNCI_REF) || 'null');
    if (!v?.kode || now - Number(v.t) > UMUR_REF_MS) return '';
    return String(v.kode);
  } catch { return ''; }
}

export function labelJenis(j?: string | null) { return j === 'ewallet' ? 'E-wallet' : 'Bank'; }

export function pesanWaTarik(p: { nama: string; nominal: number } & DataTarik): string {
  return [
    'Halo admin, saya mengajukan *penarikan reward referral*.',
    '',
    `Nama member: ${p.nama}`,
    `Nominal: ${fmtRp(p.nominal)}`,
    `${labelJenis(p.tarik_jenis)}: ${p.tarik_penyedia}`,
    `Nomor: ${p.tarik_nomor}`,
    `Atas nama: ${p.tarik_atas_nama}`,
    '',
    'Terima kasih.',
  ].join('\n');
}
