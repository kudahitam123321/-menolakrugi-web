// Bagian server bayar otomatis (dipakai functions/api/bayar/*): konfigurasi env, klien Supabase server, panggilan API Midtrans.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase';
import { basisMidtrans } from './midtrans';

export interface EnvBayar {
  MIDTRANS_SERVER_KEY?: string;
  MIDTRANS_CLIENT_KEY?: string;
  /** "1" = akun live; kosong = sandbox. */
  MIDTRANS_PRODUKSI?: string;
  /** "1" = tampilkan tombol Bayar Otomatis. */
  BAYAR_OTOMATIS?: string;
}

export function konfigBayar(env: EnvBayar) {
  const produksi = env.MIDTRANS_PRODUKSI === '1';
  const aktif = env.BAYAR_OTOMATIS === '1' && !!env.MIDTRANS_SERVER_KEY && !!env.MIDTRANS_CLIENT_KEY;
  return { aktif, produksi, basis: basisMidtrans(produksi), serverKey: env.MIDTRANS_SERVER_KEY || '', clientKey: env.MIDTRANS_CLIENT_KEY || '' };
}

export function dbServer(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const authMidtrans = (serverKey: string) => 'Basic ' + btoa(serverKey + ':');

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export const BOT_URL = 'https://menolakrugi-bot-production.up.railway.app';
