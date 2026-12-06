// Sub-tab "Panduan" menu Funded — versi dashboard dari /tips-lolos-funded.
import { useState } from 'react';
import { hitungRisikoChallenge } from '../../lib/funded';
import { LP, kartu, labelMono } from './lp';

const STATS = [
  { n: '10–20%', l: 'perkiraan trader yang lolos challenge', c: LP.danger },
  { n: '78,7%', l: 'challenge gagal di satu firm karena melanggar daily loss', c: LP.danger },
  { n: '±2×', l: 'peluang lolos dengan lot kecil dibanding lot agresif', c: LP.primary },
];

const TIMELINE = [
  { t: '09.00', d: 'Entry setup biasa, risk 1%. Kena SL. −1%' },
  { t: '10.30', d: '"Harus balik modal." Entry lagi tanpa konfirmasi, lot dinaikkan jadi 2%. SL lagi. −3%' },
  { t: '13.15', d: 'Emosi. Entry 3%, SL dilebarkan supaya "tidak kena". Floating minus makin dalam.' },
  { t: '14.02', d: 'Equity menyentuh −5% hari itu. Akun gagal — padahal total drawdown belum sampai 1%.', bad: true },
];

const PENYEBAB = [
  ['Melanggar daily loss', 'Satu hari buruk menutup akun walau total drawdown masih aman.'],
  ['Revenge trading', 'Menaikkan lot atau menambah entry setelah loss supaya cepat balik modal.'],
  ['Lot terlalu besar', 'Ingin cepat sampai target, jadi 3–4 loss beruntun sudah menghabiskan batas.'],
  ['Overtrading', 'Mengambil setup yang "lumayan", bukan setup yang sesuai SOP.'],
  ['Tidak paham aturan firm', 'Tidak tahu daily loss dihitung dari equity, jam reset server, larangan news, atau consistency rule.'],
];

const ATURAN: { j: string; d: string; rule?: string; link?: boolean }[] = [
  { j: 'Risk 0,5% per trade, maksimal 1%', d: 'Dengan RR 1:3, satu TP = +1,5%. Target 8% cukup sekitar 6 TP bersih, sementara 5 loss beruntun hanya −2,5%.' },
  { j: 'Pasang daily stop sendiri, lebih ketat dari aturan firm', d: 'Buat batas pribadi 30–50% lebih kecil dari daily loss firm. Kalau batas firm 5%, berhenti di −2% sampai −2,5%.', rule: '2 loss di hari yang sama → tutup chart.' },
  { j: 'Hitung dari equity, bukan dari posisi yang sudah ditutup', d: 'Banyak firm menghitung floating loss juga, dan batas harian di-reset di jam server. Cek detail tiap firm di tab Rules Prop Firm.', link: true },
  { j: 'Hanya ambil setup A+', d: 'POI valid di area Deep plus konfirmasi stack M5 dan M3/M1. Challenge bukan tempat mencoba setup baru.' },
  { j: 'Jangan naikkan lot, apa pun alasannya', d: 'Tidak setelah loss, tidak juga saat mendekati target. Kalau sudah dekat target, turunkan risk ke 0,25%.' },
  { j: 'Hindari jam news merah', d: 'NFP, CPI, FOMC: spread melebar, slippage besar, dan beberapa firm melarang entry di sekitar jam news.' },
  { j: 'Pilih firm yang aturannya cocok dengan gayamu', d: 'Perhatikan batas waktu, boleh tidaknya hold weekend, dan ada tidaknya consistency rule.' },
  { j: 'Isi jurnal setiap trade', d: 'Jurnal adalah bukti apakah edge kamu masih jalan atau kamu sedang trading dengan emosi.' },
];

const CHECKLIST = [
  'Sudah baca aturan firm: daily loss, max drawdown, jam reset, larangan news, consistency rule.',
  'Risk per trade sudah dihitung (0,5% atau kurang) dan lot sesuai jarak SL.',
  'Kalender news hari ini sudah dicek.',
  'Daily stop pribadi sudah ditentukan: 2 loss atau −2% → berhenti.',
  'Hanya entry kalau setup sesuai SOP: bias jelas, POI valid, ada konfirmasi.',
  'Setiap trade dicatat di jurnal, termasuk alasan entry dan emosi saat itu.',
];

const SUMBER = [
  ['Fortunly – Pass Rate Statistics', 'https://fortunly.com/statistics/prop-firm-challenge-pass-rate-statistics/'],
  ['HyroTrader – Prop Firm Pass Rates', 'https://www.hyrotrader.com/bg/blog/prop-firm-pass-rates/'],
  ['TradeLocker – How to Pass a Prop Firm Challenge', 'https://tradelocker.com/prop-firms/how-to-pass-prop-firm-challenge/'],
  ['MQL5 – Why Challenges Fail in a Single Session', 'https://www.mql5.com/en/blogs/post/770118'],
  ['damnpropfirms – Drawdown Mistakes', 'https://damnpropfirms.com/trading-guides/why-traders-fail-prop-challenges-drawdown-mistakes/'],
];

const VERDICT = {
  aman: { t: '✅ Aman. Ruang loss cukup lebar. Tinggal disiplin di daily stop.', bg: '#f0fdf4', c: '#166534' },
  tipis: { t: '⚠️ Cukup, tapi tipis. Satu hari revenge trading bisa menghabiskan daily loss. Pertimbangkan turunkan risk.', bg: '#fffbeb', c: '#92400e' },
  agresif: { t: '❌ Terlalu agresif. Beberapa loss beruntun sudah melanggar daily loss. Turunkan risk ke 0,5% atau kurang.', bg: '#fef2f2', c: '#991b1b' },
};

const fmt = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
const blok = { marginBottom: 28 };
const h3 = { fontSize: 18, fontWeight: 700, color: LP.text, margin: '0 0 12px' };

export default function FundedPanduan() {
  const [inp, setInp] = useState({ target: '8', daily: '5', maxDD: '10', risk: '0.5', rr: '3' });
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
  const hasil = hitungRisikoChallenge({ target: num(inp.target), daily: num(inp.daily), maxDD: num(inp.maxDD), risk: num(inp.risk), rr: num(inp.rr) });

  const field = (k: keyof typeof inp, label: string) => (
    <label key={k} style={{ display: 'block' }}>
      <span style={{ display: 'block', fontSize: 12, color: LP.muted, marginBottom: 4 }}>{label}</span>
      <input inputMode="decimal" value={inp[k]} onChange={(e) => setInp({ ...inp, [k]: e.target.value })}
        style={{ width: '100%', boxSizing: 'border-box', padding: '9px 10px', borderRadius: 8, border: `1px solid ${LP.border}`, background: LP.bg, color: LP.text, fontFamily: LP.mono, fontSize: 14 }} />
    </label>
  );
  const out = (v: string, k: string) => (
    <div key={k} style={{ background: LP.bg, borderRadius: 10, padding: 12 }}>
      <div style={{ fontFamily: LP.mono, fontSize: 22, fontWeight: 700, color: LP.text }}>{v}</div>
      <div style={{ fontSize: 12, color: LP.muted }}>{k}</div>
    </div>
  );

  return (
    <div>
      {/* Hook */}
      <div style={{ ...kartu, padding: '22px 22px', marginBottom: 24, background: 'linear-gradient(135deg,var(--lp-primary-tint),var(--lp-surface))' }}>
        <div style={{ fontSize: 40, fontWeight: 800, color: LP.danger, lineHeight: 1 }}>8 dari 10</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: LP.text, marginTop: 6 }}>trader gagal challenge funded.</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: LP.primary }}>Bukan karena analisanya salah.</div>
        <p style={{ color: LP.muted, fontSize: 14, margin: '10px 0 0', lineHeight: 1.6 }}>
          Mereka gagal karena <b style={{ color: LP.text }}>satu sesi buruk</b> yang melanggar aturan rugi harian, padahal akunnya masih jauh dari batas total.
        </p>
      </div>

      {/* Fakta */}
      <div style={blok}>
        <div style={labelMono}>01 · Faktanya</div>
        <h3 style={h3}>Challenge funded itu ujian disiplin, bukan ujian analisa.</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
          {STATS.map((s) => (
            <div key={s.n} style={{ ...kartu, padding: 16 }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: s.c }}>{s.n}</div>
              <div style={{ fontSize: 13, color: LP.muted }}>{s.l}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 11.5, color: LP.muted, marginTop: 8 }}>Angka dari laporan prop firm & blog industri (sumber di bawah), bukan data resmi yang diaudit.</div>
      </div>

      {/* Cerita */}
      <div style={blok}>
        <div style={labelMono}>02 · Pola yang paling sering terjadi</div>
        <h3 style={h3}>Begini biasanya akun challenge hangus</h3>
        <p style={{ color: LP.muted, fontSize: 13.5, margin: '0 0 12px' }}>Akun $10.000, daily loss 5%, total drawdown 10%. Trader sudah profit +4%.</p>
        <div style={{ borderLeft: `2px solid ${LP.border}`, paddingLeft: 18 }}>
          {TIMELINE.map((x) => (
            <div key={x.t} style={{ position: 'relative', marginBottom: 12 }}>
              <span style={{ position: 'absolute', left: -25, top: 5, width: 10, height: 10, borderRadius: '50%', background: x.bad ? LP.danger : LP.surface, border: `2px solid ${x.bad ? LP.danger : LP.border}` }} />
              <div style={{ fontFamily: LP.mono, fontSize: 12, color: LP.muted }}>{x.t}</div>
              <div style={{ fontSize: 14, color: x.bad ? LP.danger : LP.text, fontWeight: x.bad ? 600 : 400 }}>{x.d}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Penyebab */}
      <div style={blok}>
        <div style={labelMono}>03 · Akar masalah</div>
        <h3 style={h3}>5 penyebab utama gagal funded</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {PENYEBAB.map(([j, d], i) => (
            <div key={j} style={{ ...kartu, padding: '12px 14px', display: 'flex', gap: 12 }}>
              <span style={{ fontFamily: LP.mono, color: LP.danger, fontWeight: 700, fontSize: 13 }}>{String(i + 1).padStart(2, '0')}</span>
              <div><div style={{ fontWeight: 600, color: LP.text, fontSize: 14 }}>{j}</div><div style={{ color: LP.muted, fontSize: 13 }}>{d}</div></div>
            </div>
          ))}
        </div>
      </div>

      {/* Aturan */}
      <div style={blok}>
        <div style={labelMono}>04 · Solusinya</div>
        <h3 style={h3}>8 aturan supaya lolos funded</h3>
        <div style={{ display: 'grid', gap: 10 }}>
          {ATURAN.map((a, i) => (
            <div key={a.j} style={{ ...kartu, padding: '14px 16px', borderLeft: `3px solid ${LP.primary}` }}>
              <div style={{ fontFamily: LP.mono, fontSize: 10, color: LP.primary, letterSpacing: 1 }}>ATURAN {i + 1}</div>
              <div style={{ fontWeight: 600, color: LP.text, fontSize: 15, margin: '2px 0 4px' }}>{a.j}</div>
              <div style={{ color: LP.muted, fontSize: 13.5, lineHeight: 1.6 }}>{a.d}{a.link && <> <a href="#funded/rules" style={{ color: LP.primary, fontWeight: 600 }}>Buka Rules Prop Firm →</a></>}</div>
              {a.rule && <div style={{ marginTop: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 12px', fontSize: 13.5, color: LP.text }}>Aturan simpel: <b>{a.rule}</b></div>}
            </div>
          ))}
        </div>
      </div>

      {/* Kalkulator */}
      <div style={blok}>
        <div style={labelMono}>05 · Hitung sendiri</div>
        <h3 style={h3}>Seberapa aman risk kamu?</h3>
        <div style={{ ...kartu, padding: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10 }}>
            {field('target', 'Target profit (%)')}{field('daily', 'Daily loss firm (%)')}{field('maxDD', 'Max drawdown (%)')}{field('risk', 'Risk per trade (%)')}{field('rr', 'RR rata-rata')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginTop: 14 }}>
            {out(hasil ? `${hasil.tp}×` : '–', 'TP bersih untuk sampai target')}
            {out(hasil ? `${hasil.lossKeDaily}×` : '–', 'loss beruntun sampai kena daily loss')}
            {out(hasil ? `${hasil.lossKeMaxDD}×` : '–', 'loss beruntun sampai kena max drawdown')}
            {out(hasil ? `−${fmt(hasil.dailyStop)}%` : '–', 'daily stop pribadi yang disarankan')}
          </div>
          {hasil
            ? <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, fontSize: 14, background: VERDICT[hasil.level].bg, color: VERDICT[hasil.level].c }}>{VERDICT[hasil.level].t}</div>
            : <div style={{ marginTop: 12, fontSize: 13, color: LP.muted }}>Isi semua kolom dengan angka lebih dari 0.</div>}
        </div>
      </div>

      {/* Checklist */}
      <div style={blok}>
        <div style={labelMono}>06 · Sebelum mulai challenge</div>
        <h3 style={h3}>Checklist harian</h3>
        <div style={{ ...kartu, padding: '4px 16px' }}>
          {CHECKLIST.map((c, i) => (
            <div key={c} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: i < CHECKLIST.length - 1 ? `1px solid ${LP.border}` : 'none', fontSize: 13.5, color: LP.text }}>
              <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: 6, background: '#dcfce7', color: '#15803d', display: 'grid', placeItems: 'center', fontSize: 12 }}>✓</span>{c}
            </div>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 12, color: LP.muted, lineHeight: 1.7 }}>
        <b>Sumber:</b>{' '}
        {SUMBER.map(([t, u], i) => <span key={u}><a href={u} target="_blank" rel="noopener noreferrer" style={{ color: LP.muted }}>{t}</a>{i < SUMBER.length - 1 ? ' · ' : ''}</span>)}
        <div>Bukan nasihat keuangan. Trading mengandung risiko kehilangan modal.</div>
      </div>
    </div>
  );
}
