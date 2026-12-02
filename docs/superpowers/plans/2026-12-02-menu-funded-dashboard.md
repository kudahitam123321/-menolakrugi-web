# Menu Funded di Dashboard Member — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ubah menu `funded` ("Status Trading") di dashboard member jadi menu **Funded** dengan 4 sub-tab: Panduan, Rules Prop Firm, Rekomendasi, Status Saya.

**Architecture:** Logika murni (kalkulator risk, data rules, parsing sub-tab dari hash) di `src/lib/` dan dicek dengan skrip `node scripts/check-*.mjs` (pola repo; tidak ada test suite). UI per sub-tab jadi komponen di `src/components/funded/`, dirangkai oleh `FundedHub.tsx`; `DashboardPage.tsx` hanya memasang hub, mengatur akses, dan menyimpan sub-tab di URL.

**Tech Stack:** React + TypeScript, inline style token `LP` (dari `src/lib/theme.ts`/pola tab `tools`), Supabase REST, esbuild untuk skrip cek.

**Spec:** `docs/superpowers/specs/2026-12-02-menu-funded-dashboard-design.md`

## Global Constraints

- Id tab tetap `funded`; `/member#funded` lama tetap valid dan membuka sub-tab **Panduan**.
- Sub-tab di hash: `#funded` (panduan), `#funded/rules`, `#funded/rekomendasi`, `#funded/status`.
- Panduan/Rules/Rekomendasi terbuka untuk semua member login termasuk pembeli indikator; Status Saya hanya member kelas (pembeli indikator: tampil terkunci + ajakan upgrade).
- Kalkulator: target 8, daily 5, maxDD 10, risk 0,5, RR 3 → 6 TP, 9 loss ke daily, 19 loss ke max DD, daily stop −2,5%.
- Rules: 8 firm, urutan & anchor sama dengan `public/panduan-propfirm.html` (`p-program`, `fp-program`, `t5-program`, `hp-program`, `of-program`, `sl-program`, `tf-program`, `to-program`); program acuan = 2-step standar (1-step kalau tak ada 2-step); nilai yang panduan sebut belum jelas → "Belum jelas". Catatan "rules dicek 1 Des 2026".
- Logo firm sebagai file `public/propfirm-logo/<id>.png`, bukan base64.
- Tanpa iframe; tanpa tabel DB baru; halaman publik tidak diubah.
- Push ke `main` = deploy; push hanya setelah pemilik setuju.

## Review Focus

1. **Hash lama/aneh**: `#funded`, `#funded/`, `#funded/xyz`, `#funded%2Frules` → semuanya jatuh ke tab `funded` sub `panduan`, tidak blank. (Tes di Task 1.)
2. **Pembeli indikator buka `#funded/status` langsung** → tampil kartu terkunci, bukan form status. (Cek manual Task 6.)
3. **Rekomendasi kosong / firm tidak ada di data rules** → kartu tetap tampil tanpa angka kunci; daftar kosong tampil pesan + link ke Rules. (Cek manual Task 5.)
4. **Input kalkulator nol/kosong/negatif** → tidak crash, tidak menampilkan `NaN`/`Infinity`. (Tes di Task 2.)
5. **Tabel rules di layar 375 px** → scroll horizontal di dalam kotak tabel, halaman tidak ikut melebar. (Cek manual Task 4.)

---

### Task 1: Sub-tab di URL hash

**Files:**
- Modify: `src/lib/tabUrl.ts`
- Test: `scripts/check-tab-url.mjs`

**Interfaces:**
- Produces:
  - `tabDariHash(hash, valid)` — sekarang mengabaikan bagian setelah `/` (`'#funded/rules'` → `'funded'`).
  - `subTabDariHash(hash: string, validSub: readonly string[], def: string): string` — bagian setelah `/` kalau valid, selain itu `def`.
  - `urlUntukTab(pathname, search, tab, defaultTab, sub?: string, defaultSub?: string): string` — menambah `/<sub>` hanya kalau `sub` ada dan ≠ `defaultSub`.
  - `simpanTabDiUrl(tab, defaultTab, sub?: string, defaultSub?: string): void`.

- [ ] **Step 1: Tambah assertion di `scripts/check-tab-url.mjs`** (sebelum `console.log`)

```js
const validF = [...valid, 'funded'];
const subs = ['panduan', 'rules', 'rekomendasi', 'status'];
assert.equal(L.tabDariHash('#funded/rules', validF), 'funded', 'tab utama sebelum /');
assert.equal(L.tabDariHash('#funded%2Frules', validF), 'funded', 'slash ter-encode');
assert.equal(L.subTabDariHash('#funded/rules', subs, 'panduan'), 'rules', 'sub valid');
assert.equal(L.subTabDariHash('#funded', subs, 'panduan'), 'panduan', 'tanpa sub → default');
assert.equal(L.subTabDariHash('#funded/', subs, 'panduan'), 'panduan', 'sub kosong → default');
assert.equal(L.subTabDariHash('#funded/xyz', subs, 'panduan'), 'panduan', 'sub tak dikenal → default');
assert.equal(L.urlUntukTab('/member', '', 'funded', 'dashboard', 'rules', 'panduan'), '/member#funded/rules', 'sub disimpan');
assert.equal(L.urlUntukTab('/member', '', 'funded', 'dashboard', 'panduan', 'panduan'), '/member#funded', 'sub default tanpa suffix');
```

- [ ] **Step 2: Jalankan** `node scripts/check-tab-url.mjs` — Expected: FAIL (`subTabDariHash is not a function` atau assertion tab utama).
- [ ] **Step 3: Implementasi** di `src/lib/tabUrl.ts`: decode dulu, lalu ambil bagian sebelum/ sesudah `/` pertama. Encode `tab` dan `sub` terpisah supaya `/` tidak ikut ter-encode.
- [ ] **Step 4: Jalankan** `node scripts/check-tab-url.mjs` — Expected: `OK check-tab-url`.
- [ ] **Step 5: Commit** `git add src/lib/tabUrl.ts scripts/check-tab-url.mjs && git commit -m "feat: sub-tab support in dashboard URL hash"`

### Task 2: Kalkulator risk challenge (logika)

**Files:**
- Create: `src/lib/funded.ts`
- Create: `scripts/check-funded.mjs` (salin pola `check-koreksi-jurnal.mjs`)

**Interfaces:**
- Produces: `hitungRisikoChallenge(i: { target: number; daily: number; maxDD: number; risk: number; rr: number }): { tp: number; lossKeDaily: number; lossKeMaxDD: number; dailyStop: number; level: 'aman' | 'tipis' | 'agresif' } | null` — `null` kalau `risk <= 0`, `rr <= 0`, atau input bukan angka hingga.
  Rumus (sama dengan `public/tips-lolos-funded.html`): `tp = ceil(target/(risk*rr))`; loss-ke-batas `L(b) = max(0, floor(b/risk) - (b % risk === 0 ? 1 : 0))` (bandingkan sisa bagi dengan toleransi 1e-9); `dailyStop = max(risk, floor(daily*0.5/risk)*risk)`; `level`: `lossKeDaily >= 8` aman, `>= 4` tipis, selain itu agresif.

- [ ] **Step 1: Tulis `scripts/check-funded.mjs`**

```js
const r = L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0.5, rr: 3 });
assert.deepEqual(r, { tp: 6, lossKeDaily: 9, lossKeMaxDD: 19, dailyStop: 2.5, level: 'aman' }, 'nilai acuan spec');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 1, rr: 2 }).level, 'tipis', 'risk 1% → tipis');
assert.equal(L.hitungRisikoChallenge({ target: 10, daily: 5, maxDD: 10, risk: 2, rr: 2 }).level, 'agresif', 'risk 2% → agresif');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0.3, rr: 3 }).lossKeDaily, 16, 'risk 0,3 tanpa error pembulatan');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: 0, rr: 3 }), null, 'risk 0');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: -1, rr: 3 }), null, 'risk negatif');
assert.equal(L.hitungRisikoChallenge({ target: 8, daily: 5, maxDD: 10, risk: NaN, rr: 3 }), null, 'input kosong');
console.log('OK check-funded');
```

- [ ] **Step 2: Jalankan** `node scripts/check-funded.mjs` — Expected: FAIL (esbuild tidak menemukan `src/lib/funded.ts`).
- [ ] **Step 3: Implementasi** `hitungRisikoChallenge` di `src/lib/funded.ts`.
- [ ] **Step 4: Jalankan** `node scripts/check-funded.mjs` — Expected: `OK check-funded`.
- [ ] **Step 5: Commit** `git add src/lib/funded.ts scripts/check-funded.mjs && git commit -m "feat: challenge risk calculator logic"`

### Task 3: Data rules 8 prop firm + logo

**Files:**
- Create: `src/lib/propfirmRules.ts`
- Create: `public/propfirm-logo/{propanium,fundingpips,the5ers,holaprime,onefunded,sureleverage,tradeify,topone}.png` (diekstrak dari `<img class="firm-logo">` base64 di `public/panduan-propfirm.html`, ukuran asli)
- Modify: `scripts/check-funded.mjs`

**Interfaces:**
- Produces:
  ```ts
  export type GayaTrading = 'scalper' | 'swing' | 'news' | 'ea' | 'pemula';
  export interface PropfirmRule { id: string; nama: string; logo: string; anchor: string; programAcuan: string; jumlahProgram: number;
    target: string; dailyDD: string; maxDD: string; batasWaktu: string; news: string; weekend: string; consistency: string; payout: string; cocokUntuk: GayaTrading[] }
  export const PROPFIRM_RULES: PropfirmRule[];   // 8 entri, urutan panduan
  export const RULES_DICEK = '1 Desember 2026';
  export function cariRuleFirm(nama: string): PropfirmRule | null; // cocok case-insensitive, abaikan spasi & tanda baca ("Top One Trader" ↔ "TopOne")
  ```
  Nilai diisi dari tabel "Program & parameter" dan bab news/weekend/payout tiap firm di panduan (baca HTML-nya, jangan menebak). `jumlahProgram` = jumlah baris tabel program firm itu (total 8 firm harus 43, sesuai kartu "Program 43" di panduan).

- [ ] **Step 1: Tambah assertion** di `scripts/check-funded.mjs` (bundle `src/lib/propfirmRules.ts` juga):

```js
const R = /* import bundle propfirmRules */;
const html = readFileSync('public/panduan-propfirm.html', 'utf8');
assert.equal(R.PROPFIRM_RULES.length, 8, '8 firm');
assert.deepEqual(R.PROPFIRM_RULES.map(f => f.anchor), ['p-program','fp-program','t5-program','hp-program','of-program','sl-program','tf-program','to-program'], 'urutan & anchor');
for (const f of R.PROPFIRM_RULES) {
  assert.ok(html.includes(`id="${f.anchor}"`), `anchor ada di panduan: ${f.anchor}`);
  assert.ok(existsSync('public' + f.logo), `logo ada: ${f.logo}`);
  for (const k of ['programAcuan','target','dailyDD','maxDD','batasWaktu','news','weekend','consistency','payout']) assert.ok(f[k]?.trim(), `${f.id}.${k} terisi`);
}
assert.equal(R.PROPFIRM_RULES.reduce((s, f) => s + f.jumlahProgram, 0), 43, 'total program = 43');
assert.equal(R.cariRuleFirm('FUNDINGPIPS')?.id, 'fundingpips', 'cari case-insensitive');
assert.equal(R.cariRuleFirm('Top One Trader')?.id, 'topone', 'cari nama panjang');
assert.equal(R.cariRuleFirm('Exness'), null, 'broker bukan prop firm');
```

- [ ] **Step 2: Jalankan** `node scripts/check-funded.mjs` — Expected: FAIL (modul belum ada).
- [ ] **Step 3: Ekstrak logo** dengan skrip sekali pakai di scratchpad (python: regex `<img class="firm-logo" src="data:image/png;base64,...">` per bagian firm → tulis file). Lalu isi `src/lib/propfirmRules.ts` dari isi panduan.
- [ ] **Step 4: Jalankan** `node scripts/check-funded.mjs` — Expected: `OK check-funded`.
- [ ] **Step 5: Commit** `git add src/lib/propfirmRules.ts public/propfirm-logo scripts/check-funded.mjs && git commit -m "feat: prop firm rules data for the member dashboard"`

### Task 4: Komponen sub-tab Panduan & Rules

**Files:**
- Create: `src/components/funded/FundedPanduan.tsx`
- Create: `src/components/funded/FundedRules.tsx`

**Interfaces:**
- Consumes: `hitungRisikoChallenge` (Task 2), `PROPFIRM_RULES`, `RULES_DICEK`, `GayaTrading` (Task 3).
- Produces: `export default function FundedPanduan(): JSX.Element`, `export default function FundedRules(): JSX.Element` (tanpa props).

- [ ] **Step 1: `FundedPanduan`** — isi & urutan sama dengan `public/tips-lolos-funded.html` (hook "8 dari 10", 3 kartu data, timeline cerita, 5 penyebab, 8 aturan, kalkulator, checklist, daftar sumber), gaya token `LP` (salin definisi `LP` yang dipakai DashboardPage/komponen dashboard lain). Link "Panduan Rules Prop Firm" di aturan 3 = `<a href="#funded/rules">`; hash berganti dan DashboardPage membaca ulang lewat listener `hashchange` (Task 6). Kalkulator: `hitungRisikoChallenge`; hasil `null` → tampilkan "–".
- [ ] **Step 2: `FundedRules`** — catatan "Rules dicek {RULES_DICEK} · bisa berubah, cek halaman resmi"; chip filter `cocokUntuk` (Semua + 5 gaya); tabel dalam `<div style={{overflowX:'auto'}}>`, kolom firm (logo + nama + programAcuan) `position: sticky; left: 0` dengan latar; kolom lain = target, daily DD, max DD, batas waktu, news, weekend, consistency, payout; kolom terakhir tombol "Baca lengkap" `href={'/panduan-propfirm#' + anchor}` `target="_blank" rel="noopener"`.
- [ ] **Step 3: Verifikasi** `npm run typecheck 2>&1 | grep -E "components/funded"` — Expected: tidak ada output.
- [ ] **Step 4: Commit** `git add src/components/funded && git commit -m "feat: Funded guide and rules tabs"`

### Task 5: Komponen Rekomendasi, Status, dan Hub

**Files:**
- Create: `src/components/funded/FundedRekomendasi.tsx`
- Create: `src/components/funded/FundedHub.tsx`
- Modify: `src/pages/member/DashboardPage.tsx` (pindahkan isi blok `active === 'funded'` baris ~2394–akhir blok jadi render prop/children untuk sub-tab Status; jangan ubah logikanya)

**Interfaces:**
- Consumes: `cariRuleFirm` (Task 3), `FundedPanduan`, `FundedRules` (Task 4).
- Produces:
  - `FundedRekomendasi({ firms }: { firms: Array<{ id: string; nama: string; logo_url?: string | null; link?: string | null; diskon?: string | null; deskripsi?: string | null }> })` — kartu: logo/inisial, nama, deskripsi, badge diskon + tombol Salin (`navigator.clipboard.writeText`, fallback diam-diam kalau gagal), tombol Daftar (`target="_blank" rel="noopener"`); kalau `cariRuleFirm(nama)` ada → baris "Target · Daily · Max DD" + link `#funded/rules`. Daftar kosong → "Rekomendasi sedang disiapkan mentor" + link `#funded/rules`.
  - `FundedHub({ sub, onSub, firms, statusContent, statusTerkunci }: { sub: SubFunded; onSub: (s: SubFunded) => void; firms: …; statusContent: React.ReactNode; statusTerkunci: boolean })` dengan `export type SubFunded = 'panduan' | 'rules' | 'rekomendasi' | 'status'` dan `export const SUB_FUNDED: readonly SubFunded[]`. Header "FUNDED" + judul "Pusat Funded", baris tab pill (scroll horizontal di HP). `status` + `statusTerkunci` → kartu 🔒 "Status Saya khusus member kelas" + tombol ke `/pricing-kelas`.

- [ ] **Step 1: Buat `FundedRekomendasi.tsx` dan `FundedHub.tsx`.**
- [ ] **Step 2: Di DashboardPage**, ganti isi blok `active === 'funded'` dengan `<FundedHub … statusContent={<>…isi lama tanpa <PanduanPropfirmLink/> …</>} />` (isi lama dipindah utuh, hanya `PanduanPropfirmLink` di dalamnya dihapus).
- [ ] **Step 3: Verifikasi** `npm run typecheck 2>&1 | grep -E "components/funded|member/DashboardPage"` — Expected: tidak ada output.
- [ ] **Step 4: Commit** `git add src/components/funded src/pages/member/DashboardPage.tsx && git commit -m "feat: Funded hub with recommendations and status tabs"`

### Task 6: Pasang di DashboardPage (sidebar, akses, URL, Broker)

**Files:**
- Modify: `src/pages/member/DashboardPage.tsx`

**Interfaces:**
- Consumes: `FundedHub`, `SUB_FUNDED`, `SubFunded` (Task 5); `subTabDariHash`, `simpanTabDiUrl` (Task 1).

- [ ] **Step 1: Sidebar** — `SIDEBAR` item `funded` label `'Funded'`; hapus `'funded'` dari `SIDEBAR_INDIKATOR_TERKUNCI`; di `SIDEBAR_INDIKATOR` sisipkan `sidebarById('funded')` setelah `sidebarById('news')`. Mobile bottom nav (baris ~3375 `{ id: 'funded', icon: '🚀', label: 'Trading' }`) → label `'Funded'`.
- [ ] **Step 2: State sub-tab** — `const [fundedSub, setFundedSub] = useState<SubFunded>(() => subTabDariHash(window.location.hash, SUB_FUNDED, 'panduan') as SubFunded)`; efek simpan URL jadi `simpanTabDiUrl(active, 'dashboard', active === 'funded' ? fundedSub : undefined, 'panduan')`; tambah listener `hashchange` yang men-set `active` (via `tabDariHash`) dan `fundedSub` supaya link `href="#funded/rules"` di komponen bekerja.
- [ ] **Step 3: Akses** — blok render `funded` tidak lagi bersyarat `!isIndikatorMember`; kirim `statusTerkunci={isIndikatorMember}`; hapus `'funded'` dari daftar tab terkunci di blok gembok (baris ~1841).
- [ ] **Step 4: Tombol status di kartu dashboard** (baris ~1617 & ~1657): `onClick={() => { setFundedSub('status'); setActive('funded'); }}`.
- [ ] **Step 5: Menu Broker (`tools`)** — hapus `<PanduanPropfirmLink />` dan bagian render `propfirmList`; tambah kartu kecil "Prop firm, rules & tips lolos funded sekarang ada di menu Funded →" yang memanggil `setFundedSub('rekomendasi'); setActive('funded')`. Hapus import `PanduanPropfirmLink` kalau tak dipakai lagi (komponennya biarkan; dipakai di tempat lain? cek `grep`; kalau tidak dipakai di mana pun, hapus filenya).
- [ ] **Step 6: Verifikasi otomatis** — `npm run typecheck 2>&1 | grep -E "components/funded|member/DashboardPage|lib/tabUrl|lib/funded|lib/propfirmRules"` → tidak ada output; `node scripts/check-tab-url.mjs` → OK; `node scripts/check-funded.mjs` → OK; `npm run build` → sukses.
- [ ] **Step 7: Verifikasi manual** (dev server, Playwright, desktop 1280 & 375 px): login sebagai member kelas dan sebagai pembeli indikator (set `localStorage.mr_session` dengan member nyata dari DB, read-only). Cek: 4 sub-tab ganti & hash berubah; reload di `#funded/rules` tetap di Rules; `/member#funded/xyz` → Panduan; pembeli indikator buka `#funded/status` → terkunci; tabel Rules di 375 px scroll di dalam kotak (`document.documentElement.scrollWidth === 375`); kalkulator kosongkan risk → "–" tanpa NaN; tombol Baca lengkap membuka anchor yang benar; tombol status di kartu dashboard membuka Status Saya.
- [ ] **Step 8: Commit** `git add src/pages/member/DashboardPage.tsx src/components && git commit -m "feat: Funded menu in the member dashboard"`

### Task 7: Data & dokumentasi

**Files:**
- Modify: `CLAUDE.md` (bagian Member Dashboard Tabs: label `funded` = Funded hub + sub-tab hash; Key Files: `src/lib/funded.ts`, `src/lib/propfirmRules.ts`, `src/components/funded/`, `scripts/check-funded.mjs`)

- [ ] **Step 1: Update data** — PATCH `brokers` baris FundingPips `jenis='propfirm'` via Supabase REST; insert `activity_log` (`action: 'Ubah broker'`, `detail: 'FundingPips → jenis propfirm (menu Funded)'`, `admin_name: 'Claude'`). Verifikasi dengan GET.
- [ ] **Step 2: Update `CLAUDE.md`** — catatan: CLAUDE.md sudah punya perubahan lokal pemilik yang belum di-commit; hanya stage hunk milik task ini (`git add -p` tidak tersedia → tanyakan pemilik sebelum commit CLAUDE.md, atau biarkan tidak di-commit dan sebutkan di laporan).
- [ ] **Step 3: Commit** perubahan selain CLAUDE.md sesuai keputusan pemilik; **jangan push** sebelum pemilik setuju.
