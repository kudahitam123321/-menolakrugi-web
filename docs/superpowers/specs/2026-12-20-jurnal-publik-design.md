# Published journals ("Jurnal Member"): design + plan

Approved by the owner on 20 Dec 2026 ("tampilkan saja" → dollar amounts are visible; "oke setuju, lanjut").

## Why

Members want to learn from each other's journals. A member can publish a trading account. Other members then see that journal in the same full view, but read-only.

## Decisions

- **Publish per account.** Two new columns on `trading_accounts`: `publik boolean default false` and `publik_at timestamptz`, added by `supabase-jurnal-publik-migration.sql`. The toggle lives in Pengaturan → Kelola akun ("Publikasikan" / "Tarik"). Publishing sets `publik_at = now()`; withdrawing sets it to null.
- **Everything is shown,** dollar amounts included: KPI, charts, Ringkasan, Daftar Trade, mentor corrections and the overall evaluation.
- **Read-only view.** `JurnalPage` gets a `lihat` prop: `{ memberId, akunId, nama }`.
  - Data is read for that member.
  - The account picker lists only that member's **public** accounts.
  - "Semua akun" is never offered, so private trades never mix in.
  - No auto-creation of "Akun 1".
  - Hidden: Import/Download/Hapus Semua, the Input and Pengaturan tabs, Edit/Hapus/Jadikan Entry, and "+ Kelola akun".
  - A banner reads "📖 Jurnal milik X · hanya lihat" and has a "← Kembali" button.
  - Download Excel is hidden too, so other members cannot bulk-copy someone's data.
- **Where it lives.** The Jurnal Trading tab gets sub-tabs **Jurnal Saya | Jurnal Member**, through a new wrapper `src/components/jurnal/JurnalTab.tsx`.
  - "Jurnal Member" (`JurnalMember.tsx`) shows one card per public account: member name, tier, account name, trade count, WR, total R, net $, last trade date.
  - Cards can be sorted by **Terbaru** (newest `publik_at`, or newest trade) or **Performa** (total R).
  - The viewer's own public accounts are listed too, marked "(kamu)".
- **Badge BARU** on the "Jurnal Member" sub-tab. It counts other members' accounts whose `publik_at` is newer than `localStorage mr_jurnal_publik_seen_<memberId>`. Opening the sub-tab marks the accounts as seen.
- **Peringkat.**
  - `LeaderboardPage` loads the members whose main account is public and shows 📖 next to their LIHAT button.
  - In `DashboardPage`, `viewMemberJurnal` opens the Jurnal tab in read-only view when the main account is public. Otherwise it keeps the old 30-trade modal.
- **No migration yet** means the query on `publik` errors. In that case the gallery shows "belum ada jurnal publik", the publish button shows an error message, and nothing else breaks.

## Not in scope

- Comments and likes.
- A public (logged-out) page.
- Notifications through `announcements`.
- Server-side access control. The app uses open RLS by design (see CLAUDE.md), so the read-only rule is enforced in the UI.

## Plan (native execution)

1. **TDD `src/lib/jurnalPublik.ts`**, checked by `scripts/check-jurnal-publik.mjs`. Functions:
   - `ringkasPublik(akun, trades, utamaId)` → `{ trade, tp, sl, winRate, totalR, netPnl, terakhir }`
   - `urutkanPublik(list, 'terbaru'|'performa')`
   - `hitungPublikBaru(akun, seenIso, myId)`
   - `bacaSeenPublik` and `tandaiSeenPublik`

   Commit.
2. **Migration and UI.** Migration, the `JurnalPage` `lihat` mode, `JurnalTab`, `JurnalMember`, the publish toggle in `KelolaAkun`, the 📖 icon and routing in Peringkat, and the `DashboardPage` wiring.
   - Typecheck: no new errors in touched files.
   - Lint: problem count unchanged.
   - Harness check with mock REST.

   Commit.
3. **Final review,** then fix Critical/Important findings.
