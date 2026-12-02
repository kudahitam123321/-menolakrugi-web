// Logika menu Funded di dashboard member. Dicek: node scripts/check-funded.mjs

export interface InputRisiko { target: number; daily: number; maxDD: number; risk: number; rr: number }
export interface HasilRisiko {
  tp: number;            // TP bersih yang dibutuhkan untuk sampai target
  lossKeDaily: number;   // loss beruntun yang masih aman sebelum menyentuh daily loss
  lossKeMaxDD: number;   // idem untuk max drawdown
  dailyStop: number;     // daily stop pribadi yang disarankan (%), ±50% dari batas firm
  level: 'aman' | 'tipis' | 'agresif';
}

const EPS = 1e-9;
const angka = (n: number) => typeof n === 'number' && Number.isFinite(n);

/** Berapa loss beruntun (risk % per loss) sebelum menyentuh batas `b` %. Menyentuh tepat = sudah melanggar. */
function lossSampaiBatas(b: number, risk: number): number {
  const q = b / risk;
  const n = Math.floor(q + EPS);
  const pas = Math.abs(q - Math.round(q)) < EPS;
  return Math.max(0, pas ? n - 1 : n);
}

/** Sama persis dengan kalkulator di public/tips-lolos-funded.html. null kalau input tidak valid. */
export function hitungRisikoChallenge(i: InputRisiko): HasilRisiko | null {
  if (![i.target, i.daily, i.maxDD, i.risk, i.rr].every((n) => angka(n) && n > 0)) return null;
  const tp = Math.ceil(i.target / (i.risk * i.rr) - EPS);
  const lossKeDaily = lossSampaiBatas(i.daily, i.risk);
  const lossKeMaxDD = lossSampaiBatas(i.maxDD, i.risk);
  const dailyStop = Math.round(Math.max(i.risk, Math.floor(i.daily * 0.5 / i.risk + EPS) * i.risk) * 100) / 100;
  if (![tp, lossKeDaily, lossKeMaxDD, dailyStop].every(Number.isFinite)) return null;
  const level = lossKeDaily >= 8 ? 'aman' : lossKeDaily >= 4 ? 'tipis' : 'agresif';
  return { tp, lossKeDaily, lossKeMaxDD, dailyStop, level };
}
