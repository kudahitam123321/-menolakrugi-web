// Halaman Member di admin: saring member aktif, kontak dari pesanan.
// Cek: node scripts/check-member-admin.mjs

export type KelompokMember = 'semua' | 'aktif' | 'aktif7' | 'aktif30' | 'belum';

export const KELOMPOK_MEMBER: { id: KelompokMember; label: string }[] = [
  { id: 'semua',   label: 'Semua aktivitas' },
  { id: 'aktif',   label: 'Aktif 24 jam terakhir' },
  { id: 'aktif7',  label: 'Aktif 7 hari terakhir' },
  { id: 'aktif30', label: 'Aktif 30 hari terakhir' },
  { id: 'belum',   label: 'Belum pernah login' },
];

const HARI = 86_400_000;
const BATAS: Partial<Record<KelompokMember, number>> = { aktif: HARI, aktif7: 7 * HARI, aktif30: 30 * HARI };

export const bacaKelompok = (s?: string): KelompokMember =>
  KELOMPOK_MEMBER.some(k => k.id === s) ? (s as KelompokMember) : 'semua';

interface MemberAktivitas { last_seen?: string | null; created_at?: string | null }

/** Member dalam satu kelompok. Kelompok aktif: yang terakhir aktif dulu. Belum login: pendaftar terbaru dulu. */
export function saringMember<T extends MemberAktivitas>(members: T[], kelompok: KelompokMember, now = new Date()): T[] {
  if (kelompok === 'semua') return members;
  const turun = (k: 'last_seen' | 'created_at') => (a: T, b: T) => (Date.parse(b[k] || '') || 0) - (Date.parse(a[k] || '') || 0);
  if (kelompok === 'belum') return members.filter(m => !m.last_seen).sort(turun('created_at'));
  const sejak = now.getTime() - BATAS[kelompok]!;
  return members.filter(m => m.last_seen && Date.parse(m.last_seen) >= sejak).sort(turun('last_seen'));
}

export function lamaLalu(lastSeen?: string | null, now = new Date()): string {
  if (!lastSeen) return 'Belum pernah';
  const menit = Math.floor((now.getTime() - Date.parse(lastSeen)) / 60_000);
  if (menit < 5) return 'Online';
  if (menit < 60) return `${menit} menit lalu`;
  if (menit < 1440) return `${Math.floor(menit / 60)} jam lalu`;
  return `${Math.floor(menit / 1440)} hari lalu`;
}

export interface Kontak { wa?: string; email?: string }
interface PesananKontak { member_id?: string | null; created_at?: string | null; no_hp?: string | null; email_member?: string | null }

/** Nomor WA & email per member, dari pesanan terbaru yang kolomnya terisi (tabel members tidak menyimpannya). */
export function kontakDariPesanan(orders: PesananKontak[]): Record<string, Kontak> {
  const hasil: Record<string, Kontak> = {};
  for (const o of [...orders].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))) {
    if (!o.member_id) continue;
    const wa = o.no_hp?.trim(), email = o.email_member?.trim();
    if (!wa && !email) continue;
    const k = (hasil[o.member_id] ??= {});
    if (wa && !k.wa) k.wa = wa;
    if (email && !k.email) k.email = email;
  }
  return hasil;
}

/** Link chat WhatsApp. 08… dan 8… dianggap nomor Indonesia. null kalau nomornya tidak masuk akal. */
export function linkWa(no?: string | null): string | null {
  const s = (no || '').trim();
  let d = s.replace(/\D/g, '');
  if (!s.startsWith('+')) {
    if (d.startsWith('0')) d = '62' + d.slice(1);
    else if (d.startsWith('8')) d = '62' + d;
  }
  return d.length >= 9 && d.length <= 15 ? `https://wa.me/${d}` : null;
}
