// GET /api/bayar/konfig — apakah tombol "Bayar Otomatis" ditampilkan, plus Client Key (publik) untuk snap.js.
import { json, konfigBayar, type EnvBayar } from '../../../src/lib/bayarServer';

export async function onRequestGet({ env }: { env: EnvBayar }) {
  const k = konfigBayar(env);
  if (!k.aktif) return json({ aktif: false });
  return json({ aktif: true, client_key: k.clientKey, snap_js: k.basis.snapJs, produksi: k.produksi });
}
