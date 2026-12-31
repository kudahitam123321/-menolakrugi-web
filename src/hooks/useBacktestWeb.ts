// Data halaman publik /backtest + sorotan landing page. Aturan: src/lib/backtestWeb.ts.
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ambilSemuaBaris } from '../lib/akunTrading';
import { ID_CONFIG_WEB, PEMILIK_BACKTEST, bacaConfigWeb, type BarisBacktest, type ConfigWeb } from '../lib/backtestWeb';

const KOLOM = 'id,account_id,tanggal,created_at,hasil,direction,rr,pnl,pair,setup,sesi';
export interface JurnalWeb { id: string; nama: string; equity_awal: number; ket?: string }

export async function ambilConfigWeb(): Promise<ConfigWeb> {
  const { data, error } = await supabase.from('backtest_config').select('tampil,data').eq('id', ID_CONFIG_WEB).maybeSingle();
  if (error) throw error;
  return bacaConfigWeb(data);
}

/** Trade beberapa jurnal, selalu disaring ke pemilik backtest supaya jurnal member tidak pernah ikut. */
export async function ambilTrade(ids: string[]): Promise<BarisBacktest[]> {
  if (!ids.length) return [];
  const { data, error } = await ambilSemuaBaris<BarisBacktest>(() =>
    supabase.from('trading_journals').select(KOLOM).eq('member_id', PEMILIK_BACKTEST).in('account_id', ids));
  if (error) throw error;
  return data || [];
}

/** Jurnal yang ditampilkan admin (urutan sesuai pilihan admin), tanpa trade-nya. */
export function useJurnalWeb() {
  const [isi, setIsi] = useState<{ config: ConfigWeb; jurnal: JurnalWeb[] } | null>(null);
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    let batal = false;
    (async () => {
      const config = await ambilConfigWeb();
      if (!config.tampil) { if (!batal) setIsi({ config, jurnal: [] }); return; }
      const { data, error } = await supabase.from('trading_accounts').select('id,nama,equity_awal').eq('member_id', PEMILIK_BACKTEST).in('id', config.jurnal);
      if (error) throw error;
      const map = new Map((data || []).map(a => [a.id as string, { ...a, nama: config.nama[a.id] || a.nama, ket: config.ket[a.id] } as JurnalWeb]));
      if (!batal) setIsi({ config, jurnal: config.jurnal.map(id => map.get(id)).filter((a): a is JurnalWeb => !!a) });
    })().catch(() => { if (!batal) setGagal(true); });
    return () => { batal = true; };
  }, []);
  return { config: isi?.config ?? null, jurnal: isi?.jurnal ?? [], loading: !isi && !gagal, gagal };
}
