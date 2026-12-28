import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import * as XLSX from 'xlsx';
import { Upload, Download, Trash2 } from 'lucide-react';
import { bacaSeen, isKoreksiBaru, hitungKoreksiBaru, type JournalReview } from '../../lib/koreksiJurnal';
import { seriEquity, maxDrawdown, expectancy, kelompokkan, hariDari, arahDari, NAMA_HARI, performaSetup, rDari, MIN_SAMPEL_SETUP, simulasiBE, ringkasSkip, bandingKelompok, simulasiTP, performaTag, bandingCara, cocokTag, TAG_CARA, TAG_KONTEKS } from '../../lib/jurnalStats';
import KelolaAkun from '../../components/jurnal/KelolaAkun';
import RiwayatEvaluasi from '../../components/jurnal/RiwayatEvaluasi';
import SimulasiModal from '../../components/jurnal/SimulasiModal';
import EvaluasiAdmin from '../../components/jurnal/EvaluasiAdmin';
import KoreksiAdmin from '../../components/jurnal/KoreksiAdmin';
import { akunAwalAdmin } from '../../lib/jurnalAdmin';
import { ambilSemuaBaris, akunUtama, tradeAkun, equityAwalAkun, SEMUA_AKUN, type AkunTrading } from '../../lib/akunTrading';
import { Panel, KartuKpi, GaugeWinRate, GrafikEquity, GrafikDrawdown, BatangProfit, BarisKelompok, Kosong } from '../../components/jurnal/GrafikJurnal';

// ── Constants ────────────────────────────────────────────────────────────────
const C = {
  bg: 'var(--mr-bg)', panel: 'var(--mr-panel)', border: 'var(--mr-border)', border2: 'var(--mr-border2)',
  dim: 'var(--mr-dim)', muted: 'var(--mr-muted)', text: 'var(--mr-text)',
  up: 'var(--mr-up)', down: 'var(--mr-down)', warn: '#f59e0b',
  mono: '"Geist Mono",monospace', sans: '"Geist",system-ui,sans-serif',
};
const G = { gold: 'var(--mr-gold)', gold2: 'var(--mr-gold2)' };

const PAIR_GROUPS = [
  { group: 'Forex Major',    pairs: ['EURUSD','GBPUSD','AUDUSD','NZDUSD','USDJPY','USDCHF','USDCAD'] },
  { group: 'Forex Minor',    pairs: ['EURGBP','EURJPY','EURCHF','EURAUD','EURCAD','EURNZD','GBPJPY','GBPCHF','GBPAUD','GBPCAD','GBPNZD','AUDJPY','AUDCAD','AUDNZD','AUDCHF','CADJPY','CADCHF','NZDJPY','NZDCAD','NZDCHF','CHFJPY'] },
  { group: 'Forex Exotic',   pairs: ['USDTRY','USDZAR','USDMXN','USDSGD','USDHKD','USDTHB','USDCNH','USDSEK','USDNOK','USDDKK','EURTRY','GBPTRY','EURZAR','GBPZAR'] },
  { group: 'Precious Metals',pairs: ['XAUUSD','XAGUSD','XPTUSD','XPDUSD'] },
  { group: 'Energy',         pairs: ['WTI','BRENT','NATGAS','HEATINGOIL','GASOLINE'] },
  { group: 'US Indices',     pairs: ['US30','NAS100','SPX500','RUSSELL2000','VIX'] },
  { group: 'Europe Indices', pairs: ['GER40','UK100','FRA40','EU50','SMI20','IBEX35'] },
  { group: 'Asia Indices',   pairs: ['JP225','HK50','CHINA50','AUS200','SG30','KOSPI200'] },
  { group: 'Crypto',         pairs: ['BTCUSD','ETHUSD','BNBUSD','SOLUSD','XRPUSD','ADAUSD','DOGEUSD','AVAXUSD','DOTUSD','LINKUSD','LTCUSD','BCHUSD','TRXUSD','ATOMUSD','MATICUSD','SUIUSD','APTUSD','HBARUSD','NEARUSD','FILUSD','ETCUSD','UNIUSD','AAVEUSD','ARBUSD','OPUSD'] },
  { group: 'US Stocks',      pairs: ['AAPL','MSFT','NVDA','AMZN','TSLA','META','GOOGL','NFLX','AMD','INTC','PLTR','COIN','UBER','CRM','ORCL','ADBE'] },
  { group: 'ETF',            pairs: ['SPY','QQQ','DIA','IWM','GLD','SLV','USO','TLT'] },
  { group: 'US Bonds',       pairs: ['US02Y','US05Y','US10Y','US30Y'] },
];
const TFS      = ['M1','M5','M15','M30','H1','H4','D1','W1'];
// Pilihan cepat; member juga bisa mengetik nama setup sendiri (input + datalist).
const SETUPS   = ['Follow Trend BIAS','Counter Trend BIAS','Simple SMC – Entry','Simple SMC – Deep','Simple SMC Stack – Entry','Simple SMC Stack – Deep','Counter H1 – Stack','SCOB'];
const BIASES   = ['D1','H1','M15'];
const DIRS     = ['Buy','Sell'];
const SESIS    = ['Asia','London','New York','00-05'];
const HASILS   = ['Take Profit','Stop Loss','SL Profit','Break Even','Miss Entry','No Entry','Running'];
const FIBOS    = ['FIBO Entry','FIBO Deep','Tanpa FIBO'];
const EMOSIS   = ['Tenang','Overconfident','Fear','Greedy','Balas Dendam'];

const HASIL_COLOR: Record<string, string> = {
  'Take Profit': '#22c55e', 'Stop Loss': '#ef4444', 'SL Profit': '#f59e0b',
  'Break Even': '#888', 'Miss Entry': '#a78bfa', 'No Entry': '#60a5fa', 'Running': '#34d399',
};

// ── Types ────────────────────────────────────────────────────────────────────
interface JurnalEntry {
  id: string;
  member_id: string;
  tanggal: string;
  pair: string;
  timeframe: string;
  setup: string;
  direction: string;
  sesi: string;
  hasil: string;
  rr: number | null;
  pnl: number | null;
  equity: number | null;
  bias: string;
  poi: string;
  fibo: string;
  emosi: string;
  alasan: string;
  chart1_url: string;
  chart2_url: string;
  chart3_url: string;
  keterangan: string;
  created_at: string;
  account_id?: string | null;
  hasil_skenario?: string | null;
  rr_skenario?: number | null;
  mfe_r?: number | null;
  r_balik_entry?: number | null;
  kelompok?: string | null;
  tags?: string[] | null;
}

interface JurnalSettings {
  equity_awal: number;
  daily_target: number;
  max_daily_loss: number;
  monthly_target: number;
}

function normalizeHasil(raw: string): string {
  const v = raw.trim().toLowerCase();
  if (['tp', 'take profit', 'takeprofit'].includes(v)) return 'Take Profit';
  if (['sl', 'stop loss', 'stop lose', 'stoploss', 'stoplose'].includes(v)) return 'Stop Loss';
  if (['sl profit', 'slprofit', 'sl-profit'].includes(v)) return 'SL Profit';
  if (['be', 'bep', 'break even', 'breakeven'].includes(v)) return 'Break Even';
  if (['miss entry', 'missentry'].includes(v)) return 'Miss Entry';
  if (['no entry', 'noentry'].includes(v)) return 'No Entry';
  if (v === 'running') return 'Running';
  return raw.trim();
}

const EMPTY_FORM = {
  tanggal: new Date().toISOString().split('T')[0],
  pair: 'XAUUSD', timeframe: 'H1', setup: 'Follow Trend BIAS',
  bias: 'H1', direction: 'Buy', sesi: 'London', hasil: 'Take Profit',
  rr: '', pnl: '', poi: '', fibo: 'FIBO Entry',
  emosi: 'Tenang', alasan: '', chart1_url: '', chart2_url: '',
  chart3_url: '', keterangan: '',
  hasil_skenario: '', rr_skenario: '', mfe_r: '', r_balik_entry: '',
  kelompok: '',
  tags: [] as string[],
};

const HASIL_SKIP = ['No Entry', 'Miss Entry'];
const SKENARIOS  = ['Take Profit', 'Stop Loss', 'Break Even'];
// Kolom opsional: kalau migrasinya belum dijalankan, simpan diulang tanpa kolom ini.
const KOLOM_OPSIONAL = ['hasil_skenario', 'rr_skenario', 'mfe_r', 'r_balik_entry', 'kelompok', 'tags'];
const TP_SIMULASI = [1, 1.5, 2, 2.5, 3, 4];
const numAtauNull = (v: string) => (v === '' || v == null || isNaN(parseFloat(v)) ? null : parseFloat(v));
/** Label "Skenario: TP +3.85R" untuk baris skip. */
function labelSkenario(e: { hasil_skenario?: string | null; rr_skenario?: number | null }): string {
  if (!e.hasil_skenario) return '';
  if (e.hasil_skenario === 'Take Profit') return `TP +${Math.abs(Number(e.rr_skenario) || 0)}R`;
  if (e.hasil_skenario === 'Stop Loss') return `SL -${Math.abs(Number(e.rr_skenario ?? 1)) || 1}R`;
  return 'BE 0R';
}

// ── PairSelector ─────────────────────────────────────────────────────────────
function PairSelector({ value, onChange, style }: { value: string; onChange: (v: string) => void; style?: React.CSSProperties }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    PAIR_GROUPS.forEach(g => { if (g.pairs.includes(value)) init[g.group] = true; });
    return init;
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function pick(pair: string) { onChange(pair); setOpen(false); }
  function toggle(group: string) { setExpanded(p => ({ ...p, [group]: !p[group] })); }

  return (
    <div ref={ref} style={{ position: 'relative', ...style }}>
      <button type="button" onClick={() => setOpen(o => !o)}
        style={{ ...inputStyle, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, color: 'var(--mr-gold)', fontWeight: 700 }}>
        <span>{value}</span>
        <span style={{ fontSize: 9, color: 'var(--mr-dim)', flexShrink: 0 }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 1000, background: 'var(--mr-sidebar,#111)', border: `1px solid ${C.border2}`, borderRadius: 8, minWidth: 200, maxHeight: 340, overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          {PAIR_GROUPS.map(g => (
            <div key={g.group}>
              <button type="button" onClick={() => toggle(g.group)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'none', border: 'none', borderBottom: `1px solid ${C.border}`, cursor: 'pointer', color: C.dim, fontFamily: C.mono, fontSize: 10, letterSpacing: 0.8, textAlign: 'left' as const }}>
                <span>{g.group.toUpperCase()}</span>
                <span style={{ fontSize: 9 }}>{expanded[g.group] ? '▾' : '▸'} {g.pairs.length}</span>
              </button>
              {expanded[g.group] && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, padding: '4px 6px 6px', background: 'rgba(255,255,255,0.02)' }}>
                  {g.pairs.map(p => (
                    <button key={p} type="button" onClick={() => pick(p)}
                      style={{ fontFamily: C.mono, fontSize: 11, padding: '5px 4px', border: 'none', borderRadius: 4, cursor: 'pointer', textAlign: 'center' as const, fontWeight: p === value ? 700 : 400,
                        background: p === value ? 'var(--mr-gold)' : 'transparent',
                        color: p === value ? '#000' : C.muted }}>
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Helper ───────────────────────────────────────────────────────────────────
// ── Input Field ───────────────────────────────────────────────────────────────
/** Link snapshot TradingView (tradingview.com/x/ID/) → URL gambar PNG-nya; selain itu dipakai apa adanya. */
function gambarChart(url: string): string {
  const m = url.match(/tradingview\.com\/x\/([A-Za-z0-9]+)/);
  return m ? `https://s3.tradingview.com/snapshots/${m[1][0].toLowerCase()}/${m[1]}.png` : url;
}

/** Teks catatan dengan URL yang bisa diklik. */
function TeksLink({ teks }: { teks: string }) {
  const bagian = teks.split(/(https?:\/\/\S+)/g);
  return <>{bagian.map((b, i) => /^https?:\/\//.test(b)
    ? <a key={i} href={b} target="_blank" rel="noreferrer" style={{ color: '#60a5fa', wordBreak: 'break-all' }}>{b}</a>
    : <React.Fragment key={i}>{b}</React.Fragment>)}</>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontFamily: C.mono, color: C.dim, fontSize: 10, letterSpacing: 1, marginBottom: 5 }}>{label}</div>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#0a0a0a', border: `1px solid ${C.border2}`,
  color: C.text, padding: '7px 10px', fontSize: 12, fontFamily: C.mono,
  outline: 'none', borderRadius: 5, boxSizing: 'border-box',
};
const selectStyle: React.CSSProperties = { ...inputStyle, cursor: 'pointer' };

// ── Main Component ────────────────────────────────────────────────────────────
/**
 * Mode lihat saja: jurnal publik milik member lain.
 * admin=true: semua akun member terlihat (publik atau tidak) + koreksi per trade, evaluasi per jurnal dan keseluruhan.
 */
export interface LihatJurnal { memberId: string; akunId: string; nama: string; tier?: string; admin?: boolean; onKembali: () => void }

export default function JurnalPage({ memberId, reloadKey = 0, lihat }: { memberId: string; reloadKey?: number; lihat?: LihatJurnal }) {
  const ro = !!lihat;                                   // hanya lihat: tidak ada tambah/ubah/hapus
  const adm = !!lihat?.admin;                           // admin membuka jurnal member
  const pemilikId = lihat ? lihat.memberId : memberId;  // jurnal siapa yang dibaca
  const [semuaEntries, setEntries]  = useState<JurnalEntry[]>([]);
  // Jurnal multi akun. modeAkun=false → tabel trading_accounts belum ada (migrasi belum jalan): perilaku lama.
  const [akunList, setAkunList]     = useState<AkunTrading[]>([]);
  const [modeAkun, setModeAkun]     = useState(false);
  const [akunPilih, setAkunPilih]   = useState<string>('');
  const [formAkun, setFormAkun]     = useState<string>('');
  const [review, setReview]         = useState<JournalReview | null>(null);
  // Evaluasi per jurnal, kunci = id akun. null → tabel journal_akun_reviews belum ada (migrasi belum jalan).
  const [reviewAkun, setReviewAkun] = useState<Record<string, JournalReview> | null>(null);
  const [menuAdm, setMenuAdm]       = useState(false);
  // Waktu terakhir member membuka jurnal, dibaca SEBELUM dashboard menandai "sudah dilihat".
  const [seenAwal]                  = useState(() => (lihat ? Number.MAX_SAFE_INTEGER : bacaSeen(memberId)));
  const [filterKoreksi, setFilterKoreksi] = useState(false);
  const [settings, setSettings]     = useState<JurnalSettings>({ equity_awal: 10000, daily_target: 200, max_daily_loss: 100, monthly_target: 3000 });
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [msg, setMsg]               = useState('');
  const [beX, setBeX]               = useState('');
  const [simBuka, setSimBuka]       = useState(false);
  const [tab, setTab]               = useState<'ringkasan'|'waktu'|'arah'|'tabel'|'input'|'pengaturan'>(adm ? 'tabel' : 'ringkasan');
  const [form, setForm]             = useState(EMPTY_FORM);
  const [editId, setEditId]         = useState<string | null>(null);
  const [deleteId, setDeleteId]     = useState<string | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMsg, setSettingsMsg]       = useState('');
  const [filterPair, setFilterPair] = useState('');
  const [filterHasil, setFilterHasil] = useState('');
  const [filterSetup, setFilterSetup] = useState('');
  const [filterKelompok, setFilterKelompok] = useState('');
  const [semuaKelompok, setSemuaKelompok] = useState(false);
  const [filterTag, setFilterTag] = useState<string[]>([]);
  const [tagBaru, setTagBaru] = useState('');
  const [bukaId, setBukaId] = useState<string | null>(null);
  // Lebar area tabel: detail trade yang dibuka dibatasi selebar layar, bukan selebar tabel.
  const [lebarTabel, setLebarTabel] = useState(0);
  const roTabel = useRef<ResizeObserver | null>(null);
  const refTabel = useCallback((el: HTMLDivElement | null) => {
    roTabel.current?.disconnect();
    if (!el) return;
    roTabel.current = new ResizeObserver(() => setLebarTabel(el.clientWidth));
    roTabel.current.observe(el);
  }, []);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  // ── Fetch data ──────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: jData }, { data: sData }, { data: rData }, akunRes, rAkunRes] = await Promise.all([
        ambilSemuaBaris(() => supabase.from('trading_journals').select('*').eq('member_id', pemilikId).order('tanggal', { ascending: false })),
        supabase.from('journal_settings').select('*').eq('member_id', pemilikId).maybeSingle(),
        supabase.from('journal_reviews').select('*').eq('member_id', pemilikId).maybeSingle(),
        supabase.from('trading_accounts').select('*').eq('member_id', pemilikId).order('created_at', { ascending: true }),
        supabase.from('journal_akun_reviews').select('*').eq('member_id', pemilikId),
      ]);
      let akun: AkunTrading[] = akunRes.error ? [] : (akunRes.data || []);
      if (!ro && !akunRes.error && akun.length === 0) {
        // Member belum punya akun → buat "Akun 1" (utama) dari equity journal_settings, pindahkan trade lamanya.
        const { data: baru } = await supabase.from('trading_accounts')
          .insert({ member_id: memberId, nama: 'Akun 1', jenis: 'pribadi', equity_awal: sData?.equity_awal || 10000, utama: true })
          .select('*');
        if (baru?.length) {
          akun = baru;
          await supabase.from('trading_journals').update({ account_id: baru[0].id }).eq('member_id', memberId).is('account_id', null);
        }
      }
      setModeAkun(!akunRes.error);
      setAkunList(akun);
      const utamaNow = akunUtama(akun);
      if (lihat && !adm) setAkunPilih(p => (p && akun.some(a => a.id === p && a.publik)) ? p : lihat.akunId);
      else setAkunPilih(p => (p && (p === SEMUA_AKUN || akun.some(a => a.id === p))) ? p : adm ? akunAwalAdmin(akun, jData || []) : (utamaNow?.id || SEMUA_AKUN));
      if (jData) setEntries(jData.map((e: any) => ({ ...e, hasil: normalizeHasil(e.hasil || '') })));
      if (sData) setSettings(sData);
      setReview(rData || null);
      setReviewAkun(rAkunRes.error ? null : Object.fromEntries((rAkunRes.data || []).map((r: any) => [r.account_id, r])));
    } catch (_) {}
    setLoading(false);
  }, [pemilikId, reloadKey]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Akun terpilih ───────────────────────────────────────────────────────────
  const utamaId   = akunUtama(akunList)?.id || null;
  // Mode lihat: hanya akun publik; "Semua akun" tidak pernah dipakai supaya trade akun privat tidak ikut. Admin melihat semuanya.
  const akunTampil = ro && !adm ? akunList.filter(a => a.publik) : akunList;
  const pilihan   = ro && !adm ? (akunTampil.some(a => a.id === akunPilih) ? akunPilih : (lihat!.akunId))
                       : modeAkun ? (akunPilih || SEMUA_AKUN) : SEMUA_AKUN;
  const tertutup  = ro && !adm && !loading && !akunTampil.some(a => a.id === pilihan);
  const entriesAkun = useMemo(() => (tertutup ? [] : modeAkun ? tradeAkun(semuaEntries, pilihan, utamaId) : semuaEntries), [tertutup, modeAkun, semuaEntries, pilihan, utamaId]);
  // Filter tag berlaku untuk semua tab (KPI, Ringkasan, Daftar Trade, …).
  const entries   = useMemo(() => (filterTag.length ? entriesAkun.filter(e => cocokTag(e, filterTag)) : entriesAkun), [entriesAkun, filterTag]);
  const tagOpsi   = useMemo(() => [...new Set(entriesAkun.flatMap(e => (e.tags || []).map(t => t.trim())).filter(Boolean))].sort(), [entriesAkun]);
  const eqAwal    = modeAkun ? equityAwalAkun(akunList, pilihan, settings.equity_awal) : settings.equity_awal;
  const akunTarget = pilihan === SEMUA_AKUN ? utamaId : pilihan;      // tujuan trade baru / import
  // Filter kelompok milik akun lain tidak relevan setelah ganti akun.
  useEffect(() => { setFilterKelompok(''); setFilterTag([]); }, [pilihan]);
  const namaAkun  = (id: string | null | undefined) => akunList.find(a => a.id === (id || utamaId))?.nama || '—';
  const jumlahTradeAkun = useMemo(() => {
    const m: Record<string, number> = {};
    semuaEntries.forEach(e => { const k = e.account_id || utamaId; if (k) m[k] = (m[k] || 0) + 1; });
    return m;
  }, [semuaEntries, utamaId]);

  // ── Compute equity per row ──────────────────────────────────────────────────
  const entriesWithEquity = useCallback((): (JurnalEntry & { computedEquity: number })[] => {
    const sorted = [...entries].sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime() || new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    let eq = eqAwal;
    return sorted.map(e => {
      eq += (e.pnl ?? 0);
      return { ...e, computedEquity: eq };
    }).reverse();
  }, [entries, eqAwal]);

  // ── Stats ───────────────────────────────────────────────────────────────────
  const stats = useCallback(() => {
    const valid = entries.filter(e => !['Miss Entry','No Entry','Running'].includes(e.hasil));
    const tp    = valid.filter(e => e.hasil === 'Take Profit');
    const sl    = valid.filter(e => e.hasil === 'Stop Loss');
    const totalPnl    = entries.reduce((s, e) => s + (e.pnl ?? 0), 0);
    const winRate     = (tp.length + sl.length) > 0 ? (tp.length / (tp.length + sl.length)) * 100 : 0;
    const avgRR       = tp.length ? tp.reduce((s, e) => s + (e.rr ?? 0), 0) / tp.length : 0;
    const grossProfit = tp.reduce((s, e) => s + (e.pnl ?? 0), 0);
    const grossLoss   = Math.abs(sl.reduce((s, e) => s + (e.pnl ?? 0), 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;
    const equityAkhir  = eqAwal + totalPnl;

    // Best trade / worst trade
    const pnls        = entries.map(e => e.pnl ?? 0);
    const profitPnls  = pnls.filter(p => p > 0);
    const lossPnls    = pnls.filter(p => p < 0);
    const bestTrade   = profitPnls.length ? Math.max(...profitPnls) : 0;
    const worstTrade  = lossPnls.length   ? Math.min(...lossPnls)   : 0;

    // Best day profit (group by tanggal, sum PNL per day, pick highest)
    const dayMap: Record<string, number> = {};
    entries.forEach(e => { dayMap[e.tanggal] = (dayMap[e.tanggal] ?? 0) + (e.pnl ?? 0); });
    const dayPnls     = Object.values(dayMap);
    const bestDayPnl  = dayPnls.length ? Math.max(...dayPnls) : 0;

    // Consistency score: (Best Day PNL / Total PNL) × 100 — lower = more consistent
    // Range: 0–100 ideal < 30 = consistent
    const consistencyScore = totalPnl > 0 ? (bestDayPnl / totalPnl) * 100 : 0;

    // Win streak / lose streak
    const sorted = [...entries].sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());
    let winStreak = 0, loseStreak = 0, curWin = 0, curLose = 0;
    sorted.forEach(e => {
      if (e.hasil === 'Take Profit' || e.hasil === 'SL Profit') {
        curWin++; curLose = 0;
        if (curWin > winStreak) winStreak = curWin;
      } else if (e.hasil === 'Stop Loss') {
        curLose++; curWin = 0;
        if (curLose > loseStreak) loseStreak = curLose;
      }
    });

    return { totalPnl, winRate, avgRR, profitFactor, equityAkhir,
      total: entries.length, tp: tp.length, sl: sl.length,
      bestTrade, worstTrade, bestDayPnl, consistencyScore, winStreak, loseStreak };
  }, [entries, eqAwal]);

  // ── Monthly stats ────────────────────────────────────────────────────────────
  const monthlyStats = useCallback(() => {
    const map: Record<string, { trade: number; tp: number; sl: number; pnl: number; rrSum: number; rrCount: number; best: number; worst: number }> = {};
    entries.forEach(e => {
      const key = e.tanggal.slice(0, 7); // YYYY-MM
      if (!map[key]) map[key] = { trade: 0, tp: 0, sl: 0, pnl: 0, rrSum: 0, rrCount: 0, best: -Infinity, worst: Infinity };
      map[key].trade++;
      if (e.hasil === 'Take Profit') { map[key].tp++; map[key].rrSum += (e.rr ?? 0); map[key].rrCount++; }
      if (e.hasil === 'Stop Loss') map[key].sl++;
      map[key].pnl += (e.pnl ?? 0);
      if ((e.pnl ?? 0) > map[key].best) map[key].best = e.pnl ?? 0;
      if ((e.pnl ?? 0) < map[key].worst) map[key].worst = e.pnl ?? 0;
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries]);

  // ── Save entry ──────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true); setMsg('');
    try {
      const payload = {
        member_id: memberId,
        tanggal: form.tanggal, pair: form.pair, timeframe: form.timeframe,
        setup: form.setup, bias: form.bias, direction: form.direction, sesi: form.sesi,
        hasil: form.hasil, rr: form.rr ? parseFloat(form.rr) : null,
        pnl: form.pnl ? parseFloat(form.pnl) : null,
        poi: form.poi, fibo: form.fibo, emosi: form.emosi,
        alasan: form.alasan, chart1_url: form.chart1_url,
        chart2_url: form.chart2_url, chart3_url: form.chart3_url,
        keterangan: form.keterangan,
        // Skenario tetap disimpan setelah "Jadikan Entry" sebagai jejak asal (tidak dihitung ke mana pun).
        hasil_skenario: form.hasil_skenario || null,
        rr_skenario: form.hasil_skenario ? numAtauNull(form.rr_skenario) : null,
        mfe_r: form.hasil === 'Running' ? null : numAtauNull(form.mfe_r),
        r_balik_entry: form.hasil === 'Running' ? null : numAtauNull(form.r_balik_entry),
        kelompok: form.kelompok.trim() || null,
        tags: form.tags.length ? form.tags : null,
        ...(modeAkun && (formAkun || akunTarget) ? { account_id: formAkun || akunTarget } : {}),
      };
      // Kolom simulasi belum ada (migrasi belum dijalankan) → ulangi tanpa kolom itu.
      const kirim = async (data: Record<string, unknown>) =>
        editId ? supabase.from('trading_journals').update(data).eq('id', editId)
               : supabase.from('trading_journals').insert(data);
      // Buang hanya kolom yang disebut di pesan error, satu per satu, supaya kolom lain tetap tersimpan.
      const data: Record<string, unknown> = { ...payload };
      const dibuang: string[] = [];
      let { error } = await kirim(data);
      while (error) {
        const pesan = error.message || '';
        const k = KOLOM_OPSIONAL.find(c => c in data && pesan.includes(c));
        if (!k) break;
        dibuang.push(k); delete data[k];
        ({ error } = await kirim(data));
      }
      if (error) throw error;
      const catatan = [
        dibuang.some(k => !['kelompok', 'tags'].includes(k)) ? 'Data simulasi' : '',
        dibuang.includes('kelompok') && form.kelompok.trim() ? 'Kelompok' : '',
        dibuang.includes('tags') && form.tags.length ? 'Tag' : '',
      ].filter(Boolean).join(' & ');
      setMsg((editId ? '✅ Trade berhasil diupdate!' : '✅ Trade berhasil disimpan!') +
        (catatan ? ` (${catatan} belum bisa disimpan — fitur ini belum aktif di database.)` : ''));
      setForm(EMPTY_FORM); setEditId(null);
      await fetchAll();
      setTimeout(() => setTab('tabel'), 800);
    } catch (e: any) {
      setMsg('❌ Gagal simpan: ' + e.message);
    }
    setSaving(false);
  };

  // ── Delete ───────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    await supabase.from('trading_journals').delete().eq('id', id);
    setDeleteId(null);
    await fetchAll();
  };

  // ── Delete All ───────────────────────────────────────────────────────────────
  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      if (modeAkun && pilihan !== SEMUA_AKUN) {
        await supabase.from('trading_journals').delete().eq('member_id', memberId).eq('account_id', pilihan);
        if (pilihan === utamaId) await supabase.from('trading_journals').delete().eq('member_id', memberId).is('account_id', null);
      } else {
        await supabase.from('trading_journals').delete().eq('member_id', memberId);
      }
      setShowDeleteAll(false);
      await fetchAll();
    } catch (_) {}
    setDeletingAll(false);
  };

  // ── Edit ──────────────────────────────────────────────────────────────────────
  const handleEdit = (e: JurnalEntry) => {
    setForm({
      tanggal: e.tanggal, pair: e.pair, timeframe: e.timeframe, setup: e.setup,
      bias: (e as any).bias ?? 'H1', direction: e.direction, sesi: e.sesi, hasil: e.hasil,
      rr: e.rr?.toString() ?? '', pnl: e.pnl?.toString() ?? '',
      poi: e.poi, fibo: e.fibo, emosi: e.emosi, alasan: e.alasan,
      chart1_url: e.chart1_url, chart2_url: e.chart2_url,
      chart3_url: e.chart3_url, keterangan: e.keterangan,
      hasil_skenario: e.hasil_skenario ?? '', rr_skenario: e.rr_skenario?.toString() ?? '',
      mfe_r: e.mfe_r?.toString() ?? '', r_balik_entry: e.r_balik_entry?.toString() ?? '',
      kelompok: e.kelompok ?? '',
      tags: e.tags ?? [],
    });
    setSimBuka(e.hasil_skenario != null || e.mfe_r != null || e.r_balik_entry != null);
    setFormAkun(e.account_id || utamaId || ''); setEditId(e.id); setTab('input');
  };

  // ── Jadikan Entry: skenario skip → hasil sebenarnya (disimpan lewat form) ────
  const handleJadikanEntry = (e: JurnalEntry) => {
    handleEdit(e);
    const sls = entries.filter(x => x.hasil === 'Stop Loss' && x.pnl != null && x.pnl !== 0);
    const rataSL = sls.length ? sls.reduce((a, x) => a + Math.abs(x.pnl!), 0) / sls.length : 0;
    const rr = e.hasil_skenario === 'Stop Loss' ? -Math.abs(e.rr_skenario ?? 1) : e.hasil_skenario === 'Break Even' ? 0 : Math.abs(e.rr_skenario ?? 0);
    setForm(f => ({
      ...f, hasil: e.hasil_skenario || f.hasil, rr: String(rr),
      pnl: rataSL ? String(Math.round(rr * rataSL * 100) / 100) : '',
    }));
  };

  // ── Save settings ────────────────────────────────────────────────────────────
  const handleSaveSettings = async () => {
    setSettingsSaving(true); setSettingsMsg('');
    try {
      const { error } = await supabase.from('journal_settings').upsert({ member_id: memberId, ...settings });
      if (error) throw error;
      setSettingsMsg('✅ Pengaturan tersimpan!');
    } catch (e: any) {
      setSettingsMsg('❌ Gagal: ' + e.message);
    }
    setSettingsSaving(false);
    setTimeout(() => setSettingsMsg(''), 3000);
  };

  // ── Download Excel ────────────────────────────────────────────────────────────
  const handleDownload = () => {
    const wb = XLSX.utils.book_new();

    // Sheet PENGATURAN
    const pengRows = [
      ['⚙️  PENGATURAN AKUN — Sesuaikan sebelum mengisi data','','',''],
      ['MODUL','PARAMETER','NILAI','KETERANGAN'],
      ['JOURNAL','Equity Awal Journal ($)', eqAwal,'Saldo awal akun journal'],
      ['JOURNAL','Daily Target ($)', settings.daily_target,'Target profit harian'],
      ['JOURNAL','Max Daily Loss ($)', settings.max_daily_loss,'Batas kerugian harian'],
      ['JOURNAL','Monthly Target ($)', settings.monthly_target,'Target profit bulanan'],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(pengRows), 'PENGATURAN');

    // Sheet JOURNAL
    const ewq = entriesWithEquity();
    const jHeader = ['NO','TANGGAL','PAIR','TIMEFRAME','SETUP','DIRECTION','SESI','HASIL','RR','PNL ($)','EQUITY ($)','POI','FIBO','EMOSI','ALASAN','CHART 1','CHART 2','CHART 3','KETERANGAN'];
    const jRows = ewq.map((e, i) => [
      i + 1, e.tanggal, e.pair, e.timeframe, e.setup, e.direction, e.sesi,
      e.hasil, e.rr ?? '', e.pnl ?? '', e.computedEquity.toFixed(2),
      e.poi, e.fibo, e.emosi, e.alasan, e.chart1_url, e.chart2_url, e.chart3_url, e.keterangan,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([
      ['📈  PTMR TRADING JOURNAL — Menolak Rugi'],
      jHeader,
      ...jRows,
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'JOURNAL');

    // Sheet STATISTIK
    const s = stats();
    const statRows = [
      ['📊 STATISTIK JURNAL TRADING — MENOLAK RUGI'],
      [''],
      ['Total Trade', s.total],
      ['Total PNL ($)', s.totalPnl.toFixed(2)],
      ['Win Rate (%)', s.winRate.toFixed(1)],
      ['Avg RR (TP only)', s.avgRR.toFixed(2)],
      ['Profit Factor', isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'],
      ['Equity Awal ($)', eqAwal],
      ['Equity Akhir ($)', s.equityAkhir.toFixed(2)],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(statRows), 'STATISTIK');

    XLSX.writeFile(wb, `Jurnal_Trading_MenolakRugi_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // ── Import Excel ──────────────────────────────────────────────────────────────
  const [importing, setImporting]   = useState(false);
  const [importMsg, setImportMsg]   = useState('');
  const [showImport, setShowImport] = useState(false);

  const REQUIRED_COLS = ['TANGGAL','PAIR','TIMEFRAME','SETUP','DIRECTION','SESI','HASIL','RR','PNL ($)'];

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true); setImportMsg('');
    try {
      const buf  = await file.arrayBuffer();
      const wb   = XLSX.read(buf, { type: 'array', cellDates: true });
      // Try sheet named JOURNAL first, else first sheet
      const wsName = wb.SheetNames.includes('JOURNAL') ? 'JOURNAL' : wb.SheetNames[0];
      const ws   = wb.Sheets[wsName];

      // ── Auto-detect header row ──────────────────────────────────────────────
      // Some templates have a title row before the real header.
      // Scan up to 5 rows to find the one containing 'TANGGAL'.
      const rawAll: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rawAll.length === 0) throw new Error('Sheet kosong atau tidak terbaca.');

      let headerRowIdx = 0;
      for (let i = 0; i < Math.min(5, rawAll.length); i++) {
        if (rawAll[i].some((cell: any) => String(cell).trim() === 'TANGGAL')) {
          headerRowIdx = i;
          break;
        }
      }

      // Re-read using detected header row index
      const rows: any[] = XLSX.utils.sheet_to_json(ws, {
        defval: '',
        range: headerRowIdx, // 0-based: skip title rows
      });

      if (rows.length === 0) throw new Error('Sheet kosong atau tidak terbaca.');

      // Validate columns
      const cols = Object.keys(rows[0]);
      const missing = REQUIRED_COLS.filter(c => !cols.includes(c));
      if (missing.length) throw new Error(`Kolom tidak sesuai. Kolom yang hilang: ${missing.join(', ')}`);

      // Build payloads
      const payloads = rows
        .filter(r => r['TANGGAL'] && r['PAIR'])
        .map(r => {
          // Handle date: could be Date object or string
          let tgl = '';
          if (r['TANGGAL'] instanceof Date) {
            tgl = r['TANGGAL'].toISOString().split('T')[0];
          } else {
            tgl = String(r['TANGGAL']).trim();
          }
          return {
            member_id:   memberId,
            tanggal:     tgl,
            pair:        String(r['PAIR']        || 'XAUUSD').trim(),
            timeframe:   String(r['TIMEFRAME']   || 'H1').trim(),
            setup:       String(r['SETUP']       || 'Follow Trend BIAS').trim(),
            bias:        String(r['BIAS']        || 'H1').trim(),
            direction:   String(r['DIRECTION']   || 'Buy').trim(),
            sesi:        String(r['SESI']        || 'London').trim(),
            hasil:       normalizeHasil(String(r['HASIL'] || 'Take Profit')),
            rr:          parseFloat(r['RR'])          || null,
            pnl:         parseFloat(r['PNL ($)'])     || null,
            poi:         String(r['POI']         || '').trim(),
            fibo:        String(r['FIBO']        || 'FIBO Entry').trim(),
            emosi:       String(r['EMOSI']       || 'Tenang').trim(),
            alasan:      String(r['ALASAN']      || '').trim(),
            chart1_url:  String(r['CHART 1']     || '').trim(),
            chart2_url:  String(r['CHART 2']     || '').trim(),
            chart3_url:  String(r['CHART 3']     || '').trim(),
            keterangan:  String(r['KETERANGAN']  || '').trim(),
            ...(modeAkun && akunTarget ? { account_id: akunTarget } : {}),
          };
        });

      if (payloads.length === 0) throw new Error('Tidak ada baris data yang valid.');

      const { error } = await supabase.from('trading_journals').insert(payloads);
      if (error) throw error;
      setImportMsg(`✅ Berhasil import ${payloads.length} trade!`);
      setShowImport(false);
      await fetchAll();
    } catch (err: any) {
      setImportMsg('❌ ' + (err.message || 'Gagal import'));
    }
    setImporting(false);
    e.target.value = '';
  };

  // ── Filtered entries ──────────────────────────────────────────────────────────
  const filtered = entriesWithEquity().filter(e =>
    (!filterPair || e.pair === filterPair) &&
    (!filterHasil || e.hasil === filterHasil) &&
    (!filterSetup || (e.setup || '').trim() === filterSetup) &&
    (!filterKelompok || (e.kelompok || '').trim() === filterKelompok) &&
    (!filterKoreksi || !!((e as any).admin_note || '').trim())
  );
  const jmlKoreksi = entries.filter(e => ((e as any).admin_note || '').trim()).length;
  const jmlKoreksiBaru = hitungKoreksiBaru(entries as any, null, seenAwal);
  const evaluasiBaru = !!review?.catatan?.trim() && isKoreksiBaru(review.updated_at, seenAwal);
  const revAkun = pilihan !== SEMUA_AKUN ? reviewAkun?.[pilihan] : undefined;   // evaluasi jurnal yang sedang dibuka
  const adaEvaluasi = (id: string) => !!reviewAkun?.[id]?.catatan?.trim();
  const evaluasiAkunBaru = (id: string) => adaEvaluasi(id) && isKoreksiBaru(reviewAkun![id].updated_at, seenAwal);

  const tampilKolomAkun = modeAkun && pilihan === SEMUA_AKUN && akunList.length > 1;
  const s = stats();
  const monthlyData = monthlyStats();
  // Tampilan gaya "Data Backtest"
  const seri    = seriEquity(entries, eqAwal);
  const dd      = maxDrawdown(entries, eqAwal);
  const expect  = expectancy(entries);
  const impas   = s.avgRR > 0 ? 100 / (1 + s.avgRR) : null;
  const arahData = kelompokkan(entries, arahDari, ['BUY', 'SELL']);
  const perSetup = performaSetup(entries);
  const skip = ringkasSkip(entries);
  // Perbandingan per kelompok selalu pakai kelompok utuh: filter tag hanya memilih kelompok mana yang ditampilkan,
  // tidak membuang cara entry lain di kelompok yang sama.
  const kelompokCocok = useMemo(() => {
    if (!filterTag.length) return entriesAkun;
    const kel = new Set(entries.map(e => (e.kelompok || '').trim()).filter(Boolean));
    return entriesAkun.filter(e => kel.has((e.kelompok || '').trim()));
  }, [entries, entriesAkun, filterTag]);
  const banding = bandingKelompok(kelompokCocok);
  const perCara = bandingCara(kelompokCocok);
  const perTag = performaTag(entries);
  const simTP = TP_SIMULASI.map(x => simulasiTP(entries, x));
  const kelompokOpsi = [...new Set(entriesAkun.map(e => (e.kelompok || '').trim()).filter(Boolean))].sort();
  const beAngka = parseFloat(beX);
  const sim = beAngka > 0 ? simulasiBE(entries, beAngka) : null;
  const setupOpsi = [...new Set([...SETUPS, ...entries.map(e => (e.setup || '').trim()).filter(Boolean)])];
  const jmlBuy  = entries.filter(e => arahDari(e) === 'BUY').length;
  const jmlSell = entries.filter(e => arahDari(e) === 'SELL').length;
  const gainPct = eqAwal ? (s.totalPnl / eqAwal) * 100 : 0;
  const uang = (n: number) => (n >= 0 ? '+' : '-') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });

  if (loading) return (
    <div style={{ color: C.muted, fontFamily: C.mono, fontSize: 12, padding: 40, textAlign: 'center' }}>
      Memuat jurnal...
    </div>
  );

  // Mode lihat: akun sudah ditarik dari publik / dihapus → jangan tampilkan apa pun milik pemiliknya.
  if (tertutup) return (
    <div style={{ fontFamily: C.sans, color: C.text, padding: '0 0 40px' }}>
      <button className="jr-btn" onClick={lihat!.onKembali} style={{ marginBottom: 14, color: C.text, border: `1px solid ${C.border2}`, background: 'rgba(255,255,255,0.04)', padding: '8px 14px', borderRadius: 8, cursor: 'pointer' }}>← Kembali</button>
      <Kosong teks="Jurnal ini sudah tidak dipublikasikan oleh pemiliknya." />
    </div>
  );

  return (
    <div style={{ fontFamily: C.sans, color: C.text, padding: '0 0 40px' }}>
      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ fontFamily: C.mono, color: G.gold, fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>{adm ? '// JURNAL MEMBER' : '// TRADING JOURNAL'}</div>
          <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.3, lineHeight: 1.1 }}>{adm ? lihat!.nama : 'Jurnal Trading SMC'}</div>
          {adm && lihat!.tier && <div style={{ fontSize: 13, color: C.muted, marginTop: 5 }}>{lihat!.tier}</div>}
        </div>
        {adm ? (
          <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
            <button className="jr-btn" onClick={lihat!.onKembali} style={{ color: C.text, borderColor: C.border2, background: 'rgba(255,255,255,0.04)' }}>← Kembali</button>
            <button className="jr-btn" onClick={() => setMenuAdm(v => !v)} aria-label="Menu data jurnal" aria-expanded={menuAdm} title="Export, import, hapus"
              style={{ color: C.text, borderColor: C.border2, background: 'rgba(255,255,255,0.04)' }}>⋯</button>
            {menuAdm && (<>
              <div onClick={() => setMenuAdm(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
              <div className="jr-menu">
                <div style={{ fontSize: 11.5, color: C.muted, padding: '6px 12px 8px', borderBottom: `1px solid ${C.border}`, marginBottom: 4 }}>
                  Berlaku untuk: <b style={{ color: C.text }}>{pilihan === SEMUA_AKUN ? 'Semua akun' : namaAkun(pilihan)}</b>
                </div>
                <button onClick={() => { setMenuAdm(false); handleDownload(); }}><Download size={14} /> Download Excel</button>
                <button onClick={() => { setMenuAdm(false); setShowImport(true); }}><Upload size={14} /> Import Excel{modeAkun && pilihan === SEMUA_AKUN && utamaId ? ` ke ${namaAkun(utamaId)}` : ''}</button>
                <button onClick={() => { setMenuAdm(false); setShowDeleteAll(true); }} disabled={!entriesAkun.length} style={{ color: '#fca5a5' }}><Trash2 size={14} /> Hapus semua trade...</button>
              </div>
            </>)}
          </div>
        ) : ro ? (
          <button className="jr-btn" onClick={lihat!.onKembali} style={{ color: C.text, borderColor: C.border2, background: 'rgba(255,255,255,0.04)' }}>
            ← Kembali
          </button>
        ) : <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="jr-btn" onClick={() => setShowImport(v => !v)} style={{ color: '#93c5fd', borderColor: 'rgba(96,165,250,0.4)', background: 'rgba(59,130,246,0.12)' }}>
            <Upload size={14} /> Import Excel
          </button>
          <button className="jr-btn" onClick={handleDownload} style={{ color: '#4ade80', borderColor: 'rgba(74,222,128,0.4)', background: 'rgba(22,163,74,0.14)' }}>
            <Download size={14} /> Download Excel
          </button>
          <button className="jr-btn" onClick={() => setShowDeleteAll(true)} style={{ color: '#fca5a5', borderColor: 'rgba(248,113,113,0.35)', background: 'rgba(239,68,68,0.1)' }}>
            <Trash2 size={14} /> Hapus Semua
          </button>
        </div>}
      </div>
      {ro && !adm && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.35)', fontSize: 13 }}>
          <span>📖 Jurnal milik <b>{lihat!.nama}</b> · hanya lihat</span>
          <span style={{ color: C.muted, fontSize: 12 }}>Kamu tidak bisa menambah atau mengubah data di jurnal ini.</span>
        </div>
      )}

      {/* ── Admin: evaluasi jurnal yang dibuka + evaluasi keseluruhan member ── */}
      {adm && (
        <div className="jr-eval">
          {modeAkun && pilihan !== SEMUA_AKUN && (
            <EvaluasiAdmin key={pilihan} memberId={pemilikId} akunId={pilihan} judul={`Evaluasi jurnal: ${namaAkun(pilihan)}`} ket="khusus jurnal ini"
              review={revAkun || null} nonaktif={reviewAkun === null} onSimpan={r => setReviewAkun(m => ({ ...(m || {}), [pilihan]: r }))} />
          )}
          <EvaluasiAdmin memberId={pemilikId} judul="Evaluasi keseluruhan" ket="semua jurnal member" review={review} onSimpan={setReview} />
        </div>
      )}

      {/* ── Evaluasi mentor khusus jurnal yang sedang dibuka ── */}
      {!adm && revAkun?.catatan?.trim() && (
        <div data-evaluasi-jurnal style={{ background: '#0a1a0e', border: `1px solid ${evaluasiAkunBaru(pilihan) ? G.gold : '#16a34a44'}`, borderRadius: 10, padding: '16px 18px', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <div style={{ fontFamily: C.mono, color: G.gold, fontSize: 11, letterSpacing: 1, fontWeight: 700 }}>📋 EVALUASI JURNAL: {namaAkun(pilihan)}</div>
            {evaluasiAkunBaru(pilihan) && <span style={{ fontFamily: C.mono, fontSize: 9, background: '#ef4444', color: '#fff', padding: '1px 6px', borderRadius: 3, fontWeight: 700 }}>BARU</span>}
            {revAkun.updated_at && (
              <span style={{ fontFamily: C.mono, fontSize: 9, color: C.muted, marginLeft: 'auto' }}>
                {revAkun.oleh || 'Mentor'} · {new Date(revAkun.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            )}
          </div>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{revAkun.catatan}</div>
          <RiwayatEvaluasi memberId={pemilikId} akunId={pilihan} muat={revAkun.updated_at ? Date.parse(revAkun.updated_at) : 0} />
        </div>
      )}

      {/* ── Evaluasi & koreksi dari mentor ──
          Mode lihat: evaluasi keseluruhan (journal_reviews) per member, bukan per akun → hanya saat akun utama yang dilihat. */}
      {!adm && (!ro || pilihan === utamaId) && (review?.catatan?.trim() || jmlKoreksi > 0) && (
        <div data-evaluasi-member style={{ background: '#0a1a0e', border: `1px solid ${evaluasiBaru ? G.gold : '#16a34a44'}`, borderRadius: 10, padding: '16px 18px', marginBottom: 20 }}>
          {review?.catatan?.trim() && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <div style={{ fontFamily: C.mono, color: G.gold, fontSize: 11, letterSpacing: 1, fontWeight: 700 }}>📋 EVALUASI DARI MENTOR</div>
                {evaluasiBaru && <span style={{ fontFamily: C.mono, fontSize: 9, background: '#ef4444', color: '#fff', padding: '1px 6px', borderRadius: 3, fontWeight: 700 }}>BARU</span>}
                {review.updated_at && (
                  <span style={{ fontFamily: C.mono, fontSize: 9, color: C.muted, marginLeft: 'auto' }}>
                    {review.oleh || 'Mentor'} · {new Date(review.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{review.catatan}</div>
              <RiwayatEvaluasi memberId={pemilikId} muat={review.updated_at ? Date.parse(review.updated_at) : 0} />
            </>
          )}
          {jmlKoreksi > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: review?.catatan?.trim() ? 14 : 0, paddingTop: review?.catatan?.trim() ? 12 : 0, borderTop: review?.catatan?.trim() ? '1px solid #16a34a22' : 'none' }}>
              <span style={{ fontFamily: C.mono, fontSize: 11, color: C.text }}>
                📝 {jmlKoreksi} trade punya catatan mentor
                {jmlKoreksiBaru > 0 && <span style={{ color: '#ef4444', fontWeight: 700 }}> · {jmlKoreksiBaru} baru</span>}
              </span>
              <button onClick={() => { setTab('tabel'); setFilterKoreksi(true); }}
                style={{ fontFamily: C.mono, fontSize: 10, background: G.gold, color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 5, cursor: 'pointer', fontWeight: 700 }}>
                Lihat trade yang dikoreksi ›
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Import Panel ── */}
      {showImport && (
        <div style={{ background: '#0c1a2e', border: '1px solid #1d4ed8', borderRadius: 10, padding: 20, marginBottom: 20 }}>
          <div style={{ fontFamily: C.mono, color: '#60a5fa', fontSize: 11, letterSpacing: 1, marginBottom: 12 }}>// IMPORT DATA DARI EXCEL</div>
          {/* Warning format */}
          <div style={{ background: '#1c1200', border: '1px solid #78350f', borderRadius: 8, padding: '10px 14px', marginBottom: 14 }}>
            <div style={{ fontFamily: C.mono, color: C.warn, fontSize: 11, fontWeight: 700, marginBottom: 6 }}>⚠️ FORMAT WAJIB SESUAI — Kolom yang diperlukan:</div>
            <div style={{ fontFamily: C.mono, color: '#d97706', fontSize: 10, lineHeight: 1.8 }}>
              <span style={{ color: '#ef4444' }}>*Wajib: </span>
              TANGGAL · PAIR · TIMEFRAME · SETUP · DIRECTION · SESI · HASIL · RR · PNL ($)<br/>
              <span style={{ color: C.muted }}>Opsional: </span>
              BIAS · POI · FIBO · EMOSI · ALASAN · CHART 1 · CHART 2 · CHART 3 · KETERANGAN
            </div>
            <div style={{ fontFamily: C.mono, color: C.muted, fontSize: 10, marginTop: 8 }}>
              📌 Gunakan sheet bernama <span style={{ color: '#60a5fa' }}>JOURNAL</span> atau sheet pertama dalam file.<br/>
              📌 Format tanggal: <span style={{ color: '#60a5fa' }}>YYYY-MM-DD</span> (contoh: 2025-01-15)<br/>
              📌 PNL negatif untuk loss (contoh: -50), positif untuk profit (contoh: 150)<br/>
              📌 Download template via tombol <span style={{ color: G.gold }}>DOWNLOAD EXCEL</span> di atas sebagai referensi format.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label style={{ cursor: importing ? 'not-allowed' : 'pointer' }}>
              <input type="file" accept=".xlsx,.xls" onChange={handleImport} disabled={importing}
                style={{ display: 'none' }} />
              <span style={{ fontFamily: C.mono, fontSize: 12, background: importing ? '#1a1a1a' : '#1d4ed8', color: '#fff', padding: '9px 22px', borderRadius: 6, letterSpacing: 1, opacity: importing ? 0.6 : 1, display: 'inline-block' }}>
                {importing ? 'MENGIMPORT...' : '📁 PILIH FILE EXCEL'}
              </span>
            </label>
            {importMsg && (
              <span style={{ fontFamily: C.mono, fontSize: 11, color: importMsg.startsWith('✅') ? C.up : C.down }}>
                {importMsg}
              </span>
            )}
          </div>
        </div>
      )}

      <style>{`
        .jr-kpi { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
        .jr-2a, .jr-2b { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 16px; }
        .jr-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
        .jr-rekor { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
        .jr-hasil { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 10px; }
        .jr-akun { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
        .jr-akun-pil { display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 13px; border-radius: 999px; border: 1px solid var(--mr-border2); background: rgba(255,255,255,0.04); color: var(--mr-text); font-family: "Geist",system-ui,sans-serif; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: all .15s; }
        .jr-akun-pil:hover { border-color: rgba(74,222,128,0.5); }
        .jr-akun-pil.on { background: rgba(22,163,74,0.2); border-color: #4ade80; color: #4ade80; }
        .jr-akun-pil.tambah { border-style: dashed; color: var(--mr-muted); }
        .jr-eval { display: flex; gap: 14px; margin-bottom: 16px; align-items: flex-start; }
        .jr-eval > * { flex: 1 1 0; }
        .jr-menu { position: absolute; right: 0; top: 42px; z-index: 41; min-width: 220px; padding: 6px; border-radius: 12px; background: #10151c; border: 1px solid var(--mr-border2); box-shadow: 0 14px 40px rgba(0,0,0,0.55); }
        .jr-menu button { display: flex; align-items: center; gap: 9px; width: 100%; padding: 10px 12px; border: none; border-radius: 8px; background: transparent; color: var(--mr-text); font-family: "Geist",system-ui,sans-serif; font-size: 13px; text-align: left; cursor: pointer; }
        .jr-menu button:hover:not(:disabled) { background: rgba(255,255,255,0.07); }
        .jr-menu button:disabled { opacity: 0.4; cursor: default; }
        .jr-btn { display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 14px; border-radius: 9px; border: 1px solid; font-family: "Geist",system-ui,sans-serif; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: filter .15s; }
        .jr-btn:hover { filter: brightness(1.2); }
        .jr-tab { flex: 1 0 auto; font-family: "Geist",system-ui,sans-serif; font-size: 12.5px; font-weight: 600; padding: 8px 16px; border-radius: 9px; cursor: pointer; border: 1px solid transparent; background: transparent; color: var(--mr-muted); white-space: nowrap; transition: all .15s; }
        .jr-tab:hover { color: var(--mr-text); background: rgba(255,255,255,0.05); }
        .jr-tab.on { background: var(--mr-gold); color: #fff; box-shadow: 0 4px 14px rgba(22,163,74,0.35); }
        @media (max-width: 1100px) { .jr-hasil { grid-template-columns: repeat(4, minmax(0, 1fr)); } .jr-kpi { grid-template-columns: repeat(3, minmax(0, 1fr)); } .jr-rekor { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (max-width: 860px) { .jr-eval { flex-direction: column; align-items: stretch; } .jr-2a, .jr-2b, .jr-2 { grid-template-columns: minmax(0, 1fr); } }
        @media (max-width: 560px) { .jr-kpi, .jr-rekor, .jr-hasil { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      `}</style>

      {/* ── Pilih akun trading ── */}
      {modeAkun && akunTampil.length > 0 && (
        <div className="jr-akun">
          <span style={{ fontFamily: C.sans, fontSize: 12, fontWeight: 600, color: C.muted, marginRight: 2 }}>Akun:</span>
          {(!ro || adm) && akunList.length > 1 && (
            <button className={`jr-akun-pil${pilihan === SEMUA_AKUN ? ' on' : ''}`} onClick={() => setAkunPilih(SEMUA_AKUN)}>Semua akun{adm && ` (${semuaEntries.length})`}</button>
          )}
          {akunTampil.map(a => (
            <button key={a.id} className={`jr-akun-pil${pilihan === a.id ? ' on' : ''}`} onClick={() => setAkunPilih(a.id)} title={a.utama ? 'Akun utama — dihitung di Peringkat & Kompetisi' : undefined}>
              {a.utama && <span style={{ color: '#fbbf24' }}>★</span>}{a.nama}
              {adm && <span style={{ opacity: 0.75, fontWeight: 500 }}>({jumlahTradeAkun[a.id] || 0})</span>}
              {adm && !a.publik && <span title="Tidak dipublikasikan: hanya member ini dan admin yang bisa melihat">🔒</span>}
              {adaEvaluasi(a.id) && <span title="Ada evaluasi mentor untuk jurnal ini">📋</span>}
              {evaluasiAkunBaru(a.id) && <span style={{ background: '#ef4444', color: '#fff', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 999 }}>BARU</span>}
            </button>
          ))}
          {!ro && <button className="jr-akun-pil tambah" onClick={() => setTab('pengaturan')}>+ Kelola akun</button>}
        </div>
      )}

      {/* ── Filter tag (berlaku untuk semua tab) ── */}
      {(tagOpsi.length > 0 || filterTag.length > 0) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <span style={{ fontFamily: C.mono, fontSize: 10.5, color: C.muted, letterSpacing: 1 }}>FILTER TAG</span>
          {[...tagOpsi, ...filterTag.filter(t => !tagOpsi.includes(t))].map(t => {
            const on = filterTag.includes(t);
            return (
              <button key={t} onClick={() => setFilterTag(f => on ? f.filter(x => x !== t) : [...f, t])}
                style={{ fontFamily: C.mono, fontSize: 10.5, padding: '4px 9px', borderRadius: 999, cursor: 'pointer', border: `1px solid ${on ? G.gold : C.border2}`, background: on ? 'rgba(22,163,74,0.18)' : 'transparent', color: on ? '#4ade80' : C.muted }}>
                {on ? '✓ ' : ''}{t}
              </button>
            );
          })}
          {filterTag.length > 0 && (
            <button onClick={() => setFilterTag([])}
              style={{ fontFamily: C.mono, fontSize: 10.5, padding: '4px 9px', borderRadius: 999, cursor: 'pointer', border: `1px solid ${C.border2}`, background: 'transparent', color: '#f87171' }}>
              ✕ hapus filter ({entries.length} baris)
            </button>
          )}
        </div>
      )}

      {/* ── KPI utama (gaya Data Backtest) ── */}
      <div className="jr-kpi">
        <KartuKpi nilai={String(s.total)} label="Total Trade" sub={`BUY ${jmlBuy} · SELL ${jmlSell}`} warna="#60a5fa" />
        <KartuKpi nilai={s.total ? uang(s.totalPnl) : '—'} label="Net Profit" sub={s.total ? `${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(2)}% dari equity awal` : 'Belum ada trade'} warna={s.totalPnl >= 0 ? '#4ade80' : '#f87171'} />
        <KartuKpi nilai={s.tp + s.sl ? s.winRate.toFixed(1) + '%' : '—'} label="Win Rate" sub={`${s.tp} win / ${s.sl} loss`} warna={impas == null || s.winRate >= impas ? '#4ade80' : '#f87171'} />
        <KartuKpi nilai={isFinite(s.profitFactor) ? (s.profitFactor ? s.profitFactor.toFixed(2) : '—') : '∞'} label="Profit Factor" sub={`Avg RR (TP) ${s.avgRR ? s.avgRR.toFixed(2) : '—'}`} warna={s.profitFactor >= 1 ? '#4ade80' : '#f87171'} />
        <KartuKpi nilai={dd.persen ? dd.persen.toFixed(2) + '%' : '0%'} label="Max Drawdown" sub={dd.nominal ? '$' + dd.nominal.toLocaleString('en-US', { maximumFractionDigits: 2 }) : 'Belum ada penurunan'} warna="#fbbf24" />
        <KartuKpi nilai={s.total ? uang(expect) : '—'} label="Expectancy" sub="rata-rata per trade" warna={expect >= 0 ? '#4ade80' : '#f87171'} />
      </div>

      {/* ── Menu ── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 5, overflowX: 'auto' }}>
        {([
          ['ringkasan', 'Ringkasan'], ['waktu', 'Analisa Waktu'], ['arah', 'Pair & Setup'],
          ['tabel', 'Daftar Trade'], ['input', editId ? '✏️ Edit Trade' : '+ Input Trade'], ['pengaturan', 'Pengaturan'],
        ] as const).filter(([t]) => !ro || (t !== 'input' && t !== 'pengaturan')).map(([t, label]) => (
          <button key={t} className={`jr-tab${tab === t ? ' on' : ''}`} onClick={() => { setTab(t); if (t === 'input' && !editId) { setForm(EMPTY_FORM); setFormAkun(akunTarget || ''); } }}>
            {label}
          </button>
        ))}
      </div>
      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: INPUT */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {tab === 'input' && !ro && (
        <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 24 }}>
          <div style={{ fontFamily: C.mono, color: G.gold, fontSize: 11, letterSpacing: 1, marginBottom: 20 }}>
            {editId ? '// EDIT TRADE' : '// TAMBAH TRADE BARU'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14 }}>

            {modeAkun && akunList.length > 0 && (
              <Field label="AKUN">
                <select value={formAkun || akunTarget || ''} onChange={e => setFormAkun(e.target.value)} style={selectStyle}>
                  {akunList.map(a => <option key={a.id} value={a.id}>{a.utama ? '★ ' : ''}{a.nama}</option>)}
                </select>
              </Field>
            )}
            <Field label="TANGGAL">
              <input type="date" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="PAIR">
              <PairSelector value={form.pair} onChange={v => setForm(f => ({ ...f, pair: v }))} />
            </Field>
            <Field label="TIMEFRAME">
              <select value={form.timeframe} onChange={e => setForm(f => ({ ...f, timeframe: e.target.value }))} style={selectStyle}>
                {TFS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="SETUP">
              <input list="jr-setup-opsi" value={form.setup} placeholder="Pilih atau ketik setup…"
                onChange={e => setForm(f => ({ ...f, setup: e.target.value }))} style={inputStyle} />
              <datalist id="jr-setup-opsi">
                {setupOpsi.map(s => <option key={s} value={s} />)}
              </datalist>
            </Field>
            <Field label="KELOMPOK (1 RANGE / 1 POI)">
              <input list="jr-kelompok" value={form.kelompok} placeholder="mis. M5 5419.37→4996.10"
                onChange={e => setForm(f => ({ ...f, kelompok: e.target.value }))} style={inputStyle} />
              <datalist id="jr-kelompok">
                {kelompokOpsi.map(k => <option key={k} value={k} />)}
              </datalist>
              <div style={{ fontSize: 10.5, color: C.muted, marginTop: 4, lineHeight: 1.4 }}>
                Isi sama untuk semua entry di range/POI yang sama (agresif, deep, konfirmasi) supaya bisa dibandingkan di Ringkasan.
              </div>
            </Field>
            <Field label="TAG (CARA ENTRY & KONTEKS)">
              {[['Cara entry', TAG_CARA], ['Konteks', TAG_KONTEKS], ['Tag lain', [...new Set([...tagOpsi, ...form.tags])].filter(t => !TAG_CARA.includes(t) && !TAG_KONTEKS.includes(t))]].map(([judul, daftar]) => (
                (daftar as string[]).length > 0 && (
                  <div key={judul as string} style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center', marginBottom: 5 }}>
                    <span style={{ fontSize: 10, color: C.muted, width: 62 }}>{judul as string}</span>
                    {(daftar as string[]).map(t => {
                      const on = form.tags.includes(t);
                      return (
                        <button key={t} type="button" onClick={() => setForm(f => ({ ...f, tags: on ? f.tags.filter(x => x !== t) : [...f.tags, t] }))}
                          style={{ fontFamily: C.mono, fontSize: 10.5, padding: '3px 8px', borderRadius: 999, cursor: 'pointer', border: `1px solid ${on ? G.gold : C.border2}`, background: on ? 'rgba(22,163,74,0.18)' : 'transparent', color: on ? '#4ade80' : C.muted }}>
                          {on ? '✓ ' : ''}{t}
                        </button>
                      );
                    })}
                  </div>
                )
              ))}
              <input value={tagBaru} placeholder="Tag lain… (Enter)" onChange={e => setTagBaru(e.target.value)}
                onKeyDown={e => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  const t = tagBaru.trim();
                  if (t && !form.tags.includes(t)) setForm(f => ({ ...f, tags: [...f.tags, t] }));
                  setTagBaru('');
                }} style={{ ...inputStyle, marginTop: 2 }} />
            </Field>
            <Field label="BIAS">
              <select value={form.bias} onChange={e => setForm(f => ({ ...f, bias: e.target.value }))} style={{ ...selectStyle, color: '#60a5fa' }}>
                {BIASES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
            <Field label="DIRECTION">
              <select value={form.direction} onChange={e => setForm(f => ({ ...f, direction: e.target.value }))} style={selectStyle}>
                {DIRS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="SESI">
              <select value={form.sesi} onChange={e => setForm(f => ({ ...f, sesi: e.target.value }))} style={selectStyle}>
                {SESIS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="HASIL">
              <select value={form.hasil} onChange={e => setForm(f => ({ ...f, hasil: e.target.value }))} style={{ ...selectStyle, color: HASIL_COLOR[form.hasil] ?? C.text }}>
                {HASILS.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </Field>
            <Field label="RR RATIO">
              <input type="number" step="0.1" placeholder="1.5 atau -1" value={form.rr} onChange={e => setForm(f => ({ ...f, rr: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="PNL ($)">
              <input type="number" step="0.01" placeholder="+100 atau -50" value={form.pnl} onChange={e => setForm(f => ({ ...f, pnl: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="POI">
              <input type="text" placeholder="OB H4 / FVG M15..." value={form.poi} onChange={e => setForm(f => ({ ...f, poi: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="FIBO">
              <select value={form.fibo} onChange={e => setForm(f => ({ ...f, fibo: e.target.value }))} style={selectStyle}>
                {FIBOS.map(fi => <option key={fi} value={fi}>{fi}</option>)}
              </select>
            </Field>
            <Field label="EMOSI">
              <select value={form.emosi} onChange={e => setForm(f => ({ ...f, emosi: e.target.value }))} style={selectStyle}>
                {EMOSIS.map(em => <option key={em} value={em}>{em}</option>)}
              </select>
            </Field>
          </div>

          <div style={{ marginTop: 14 }}>
            <Field label="ALASAN ENTRY">
              <textarea value={form.alasan} onChange={e => setForm(f => ({ ...f, alasan: e.target.value }))}
                placeholder="Jelaskan setup, konfirmasi, dll..." rows={3}
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }} />
            </Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginTop: 14 }}>
            <Field label="CHART 1 (URL)">
              <input type="url" placeholder="https://..." value={form.chart1_url} onChange={e => setForm(f => ({ ...f, chart1_url: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="CHART 2 (URL)">
              <input type="url" placeholder="https://..." value={form.chart2_url} onChange={e => setForm(f => ({ ...f, chart2_url: e.target.value }))} style={inputStyle} />
            </Field>
            <Field label="CHART 3 (URL)">
              <input type="url" placeholder="https://..." value={form.chart3_url} onChange={e => setForm(f => ({ ...f, chart3_url: e.target.value }))} style={inputStyle} />
            </Field>
          </div>
          <div style={{ marginTop: 14 }}>
            <Field label="KETERANGAN">
              <textarea value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))}
                placeholder="Catatan tambahan..." rows={2}
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }} />
            </Field>
          </div>

          {form.hasil !== 'Running' && (
            <details open={simBuka} onToggle={ev => setSimBuka((ev.currentTarget as HTMLDetailsElement).open)} style={{ marginTop: 14, border: `1px solid ${C.border}`, borderRadius: 8, padding: '10px 14px', background: 'rgba(96,165,250,0.04)' }}>
              <summary style={{ cursor: 'pointer', fontFamily: C.mono, fontSize: 11, color: C.muted, letterSpacing: 1 }}>DATA SIMULASI (OPSIONAL)</summary>
              <div style={{ fontFamily: C.sans, fontSize: 11, color: C.muted, margin: '8px 0 12px', lineHeight: 1.5 }}>
                Untuk evaluasi: setup yang di-skip kalau di-entry hasilnya apa, serta simulasi TP dan Break Even. Running dihitung sampai harga kena SL awal, walaupun TP sudah kena. Trade Break Even baru bisa disimulasikan kalau hasil tanpa geser SL diisi. Tidak dihitung ke equity.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                {HASIL_SKIP.includes(form.hasil) && (<>
                  <Field label="KALAU DI-ENTRY, HASILNYA">
                    <select value={form.hasil_skenario} onChange={e => setForm(f => ({ ...f, hasil_skenario: e.target.value }))} style={{ ...selectStyle, color: HASIL_COLOR[form.hasil_skenario] ?? C.text }}>
                      <option value="">— tidak diisi —</option>
                      {SKENARIOS.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </Field>
                  <Field label="RR SKENARIO">
                    <input type="number" step="0.01" placeholder="3.85 atau -1" value={form.rr_skenario} onChange={e => setForm(f => ({ ...f, rr_skenario: e.target.value }))} style={inputStyle} />
                  </Field>
                </>)}
                {form.hasil === 'Break Even' && (<>
                  <Field label="KALAU SL TIDAK DIGESER, HASILNYA">
                    <select value={form.hasil_skenario} onChange={e => setForm(f => ({ ...f, hasil_skenario: e.target.value }))} style={{ ...selectStyle, color: HASIL_COLOR[form.hasil_skenario] ?? C.text }}>
                      <option value="">— tidak diisi —</option>
                      {SKENARIOS.filter(h => h !== 'Break Even').map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </Field>
                  <Field label="RR KALAU SL TIDAK DIGESER">
                    <input type="number" step="0.01" placeholder="3.85 atau -1" value={form.rr_skenario} onChange={e => setForm(f => ({ ...f, rr_skenario: e.target.value }))} style={inputStyle} />
                  </Field>
                </>)}
                <Field label="RUNNING TERTINGGI (R)">
                  <input type="number" step="0.01" min="0" placeholder="mis. 1.5" value={form.mfe_r} onChange={e => setForm(f => ({ ...f, mfe_r: e.target.value }))} style={inputStyle} />
                </Field>
                <Field label="BALIK KE ENTRY SETELAH RUNNING (R)">
                  <input type="number" step="0.01" min="0" placeholder="0 = tidak pernah balik" value={form.r_balik_entry} onChange={e => setForm(f => ({ ...f, r_balik_entry: e.target.value }))} style={inputStyle} />
                </Field>
              </div>
            </details>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 20, alignItems: 'center' }}>
            <button onClick={handleSave} disabled={saving}
              style={{ fontFamily: C.mono, fontSize: 12, background: G.gold, border: 'none', color: '#fff', padding: '10px 28px', borderRadius: 6, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, letterSpacing: 1 }}>
              {saving ? 'MENYIMPAN...' : editId ? '💾 UPDATE' : '💾 SIMPAN'}
            </button>
            {editId && (
              <button onClick={() => { setEditId(null); setForm(EMPTY_FORM); setTab('tabel'); }}
                style={{ fontFamily: C.mono, fontSize: 12, background: 'transparent', border: `1px solid ${C.border2}`, color: C.muted, padding: '10px 20px', borderRadius: 6, cursor: 'pointer' }}>
                BATAL
              </button>
            )}
            {msg && <span style={{ fontFamily: C.mono, fontSize: 11, color: msg.startsWith('✅') ? C.up : C.down }}>{msg}</span>}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: TABEL */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {tab === 'tabel' && (
        <div>
          {/* Filter */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <select value={filterPair} onChange={e => setFilterPair(e.target.value)}
              style={{ ...selectStyle, width: 'auto', background: C.panel, border: `1px solid ${C.border2}` }}>
              <option value="">Semua Pair</option>
              {PAIR_GROUPS.map(g => (
                <optgroup key={g.group} label={g.group}>
                  {g.pairs.map(p => <option key={p} value={p}>{p}</option>)}
                </optgroup>
              ))}
            </select>
            <select value={filterHasil} onChange={e => setFilterHasil(e.target.value)}
              style={{ ...selectStyle, width: 'auto', background: C.panel, border: `1px solid ${C.border2}` }}>
              <option value="">Semua Hasil</option>
              {HASILS.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            <select value={filterSetup} onChange={e => setFilterSetup(e.target.value)}
              style={{ ...selectStyle, width: 'auto', background: C.panel, border: `1px solid ${C.border2}` }}>
              <option value="">Semua Setup</option>
              {setupOpsi.filter(x => entries.some(e => (e.setup || '').trim() === x)).map(x => <option key={x} value={x}>{x}</option>)}
            </select>
            {(kelompokOpsi.length > 0 || filterKelompok) && (
              <select value={filterKelompok} onChange={e => setFilterKelompok(e.target.value)}
                style={{ ...selectStyle, width: 'auto', maxWidth: 240, background: C.panel, border: `1px solid ${filterKelompok ? G.gold : C.border2}` }}>
                <option value="">Semua Kelompok</option>
                {[...kelompokOpsi, ...(filterKelompok && !kelompokOpsi.includes(filterKelompok) ? [filterKelompok] : [])].map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            )}
            {jmlKoreksi > 0 && (
              <button onClick={() => setFilterKoreksi(v => !v)}
                style={{ fontFamily: C.mono, fontSize: 11, background: filterKoreksi ? '#052e16' : C.panel, border: `1px solid ${filterKoreksi ? G.gold : C.border2}`, color: filterKoreksi ? G.gold : C.muted, padding: '6px 12px', borderRadius: 6, cursor: 'pointer' }}>
                📝 {filterKoreksi ? 'Hanya yang dikoreksi ✓' : 'Hanya yang dikoreksi'}
              </button>
            )}
            <span style={{ fontFamily: C.mono, color: C.muted, fontSize: 11, alignSelf: 'center' }}>
              {filtered.length} trade
            </span>
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted, fontFamily: C.mono, fontSize: 12 }}>
              Belum ada data jurnal.<br/>
              {!ro && <span style={{ color: G.gold, cursor: 'pointer' }} onClick={() => setTab('input')}>+ Tambah trade pertama</span>}
            </div>
          ) : (
            <div ref={refTabel} style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 11 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                    {['','NO','TGL', ...(tampilKolomAkun ? ['AKUN'] : []),'PAIR','TF','SETUP','DIR','SESI','HASIL','RR','PNL ($)','EQUITY ($)','EMOSI','CATATAN','KOREKSI',''].map((h, hi) => (
                      <th key={hi} style={{ padding: '8px 10px', textAlign: 'left', color: C.dim, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e, i) => {
                    const buka = bukaId === e.id;
                    const catatan = (e.alasan || e.keterangan || '').trim();
                    const charts = [e.chart1_url, e.chart2_url, e.chart3_url].filter(u => (u || '').trim());
                    return (<React.Fragment key={e.id}>
                    <tr style={{ borderBottom: buka ? 'none' : `1px solid ${C.border}`, transition: 'background .15s', cursor: 'pointer', background: buka ? 'rgba(255,255,255,0.04)' : 'transparent' }}
                      onClick={() => setBukaId(buka ? null : e.id)}
                      onMouseEnter={ev => { if (!buka) ev.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                      onMouseLeave={ev => { if (!buka) ev.currentTarget.style.background = 'transparent'; }}>
                      <td style={{ padding: '8px 4px 8px 10px', color: G.gold, fontSize: 10 }}>{buka ? '▾' : '▸'}</td>
                      <td style={{ padding: '8px 10px', color: C.muted }}>{filtered.length - i}</td>
                      <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{e.tanggal}</td>
                      {tampilKolomAkun && <td style={{ padding: '8px 10px', whiteSpace: 'nowrap', color: C.text }}>{namaAkun(e.account_id)}</td>}
                      <td style={{ padding: '8px 10px', color: G.gold, fontWeight: 700 }}>{e.pair}</td>
                      <td style={{ padding: '8px 10px', color: C.muted }}>{e.timeframe}</td>
                      <td style={{ padding: '8px 10px' }}>
                        {e.setup}
                        {(e.kelompok || '').trim() && (
                          <div title="Klik untuk lihat semua entry di kelompok ini"
                            onClick={ev => { ev.stopPropagation(); setFilterKelompok((e.kelompok || '').trim()); }}
                            style={{ fontFamily: C.mono, fontSize: 9.5, marginTop: 2, color: '#93c5fd', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                            ▦ {(e.kelompok || '').trim()}
                          </div>
                        )}
                        {(e.tags || []).length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 3, maxWidth: 220 }}>
                            {(e.tags || []).map(t => (
                              <span key={t} style={{ fontFamily: C.mono, fontSize: 9, padding: '1px 5px', borderRadius: 999, border: `1px solid ${C.border2}`, color: C.muted, whiteSpace: 'nowrap' }}>{t}</span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '8px 10px', color: e.direction === 'Buy' ? C.up : C.down, fontWeight: 700 }}>{e.direction}</td>
                      <td style={{ padding: '8px 10px', color: C.muted }}>{e.sesi}</td>
                      <td style={{ padding: '8px 10px' }}>
                        <span style={{ color: HASIL_COLOR[e.hasil] ?? C.text, fontWeight: 600 }}>{e.hasil}</span>
                        {HASIL_SKIP.includes(e.hasil) && e.hasil_skenario && (
                          <div title="Hasil kalau setup ini di-entry — tidak dihitung ke equity"
                            style={{ fontSize: 9.5, marginTop: 2, whiteSpace: 'nowrap', color: HASIL_COLOR[e.hasil_skenario] ?? C.muted, opacity: 0.85 }}>
                            Skenario: {labelSkenario(e)}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '8px 10px', color: C.warn }}>{e.rr ?? '—'}</td>
                      <td style={{ padding: '8px 10px', color: (e.pnl ?? 0) >= 0 ? C.up : C.down, fontWeight: 600 }}>
                        {e.pnl != null ? (e.pnl >= 0 ? '+' : '') + e.pnl.toFixed(2) : '—'}
                      </td>
                      <td style={{ padding: '8px 10px' }}>${e.computedEquity.toFixed(0)}</td>
                      <td style={{ padding: '8px 10px', color: C.muted }}>{e.emosi}</td>
                      <td style={{ padding: '8px 10px', maxWidth: 260, color: catatan ? C.text : C.dim }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: C.sans, fontSize: 11.5 }}>
                          {charts.length > 0 && <span style={{ color: '#60a5fa', marginRight: 6 }}>🖼 {charts.length}</span>}{catatan || '—'}
                        </div>
                      </td>
                      {/* Admin note */}
                      <td style={{ padding: '8px 10px', minWidth: 200 }}>
                        {(e as any).admin_note ? (
                          <div style={{ background: '#0a1a0e', border: '1px solid #16a34a44', borderRadius: 6, padding: '6px 10px' }}>
                            <div style={{ fontFamily: C.mono, fontSize: 8, color: G.gold, letterSpacing: 1, marginBottom: 3 }}>
                              📝 KOREKSI MENTOR
                              {isKoreksiBaru((e as any).admin_note_at, seenAwal) && <span style={{ marginLeft: 6, background: '#ef4444', color: '#fff', padding: '0 4px', borderRadius: 3 }}>BARU</span>}
                            </div>
                            <div style={{ fontSize: 11, color: C.text, lineHeight: 1.5 }}>{(e as any).admin_note}</div>
                            {(e as any).admin_note_at && <div style={{ fontFamily: C.mono, fontSize: 8, color: C.muted, marginTop: 3 }}>{new Date((e as any).admin_note_at).toLocaleDateString('id-ID')}</div>}
                          </div>
                        ) : adm ? (
                          <span style={{ fontFamily: C.sans, fontSize: 12, fontWeight: 600, color: '#4ade80', border: '1px solid rgba(74,222,128,0.35)', borderRadius: 7, padding: '4px 10px', whiteSpace: 'nowrap' }}>+ Koreksi</span>
                        ) : <span style={{ color: C.dim, fontSize: 10 }}>—</span>}
                      </td>
                      <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }} onClick={ev => ev.stopPropagation()}>
                        {!ro && HASIL_SKIP.includes(e.hasil) && e.hasil_skenario && (
                          <button onClick={() => handleJadikanEntry(e)} title="Pindahkan hasil skenario jadi hasil sebenarnya (dihitung ke equity setelah disimpan)"
                            style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.4)', color: '#60a5fa', padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 10, marginRight: 4 }}>
                            Jadikan Entry
                          </button>
                        )}
                        {!ro && <><button onClick={() => handleEdit(e)}
                          style={{ background: 'transparent', border: `1px solid ${C.border2}`, color: C.muted, padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 10, marginRight: 4 }}>
                          Edit
                        </button>
                        <button onClick={() => setDeleteId(e.id)}
                          style={{ background: 'transparent', border: `1px solid #7f1d1d`, color: '#ef4444', padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 10 }}>
                          Hapus
                        </button></>}
                      </td>
                    </tr>
                    {buka && (
                      <tr style={{ borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.04)' }}>
                        <td colSpan={99} style={{ padding: 0 }}>
                          <div style={{ position: 'sticky', left: 0, boxSizing: 'border-box', width: lebarTabel || '100%', padding: '4px 16px 16px 32px' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10, fontFamily: C.mono, fontSize: 10.5 }}>
                            {[['BIAS', e.bias], ['POI', e.poi], ['FIBO', e.fibo], ['R', ['Take Profit','Stop Loss','SL Profit','Break Even'].includes(e.hasil) ? (rDari(e) >= 0 ? '+' : '') + rDari(e) + 'R' : '']].filter(([, v]) => (v || '').toString().trim()).map(([k, v]) => (
                              <span key={k} style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${C.border}`, borderRadius: 999, padding: '3px 10px', color: C.text }}>
                                <span style={{ color: C.dim }}>{k}</span> {v}
                              </span>
                            ))}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                            {[['ALASAN ENTRY', e.alasan], ['KETERANGAN', e.keterangan]].map(([k, v]) => (
                              <div key={k} style={{ background: 'rgba(0,0,0,0.25)', border: `1px solid ${C.border}`, borderRadius: 8, padding: '10px 12px' }}>
                                <div style={{ fontFamily: C.mono, fontSize: 9, color: G.gold, letterSpacing: 1, marginBottom: 5 }}>{k}</div>
                                <div style={{ fontFamily: C.sans, fontSize: 12.5, lineHeight: 1.6, color: v ? C.text : C.dim, whiteSpace: 'pre-wrap' }}>{v ? <TeksLink teks={v} /> : 'Belum diisi.'}</div>
                              </div>
                            ))}
                          </div>
                          {adm && (
                            <KoreksiAdmin key={e.id} tradeId={e.id} nilai={(e as any).admin_note || ''}
                              onSimpan={n => setEntries(l => l.map(x => (x.id === e.id ? { ...x, ...n } as JurnalEntry : x)))} />
                          )}
                          {charts.length > 0 && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginTop: 12 }}>
                              {charts.map((u, ci) => (
                                <a key={ci} href={u} target="_blank" rel="noreferrer" style={{ display: 'block', textDecoration: 'none', border: `1px solid ${C.border}`, borderRadius: 8, overflow: 'hidden', background: 'rgba(0,0,0,0.3)' }}>
                                  <img src={gambarChart(u)} alt={`Chart ${ci + 1}`} loading="lazy" style={{ width: '100%', display: 'block', aspectRatio: '16/9', objectFit: 'cover' }}
                                    onError={ev => { (ev.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                                  <div style={{ fontFamily: C.mono, fontSize: 10, color: '#60a5fa', padding: '6px 10px' }}>Chart {ci + 1} ↗</div>
                                </a>
                              ))}
                            </div>
                          )}
                          </div>
                        </td>
                      </tr>
                    )}
                    </React.Fragment>);
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: STATISTIK */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ══ TAB: RINGKASAN ══ */}
      {tab === 'ringkasan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="jr-2a">
            <Panel judul="Win Rate vs Impas" sub={impas != null ? 'Garis putih = win rate minimal supaya impas sesuai rata-rata RR (TP).' : 'Isi RR di trade TP untuk melihat batas impas.'}>
              <GaugeWinRate winRate={s.tp + s.sl ? s.winRate : 0} impas={impas} menang={s.tp} kalah={s.sl} />
            </Panel>
            <Panel judul="Pertumbuhan Equity" sub={`Equity setelah tiap trade, mulai dari $${eqAwal.toLocaleString('en-US')}.`}
              kanan={seri.length > 0 ? (
                <span style={{ fontFamily: C.mono, fontSize: 11.5, padding: '4px 12px', borderRadius: 999, background: s.totalPnl >= 0 ? 'rgba(74,222,128,0.14)' : 'rgba(248,113,113,0.14)', color: s.totalPnl >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>
                  Akhir ${s.equityAkhir.toLocaleString('en-US', { maximumFractionDigits: 2 })} · {gainPct >= 0 ? '+' : ''}{gainPct.toFixed(2)}%
                </span>
              ) : undefined}>
              <GrafikEquity seri={seri} equityAwal={eqAwal} />
            </Panel>
          </div>
          <SimulasiModal key={pilihan} entries={entries} modalAwal={eqAwal} />
          <Panel judul="Performa per Setup" sub={`Mana setup yang profit dan mana yang belum. R: TP = +RR, SL = −1R. Status dilihat dari rata-rata R, bukan win rate, dan muncul setelah ${MIN_SAMPEL_SETUP} trade. Klik baris untuk melihat trade-nya.`}>
            {perSetup.length === 0 ? <Kosong teks="Belum ada trade." /> : (() => {
              const maksR = Math.max(...perSetup.map(g => Math.abs(g.totalR)), 1);
              const STATUS = {
                berhasil: { teks: '✅ Profit',         warna: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
                gagal:    { teks: '❌ Belum profit',   warna: '#f87171', bg: 'rgba(248,113,113,0.12)' },
                sampel:   { teks: '⏳ Sampel kurang',   warna: '#94A3B8', bg: 'rgba(148,163,184,0.12)' },
              } as const;
              return (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                        {['Setup','Trade','TP','SL','Win Rate','Total R','Rata-rata R','Net Profit','Status'].map(h => (
                          <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {perSetup.map(g => {
                        const st = STATUS[g.status];
                        const warnaR = g.totalR >= 0 ? '#4ade80' : '#f87171';
                        return (
                          <tr key={g.kunci} title="Lihat trade setup ini" style={{ borderBottom: `1px solid ${C.border}`, cursor: 'pointer' }}
                            onClick={() => { setFilterSetup(g.kunci === 'Tanpa setup' ? '' : g.kunci); setTab('tabel'); }}
                            onMouseEnter={ev => (ev.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                            onMouseLeave={ev => (ev.currentTarget.style.background = 'transparent')}>
                            <td style={{ padding: '9px 10px', fontFamily: C.sans, fontWeight: 600, minWidth: 180 }}>
                              {g.kunci}
                              <div style={{ height: 5, marginTop: 5, background: 'rgba(255,255,255,0.07)', borderRadius: 3, overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${(Math.abs(g.totalR) / maksR) * 100}%`, background: warnaR, borderRadius: 3 }} />
                              </div>
                            </td>
                            <td style={{ padding: '9px 10px' }}>{g.trade}</td>
                            <td style={{ padding: '9px 10px', color: '#4ade80' }}>{g.tp}</td>
                            <td style={{ padding: '9px 10px', color: '#f87171' }}>{g.sl}</td>
                            <td style={{ padding: '9px 10px', color: g.winRate >= 50 ? '#4ade80' : '#f87171' }}>{g.tp + g.sl ? g.winRate.toFixed(0) + '%' : '—'}</td>
                            <td style={{ padding: '9px 10px', color: warnaR, fontWeight: 700 }}>{g.totalR >= 0 ? '+' : ''}{g.totalR}R</td>
                            <td style={{ padding: '9px 10px', color: g.rataR >= 0 ? '#4ade80' : '#f87171' }}>{g.rataR >= 0 ? '+' : ''}{g.rataR.toFixed(2)}R</td>
                            <td style={{ padding: '9px 10px', color: g.pnl >= 0 ? '#4ade80' : '#f87171' }}>{uang(g.pnl)}</td>
                            <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                              <span style={{ fontFamily: C.sans, fontSize: 11, fontWeight: 600, color: st.warna, background: st.bg, padding: '3px 10px', borderRadius: 999 }}>{st.teks}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </Panel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {banding.kelompok.length > 0 && (
              <Panel judul="Perbandingan cara entry per kelompok" sub="Entry di range/POI yang sama. Skip dihitung dari hasil skenario (kalau diambil).">
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                        {['Cara entry','Kelompok','Trade','TP/SL','Win Rate','Total R','Skip (R kalau diambil)'].map(h => (
                          <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {banding.cara.map(c => (
                        <tr key={c.cara} style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td style={{ padding: '9px 10px', fontFamily: C.sans, minWidth: 160 }}>{c.cara}</td>
                          <td style={{ padding: '9px 10px' }}>{c.kelompok}</td>
                          <td style={{ padding: '9px 10px' }}>{c.trade}</td>
                          <td style={{ padding: '9px 10px' }}><span style={{ color: '#4ade80' }}>{c.tp}</span>/<span style={{ color: '#f87171' }}>{c.sl}</span></td>
                          <td style={{ padding: '9px 10px', color: c.winRate >= 50 ? '#4ade80' : '#f87171' }}>{c.tp + c.sl ? c.winRate.toFixed(0) + '%' : '—'}</td>
                          <td style={{ padding: '9px 10px', color: c.totalR >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>{c.trade ? (c.totalR >= 0 ? '+' : '') + c.totalR + 'R' : '—'}</td>
                          <td style={{ padding: '9px 10px', color: C.muted }}>{c.skip ? `${c.skip}× (${c.rSkenario >= 0 ? '+' : ''}${c.rSkenario}R)` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {perCara.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ fontFamily: C.sans, fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Kalau cuma pakai 1 cara</div>
                    <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.muted, marginBottom: 8 }}>Dari tag cara entry. Kelompok tempat cara itu tidak terbentuk dihitung 0R. "Terbaik" = R paling besar di kelompok yang punya 2 cara atau lebih (seri dihitung semua).</div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                        <thead>
                          <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                            {['Cara entry','Terbentuk di','Total R','Terbaik','Trade / skip'].map(h => (
                              <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {perCara.map(c => (
                            <tr key={c.cara} style={{ borderBottom: `1px solid ${C.border}` }}>
                              <td style={{ padding: '9px 10px', fontFamily: C.sans }}>{c.cara}</td>
                              <td style={{ padding: '9px 10px' }}>{c.kelompok} kelompok</td>
                              <td style={{ padding: '9px 10px', color: c.totalR >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>{c.totalR >= 0 ? '+' : ''}{c.totalR}R</td>
                              <td style={{ padding: '9px 10px' }}>{c.dibandingkan ? `${c.menang} dari ${c.dibandingkan}` : '—'}</td>
                              <td style={{ padding: '9px 10px', color: C.muted }}>{c.trade} / {c.skip}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                  {(semuaKelompok ? banding.kelompok : banding.kelompok.slice(0, 15)).map(g => (
                    <div key={g.kelompok} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px' }}>
                      <div onClick={() => { setFilterKelompok(g.kelompok); setTab('tabel'); }} title="Lihat entry di kelompok ini"
                        style={{ fontFamily: C.mono, fontSize: 11.5, color: '#93c5fd', cursor: 'pointer', marginBottom: 6 }}>
                        ▦ {g.kelompok} <span style={{ color: C.muted }}>· {g.tanggal}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {g.baris.map((b, i) => {
                          const warna = b.hasil === 'Take Profit' ? '#4ade80' : b.hasil === 'Stop Loss' ? '#f87171' : C.muted;
                          const hasilTeks = b.hasil === 'Take Profit' ? `TP +${b.r}R` : b.hasil === 'Stop Loss' ? `SL ${b.r}R` : b.hasil;
                          return (
                            <span key={i} style={{ fontFamily: C.mono, fontSize: 10.5, padding: '3px 8px', borderRadius: 6, border: `1px ${b.skip ? 'dashed' : 'solid'} ${warna}`, color: warna, opacity: b.skip ? 0.8 : 1 }}>
                              {b.cara}: {b.skip ? `skip (${hasilTeks})` : hasilTeks}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {banding.kelompok.length > 15 && (
                    <button onClick={() => setSemuaKelompok(v => !v)}
                      style={{ alignSelf: 'flex-start', fontFamily: C.mono, fontSize: 11, background: C.panel, border: `1px solid ${C.border2}`, color: C.muted, padding: '6px 12px', borderRadius: 6, cursor: 'pointer' }}>
                      {semuaKelompok ? 'Tampilkan 15 terbaru' : `Lihat semua (${banding.kelompok.length})`}
                    </button>
                  )}
                </div>
              </Panel>
            )}
            <Panel judul="Setup yang Di-skip" sub="Baris No Entry / Miss Entry yang diisi hasil skenarionya. Tidak dihitung ke equity.">
              {skip.total.jumlah === 0 ? <Kosong teks="Belum ada setup skip dengan hasil skenario. Isi di form: Data simulasi → Kalau di-entry, hasilnya." /> : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                        {['Alasan skip','Jumlah','TP','SL','Win Rate','Total R kalau diambil'].map(h => (
                          <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...skip.grup, skip.total].map((g, i, arr) => {
                        const tot = i === arr.length - 1;
                        return (
                          <tr key={(tot ? '_' : '') + g.kunci} style={{ borderBottom: `1px solid ${C.border}`, background: tot ? 'rgba(255,255,255,0.04)' : 'transparent', fontWeight: tot ? 700 : 400 }}>
                            <td style={{ padding: '9px 10px', fontFamily: C.sans, minWidth: 160 }}>{tot ? 'Kalau semua skip diambil' : g.kunci}</td>
                            <td style={{ padding: '9px 10px' }}>{g.jumlah}</td>
                            <td style={{ padding: '9px 10px', color: '#4ade80' }}>{g.tp}</td>
                            <td style={{ padding: '9px 10px', color: '#f87171' }}>{g.sl}</td>
                            <td style={{ padding: '9px 10px', color: g.winRate >= 50 ? '#4ade80' : '#f87171' }}>{g.tp + g.sl ? g.winRate.toFixed(0) + '%' : '—'}</td>
                            <td style={{ padding: '9px 10px', color: g.totalR >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>{g.totalR >= 0 ? '+' : ''}{g.totalR}R</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <Panel judul="Simulasi Break Even" sub="SL dipindah ke harga entry saat harga sudah jalan X R. Butuh isian running di Data simulasi.">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, fontFamily: C.sans, fontSize: 12.5 }}>
                <span style={{ color: C.muted }}>BE di</span>
                <input type="number" step="0.1" min="0" placeholder="1" value={beX} onChange={e => setBeX(e.target.value)} style={{ ...inputStyle, width: 90 }} />
                <span style={{ color: C.muted }}>R</span>
              </div>
              {!sim ? <Kosong teks="Isi angka BE (mis. 1) untuk membandingkan hasil asli dengan hasil kalau pakai BE." /> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontFamily: C.mono, fontSize: 12.5 }}>
                  {[
                    ['Total R', `${sim.rAsli >= 0 ? '+' : ''}${sim.rAsli}R`, `${sim.rTanpaBE >= 0 ? '+' : ''}${sim.rTanpaBE}R`, `${sim.rBE >= 0 ? '+' : ''}${sim.rBE}R`, sim.rBE - sim.rTanpaBE],
                    ['Win rate', `${sim.wrAsli.toFixed(0)}%`, `${sim.wrTanpaBE.toFixed(0)}%`, `${sim.wrBE.toFixed(0)}%`, sim.wrBE - sim.wrTanpaBE],
                  ].map(([label, asli, polos, be, selisih]) => (
                    <div key={label as string} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px 10px' }}>
                      <span style={{ color: C.muted, fontFamily: C.sans, gridColumn: '1 / -1' }}>{label}</span>
                      {([['Asli', asli, C.text], ['Tanpa BE', polos, C.text], ['Pakai BE', be, (selisih as number) >= 0 ? '#4ade80' : '#f87171']] as [string, string, string][]).map(([nama, nilai, warna]) => (
                        <span key={nama}><span style={{ display: 'block', fontSize: 11, color: C.muted }}>{nama}</span><b style={{ color: warna }}>{nilai}</b></span>
                      ))}
                    </div>
                  ))}
                  <div style={{ fontFamily: C.sans, fontSize: 12, color: C.muted, lineHeight: 1.6, borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
                    Dari {sim.trade} trade: <b style={{ color: '#4ade80' }}>{sim.slKeBE}</b> SL jadi BE (terselamatkan), <b style={{ color: '#f87171' }}>{sim.tpKeBE}</b> TP jadi BE (TP hilang).
                    {sim.tanpaData > 0 && <> {sim.tanpaData} trade belum lengkap data simulasinya, dihitung sesuai hasil asli.</>}
                  </div>
                </div>
              )}
            </Panel>
            <Panel judul="Simulasi TP" sub="Kalau TP dipasang tetap di X R (bukan next BOS). Pakai data running tertinggi (mfe). Trade yang sudah ditutup sebelum X tidak bisa diketahui.">
              {simTP[0].trade === 0 ? <Kosong teks="Belum ada trade." /> : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                        {['TP di','Menang','Win Rate','Total R','Asli (trade sama)','Tak diketahui'].map(h => (
                          <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '9px 10px', fontFamily: C.sans, fontWeight: 700 }}>Asli</td>
                        <td style={{ padding: '9px 10px' }}>{s.tp}</td>
                        <td style={{ padding: '9px 10px' }}>{s.tp + s.sl ? s.winRate.toFixed(0) + '%' : '—'}</td>
                        <td style={{ padding: '9px 10px', color: simTP[0].rAsli >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>{simTP[0].rAsli >= 0 ? '+' : ''}{simTP[0].rAsli}R</td>
                        <td style={{ padding: '9px 10px', color: C.muted }}>—</td>
                        <td style={{ padding: '9px 10px', color: C.muted }}>—</td>
                      </tr>
                      {simTP.map(h => (
                        <tr key={h.x} style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td style={{ padding: '9px 10px', fontFamily: C.sans }}>{h.x}R</td>
                          <td style={{ padding: '9px 10px' }}>{h.menang}</td>
                          <td style={{ padding: '9px 10px', color: h.wrSim >= 50 ? '#4ade80' : '#f87171' }}>{h.trade - h.takDiketahui ? h.wrSim.toFixed(0) + '%' : '—'}</td>
                          <td style={{ padding: '9px 10px', color: h.rSim >= h.rAsliSama ? '#4ade80' : '#f87171', fontWeight: 700 }}>{h.rSim >= 0 ? '+' : ''}{h.rSim}R</td>
                          <td style={{ padding: '9px 10px', color: C.muted }}>{h.rAsliSama >= 0 ? '+' : ''}{h.rAsliSama}R</td>
                          <td style={{ padding: '9px 10px', color: C.muted }}>{h.takDiketahui || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            {perTag.length > 0 && (
              <Panel judul="Performa per tag" sub="Satu trade bisa masuk ke beberapa tag. Klik tag di atas (Filter tag) untuk memotong semua angka.">
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                        {['Tag','Trade','TP/SL','Win Rate','Total R','Rata-rata R'].map(h => (
                          <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {perTag.map(g => (
                        <tr key={g.kunci} style={{ borderBottom: `1px solid ${C.border}`, cursor: 'pointer' }}
                          onClick={() => setFilterTag(f => f.includes(g.kunci) ? f : [...f, g.kunci])}>
                          <td style={{ padding: '9px 10px', fontFamily: C.sans }}>{g.kunci}</td>
                          <td style={{ padding: '9px 10px' }}>{g.trade}</td>
                          <td style={{ padding: '9px 10px' }}><span style={{ color: '#4ade80' }}>{g.tp}</span>/<span style={{ color: '#f87171' }}>{g.sl}</span></td>
                          <td style={{ padding: '9px 10px', color: g.winRate >= 50 ? '#4ade80' : '#f87171' }}>{g.tp + g.sl ? g.winRate.toFixed(0) + '%' : '—'}</td>
                          <td style={{ padding: '9px 10px', color: g.totalR >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>{g.totalR >= 0 ? '+' : ''}{g.totalR}R</td>
                          <td style={{ padding: '9px 10px' }}>{g.rataR}R</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}
          </div>
          <div className="jr-2b">
            <Panel judul="Net Profit BUY vs SELL" sub="Semua trade yang tercatat.">
              <BatangProfit data={arahData} />
            </Panel>
            <Panel judul="Drawdown" sub="Jarak equity dari puncak tertingginya (per trade).">
              <GrafikDrawdown seri={seri} />
            </Panel>
          </div>
          <Panel judul="Streak & Rekor" sub="Trade terbaik, terburuk, dan beruntun.">
            <div className="jr-rekor">
              <KartuKpi nilai={s.bestTrade > 0 ? uang(s.bestTrade) : '—'} label="Profit Terbesar" sub="trade terbaik" warna="#4ade80" />
              <KartuKpi nilai={s.worstTrade < 0 ? uang(s.worstTrade) : '—'} label="Loss Terbesar" sub="trade terburuk" warna="#f87171" />
              <KartuKpi nilai={s.total ? String(s.winStreak) : '—'} label="Win Streak" sub="menang beruntun" warna="#4ade80" />
              <KartuKpi nilai={s.total ? String(s.loseStreak) : '—'} label="Lose Streak" sub="kalah beruntun" warna="#f87171" />
              <KartuKpi nilai={s.totalPnl > 0 ? s.consistencyScore.toFixed(1) + '%' : '—'} label="Konsistensi"
                sub={s.totalPnl <= 0 ? 'butuh total profit' : s.consistencyScore < 30 ? '✅ konsisten' : s.consistencyScore < 50 ? '⚠️ cukup' : '❌ bertumpu di 1 hari'}
                warna={s.totalPnl <= 0 ? '#94A3B8' : s.consistencyScore < 30 ? '#4ade80' : s.consistencyScore < 50 ? '#fbbf24' : '#f87171'} />
            </div>
          </Panel>
          <Panel judul="Breakdown Hasil" sub="Jumlah dan net profit per hasil trade.">
            <div className="jr-hasil">
              {HASILS.map(h => {
                const list = entries.filter(e => e.hasil === h);
                const pnl = list.reduce((a, e) => a + (e.pnl ?? 0), 0);
                return (
                  <div key={h} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${C.border}`, borderLeft: `3px solid ${HASIL_COLOR[h]}`, borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ color: HASIL_COLOR[h], fontSize: 11, fontFamily: C.sans, fontWeight: 600, marginBottom: 4 }}>{h}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, fontFamily: C.mono }}>{list.length}</div>
                    <div style={{ color: C.muted, fontSize: 10.5, fontFamily: C.mono }}>{entries.length ? ((list.length / entries.length) * 100).toFixed(0) : 0}% · {pnl >= 0 ? '+' : '-'}${Math.abs(pnl).toFixed(0)}</div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      )}

      {/* ══ TAB: ANALISA WAKTU ══ */}
      {tab === 'waktu' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="jr-2">
            <Panel judul="Per Sesi" sub="Net profit dan win rate tiap sesi.">
              <BarisKelompok data={kelompokkan(entries, e => e.sesi, SESIS)} />
            </Panel>
            <Panel judul="Per Hari" sub="Hari mana yang paling menguntungkan.">
              <BarisKelompok data={kelompokkan(entries, e => hariDari(e.tanggal), [...NAMA_HARI.slice(1), NAMA_HARI[0]])} />
            </Panel>
          </div>
          <Panel judul="Per Bulan" sub="Ringkasan performa tiap bulan.">
            {monthlyData.length === 0 ? <Kosong teks="Belum ada data." /> : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: C.mono, fontSize: 12 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                      {['Bulan','Trade','TP','SL','Win Rate','Net Profit','Avg RR','Terbaik','Terburuk'].map(h => (
                        <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: C.muted, fontFamily: C.sans, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.map(([month, d]) => {
                      const wr = d.tp + d.sl ? (d.tp / (d.tp + d.sl)) * 100 : 0;
                      const [yr, mo] = month.split('-');
                      const label = new Date(parseInt(yr), parseInt(mo) - 1).toLocaleString('id-ID', { month: 'long', year: 'numeric' });
                      return (
                        <tr key={month} style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td style={{ padding: '8px 12px', whiteSpace: 'nowrap', fontFamily: C.sans, fontWeight: 600 }}>{label}</td>
                          <td style={{ padding: '8px 12px' }}>{d.trade}</td>
                          <td style={{ padding: '8px 12px', color: '#4ade80' }}>{d.tp}</td>
                          <td style={{ padding: '8px 12px', color: '#f87171' }}>{d.sl}</td>
                          <td style={{ padding: '8px 12px', color: wr >= 50 ? '#4ade80' : '#f87171' }}>{wr.toFixed(1)}%</td>
                          <td style={{ padding: '8px 12px', color: d.pnl >= 0 ? '#4ade80' : '#f87171', fontWeight: 700 }}>{uang(d.pnl)}</td>
                          <td style={{ padding: '8px 12px', color: '#fbbf24' }}>{d.rrCount ? (d.rrSum / d.rrCount).toFixed(2) : '—'}</td>
                          <td style={{ padding: '8px 12px', color: '#4ade80' }}>{d.best !== -Infinity && d.best > 0 ? uang(d.best) : '—'}</td>
                          <td style={{ padding: '8px 12px', color: '#f87171' }}>{d.worst !== Infinity && d.worst < 0 ? uang(d.worst) : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* ══ TAB: PAIR & SETUP ══ */}
      {tab === 'arah' && (
        <div className="jr-2">
          <Panel judul="Per Pair" sub="Pair mana yang paling cocok untukmu.">
            <BarisKelompok data={kelompokkan(entries, e => e.pair)} />
          </Panel>
          <Panel judul="Per Setup" sub="Net profit dan win rate tiap jenis setup.">
            <BarisKelompok data={kelompokkan(entries, e => e.setup)} />
          </Panel>
          <Panel judul="Per FIBO Entry" sub="Entry di level FIBO mana yang paling berhasil.">
            <BarisKelompok data={kelompokkan(entries, e => e.fibo)} />
          </Panel>
          <Panel judul="Emosi Saat Entry" sub="Cek apakah emosi memengaruhi hasil.">
            <BarisKelompok data={kelompokkan(entries, e => e.emosi, EMOSIS)} />
          </Panel>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: PENGATURAN */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {tab === 'pengaturan' && modeAkun && !ro && (
        <div style={{ marginBottom: 16 }}>
          <KelolaAkun memberId={memberId} akun={akunList} jumlahTrade={jumlahTradeAkun} onBerubah={fetchAll} />
        </div>
      )}
      {tab === 'pengaturan' && !ro && (
        <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 24, maxWidth: 480 }}>
          <div style={{ fontFamily: C.mono, color: G.gold, fontSize: 11, letterSpacing: 1, marginBottom: 20 }}>{modeAkun ? '// TARGET TRADING' : '// PENGATURAN AKUN'}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              ...(modeAkun ? [] : [{ key: 'equity_awal',    label: 'EQUITY AWAL JOURNAL ($)', desc: 'Saldo awal — dasar perhitungan equity' }]),
              { key: 'daily_target',   label: 'DAILY TARGET ($)',         desc: 'Target profit harian' },
              { key: 'max_daily_loss', label: 'MAX DAILY LOSS ($)',       desc: 'Batas kerugian harian' },
              { key: 'monthly_target', label: 'MONTHLY TARGET ($)',       desc: 'Target profit bulanan' },
            ].map(({ key, label, desc }) => (
              <div key={key}>
                <div style={{ fontFamily: C.mono, color: C.dim, fontSize: 10, letterSpacing: 1, marginBottom: 5 }}>{label}</div>
                <input type="number" min="0" step="100" value={(settings as any)[key]}
                  onChange={e => setSettings(s => ({ ...s, [key]: parseFloat(e.target.value) || 0 }))}
                  style={inputStyle} />
                <div style={{ fontFamily: C.mono, color: '#333', fontSize: 10, marginTop: 4 }}>{desc}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
            <button onClick={handleSaveSettings} disabled={settingsSaving}
              style={{ fontFamily: C.mono, fontSize: 12, background: G.gold, border: 'none', color: '#fff', padding: '10px 28px', borderRadius: 6, cursor: settingsSaving ? 'not-allowed' : 'pointer', opacity: settingsSaving ? 0.7 : 1, letterSpacing: 1 }}>
              {settingsSaving ? 'MENYIMPAN...' : '💾 SIMPAN'}
            </button>
            {settingsMsg && <span style={{ fontFamily: C.mono, fontSize: 11, color: settingsMsg.startsWith('✅') ? C.up : C.down }}>{settingsMsg}</span>}
          </div>
        </div>
      )}

      {/* ── Delete All confirm modal ── */}
      {showDeleteAll && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: '#121214', border: '1px solid #7f1d1d', borderRadius: 12, padding: 32, maxWidth: 400, width: '90%' }}>
            <div style={{ fontFamily: C.mono, color: C.down, fontSize: 14, fontWeight: 700, marginBottom: 10 }}>⚠️ HAPUS SEMUA DATA JURNAL?</div>
            <div style={{ fontFamily: C.sans, color: C.muted, fontSize: 13, marginBottom: 8, lineHeight: 1.6 }}>
              Semua <span style={{ color: C.text, fontWeight: 700 }}>{entriesAkun.length} data trade</span>{adm ? <> milik <span style={{ color: C.text, fontWeight: 700 }}>{lihat!.nama}</span></> : null}{modeAkun && pilihan !== SEMUA_AKUN ? <> di akun <span style={{ color: C.text, fontWeight: 700 }}>{namaAkun(pilihan)}</span></> : null} akan dihapus secara permanen dan tidak bisa dikembalikan.
            </div>
            <div style={{ fontFamily: C.mono, color: '#7f1d1d', fontSize: 11, background: '#1c0a0a', border: '1px solid #450a0a', borderRadius: 6, padding: '8px 12px', marginBottom: 22 }}>
              ❌ Tindakan ini tidak dapat dibatalkan!
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleDeleteAll} disabled={deletingAll}
                style={{ fontFamily: C.mono, fontSize: 12, background: deletingAll ? '#450a0a' : '#7f1d1d', border: 'none', color: '#fff', padding: '10px 24px', borderRadius: 6, cursor: deletingAll ? 'not-allowed' : 'pointer', opacity: deletingAll ? 0.7 : 1, letterSpacing: 1 }}>
                {deletingAll ? 'MENGHAPUS...' : '🗑️ YA, HAPUS SEMUA'}
              </button>
              <button onClick={() => setShowDeleteAll(false)} disabled={deletingAll}
                style={{ fontFamily: C.mono, fontSize: 12, background: 'transparent', border: `1px solid ${C.border2}`, color: C.muted, padding: '10px 20px', borderRadius: 6, cursor: 'pointer' }}>
                BATAL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirm modal ── */}
      {deleteId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: '#111', border: `1px solid ${C.border2}`, borderRadius: 12, padding: 28, maxWidth: 360, width: '90%' }}>
            <div style={{ fontFamily: C.mono, color: C.down, fontSize: 13, fontWeight: 700, marginBottom: 10 }}>⚠️ Hapus Trade?</div>
            <div style={{ fontFamily: C.sans, color: C.muted, fontSize: 13, marginBottom: 20 }}>Data trade ini akan dihapus permanen dan tidak bisa dikembalikan.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => handleDelete(deleteId)}
                style={{ fontFamily: C.mono, fontSize: 12, background: '#7f1d1d', border: 'none', color: '#fff', padding: '9px 20px', borderRadius: 6, cursor: 'pointer' }}>
                HAPUS
              </button>
              <button onClick={() => setDeleteId(null)}
                style={{ fontFamily: C.mono, fontSize: 12, background: 'transparent', border: `1px solid ${C.border2}`, color: C.muted, padding: '9px 20px', borderRadius: 6, cursor: 'pointer' }}>
                BATAL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
