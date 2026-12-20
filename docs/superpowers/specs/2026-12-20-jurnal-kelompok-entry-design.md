# Jurnal: grouping entries by range / POI — design

Approved by the owner on 20 Dec 2026 ("oke setuju, lanjut").

## Why

One real-structure range, or one POI (pijakan H1, internal POI), can produce 2–4 entries at once. For example: aggressive Entry 0.725, Deep 0.824, SCOB M5, SCOB HTF M15, and stack. Today the journal stores each one as a separate row with nothing linking them.

At the end of backtesting the owner wants to keep only **one** entry method. To choose it, he needs to compare methods within the same range or POI. For example: "out of 10 POIs, aggressive won 3, SCOB won 5", or "if I only used SCOB, the total would be +xR".

## Goals

- Rows can be marked as belonging to one group (same range / same POI). The field is optional and available to all members.
- Ringkasan shows a comparison of entry methods across groups.
- The owner's backtest account (sincan Backtest) is grouped automatically for all existing rows.

## Not in scope

- Auto-detecting groups from price data inside the app.
- Any change to equity, win rate, peringkat or kompetisi. None of them read the new column.

## Approaches

1. **Text column `kelompok` + a datalist of existing groups (chosen).** Simple. Works for both members and backtest, and needs only one migration.
2. A separate `jurnal_kelompok` table with a foreign key. Cleaner data, but it adds CRUD UI and a second query. Too heavy for this need.
3. Inferring groups from the text of `alasan`. Unreliable, and members do not write a fixed format.

## Design

- **Migration** `supabase-jurnal-kelompok-migration.sql`: `alter table trading_journals add column if not exists kelompok text;`
- **Form:** a "Kelompok (1 range / 1 POI)" input with a datalist of the account's existing groups and a placeholder such as `M5 5419.37→4996.10`. On save, if the column is missing, the form retries without it, the same way it does for the simulation columns.
- **Trade list:**
  - Each row that has a group shows a small badge with the group name.
  - A new "Kelompok" filter selects one group.
- **Ringkasan** gets a new card, "Perbandingan cara entry per kelompok", which is shown only when at least one row has a group:
  - **Recap per method:**
    - The method is the trimmed `setup` text.
    - The recap shows how many groups the method appeared in, TP, SL, win rate and total R for real trades.
    - It also shows the scenario R of skip rows (`rr_skenario`) separately, as "kalau diambil".
    - Rows are sorted by total R.
  - **Table per group:** the newest groups first, showing each row's method and its result (TP +xR / SL / skip scenario).
- **Logic:** `bandingKelompok()` in `src/lib/jurnalStats.ts`, checked in `scripts/check-jurnal-stats.mjs`.

## Left to the builder

- Exact styling follows the existing Ringkasan cards.
- Grouping the backtest rows is done by a one-off REST script after the migration runs. That script is not part of the app.
