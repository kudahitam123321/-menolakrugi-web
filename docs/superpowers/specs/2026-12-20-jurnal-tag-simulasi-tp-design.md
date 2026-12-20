# Jurnal: tags, TP simulation, "only use one method" — design + plan

Approved by the owner on 20 Dec 2026 ("oke setuju, lanjut").

## Why

At the end of backtesting the owner wants to choose one entry method and one TP rule. Three pieces of data already exist but are not used well:
- the highest R price reached on each trade (`mfe_r`);
- the groups (`kelompok`);
- the context, which is buried inside the `setup` text.

## Design

### 1. TP simulation: `simulasiTP(list, x)` in `src/lib/jurnalStats.ts`

Only real trades are counted (not `BUKAN_TRADE`).

**Rows that closed in profit** (Take Profit / SL Profit):
- top = max(|rr|, mfe_r).
- If x ≤ top, the row counts as **+x**.
- Otherwise it counts as **unknown**: price was already closed, so we cannot tell whether it would have reached x.

**Stop Loss / Break Even rows:**
- With `mfe_r` filled in: mfe ≥ x gives **+x**; otherwise the row keeps its real result (−1 / 0).
- With no `mfe_r`: **unknown**.

**Output:**

```ts
{ x, trade, menang, takDiketahui, rSim, rAsliSama, rAsli, wrSim }
```

- `rAsliSama` is the real R over the same known rows, so the comparison is fair.
- `rAsli` is the real R over all trades.

**UI:** a "Simulasi TP" card in Ringkasan with one row for each of 1, 1.5, 2, 2.5, 3 and 4R, plus the original result (TP next BOS).

### 2. Tags

**Data:**
- New column `trading_journals.tags text[]`, added by `supabase-jurnal-tags-migration.sql`.
- `tags` joins `KOLOM_OPSIONAL`, so a save still works before the migration runs.

**Form:** clickable chips in two groups, plus a free-text input (Enter adds a custom tag).
- `TAG_CARA` = Agresif Entry, Agresif Deep, SCOB M5, SCOB HTF M15, Stack M5+M3, Stack M3, POI Agresif
- `TAG_KONTEKS` = Searah H1, Counter H1, Range >1400, Pijakan H1, Internal POI, High Risk

Both lists are exported from `jurnalStats.ts`.

**Tag filter bar** above the jurnal tabs:
- It shows every tag that exists in the selected account.
- Selecting tags filters `entries` for every tab. Rows must have all the selected tags.
- The bar has a clear button, and the filter resets when the account changes.

**Per-tag table:** a "Performa per tag" card in Ringkasan, computed by `performaTag(list)`. It works like `performaSetup`, with each tag as a key.

**Trade list:** tags show as small chips under the setup.

### 3. "Only use one method": `bandingCara(list)`

- Only rows that have a `kelompok` and a `TAG_CARA` tag are used.
- R is the real R, or the scenario R for skip rows (same rule as `bandingKelompok`).

**Output per method:**

```ts
{ cara, kelompok, totalR, menang, trade, skip }
```

- `kelompok`: the number of groups where this method formed.
- `totalR`: the sum of R in those groups. Groups where the method did not form add 0.
- `menang`: the number of groups where this method had the highest R among the methods in that group. Ties count for each method.

**UI:** a "Kalau cuma pakai 1 cara" table inside the "Perbandingan cara entry per kelompok" card, shown when at least one row has a method tag.

### Backtest data

After the migration, tag the 58 rows of the sincan Backtest account with a script built from their setup and alasan.

## Not in scope

- Changes to equity, peringkat or kompetisi.
- Server-side filtering.

## Plan (native execution)

1. **TDD the stats functions.** Add failing cases to `scripts/check-jurnal-stats.mjs` for `simulasiTP`, `performaTag`, `bandingCara` and `cocokTag`, then implement until `check-jurnal-stats: OK`. Commit.
2. **Migration and UI.** Write the migration, then build the form chips, the save/edit wiring, the filter bar, the chips in the list, and the three Ringkasan cards.
   - Run typecheck. The touched files must have no new errors.
   - Run lint. The problem count must not change.
   - Check in the harness with mock REST data.
   - Commit.
3. **Final review** by a fresh reviewer, then fix Critical/Important findings.
4. **After the owner runs the migration,** fill the backtest tags with a REST script.
