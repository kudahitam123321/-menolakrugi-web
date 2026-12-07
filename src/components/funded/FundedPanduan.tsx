// Sub-tab "Panduan" menu Funded — versi dashboard dari /tips-lolos-funded (public/tips-lolos-funded.html).
// Kalau halaman publik itu diubah, samakan juga isi file ini.
import { useEffect, useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { hitungRisikoChallenge } from '../../lib/funded';
import { LP, kartu, labelMono } from './lp';

// Warna tembus pandang: terbaca di tema terang maupun gelap
const TINT = {
  hijau: { bg: 'rgba(34,197,94,0.12)', bd: 'rgba(34,197,94,0.4)', c: '#22c55e' },
  kuning: { bg: 'rgba(245,158,11,0.12)', bd: 'rgba(245,158,11,0.45)', c: '#f59e0b' },
  merah: { bg: 'rgba(239,68,68,0.12)', bd: 'rgba(239,68,68,0.45)', c: '#ef4444' },
};

const STATS = [
  { n: '10–20%', l: 'perkiraan trader yang lolos challenge', c: LP.danger },
  { n: '78,7%', l: 'challenge gagal di satu firm karena melanggar daily loss', c: LP.danger },
  { n: '±2×', l: 'peluang lolos dengan risk kecil vs risk agresif', c: LP.primary },
];

const TIMELINE = [
  { t: '09.00', d: 'Entry setup biasa, risk 1%. Kena SL. −1%' },
  { t: '10.30', d: '"Harus balik modal." Entry lagi tanpa konfirmasi, risk dinaikkan jadi 2%. SL lagi. −3%' },
  { t: '13.15', d: 'Emosi. Entry 3%, SL dilebarkan supaya "tidak kena". Floating minus makin dalam.' },
  { t: '14.02', d: 'Equity menyentuh −5% hari itu. Akun gagal — padahal total drawdown belum sampai 1%.', bad: true },
];

const PENYEBAB = [
  ['Melanggar daily loss', 'Satu hari buruk menutup akun walau total drawdown masih aman.'],
  ['Revenge trading', 'Menaikkan risk atau menambah entry setelah loss supaya cepat balik modal.'],
  ['Risk per trade terlalu besar', 'Ingin cepat sampai target, jadi 3–4 loss beruntun sudah menghabiskan batas.'],
  ['Overtrading', 'Mengambil setup yang "lumayan", bukan setup yang sesuai SOP.'],
  ['Tidak paham aturan firm', 'Tidak tahu daily loss dihitung dari equity (termasuk floating), jam reset server, larangan news, atau consistency rule.'],
];

const ATURAN: { j: string; d: string; rule?: string; link?: boolean }[] = [
  { j: 'Risk 0,2–0,5% per trade', d: 'Dengan RR 1:3, satu TP = +1,5%. Target 8% cukup sekitar 6 TP bersih, sementara 5 loss beruntun hanya −2,5%.' },
  { j: 'Pasang daily stop sendiri, lebih ketat dari aturan firm', d: 'Buat batas pribadi 30–50% lebih kecil dari daily loss firm. Kalau batas firm 5%, kamu berhenti di −2% sampai −2,5%.', rule: '2 loss di hari yang sama → tutup chart.' },
  { j: 'Hitung dari equity, bukan dari posisi yang sudah ditutup', d: 'Banyak firm menghitung floating loss juga, dan batas harian di-reset di jam server. Cek detail tiap firm di tab Rules Prop Firm.', link: true },
  { j: 'Hanya ambil setup A+', d: 'POI valid di area Deep plus konfirmasi stack M5 dan M3/M1. Challenge bukan tempat mencoba setup baru.' },
  { j: 'Jangan naikkan risk, apa pun alasannya', d: 'Tidak setelah loss, tidak juga saat mendekati target. Kalau sudah dekat target, justru turunkan risk ke 0,25%.' },
  { j: 'Hindari jam news merah', d: 'NFP, CPI, FOMC: spread melebar, slippage besar, dan beberapa firm melarang entry di sekitar jam news.' },
  { j: 'Pilih firm yang aturannya cocok dengan gayamu', d: 'Perhatikan batas waktu, boleh tidaknya hold akhir pekan, dan ada tidaknya consistency rule.' },
  { j: 'Isi jurnal setiap trade', d: 'Jurnal adalah satu-satunya bukti apakah edge kamu masih jalan atau kamu sedang trading dengan emosi.' },
];

const TAMPARAN: { j: string; f: string; s: string; l: string }[] = [
  { j: 'Mengira lolos challenge = sudah sukses',
    f: 'Data FPFX Tech dari 300.000 akun di 10 prop firm: hanya 14% lolos challenge, dan cuma 7% dari semua trader yang pernah menerima payout. Rata-rata payout-nya hanya sekitar 4% dari ukuran akun.',
    s: 'Lolos challenge itu baru tiket masuk. Kalau kamu sudah merasa jadi trader pro di sini, kamu sedang antre jadi bagian 93% yang tidak pernah dibayar.',
    l: 'Ukur dirimu dari payout ke-2 dan ke-3, bukan dari email "Congratulations, you passed".' },
  { j: 'Beli challenge lagi, lagi, dan lagi',
    f: 'Rata-rata trader menghabiskan sekitar $800 untuk ±3 challenge di 2 prop firm. Ada trader yang mengaku sudah membakar sekitar $10.000 untuk biaya challenge selama beberapa tahun. Model bisnis prop firm memang hidup dari biaya challenge orang yang gagal.',
    s: 'Tombol "Reset" itu bukan kesempatan kedua. Itu mesin slot. Kalau sistemmu belum terbukti, beli challenge baru cuma cara mahal untuk gagal dengan cara yang sama.',
    l: 'Gagal 2 kali berturut-turut → STOP beli. Balik ke akun demo/kecil, isi jurnal 30 hari, baru coba lagi kalau win rate dan RR-mu terbukti.' },
  { j: 'Risk dinaikkan setelah lolos atau setelah payout pertama',
    f: 'Kesalahan paling sering di akun funded: trader berubah dari mode "bertahan" ke mode "kejar profit" begitu lolos, lalu melanggar aturan yang justru membuatnya lolos.',
    s: 'Yang membuatmu lolos adalah risk kecil dan sabar. Begitu kamu merasa "sekarang saatnya cuan besar", kamu sedang membuang akun yang susah payah kamu dapat.',
    l: 'Di akun funded, pakai risk sama atau lebih kecil dari saat challenge. Lot boleh berubah mengikuti lebar SL, tapi risk % per trade harus tetap sama. Naikkan ukuran akun lewat scaling resmi firm, bukan dengan menaikkan risk.' },
  { j: 'Login dari IP, VPN, VPS, atau perangkat yang sama dengan orang lain',
    f: 'Dari analisis 1.150 keluhan trader terhadap 15 prop firm (MQL5, November 2026), 8,3% akunnya ditutup karena IP/VPN/VPS/perangkat sama dengan akun lain, dan ini disebut penyebab tunggal terbesar payout ditolak di sampel tersebut.',
    s: 'Pakai jasa joki/pass challenge, login di laptop teman, atau satu VPS rame-rame? Kamu bukan sedang cari jalan pintas. Kamu sedang menyiapkan alasan buat firm untuk tidak membayarmu.',
    l: 'Satu akun, satu orang, satu perangkat milik sendiri. Jangan pernah pakai jasa joki atau bagi login ke siapa pun.' },
  { j: 'Copy trade, EA, dan hedging antar akun tanpa baca aturan',
    f: 'Di sampel yang sama, 4,6% kasus karena copy trading / group trading / EA terdeteksi, dan 1,5% karena hedging di dalam atau antar akun. Contoh nyata: FundedNext menolak payout karena copy trade antar akun funded.',
    s: 'Firm melihat semua eksekusi kamu sampai hitungan milidetik. Entry yang identik dengan akun lain atau posisi yang saling mengunci itu bukan strategi pintar. Itu bukti yang kamu kirim sendiri.',
    l: 'Sebelum pakai EA atau trade copier, cari kalimatnya di aturan firm. Tidak tertulis "boleh" = anggap tidak boleh. Hedging antar akun/antar firm: jangan pernah.' },
  { j: 'Tidak baca aturan sampai detail terkecil',
    f: 'Rincian dari analisis 1.150 keluhan: daily/max loss dilanggar 7,8%, wajib SL atau batas risk per trade 5,6%, batas open loss terpisah dari daily loss 2,5%, consistency rule 2,2%, aturan baru muncul setelah lolos 1,8%, minimum holding time/HFT 1,8%, aturan news 1,7%.',
    s: '"Saya tidak tahu ada aturan itu" tidak pernah mengembalikan akun siapa pun. Kamu bayar challenge, berarti kamu setuju. Firm tidak wajib mengingatkan, kamu yang wajib membaca.',
    l: 'Sebelum bayar, screenshot halaman aturan & FAQ firm. Catat: daily loss dihitung dari apa, jam reset, aturan news, consistency, holding time, risk per trade. Bandingkan di tab Rules Prop Firm.' },
  { j: 'KYC dan negara baru dicek saat mau payout',
    f: '6,9% keluhan di sampel MQL5 menyangkut verifikasi identitas (KYC). Beberapa firm juga melarang negara tertentu; contohnya Tradeify melarang trader Indonesia.',
    s: 'Profit di akun yang tidak bisa kamu tarik itu sama saja dengan nol. Lebih sakit lagi kalau baru tahu setelah capek-capek lolos.',
    l: 'Sebelum beli challenge, pastikan negara Indonesia diizinkan dan siapkan KTP/paspor + bukti alamat yang namanya sama persis dengan akun.' },
  { j: 'All-in satu trade lalu berdoa',
    f: '2,9% kasus ditolak dengan alasan "gambling" atau strategi terlarang. Yang disasar adalah risk besar: satu trade dengan lot jauh di atas kebiasaanmu, tanpa SL, atau semua sisa drawdown dipertaruhkan. Klausulnya sering dirumuskan longgar, jadi trade seperti itu bisa dianulir walau profit.',
    s: 'Kalau profitmu datang dari satu-dua trade nekat, itu bukan skill. Firm tahu, dan mereka berhak tidak membayarnya.',
    l: 'Pasang SL di setiap trade dan jaga risk tetap konsisten (0,2–0,5%). Kena target dari satu trade dengan risk 0,5% dan RR besar itu sah, bukan gambling. Tapi cek dulu apakah firm-mu punya consistency rule (batas profit satu hari). Kalau ada, payout bisa ditunda sampai profitmu tersebar di beberapa hari.' },
  { j: 'Memilih firm karena promo paling besar',
    f: 'My Forex Funds, salah satu prop firm terbesar, asetnya dibekukan regulator AS (CFTC) pada Agustus 2023. Sekitar 135.000 customer terdampak dan payout yang tertunda baru mulai dibayar lagi April 2026, hampir 3 tahun kemudian.',
    s: 'Diskon 90% tidak ada artinya kalau firm-nya tidak bisa atau tidak mau membayar. Firm yang murah tapi payout macet itu bukan murah, itu mahal.',
    l: 'Pilih firm dari rekam jejak payout, bukan dari banner diskon. Cek rating di tab Rekomendasi, dan tarik payout begitu memenuhi syarat, jangan ditimbun.' },
  { j: 'Mengira akun funded itu uang sungguhan yang aman',
    f: 'Sebagian besar akun funded adalah akun simulasi dengan harga live. Payout yang kamu terima memang uang nyata, tetapi dibayar oleh firm, dan firm memeriksa setiap trade sebelum membayar.',
    s: 'Kamu tidak sedang mengelola uang firm. Kamu sedang diuji terus-menerus. Setiap trade asal-asalan adalah alasan yang sah untuk menolak payout-mu.',
    l: 'Perlakukan setiap trade di akun funded seperti akan diaudit: ada alasan entry, ada SL, ada di jurnal.' },
  { j: 'Menetapkan target harian lalu merasa dikejar-kejar',
    f: 'Banyak trader memasang target "harus profit sekian per hari" atau "harus lolos minggu ini". Padahal sebagian besar prop firm sekarang tidak lagi memberi batas waktu untuk challenge. Tekanan itu dibuat sendiri, dan ujungnya selalu sama: entry di setup yang belum siap, risk dinaikkan, lalu overtrading menjelang akhir hari.',
    s: 'Market tidak tahu dan tidak peduli target kamu. Begitu kamu "harus" profit hari ini, kamu berhenti menunggu setup dan mulai memaksa market memberi uang. Market selalu menang di permainan itu.',
    l: 'Ganti target profit dengan target proses: "hari ini hanya entry kalau setup sesuai SOP". Tidak ada setup = tidak trading, dan itu hari yang berhasil. Kalau firm punya batas waktu, hitung dengan kalkulator di atas: berapa TP yang dibutuhkan per minggu dengan risk normal, bukan risk dinaikkan.' },
  { j: 'Trading saat pikiran sedang kacau',
    f: 'Lihat lagi cerita akun hangus di atas: yang menghabiskan akun bukan setup pertama, tetapi keputusan yang diambil dalam keadaan emosi. Kurang tidur, habis ribut, masalah keuangan, atau baru saja loss, semuanya membuat kamu melihat setup yang sebenarnya tidak ada.',
    s: 'Kalau kepalamu sedang berantakan, jangan buka chart. Akun challenge bukan tempat pelampiasan stres. Market bukan psikolog, dan tagihan "sesi curhat" di sana dibayar dengan akunmu.',
    l: 'Sebelum buka platform, tanya diri sendiri: "Kalau hari ini loss 2 kali, apakah saya bisa berhenti dengan tenang?" Kalau jawabannya ragu, hari ini libur. Tulis kondisi emosimu di jurnal setiap trade supaya polanya kelihatan.' },
];

const RENCANA: { j: string; p: string[] }[] = [
  { j: 'Sebelum beli challenge', p: [
    'Pastikan sistemmu sudah terbukti di jurnal minimal 30 hari: win rate dan RR jelas, bukan "kayaknya profit".',
    'Pilih firm dari rekam jejak payout. Pastikan Indonesia diizinkan, dan siapkan dokumen KYC.',
    'Baca dan screenshot aturannya: daily loss, max drawdown, jam reset, news, consistency, holding time, EA/copy trade.',
  ] },
  { j: 'Saat challenge & funded', p: [
    'Risk 0,2–0,5% per trade. Lot mengikuti lebar SL, risk tidak pernah dinaikkan.',
    'Daily stop pribadi: 2 loss atau −2%, lalu tutup platform.',
    'Hanya entry di setup sesuai SOP. Tidak ada setup berarti tidak trading.',
    'Pikiran kacau berarti libur. Satu akun dipakai satu orang di satu perangkat milik sendiri.',
  ] },
  { j: 'Kalau gagal', p: ['Gagal 2x berturut-turut: stop beli challenge, evaluasi jurnal, lalu diskusikan dengan mentor sebelum mencoba lagi.'] },
  { j: 'Kalau sudah disiplin tapi masih stagnan', p: [
    'Cek dulu, stagnan atau memang lambat? Dengan risk 0,3% dan RR 1:3, satu TP = +0,9%. Target 8% butuh sekitar 9 TP bersih. Kalau setup SOP muncul 2–4 kali seminggu, wajar butuh 1–2 bulan. Pilih firm tanpa batas waktu supaya tidak tergoda menaikkan risk.',
    'Hitung edge-mu dari jurnal: minimal 30–50 trade, expectancy = (win rate × RR rata-rata) − loss rate. Win rate 35% dengan RR 1:3 = +0,40R per trade; win rate 25% dengan RR 1:2 = −0,25R. Kalau nol atau minus, masalahnya di setup, bukan di disiplin.',
    'Bedah jurnal per setup, per sesi (Asia/London/NY), per pair, dan per hari. Buang kelompok yang minus, fokus di yang plus.',
    'Bandingkan eksekusi dengan rencana: TP terlalu cepat, SL digeser, atau entry telat bisa membuat sistem bagus jadi minus.',
    'Bawa jurnalmu ke mentor. Mentor bisa mengoreksi per trade di menu Jurnal. Member Gold/Platinum bisa ajukan 1-on-1.',
    'Kalau mentalmu sudah lelah, istirahat 1–2 minggu.',
  ] },
];

// Sama persis dengan checklist di /tips-lolos-funded (kunci localStorage mr_ceklis_<tanggal> dipakai bersama)
const CHECKLIST: { g: string; i: [string, string][] }[] = [
  { g: 'Sebelum buka platform', i: [
    ['Cek kondisi pikiran:', '"Kalau hari ini loss 2 kali, apakah saya bisa berhenti dengan tenang?" Kalau ragu, hari ini libur.'],
    ['Kalender news hari ini sudah dicek,', 'jam news merah dicatat dan dihindari.'],
    ['Ingat aturan yang paling sering bikin akun hangus:', 'daily loss dihitung dari equity, dan jam reset-nya.'],
    ['Login dari perangkat sendiri,', 'tanpa VPN/VPS bersama orang lain.'],
  ] },
  { g: 'Saat trading', i: [
    ['Target hari ini adalah proses, bukan profit:', 'hanya entry kalau setup sesuai SOP (bias jelas, POI valid, ada konfirmasi).'],
    ['Risk per trade 0,2–0,5%,', 'lot dihitung dari jarak SL.'],
    ['SL terpasang di setiap posisi', 'sebelum ditinggal.'],
    ['Daily stop pribadi: 2 loss', '→ tutup platform.'],
  ] },
  { g: 'Setelah trading', i: [
    ['Setiap trade dicatat di jurnal,', 'termasuk alasan entry dan emosi saat itu.'],
    ['Kalau gagal,', 'evaluasi jurnal dulu, bukan langsung beli challenge baru.'],
  ] },
];
const TOTAL_CEK = CHECKLIST.reduce((s, g) => s + g.i.length, 0);

const SUMBER = [
  ['Fortunly – Pass Rate Statistics', 'https://fortunly.com/statistics/prop-firm-challenge-pass-rate-statistics/'],
  ['HyroTrader – Prop Firm Pass Rates', 'https://www.hyrotrader.com/bg/blog/prop-firm-pass-rates/'],
  ['TradeLocker – How to Pass a Prop Firm Challenge', 'https://tradelocker.com/prop-firms/how-to-pass-prop-firm-challenge/'],
  ['MQL5 – Why Challenges Fail in a Single Session', 'https://www.mql5.com/en/blogs/post/770118'],
  ['damnpropfirms – Drawdown Mistakes', 'https://damnpropfirms.com/trading-guides/why-traders-fail-prop-challenges-drawdown-mistakes/'],
];

const VERDICT = {
  aman: { t: '✅ Aman. Ruang loss cukup lebar. Tinggal disiplin di daily stop.', w: TINT.hijau },
  tipis: { t: '⚠️ Cukup, tapi tipis. Satu hari revenge trading bisa menghabiskan daily loss. Turunkan risk ke 0,2–0,5%.', w: TINT.kuning },
  agresif: { t: '❌ Terlalu agresif. Beberapa loss beruntun sudah melanggar daily loss. Turunkan risk ke 0,2–0,5% per trade.', w: TINT.merah },
};

const fmt = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
const blok = { marginBottom: 28 };
const h3 = { fontSize: 18, fontWeight: 700, color: LP.text, margin: '0 0 12px' };
const kunciCeklis = () => 'mr_ceklis_' + new Date().toLocaleDateString('en-CA');

function bacaCeklis(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(kunciCeklis()) || '{}'); } catch { return {}; }
}

export default function FundedPanduan() {
  const [inp, setInp] = useState({ target: '8', daily: '5', maxDD: '10', risk: '0.3', rr: '3' });
  const [buka, setBuka] = useState<number | null>(0);
  const [cek, setCek] = useState<Record<string, boolean>>(bacaCeklis);
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
  const hasil = hitungRisikoChallenge({ target: num(inp.target), daily: num(inp.daily), maxDD: num(inp.maxDD), risk: num(inp.risk), rr: num(inp.rr) });

  useEffect(() => {
    const k = kunciCeklis();
    try {
      Object.keys(localStorage).forEach((x) => { if (x.startsWith('mr_ceklis_') && x !== k) localStorage.removeItem(x); });
      localStorage.setItem(k, JSON.stringify(cek));
    } catch { /* storage diblokir */ }
  }, [cek]);
  const jumlahCek = Object.values(cek).filter(Boolean).length;

  const field = (k: keyof typeof inp, label: string) => (
    <label key={k} style={{ display: 'block' }}>
      <span style={{ display: 'block', fontSize: 12, color: LP.muted, marginBottom: 4 }}>{label}</span>
      <input inputMode="decimal" value={inp[k]} onChange={(e) => setInp({ ...inp, [k]: e.target.value })}
        style={{ width: '100%', boxSizing: 'border-box', padding: '9px 10px', borderRadius: 8, border: `1px solid ${LP.border}`, background: LP.bg, color: LP.text, fontFamily: LP.mono, fontSize: 14 }} />
    </label>
  );
  const out = (v: string, k: string) => (
    <div key={k} style={{ background: LP.primaryTint, borderRadius: 10, padding: 12 }}>
      <div style={{ fontFamily: LP.mono, fontSize: 22, fontWeight: 700, color: LP.text }}>{v}</div>
      <div style={{ fontSize: 12, color: LP.muted }}>{k}</div>
    </div>
  );
  const kotak = (w: typeof TINT.hijau) => ({ background: w.bg, border: `1px solid ${w.bd}`, borderRadius: 8, padding: '8px 12px', fontSize: 13.5, color: LP.text, lineHeight: 1.55 });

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
        <p style={{ color: LP.muted, fontSize: 13.5, margin: '0 0 12px' }}>Akun $10.000, daily loss 5% ($500), total drawdown 10%. Trader sudah profit +4% dan tinggal sedikit lagi ke target.</p>
        <div style={{ borderLeft: `2px solid ${LP.border}`, paddingLeft: 18 }}>
          {TIMELINE.map((x) => (
            <div key={x.t} style={{ position: 'relative', marginBottom: 12 }}>
              <span style={{ position: 'absolute', left: -25, top: 5, width: 10, height: 10, borderRadius: '50%', background: x.bad ? LP.danger : LP.surface, border: `2px solid ${x.bad ? LP.danger : LP.border}` }} />
              <div style={{ fontFamily: LP.mono, fontSize: 12, color: LP.muted }}>{x.t}</div>
              <div style={{ fontSize: 14, color: x.bad ? LP.danger : LP.text, fontWeight: x.bad ? 600 : 400 }}>{x.d}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 13.5, color: LP.muted }}>Yang membuat gagal bukan setup pertama. Yang membuat gagal adalah <b style={{ color: LP.text }}>keputusan setelah loss pertama</b>.</div>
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
              {a.rule && <div style={{ ...kotak(TINT.hijau), marginTop: 8 }}>Aturan simpel: <b>{a.rule}</b></div>}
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
            ? <div style={{ ...kotak(VERDICT[hasil.level].w), marginTop: 12, fontSize: 14 }}>{VERDICT[hasil.level].t}</div>
            : <div style={{ marginTop: 12, fontSize: 13, color: LP.muted }}>Isi semua kolom dengan angka lebih dari 0.</div>}
        </div>
      </div>

      {/* Tamparan */}
      <div style={blok}>
        <div style={labelMono}>06 · Tamparan keras</div>
        <h3 style={h3}>12 kesalahan nyata yang bikin trader gagal, atau sudah lolos tapi tidak dibayar</h3>
        <div style={{ ...kotak(TINT.merah), marginBottom: 12 }}>
          <b>Pahit tapi nyata:</b> dari 100 orang yang beli challenge, sekitar 14 lolos dan hanya sekitar 7 yang pernah menerima payout. Sisanya membayar untuk gagal.
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          {TAMPARAN.map((t, i) => {
            const on = buka === i;
            return (
              <div key={t.j} style={{ ...kartu, overflow: 'hidden' }}>
                <button onClick={() => setBuka(on ? null : i)} aria-expanded={on}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: LP.sans }}>
                  <span style={{ fontFamily: LP.mono, color: LP.danger, fontWeight: 700, fontSize: 12, flexShrink: 0 }}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={{ flex: 1, fontWeight: 600, color: LP.text, fontSize: 14 }}>{t.j}</span>
                  <ChevronDown size={16} color={LP.muted} style={{ transform: on ? 'rotate(180deg)' : 'none', transition: 'transform .2s', flexShrink: 0 }} />
                </button>
                {on && (
                  <div style={{ padding: '0 14px 14px', display: 'grid', gap: 8, fontSize: 13.5, lineHeight: 1.6 }}>
                    <div style={{ color: LP.muted }}><b style={{ color: LP.text }}>Faktanya:</b> {t.f}</div>
                    <div style={{ color: LP.text, fontStyle: 'italic' }}>{t.s}</div>
                    <div style={kotak(TINT.hijau)}><b>Lakukan ini:</b> {t.l}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Kesimpulan */}
      <div style={blok}>
        <div style={labelMono}>Kesimpulan</div>
        <h3 style={h3}>Rencana konkret supaya kamu tidak jadi bagian dari 93%</h3>
        <div style={{ display: 'grid', gap: 10 }}>
          {RENCANA.map((r, i) => (
            <div key={r.j} style={{ ...kartu, padding: '14px 16px' }}>
              <div style={{ fontWeight: 700, color: LP.text, fontSize: 14.5, marginBottom: 6 }}><span style={{ fontFamily: LP.mono, color: LP.primary, marginRight: 8 }}>{['I', 'II', 'III', 'IV'][i]}</span>{r.j}</div>
              <ul style={{ margin: 0, paddingLeft: 20, color: LP.muted, fontSize: 13.5, lineHeight: 1.6 }}>
                {r.p.map((p) => <li key={p} style={{ marginBottom: 4 }}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <div style={{ ...kotak(TINT.hijau), marginTop: 12 }}>
          <b>Intinya:</b> lolos funded bukan soal analisa paling jago, tapi soal siapa yang paling lama bertahan tanpa melanggar aturan. Jaga risk, ikuti SOP, dan biarkan waktu yang bekerja. Pelan tidak apa-apa, yang penting terus maju. 💪
        </div>
      </div>

      {/* Checklist */}
      <div style={blok}>
        <div style={labelMono}>07 · Setiap hari trading</div>
        <h3 style={h3}>Checklist harian</h3>
        <div style={{ ...kartu, padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: LP.muted }}>Hari ini: <b style={{ color: LP.text }}>{jumlahCek} dari {TOTAL_CEK}</b> selesai</span>
            {jumlahCek > 0 && <button onClick={() => setCek({})} style={{ fontSize: 12, color: LP.muted, background: 'none', border: `1px solid ${LP.border}`, borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Kosongkan</button>}
          </div>
          <div style={{ height: 6, borderRadius: 99, background: LP.border, overflow: 'hidden', marginBottom: 10 }}>
            <div style={{ width: `${(jumlahCek / TOTAL_CEK) * 100}%`, height: '100%', background: LP.primary, transition: 'width .2s' }} />
          </div>
          {(() => {
            let n = 0;
            return CHECKLIST.map((g) => (
              <div key={g.g} style={{ marginTop: 8 }}>
                <div style={{ fontFamily: LP.mono, fontSize: 10.5, letterSpacing: 1, color: LP.primary, textTransform: 'uppercase', margin: '6px 0' }}>{g.g}</div>
                {g.i.map(([b, t]) => {
                  const id = String(++n);
                  return (
                    <label key={id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: `1px solid ${LP.border}`, fontSize: 13.5, color: LP.text, cursor: 'pointer', lineHeight: 1.5 }}>
                      <input type="checkbox" checked={!!cek[id]} onChange={(e) => setCek({ ...cek, [id]: e.target.checked })}
                        style={{ width: 18, height: 18, accentColor: '#16a34a', flexShrink: 0, marginTop: 2 }} />
                      <span style={{ opacity: cek[id] ? 0.6 : 1, textDecoration: cek[id] ? 'line-through' : 'none' }}><b>{b}</b> {t}</span>
                    </label>
                  );
                })}
              </div>
            ));
          })()}
          {jumlahCek === TOTAL_CEK && <div style={{ ...kotak(TINT.hijau), marginTop: 10 }}>✅ Semua beres. Sekarang tinggal sabar menunggu setup, atau tutup platform dengan tenang.</div>}
          <div style={{ fontSize: 11.5, color: LP.muted, marginTop: 8 }}>Centang tersimpan di perangkat ini dan otomatis kosong lagi besok.</div>
        </div>
      </div>

      <a href="/tips-lolos-funded" target="_blank" rel="noopener"
        style={{ ...kartu, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 16px', marginBottom: 20, textDecoration: 'none', color: LP.text, fontSize: 13.5 }}>
        <span>Lihat versi lengkap + <b>bukti sertifikat & payout member</b></span>
        <ExternalLink size={15} color={LP.primary} />
      </a>

      <div style={{ fontSize: 12, color: LP.muted, lineHeight: 1.7 }}>
        <b>Sumber:</b>{' '}
        {SUMBER.map(([t, u], i) => <span key={u}><a href={u} target="_blank" rel="noopener noreferrer" style={{ color: LP.muted }}>{t}</a>{i < SUMBER.length - 1 ? ' · ' : ''}</span>)}
        {' '}· sumber lengkap di halaman versi lengkap.
        <div>Bukan nasihat keuangan. Trading mengandung risiko kehilangan modal.</div>
      </div>
    </div>
  );
}
