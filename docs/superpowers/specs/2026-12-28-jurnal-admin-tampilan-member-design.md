# Admin journal view = member journal view

Approved by the owner on 2026-12-28 ("Ya, kerjakan"), extended the same day: "saya bisa koreksi perjurnal, per entryan".

## Why

The admin journal detail in `AdminPage.tsx` was a separate old table. New journal features (charts, tags, filters, simulations, photos inline) never appeared there. The list also counted only main accounts, so a member whose trades are all in another account did not appear and could not be opened.

## Goals

- The admin sees a member's journal through the same `JurnalPage` the member uses, with every account, published or not. 🔒 marks an unpublished journal.
- Correction per entry, written next to the trade's photos and notes.
- Evaluation per journal (trading account), next to the existing evaluation of the member as a whole.
- The list shows every member who has a trade in any account ("3 jurnal · 96 trade"). Members without trades are found by search.

## Non-goals

- The admin does not add, edit or delete single trades of a member.
- Ranking, competition and win rate in the list still count the main account only.

## Approaches

1. **Admin mode in `JurnalPage` (chosen).** `lihat.admin` on top of the existing read-only mode. One view to maintain.
2. Restyle the old admin table. Faster, but it falls behind again with every new journal feature.

## Design

- **`JurnalPage`**: `lihat.admin` lifts the public-only filter, allows "Semua akun", and replaces the evaluation cards with `EvaluasiAdmin` and the correction cell with `KoreksiAdmin`. `memberId` is the journal owner, so import, export and delete reuse the member functions and act on the account on screen. They sit in a "⋯" menu.
- **Start account**: the main one, or "Semua akun" when the main one is empty and others are not (`akunAwalAdmin`).
- **Evaluation per journal**: table `journal_akun_reviews` (one row per `account_id`), and `journal_review_riwayat.account_id` (null = member as a whole). `simpanEvaluasi({ akunId })` writes there. Members see the card on that journal; the toast and the menu badge count it. In the public viewer it shows on that account only.
- **Migration not run**: the select fails, the per-journal card shows a notice to the admin, and nothing changes for members. The realtime listener uses its own channel, so a missing table cannot break the other notifications.
- **List**: `src/components/admin/JurnalAdmin.tsx`, numbers from `src/lib/jurnalAdmin.ts`.
- **Removed**: "Import Ganti Semua". It deleted the trades of all accounts and imported into one, without asking. Use "Hapus Semua" on an account (asks first), then import.

## Checks

`node scripts/check-jurnal-admin.mjs`, `check-riwayat-evaluasi.mjs`, `check-koreksi-jurnal.mjs`.
