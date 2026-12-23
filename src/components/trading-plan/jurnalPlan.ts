// Jurnal backtest milik sebuah Trading Plan (config.jurnalId). Hanya jurnal yang dipublikasikan yang bisa dibuka member.
import { supabase } from '../../lib/supabase';

export interface JurnalPlan { id: string; memberId: string; nama: string; pemilik: string }

/** Semua jurnal publik beserta pemiliknya. null = gagal dimuat. */
export async function ambilJurnalPublik(): Promise<JurnalPlan[] | null> {
  const akun = await supabase.from('trading_accounts').select('id,member_id,nama').eq('publik', true);
  if (akun.error || !akun.data) return null;
  if (!akun.data.length) return [];
  const mem = await supabase.from('members').select('id,nama').in('id', [...new Set(akun.data.map(a => a.member_id as string))]);
  const nama = new Map((mem.data || []).map(m => [m.id as string, m.nama as string]));
  return akun.data
    .map(a => ({ id: a.id as string, memberId: a.member_id as string, nama: a.nama as string, pemilik: nama.get(a.member_id) || 'Member' }))
    .sort((a, b) => a.pemilik.localeCompare(b.pemilik) || a.nama.localeCompare(b.nama));
}
