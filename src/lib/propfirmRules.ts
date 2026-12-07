// Ringkasan rules 9 prop firm untuk menu Funded di dashboard member.
// Sumber: public/panduan-propfirm.html (Edisi 2, rules dicek 1 Desember 2026).
// Satu baris per firm = program acuan (2-step standar; 1 fase kalau tidak ada 2-step).
// Kalau panduan diperbarui, perbarui juga file ini. Dicek: node scripts/check-funded.mjs

export type GayaTrading = 'scalper' | 'swing' | 'news' | 'ea' | 'pemula';

export const GAYA_LABEL: Record<GayaTrading, string> = {
  scalper: 'Scalper', swing: 'Swing / hold weekend', news: 'Trading news', ea: 'Pakai EA/bot', pemula: 'Pemula / modal kecil',
};

export interface PropfirmRule {
  id: string;
  nama: string;
  logo: string;          // path di public/
  anchor: string;        // id bab di /panduan-propfirm
  programAcuan: string;
  jumlahProgram: number; // jumlah program di tabel panduan
  target: string;
  dailyDD: string;
  maxDD: string;
  batasWaktu: string;
  news: string;
  weekend: string;
  consistency: string;
  payout: string;
  catatan?: string;      // peringatan penting (negara terlarang, aturan unik)
  cocokUntuk: GayaTrading[];
}

export const RULES_DICEK = '1 Desember 2026';

export const PROPFIRM_RULES: PropfirmRule[] = [
  {
    id: 'fundingpips', nama: 'FundingPips', logo: '/propfirm-logo/fundingpips.png', anchor: 'fp-program',
    programAcuan: '2 Step Standard', jumlahProgram: 8,
    target: '8% lalu 5%', dailyDD: '3% atau 5%', maxDD: '10% statis',
    batasWaktu: 'Tidak disebut (min. 3 hari per fase)',
    news: 'Evaluasi bebas; Master: profit ±5 menit news bisa dipotong',
    weekend: 'Evaluasi boleh; Master ditutup otomatis harian kecuali add-on Swing',
    consistency: 'Tidak disebut',
    payout: 'Weekly 60% / Bi-weekly 80% / On Demand 100%',
    cocokUntuk: ['scalper', 'pemula'],
  },
  {
    id: 'propanium', nama: 'Propanium', logo: '/propfirm-logo/propanium.png', anchor: 'p-program',
    programAcuan: 'Two-Step', jumlahProgram: 6,
    target: '5% per fase (2 fase)', dailyDD: '4%', maxDD: '7%',
    batasWaktu: 'Tidak ada (tanpa minimal/maksimal hari)',
    news: 'Boleh, tapi buka order ±2 menit dari news ditolak',
    weekend: 'Boleh', consistency: 'Tidak ada',
    payout: 'Split 90%, min. $15, buffer 4% tidak bisa ditarik',
    catatan: 'Smart Exit 2% dan cap profit harian 5% di fase funded.',
    cocokUntuk: ['scalper', 'swing', 'news', 'ea', 'pemula'],
  },
  {
    id: 'the5ers', nama: 'The5ers', logo: '/propfirm-logo/the5ers.png', anchor: 't5-program',
    programAcuan: 'High Stakes (2 langkah)', jumlahProgram: 4,
    target: '10% lalu 5%', dailyDD: '5%', maxDD: '10%',
    batasWaktu: 'Tidak ada (kedaluwarsa bila 30 hari tanpa trade)',
    news: 'Dilarang buka/tutup ±2 menit news high-impact',
    weekend: 'Boleh (indeks kena swap besar)',
    consistency: 'Tidak disebut; min. 3 hari profit per langkah',
    payout: 'Split 80%, pertama 14 hari lalu tiap 2 minggu',
    cocokUntuk: ['swing', 'pemula'],
  },
  {
    id: 'holaprime', nama: 'HolaPrime', logo: '/propfirm-logo/holaprime.png', anchor: 'hp-program',
    programAcuan: '2-Step Prime', jumlahProgram: 4,
    target: '8% lalu 5%', dailyDD: '5%', maxDD: '10% statis',
    batasWaktu: 'Tidak disebut (min. 3 hari per fase)',
    news: 'Boleh (challenge & funded)',
    weekend: 'Boleh (challenge & funded)',
    consistency: 'Hanya payout On Demand: 40%',
    payout: 'Bi-weekly 80% / Monthly 95% / On Demand 80%, biaya 2,5%',
    catatan: 'Funded: stop loss wajib, risiko maks. 2% per ide trade.',
    cocokUntuk: ['swing', 'news'],
  },
  {
    id: 'onefunded', nama: 'OneFunded', logo: '/propfirm-logo/onefunded.png', anchor: 'of-program',
    programAcuan: 'Core', jumlahProgram: 4,
    target: '8% lalu 5%', dailyDD: '5%', maxDD: '10%',
    batasWaktu: 'Tidak disebut (min. 3 hari per fase)',
    news: 'Tidak disebut di panduan',
    weekend: 'Tidak disebut di panduan',
    consistency: 'Funded 50% ($100K: 30%)',
    payout: 'Split 80% (90% dengan add-on), pertama 14 hari setelah trade funded pertama',
    catatan: 'SL wajib dalam 5 menit; exposure maks. 3% per ide ($100K: 2%); bot dilarang.',
    cocokUntuk: ['pemula'],
  },
  {
    id: 'sureleverage', nama: 'Sure Leverage Funding', logo: '/propfirm-logo/sureleverage.png', anchor: 'sl-program',
    programAcuan: '2 Step Premium', jumlahProgram: 7,
    target: '8% lalu 5%', dailyDD: '4%', maxDD: '8% statis',
    batasWaktu: 'Tidak disebut (akun bisa ditutup bila 30 hari tanpa trade)',
    news: 'Dilarang buka/tutup ±5 menit news (profit dipotong)',
    weekend: 'Tidak disebut di panduan',
    consistency: 'Tidak disebut',
    payout: 'Split 80%, tiap 14 hari, min. 3 hari profit',
    catatan: 'Trade wajib bertahan > 2 menit; floating loss maks. 2% di funded; EA dilarang di funded.',
    cocokUntuk: ['pemula'],
  },
  {
    id: 'tradeify', nama: 'Tradeify', logo: '/propfirm-logo/tradeify.png', anchor: 'tf-program',
    programAcuan: 'Growth 50K (futures, 1 fase)', jumlahProgram: 4,
    target: '$3.000 (6%)', dailyDD: 'DLL $1.250 (soft breach)', maxDD: '$2.000 trailing EOD',
    batasWaktu: 'Tidak disebut (bisa lolos 1 hari)',
    news: 'Boleh, tanpa jendela larangan',
    weekend: 'Tidak boleh (tutup sebelum penutupan harian)',
    consistency: 'Funded 35%',
    payout: 'Split 90%, min. 5 hari profit',
    catatan: 'Indonesia masuk daftar negara terlarang Tradeify. Jangan beli sebelum ada konfirmasi tertulis.',
    cocokUntuk: ['scalper', 'news', 'ea'],
  },
  {
    id: 'topone', nama: 'Top One Trader', logo: '/propfirm-logo/topone.png', anchor: 'to-program',
    programAcuan: 'Pro V2', jumlahProgram: 6,
    target: '8% lalu 5%', dailyDD: '4%', maxDD: '9% statis',
    batasWaktu: 'Tidak disebut',
    news: 'Evaluasi bebas; funded dilarang ±5 menit news',
    weekend: 'Boleh',
    consistency: 'Tidak ada (min. 3 hari profit)',
    payout: 'Split 85% (s.d. 100% dengan add-on), dua mingguan',
    catatan: 'Trade profit wajib terbuka min. 5 menit; EA hanya di evaluasi.',
    cocokUntuk: ['swing', 'pemula'],
  },
  {
    id: 'fundednext', nama: 'FundedNext', logo: '/propfirm-logo/fundednext.svg', anchor: 'fn-program',
    programAcuan: 'Stellar 2-Step', jumlahProgram: 4,
    target: '8% lalu 5%', dailyDD: '5% (dari saldo kemarin)', maxDD: '10% statis',
    batasWaktu: 'Tidak ada (min. 5 hari trading per fase)',
    news: 'Boleh; funded: profit ±5 menit news hanya dihitung 40%',
    weekend: 'Boleh',
    consistency: 'Hanya opsi payout On-Demand: hari terbaik maks. 40%',
    payout: 'Split 80%, pertama 21 hari lalu tiap 14 hari (opsi 60% / 90%)',
    catatan: 'Funded: total risiko terbuka maks. 3% dan SL wajib; trade < 30 detik dibatasi (Quick Strike).',
    cocokUntuk: ['swing', 'pemula'],
  },
];

const kunci = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Cari data rules dari nama firm (abaikan huruf besar, spasi, tanda baca; "TopOne" = "Top One Trader"). */
export function cariRuleFirm(nama: string): PropfirmRule | null {
  const k = kunci(nama);
  if (!k) return null;
  return PROPFIRM_RULES.find((f) => {
    const n = kunci(f.nama);
    if (n === k || kunci(f.id) === k) return true;
    return k.length >= 5 && (n.startsWith(k) || k.startsWith(n)); // hindari cocok ke potongan pendek
  }) ?? null;
}

// ── Rating Menolak Rugi (ringkasan rating di panduan-propfirm, dicek 6 Desember 2026) ──
export type TingkatRekomendasi = 'top' | 'ok' | 'mid' | 'low' | 'no';
export interface ReputasiFirm { rating: number; rekomendasi: string; tingkat: TingkatRekomendasi; repAnchor: string; utama?: boolean; peringatan?: string }

export const REPUTASI: Record<string, ReputasiFirm> = {
  fundingpips: { rating: 9.5, rekomendasi: 'Sangat direkomendasikan', tingkat: 'top', repAnchor: 'fp-rep', utama: true },
  the5ers: { rating: 9, rekomendasi: 'Sangat direkomendasikan', tingkat: 'top', repAnchor: 't5-rep' },
  fundednext: { rating: 8, rekomendasi: 'Direkomendasikan', tingkat: 'ok', repAnchor: 'fn-rep' },
  holaprime: { rating: 7.5, rekomendasi: 'Direkomendasikan', tingkat: 'ok', repAnchor: 'hp-rep' },
  topone: { rating: 7, rekomendasi: 'Direkomendasikan', tingkat: 'ok', repAnchor: 'to-rep' },
  onefunded: { rating: 6.5, rekomendasi: 'Boleh dicoba (mulai akun kecil)', tingkat: 'mid', repAnchor: 'of-rep' },
  propanium: { rating: 6, rekomendasi: 'Boleh dicoba (mulai akun kecil)', tingkat: 'mid', repAnchor: 'p-rep' },
  sureleverage: { rating: 5, rekomendasi: 'Kurang direkomendasikan', tingkat: 'low', repAnchor: 'sl-rep' },
  tradeify: { rating: 3, rekomendasi: 'Tidak direkomendasikan', tingkat: 'no', repAnchor: 'tf-rep', peringatan: 'Melarang penduduk Indonesia' },
};

/** Firm diurutkan dari rating tertinggi. */
export const PERINGKAT = [...PROPFIRM_RULES].sort((a, b) => REPUTASI[b.id].rating - REPUTASI[a.id].rating);

export const WARNA_TINGKAT: Record<TingkatRekomendasi, string> = {
  top: '#16a34a', ok: '#22c55e', mid: '#d97706', low: '#ea580c', no: '#ef4444',
};

export const fmtRating = (n: number) => String(n).replace('.', ',');
