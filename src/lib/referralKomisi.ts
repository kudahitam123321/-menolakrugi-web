// Komisi referral dari sisi admin (browser). Inti logikanya di aktivasiOrder.ts (dipakai juga webhook Midtrans).
import { supabase } from './supabase';
import { PERSEN_KOMISI } from './referral';
import { catatKomisiReferral } from './aktivasiOrder';

/** Tanya admin nominal yang dibayar member, untuk order lama yang total_bayar-nya kosong. */
export async function tanyaNominalAdmin(nama: string): Promise<number | null> {
  const isi = window.prompt(`${nama} diundang lewat referral.\nBerapa nominal yang dia bayar? (dasar komisi ${PERSEN_KOMISI}%)\nContoh: 1500000`);
  return Number(String(isi ?? '').replace(/[^\d]/g, '')) || null;
}

/** Mengembalikan pesan untuk admin, atau null kalau order ini tidak menghasilkan komisi. */
export async function buatKomisiUntukOrder(order: { id: string; member_id?: string | null; total_bayar?: number | null; nama_member?: string | null }): Promise<string | null> {
  const p = await catatKomisiReferral(supabase, order, tanyaNominalAdmin);
  return p?.teks ?? null;
}
