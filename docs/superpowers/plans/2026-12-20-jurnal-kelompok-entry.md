# Jurnal Kelompok Entry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Group journal rows by range or POI (`kelompok`) and compare entry methods within each group in Ringkasan.

**Architecture:** Add one nullable text column, `trading_journals.kelompok`. Put a pure function `bandingKelompok()` in `src/lib/jurnalStats.ts`. In `JurnalPage.tsx`, the form gets an input with a datalist, the trade list gets a badge and a filter, and Ringkasan gets a new Panel. The backtest rows are then filled by a one-off REST script.

**Tech Stack:** React + TS, Supabase REST, node assert check script (esbuild bundle).

**Spec:** `docs/superpowers/specs/2026-12-20-jurnal-kelompok-entry-design.md`

## Global Constraints

- The column is optional. Equity, win rate, peringkat and kompetisi must not read it.
- Saving must still work when the migration has not run yet (retry without the column).
- Indonesian UI copy. Use local `C`/`G` style constants and the existing `Panel` component.

## Review Focus

- Groups that differ only by spaces or capital letters ("M5 A" vs "m5 a ") must count as the same group. Trim before comparing; keep case.
- Running rows are ignored in the comparison.
- A Stop Loss skip scenario whose `rr_skenario` is typed positive is still read as −1R, the same rule `ringkasSkip` uses.
- When no row has a group, the Ringkasan card stays hidden.
- Editing a row keeps its `kelompok`, and the row can be removed from its group by clearing the field.

---

### Task 1: `bandingKelompok()`

**Files:** Modify `src/lib/jurnalStats.ts`; Test `scripts/check-jurnal-stats.mjs`

**Interfaces — Produces:**
```ts
export interface BarisKelompok extends BarisSkip { kelompok?: string | null; rr?: number | null; tanggal: string }
export interface CaraEntry { cara: string; kelompok: number; trade: number; tp: number; sl: number; winRate: number; totalR: number; skip: number; rSkenario: number }
export interface IsiKelompok { kelompok: string; tanggal: string; baris: { cara: string; hasil: string; r: number; skip: boolean }[] }
export function bandingKelompok<T extends BarisKelompok>(list: T[]): { cara: CaraEntry[]; kelompok: IsiKelompok[] }
```

**Rules:**
- Group key: `kelompok.trim()`. Rows with an empty key are ignored.
- Running rows are ignored.
- Method (`cara`): `setup.trim()`, or `'Tanpa setup'`.
- A real trade's R comes from `rDari`.
- A skip row (No Entry / Miss Entry) uses its scenario R:
  - Stop Loss = `-|rr_skenario ?? 1|`, Take Profit = `|rr_skenario|`, anything else 0;
  - it counts in `skip` and `rSkenario` only;
  - when the row has no `hasil_skenario`, it counts in `skip` with R 0.
- `CaraEntry.kelompok` = the number of distinct groups the method appears in.
- `winRate` = tp/(tp+sl)·100.
- `cara` is sorted by totalR descending.
- `kelompok` is sorted by newest `tanggal` (the max in the group) descending.

- [ ] **Step 1: Write the failing test** (append before the final `console.log`):
```js
const kb = (kelompok, tanggal, setup, hasil, rr, hasil_skenario = null, rr_skenario = null) => ({ kelompok, tanggal, setup, hasil, rr, hasil_skenario, rr_skenario, pnl: null });
const bk = L.bandingKelompok([
  kb('M5 A', '2026-01-10', 'Entry', 'Stop Loss', -1),
  kb('M5 A ', '2026-01-11', 'Deep', 'Take Profit', 4.6),
  kb('M5 A', '2026-01-11', 'SCOB', 'No Entry', null, 'Take Profit', 3.9),
  kb('M5 B', '2026-02-01', 'Entry', 'Take Profit', 3.8),
  kb('M5 B', '2026-02-01', 'Deep', 'Stop Loss', -1),
  kb('M5 B', '2026-02-02', 'SCOB', 'No Entry', null, 'Stop Loss', 1),
  kb('', '2026-02-03', 'Entry', 'Take Profit', 3),
  kb('M5 B', '2026-02-03', 'Entry', 'Running', null),
]);
const cE = bk.cara.find(c => c.cara === 'Entry');
assert.deepEqual([cE.kelompok, cE.trade, cE.tp, cE.sl, cE.totalR, cE.winRate], [2, 2, 1, 1, 2.8, 50], 'Entry di 2 kelompok, tanpa kelompok & Running diabaikan');
const cS = bk.cara.find(c => c.cara === 'SCOB');
assert.deepEqual([cS.trade, cS.skip, cS.rSkenario], [0, 2, 2.9], 'skip pakai R skenario, SL positif = -1');
assert.equal(bk.cara[0].cara, 'Deep', 'urut total R: Deep 3.6 > Entry 2.8');
assert.deepEqual(bk.kelompok.map(k => k.kelompok), ['M5 B', 'M5 A'], 'kelompok terbaru dulu, spasi di-trim');
assert.equal(bk.kelompok[1].baris.length, 3);
assert.deepEqual(L.bandingKelompok([kb(null, '2026-01-01', 'Entry', 'Take Profit', 3)]), { cara: [], kelompok: [] });
```
- [ ] **Step 2: Run the check and confirm it fails**
  - Run: `node scripts/check-jurnal-stats.mjs`
  - Expected: FAIL with `L.bandingKelompok is not a function`.
- [ ] **Step 3: Implement `bandingKelompok`** in `src/lib/jurnalStats.ts`, after `ringkasSkip`. Reuse `angka`, `bulat` and `rDari`.
- [ ] **Step 4: Run the check and confirm it passes**
  - Run: `node scripts/check-jurnal-stats.mjs`
  - Expected: `check-jurnal-stats: OK`.
- [ ] **Step 5: Commit** — `feat(jurnal): bandingKelompok untuk perbandingan cara entry per kelompok`

### Task 2: Migration + JurnalPage UI

**Files:**
- Create `supabase-jurnal-kelompok-migration.sql`
- Modify `src/pages/member/JurnalPage.tsx` (type ~L75, `EMPTY_FORM` ~L107, `KOLOM_SIMULASI` ~L112, `handleSave` ~L373, edit-fill ~L449, filters ~L235/L625, list rows ~L1011, Ringkasan ~L1191)
- Modify `CLAUDE.md` (Multi-Account Trading Journal paragraph)

**Interfaces — Consumes:** `bandingKelompok` from Task 1.

- [ ] **Step 1: Write the migration.** One statement: `alter table trading_journals add column if not exists kelompok text;` with a header comment pointing to the spec.
- [ ] **Step 2: Wire the form and saving.**
  - Add `kelompok?: string | null` to the entry type and `kelompok: ''` to `EMPTY_FORM`.
  - Payload: `kelompok: form.kelompok.trim() || null`.
  - Add `'kelompok'` to the retry-without list. Rename the list to `KOLOM_OPSIONAL` and keep the same behaviour.
  - Edit-fill: `kelompok: e.kelompok ?? ''`.
  - The input goes in the main form next to Setup. Label: "Kelompok (1 range / 1 POI)". Placeholder: `mis. M5 5419.37→4996.10`. It uses `<datalist id="jr-kelompok">` holding the distinct trimmed groups of `entries`.
  - Help text under it: "Isi sama untuk semua entry di range/POI yang sama (agresif, deep, konfirmasi) supaya bisa dibandingkan di Ringkasan."
- [ ] **Step 3: Add the filter and badge to the trade list.**
  - New state `filterKelompok`, shown as a select next to the setup filter. The select appears only when at least one group exists.
  - Filter clause: `(!filterKelompok || (e.kelompok || '').trim() === filterKelompok)`.
  - In each row, a small mono badge `▦ {kelompok}` sits under the setup text. Clicking it sets `filterKelompok`.
- [ ] **Step 4: Add the Ringkasan Panel** "Perbandingan cara entry per kelompok".
  - Subtitle: "Entry di range/POI yang sama. Skip dihitung dari hasil skenario (kalau diambil)."
  - Render it only when `bandingKelompok(entries).kelompok.length > 0`.
  - **Table 1**, one row per method: Cara · Kelompok · Trade · TP/SL · WR · Total R · Skip (R skenario).
  - **Table 2:** the 15 newest groups. Each shows its name and date, then chips per row: `Entry: TP +3.8R` / `Deep: SL -1R` / `SCOB: skip (TP +3.9R)`.
  - A "Lihat semua" toggle shows the rest.
- [ ] **Step 5: Verify.**
  - Run `npm run typecheck` and `npm run lint`. Expected: no new errors in the touched files.
  - Run `node scripts/check-jurnal-stats.mjs`. Expected: OK.
  - In the dev server, open the Jurnal tab with mock or REST data, not as a real member. The form field, badge, filter and Panel render with no console errors.
- [ ] **Step 6: Document in `CLAUDE.md`.** Add one sentence to the Multi-Account Trading Journal section: `kelompok` groups entries of one range/POI; `bandingKelompok()`; the migration file name.
- [ ] **Step 7: Commit** — `feat(jurnal): kelompok entry per range/POI + perbandingan cara entry di Ringkasan`. Ask the owner before committing `CLAUDE.md`.

### Task 3: Group the backtest rows (after the owner runs the migration)

**Files:** scratchpad script only.

- [ ] **Step 1:** Check the column exists: GET `trading_journals?select=kelompok&limit=1` returns 200.
- [ ] **Step 2:** Build the groups for account `1f05d1d5-…`:
  - Key = `"<TF> <origin>→<end>"` of the leg named in `alasan`.
  - Leg-group rows (Simple SMC, Skip – range >1400, Konfirmasi SCOB, High Risk Counter) use that leg key.
  - Pijakan rows and Internal POI rows use `"POI <bot>–<top>"`.
  - Rows with no leg in `alasan` stay ungrouped.
  - Print the mapping for review before patching.
- [ ] **Step 3:** PATCH each row. Afterwards, the count of grouped rows should equal the number of mapped rows.
