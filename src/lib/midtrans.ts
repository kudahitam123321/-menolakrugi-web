// Helper Midtrans Snap yang dipakai Cloudflare Functions (functions/api/bayar/*) dan browser.
// Murni (tanpa Supabase / window) — cek: node scripts/check-midtrans.mjs

export function basisMidtrans(produksi: boolean) {
  return produksi
    ? { snap: 'https://app.midtrans.com/snap/v1/transactions', api: 'https://api.midtrans.com', snapJs: 'https://app.midtrans.com/snap/snap.js' }
    : { snap: 'https://app.sandbox.midtrans.com/snap/v1/transactions', api: 'https://api.sandbox.midtrans.com', snapJs: 'https://app.sandbox.midtrans.com/snap/snap.js' };
}

/** order_id Midtrans harus unik per transaksi: uuid order + waktu (base36) supaya bisa bayar ulang setelah kedaluwarsa. */
export function idMidtrans(orderId: string, now: Date = new Date()): string {
  return `${orderId}-${now.getTime().toString(36)}`;
}

export function orderIdDariMidtrans(id: string | null | undefined): string | null {
  const m = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-[0-9a-z]+$/i.exec(id || '');
  return m ? m[1] : null;
}

export async function signatureMidtrans(orderId: string, statusCode: string, gross: string, serverKey: string): Promise<string> {
  const data = new TextEncoder().encode(orderId + statusCode + gross + serverKey);
  const hash = await crypto.subtle.digest('SHA-512', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface NotifikasiMidtrans { order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string }

export async function signatureCocok(n: NotifikasiMidtrans, serverKey: string): Promise<boolean> {
  if (!n.order_id || !n.status_code || !n.gross_amount || !n.signature_key || !serverKey) return false;
  const s = await signatureMidtrans(n.order_id, n.status_code, n.gross_amount, serverKey);
  return s === n.signature_key.toLowerCase();
}

export type Tindakan = 'aktifkan' | 'cek-manual' | 'abaikan';

/** Status resmi Midtrans → yang dilakukan pada order. Lunas tapi nominal beda / kartu dicurigai → cek manual oleh admin. */
export function tindakanStatus(
  s: { transaction_status?: string; fraud_status?: string; gross_amount?: string | number },
  totalBayar: number | null | undefined,
): Tindakan {
  const st = s.transaction_status;
  const lunas = st === 'settlement' || (st === 'capture' && (!s.fraud_status || s.fraud_status === 'accept'));
  if (st === 'capture' && s.fraud_status && s.fraud_status !== 'accept') return 'cek-manual';
  if (!lunas) return 'abaikan';
  return Math.round(Number(s.gross_amount)) === Math.round(Number(totalBayar) || 0) ? 'aktifkan' : 'cek-manual';
}
