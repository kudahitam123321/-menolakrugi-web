# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start Vite dev server
npm run build        # Production build
npm run lint         # Run ESLint
npm run preview      # Preview production build
npm run typecheck    # TypeScript check (tsc --noEmit -p tsconfig.app.json)
```

There is no test suite. Validate changes by running the dev server. Playwright is installed as a dev dependency but has no written tests.

## Feature Documentation

Non-trivial features are documented in `docs/superpowers/` as paired files before implementation: `specs/<date>-<feature>-design.md` (design spec) and `plans/<date>-<feature>.md` (implementation plan). When picking up work on an existing feature, check for a matching pair here first — it usually explains the "why" behind schema/UI decisions better than the code alone.

## Deployment

The app is deployed on **Cloudflare Pages**. Pushing to `main` triggers an automatic deploy. There is no manual deploy step.

## Architecture

**Menolak Rugi** is a React + TypeScript SPA for a trading education platform (Smart Money Concept). All content is in Indonesian.

### Routing

No routing library. `App.tsx` inspects `window.location.pathname` in a `getPage()` function and conditionally renders the correct page component. Navigation is done via `window.location.href` assignments.

```
/                      → LandingPage
/login                 → LoginPage
/signup                → SignupPage
/checkout              → CheckoutPage (member tier upgrade, ?aktifkan=1 to renew — see "Member Upgrade")
/payment               → PaymentPage
/partnership           → PartnershipPage step="intro"
/partnership/broker    → PartnershipPage step="broker"
/partnership/confirm   → PartnershipPage step="confirm"
/calendar              → CalendarPage
/komunitas             → KomunitasPage
/discord-callback      → DiscordCallbackPage
/competition           → CompetitionPage (standalone, or embedded as a DashboardPage tab)
/bayar                 → BayarPage (visitor payment page from landing page CTA)
/bayar/akun            → BayarAkunPage (post-submit account credentials, ?order=<uuid>)
/backtest-indikator    → public/backtest-indikator.html (static file, NOT a React page — see "Backtest Page")
/pricing-indikator     → PricingIndikatorPage (indicator product pricing, moved out of LandingPage's old ProductPreview)
/pricing-kelas         → PricingKelasPage (class/course pricing)
/panduan               → PanduanPage (public help center; content in src/lib/panduan.ts, topic anchors like #klaim-v5)
/trading-plan          → DashboardPage (member, opens trading-plan tab)
/member                → DashboardPage (requires session)
/member/kurikulum      → CurriculumPage
/admin/trading-plan    → AdminPanel
/admin/competition     → AdminPanel (opens competition management tab)
/admin/panel           → AdminPanel (new URL)
/admin                 → AdminPanel (legacy URL, same component)
```

There are legacy page files (`src/pages/DashboardPage.tsx`, `src/pages/MemberPage.tsx`) that are no longer the primary entry points.

**Important**: `src/pages/AdminPage.tsx` is **not** legacy — `AdminPanel.tsx` imports it and renders `<AdminPage embedded={true} initialTab={...} />` as the main content area for most admin tabs. Broker management (CRUD + logo upload), video management, member management, and most admin tab UIs live inside `AdminPage.tsx`, not `AdminPanel.tsx`. `AdminPanel.tsx` is the shell (sidebar + notifications) that delegates content rendering to `AdminPage`.

The old landing-page section components in `src/components/` (`Navbar.tsx`, `Hero.tsx`, `Courses.tsx`, `Footer.tsx`, etc.) are imported in `App.tsx` but **unused** — `App.tsx` renders `<LandingPage />` directly for the home route. Do not add new logic to those files.

**Stale root-level files**: `App.tsx` and `theme.ts` exist at the project root **and** inside `src/`. The root-level copies are leftover artifacts — always edit `src/App.tsx` and `src/lib/theme.ts`. `INTEGRATION_GUIDE.tsx` at the project root is also a stale planning artifact; ignore it.

### Session Management

No auth library. Session stored in `localStorage` under key `mr_session` as a plain object. Each component that needs the session reads it directly — there is no shared `getSession` utility; the pattern is copy-pasted inline:

```ts
const raw = localStorage.getItem('mr_session');
const session = raw ? JSON.parse(raw) : null;
// session shape: { id, nama, tier, role, email, ... }
```

Logout is done by calling `localStorage.removeItem('mr_session')` then redirecting to `/login`.

**Gotcha**: `LandingPage.tsx`'s navbar checks `localStorage.getItem('mr_member')` (not `mr_session`) for login status — this is an inconsistency from legacy code. `CompetitionPage.tsx` and `DiscordCallbackPage.tsx` also read `mr_member` (from either localStorage or sessionStorage) instead of `mr_session`. All other pages use `mr_session`.

### Data Layer

All data comes from Supabase (PostgreSQL + RLS). The client is initialized in `src/lib/supabase.ts` with a hardcoded public anon key. There is also `src/lib/supabaseClient.ts` — a second client file; prefer `src/lib/supabase.ts` for all new code.

Queries are raw `.from('table').select()...` chains — no ORM. Custom hooks in `src/hooks/index.ts` encapsulate all Supabase queries with fallback data where appropriate (e.g., `PRICING_FALLBACK` in `usePricing`).

**Critical RLS gotcha**: This app uses custom localStorage-based auth, **not** Supabase Auth. `auth.uid()` is always `null` at the database level. All RLS policies must use `using (true)` / `with check (true)` — access control is enforced at the application layer, not the database layer. Using `auth.uid()` in a policy will silently block inserts/updates. See `supabase-competition-rls-fix.sql` for the fix pattern.

Key tables: `members`, `pricing_tiers`, `videos`, `journals`, `watch_history`, `testimonials`, `brokers`, `partnerships`, `activity_log`, `trading_plan_config`, `advance_requests`, `partnership_claims`, `landing_gallery`, `competitions`, `trading_journals`, `journal_settings`, `oneonone_requests`, `products`, `orders`, `payment_methods`, `discount_codes`, `announcements`, `discord_messages`, `landing_preview_config`.

`products` has columns `panduan_url` and `panduan_name` (nullable) — admin can attach a downloadable guide file per product (`.pdf`, `.docx`, `.pptx`, etc.). Files stored in the `materi` bucket with `panduan_produk_*` prefix. Member's `produk` tab shows a "Download Panduan" button when the column is set. Migration: `supabase-products-panduan-migration.sql`.

`members` has columns `last_seen` (ISO timestamp, updated on login and every 2 min while dashboard is open — used for "Online Sekarang" / "Terakhir Login" in admin), `funded_status` (prop firm status string: `'DA'` | `'P1'` | `'P2'` | `'Master'` | `'MPAID'`; always written to DB first, Discord bot update is optional/async with 8 s timeout), and `tradingview_url` (per-member TradingView chart link, set in `AdminPage.tsx`, shown in `DashboardPage.tsx`).

`orders` has extra columns `plan_type`, `kode_diskon`, `diskon_applied` (added in `supabase-orders-rls-fix.sql`), plus `activated_at` (set by `AdminPage.tsx` when admin flips an order to `'aktif'`; used to compute monthly/yearly product due dates — see `supabase-orders-activated-at-migration.sql`) and `no_hp` (buyer WhatsApp number from the `/bayar` form, see `supabase-orders-no-hp-migration.sql`).

**Indicator tier naming gotcha**: indicator product buyers were originally tagged with `tier: 'SMC Trial'` on their `members` row, which collided with the real class "Trial" tier. `supabase-indikator-tier-migration.sql` documents the one-time manual migration (run 2026-07-07) that moved them to indicator-specific tier values based on their order's `plan_type`.

**Visitor payment / auto account creation**: `BayarPage.tsx` (`/bayar`) submits the form by first inserting a new row into `members` directly (`tier: 'SMC Trial'`, a random 8-char generated `password`, `is_active: false`), then inserting the linked `orders` row (`member_id` set to the new member), then redirecting to `/bayar/akun?order=<orderId>`. `BayarAkunPage.tsx` looks up the order and its member to display the login credentials (name + generated password) and a "confirm via WhatsApp" button. The account stays unusable until an admin flips `is_active` to `true` after verifying payment — `LoginPage.tsx` blocks login while `is_active === false`. `payment_methods` rows have a `jenis` column (`'bank'` | `'qris'`); QRIS methods render a `qris_image_url` image instead of `nomor_rekening`/`nama_rekening`.

**Table name gotcha**: The broker/prop firm table is `brokers` (not `funded_brokers`). It has columns `jenis` (`'broker'` | `'propfirm'`), `logo_url` (optional image), `nama`, `link`, `diskon`, `deskripsi`, `urutan`.

Supabase Storage buckets:
- `gallery` — landing-page images (Admin `galeri` tab). Metadata in `landing_gallery`.
- `materi` — video files, downloadable course files, **and broker/prop firm logos** (`brokerlogo_*.ext` prefix). All non-gallery uploads go here.

Admin operations are logged via the module-level `logActivity(action, detail, adminName)` function in `AdminPanel.tsx`, which writes to `activity_log`.

`announcements` stores admin broadcast messages (judul, content, type: `'info'`|`'warning'`|`'success'`). Members see these in real-time via a Supabase subscription in `DashboardPage`. `discord_messages` is a queue table for sending Discord bot messages — admin inserts a row, the Discord bot polls and sends, updating `status` (`'pending'`|`'sent'`|`'error'`). This pattern was introduced to bypass HTTP/CORS issues when calling the bot directly from the browser. `landing_preview_config` is a single-row config table (id=1, upsert pattern) holding the YouTube URL and three pricing plan cards shown on the landing page product preview section.

### Cloudflare Pages Functions

`functions/api/mrbot/[[path]].js` is a Cloudflare Pages Function that proxies requests from the browser to the Discord bot, forwarding both path and query string. The proxy path is `/api/mrbot/*`. This resolves the mixed-content CORS issue of calling an HTTP bot from an HTTPS page. When browser → bot calls fail (e.g., bot is down), the code falls back to inserting into the `discord_messages` queue table instead.

**Bot hosting**: the bot is deployed on **Railway** (`https://menolakrugi-bot-production.up.railway.app`, repo `kudahitam123321/menolakrugi-bot`), not Wispbyte. Wispbyte was tried first but doesn't work with this proxy: Wispbyte assigns an arbitrary high port (e.g. `12772`) via `SERVER_PORT`, and Cloudflare Pages Functions/Workers block outbound `fetch()` to non-standard ports at the edge (returns a `403`/`error code: 1003` — easy to misdiagnose as a path-naming or anti-phishing block instead of a port restriction). Railway serves over standard HTTPS (443), which Cloudflare allows. If the bot is ever redeployed elsewhere, the host must serve HTTPS on a standard port (443/80) for the proxy to work — do not use a raw IP:high-port origin.

The member dashboard's `pengaturan` tab has a "Hubungkan via Discord OAuth" button (`DashboardPage.tsx`) that starts the OAuth flow — note the `REDIRECT_URI` is hardcoded there and must exactly match both the bot's `REDIRECT_URI` env var and a registered redirect in the Discord Developer Portal (OAuth2 → General). `DiscordCallbackPage.tsx` (`/discord-callback`) completes it by reading the member id from `mr_member`, calling the bot via the proxy to link the account and assign the Discord auto-role, then updating trading status through the same proxy.

The `xlsx` package is available for data exports (e.g., exporting member lists or journal data from the admin panel).

### State Management

No state management library. Components use `useState`/`useEffect` with direct Supabase calls. Large pages like `DashboardPage` and `AdminPanel` manage all their state locally.

### Design System

Design tokens are CSS custom properties in `src/index.css`, referenced via the `MR` object in `src/lib/theme.ts`. Use `var(--mr-*)` in React inline styles.

**Inline style pattern**: Large page files (DashboardPage, AdminPanel, JurnalPage, etc.) define their own local `C` and `G` constants at the top of the file that alias CSS variables — they do **not** import `MR` from `theme.ts`. Match this pattern when editing those files. Exception: `LandingPage.tsx` imports `MR` directly from `theme.ts` and defines all its sub-sections as local functions within the same file (e.g. `NavBar`, `PricingSection`) rather than separate component files.

```ts
const C = { bg: 'var(--mr-bg)', panel: 'var(--mr-panel)', text: 'var(--mr-text)', ... };
const G = { gold: 'var(--mr-gold)', gold2: 'var(--mr-gold2)' };
```

**Dark/light mode**: Toggle is supported via `initTheme()` / `toggleTheme()` in `theme.ts`. The `data-theme` attribute on `<html>` switches the palette; stored in `localStorage` as `mr_theme` (default: `'dark'`).

Primary accent (`--mr-gold`) is **green** (`#16a34a`), not yellow — it maps to the "profit green" brand color despite the variable name. Key semantic tokens:

| Token | Dark value | Purpose |
|---|---|---|
| `--mr-bg` | `#090909` | Page background |
| `--mr-text` | `#e7e5e4` | Body text |
| `--mr-gold` | `#16a34a` | Primary CTA / accent |
| `--mr-up` | `#22c55e` | Profit / positive |
| `--mr-down` | `#ef4444` | Loss / negative |

Fonts are **Geist** (sans-serif) and **Geist Mono** (monospace), referenced as `'"Geist",system-ui,sans-serif'` and `'"Geist Mono",monospace'` in inline styles. `lucide-react` is available for icons. Responsive layout uses CSS variables like `--pad-page` and `--font-hero` overridden at mobile breakpoints. Tailwind is used for utility classes alongside inline styles.

### Tier System

Four primary membership tiers: **Trial**, **Bronze**, **Gold**, **Platinum**. A legacy `smc silver` value also exists in the `Member` type. Tier controls video access (`tier_access` column on `videos`). Tier accent colors are mapped in `theme.ts` via `TIER_ACCENT`. Admin roles: `member`, `admin`, `superadmin`.

### Member Dashboard Tabs

`DashboardPage` (`src/pages/member/DashboardPage.tsx`) is a sidebar-driven SPA-within-a-SPA. The sidebar IDs determine which tab renders; the active tab is mirrored in the URL hash (`/member#jurnal`, same for `/admin/panel#<id>`) so a reload stays on it — `src/lib/tabUrl.ts`, checked by `node scripts/check-tab-url.mjs`:

`dashboard` · `kelas` · `materi` · `news` (Chart) · `jurnal` · `trading-plan` · `komunitas` · `tools` (Broker) · `produk` (Produk Indikator) · `funded` (Funded hub) · `1on1` (1-on-1 Mentoring) · `peringkat` · `competition` · `sertifikat` · `ulasan` · `referral` · `pengaturan` · `bantuan` · `logout`

The `funded` tab ("Funded", formerly "Status Trading") is a hub with sub-tabs in the hash — `#funded` (Panduan: dashboard copy of `public/tips-lolos-funded.html` — 8 aturan, risk calculator, 12 Tamparan, Kesimpulan, daily checklist sharing localStorage key `mr_ceklis_<YYYY-MM-DD>` with the public page), `#funded/rules` (9 prop firm comparison from `src/lib/propfirmRules.ts` with a rating badge per firm, logos in `public/propfirm-logo/`, "Baca lengkap" → `/panduan-propfirm#<anchor>`), `#funded/rekomendasi` (mentor picks = `brokers` rows with `jenis = 'propfirm'`, plus the 9-firm rating ranking `PERINGKAT`/`REPUTASI`), `#funded/status` (funded status + Discord; the `'Ap'` DB value is shown as "AP" but must stay `'Ap'` for the bot). Indicator buyers can open it; only Status Saya is locked for them. Components in `src/components/funded/`; logic in `src/lib/funded.ts`; checked by `node scripts/check-funded.mjs` (also checks the rules data against the guide's anchors and `REPUTASI` against the guide's "Ringkasan rating" table). When `public/panduan-propfirm.html` changes, update `src/lib/propfirmRules.ts` too; when `public/tips-lolos-funded.html` changes, update `src/components/funded/FundedPanduan.tsx` by hand (no automated check). Use translucent `rgba()` tints, not light hex backgrounds, in these components — the dashboard defaults to the dark "kaca" theme. Spec: `docs/superpowers/specs/2026-12-02-menu-funded-dashboard-design.md`.

The `1on1` tab lets Gold/Platinum members request a 1-on-1 mentoring session (form: Discord nickname + topic). Trial/Bronze see a locked upgrade prompt. Backed by the `oneonone_requests` table. Admin approves with a scheduled datetime or rejects with a reason in the `ApprovalsTab`.

`kelas` ("Kelas Saya") renders `src/components/kelas/JalurBelajar.tsx`: the curriculum as a vertical roadmap (Intro → Basic → Tips Basic → Advanced → Tips Advanced) with progress from `member_progress`, plus a collapsible "Panduan Urutan Belajar" (`PanduanUrutan`, collapsed state in localStorage `mr_panduan_kelas_tutup`) whose buttons jump to the Jurnal tab / advance request via `onBukaTab`. The Intro step is hidden when no intro videos exist.

`tools` ("Broker") renders `src/components/broker/BrokerTab.tsx` (broker cards with mentor note, 3-step "Cara Buka Akun", shortcut to `#funded/rekomendasi`, prop firm rules). The old lot-size calculator was removed on purpose — don't re-add it.

The dashboard uses the dark "kaca" (glass) look by default for every member (`.mr-dash-kaca` in `src/index.css`; `?kaca=0` turns it off and is remembered in localStorage `mr_dash_kaca`).

`JurnalPage` and `LeaderboardPage` are rendered as tabs inside `DashboardPage`, not as standalone routes.

### Admin Panel Tabs

`AdminPanel` (`src/pages/admin/AdminPanel.tsx`) is the shell; the sidebar is `src/components/admin/AdminSidebar.tsx`: "Cari menu" filter (Enter opens the first match), collapsible to icons (localStorage `mr_admin_sidebar_kecil`), and a slide-in drawer below 1024px opened by the ☰ button in the top bar. Sections and their tab IDs (`SIDEBAR_SECTIONS`):

- **HARIAN**: `produk` (Pesanan & Produk: catalog, orders, payment methods, discount codes) · `approvals` · `member` · `referral` · `jurnal`
- **MEMBER**: `progress` · `competition` (renders `AdminCompetitionPage`; also `/admin/competition`) · `pengumuman`
- **KONTEN**: `video` · `trading-plan` · `rating` · `broker` · `proprules` · `galeri`
- **SISTEM**: `admin` · `log` · `pengaturan`

The admin uses the same glass "kaca" look as the member dashboard by default (night-sky background, glass main frame; `?kaca=0` turns it off, remembered in localStorage `mr_admin_kaca`). Old tabs in `AdminPage.tsx` hardcode dark backgrounds (`#111`, `#0d0d0d`, …); `.ap-kaca main [style*="background: rgb(...)"]` rules in AdminPanel turn them translucent, so new admin UI should prefer `var(--mr-panel)` / `var(--ap-kartu)` instead of new hardcoded hex.

**Dashboard "Perlu Tindakan"**: counts of pending orders, referral withdrawals (`referral_penarikan.status = 'proses'`), advance, 1-on-1, partnership claims and reviews, each linking straight to its tab/sub-tab via `buka(tab, sub, cari)` (passes `initialSub` to `ApprovalsTab` / `AdminPage` → orders open on PENDING, and `initialSearch` to the member table). The same counts drive the sidebar badges. Logic (task list, case-insensitive tier merge, real 30-day growth) is in `src/lib/adminTugas.ts`, checked by `node scripts/check-admin-tugas.mjs`. Quick member search (name or Discord username — `members` has no email column) opens from the top bar or Ctrl+K (`src/components/admin/CariMember.tsx`). `AdminPage.loadData` starts all queries at once as individually named promises — keep them named, never positional `Promise.all` destructuring (that once swapped variables).

The `ApprovalsTab` component (inside AdminPanel) handles four sub-tabs: `ulasan` (testimonials), `advance` (advance_requests), `klaim` (partnership_claims), `1on1` (oneonone_requests — admin sets schedule datetime or rejection reason).

**Sidebar → tab ID mapping gotcha**: the `admin` sidebar item maps to tab ID `admins` (not `admin`); `pengaturan` maps to `settings`; `pengumuman` maps to `announce` (the old "Pesan Broadcast" item was the same tab and was removed; a legacy `#broadcast` hash opens `pengumuman`). The `jurnal` sidebar item ("Peringkat & Jurnal") renders `LeaderboardPage` (member rankings with journal corrections), not a journal list — the sidebar ID `jurnal` can be misleading.

### Real-Time Notifications

Both the member dashboard and admin panel use Supabase `postgres_changes` subscriptions for live toast notifications. These are wired up in a single `useEffect` that returns a cleanup removing the channel.

**Member side** (`DashboardPage`): One channel (`member-updates-{id}`) subscribes to:
- `advance_requests` (filter: `member_id=eq.{id}`) — toast on tier upgrade approval/rejection
- `oneonone_requests` (filter: `member_id=eq.{id}`) — toast on 1-on-1 approved (shows schedule) or rejected
- `testimonials` (filter: `member_id=eq.{id}`) — toast on review approved/rejected
- `videos` (INSERT) — toast when admin uploads a new video/file; also refreshes `kelas` tab data

**Admin side** (`AdminPanel`): Subscribes to all four tables (no member filter) — shows toast pop-ups in the bottom-right corner, updates the pending-count badge on the Persetujuan sidebar item, and keeps the notification bell dropdown sorted by newest first.

Toast auto-dismisses after 7 seconds and can be closed manually.

### Competition Feature

A trading competition system where members auto-enter the leaderboard by filling their trading journal — no manual registration.

- `src/pages/CompetitionPage.tsx` — Member-facing competition view (standalone route or embedded tab). Reads session from `mr_member` (localStorage or sessionStorage), not `mr_session`.
- `src/pages/admin/AdminCompetitionPage.tsx` — Admin UI to create/edit competitions.
- `src/components/competition/CompetitionCountdown.tsx` — Countdown timer to competition end.
- `src/components/competition/CompetitionPodium.tsx` — Top-3 podium display.
- `src/components/competition/LeaderboardTable.tsx` — Ranked table; exports `LeaderboardEntry` interface.
- `src/components/competition/MyStatsModal.tsx` — Per-member stats modal (uses `useMyCompetitionStats`).
- `src/hooks/useMyCompetitionStats.ts` — Fetches `trading_journals` + `journal_settings` for a member over the competition date range.
- `supabase-competition-migration.sql` — Schema for the `competitions` table with RLS.

**Ranking logic**: leaderboard is computed from `trading_journals` (filtered by `starts_at`/`ends_at` date range). Rank = `sum(pnl) / equity_awal * 100` (equity gain %). `equity_awal` comes from `journal_settings`; defaults to 10,000 if unset. Wins counted when `hasil` is `'Take Profit'` or `'SL Profit'`. Leaderboard updates in real time via a Supabase `postgres_changes` subscription on `trading_journals`.

Only one competition can be `is_active = true` at a time; `CompetitionPage` fetches the most-recently-created active one.

### Shared Components

`src/components/mr/index.tsx` and `src/components/mr/mr-components.tsx` both live in the same directory — `index.tsx` is the primary export barrel. Import shared components from `src/components/mr` (the index), not from `mr-components.tsx` directly.

### TradingView Widgets

TradingView charts are injected via `<script>` tags at runtime — **not** via an npm package. Multiple widget files exist: `src/components/mr/TradingViewWidget.tsx`, `src/components/mr/TradingViewWidgets.tsx`, and `src/pages/TradingViewWidget.tsx`. Prefer the component in `src/components/mr/` for new usage.

### Trading Plan Feature

A decision-tree-based trading plan tool added in a recent release.

- `src/types/tradingPlan.ts` — Types: `PlanConfig`, `PlanScenario`, `PlanStep`, `TradingPlanConfigRow`
- `src/components/trading-plan/TradingPlanDecisionTree.tsx` — Member-facing interactive decision tree
- `src/components/trading-plan/TradingPlanAdminEditor.tsx` — Admin UI for editing plan config
- `src/pages/member/MemberTradingPlan.tsx` — Member wrapper page
- `src/pages/admin/AdminTradingPlan.tsx` — Admin wrapper page

Config is stored per `plan_type` (`'basic'` | `'advanced'`) in the `trading_plan_config` Supabase table.

### Indicator v5 Pre-order Phase

The whole site switches into "pre-order" mode when the **first active product** (`products.aktif = true`, lowest `urutan`) has `status = 'preorder'`. Source of truth: `useProdukIndikator()` in `src/hooks/index.ts` (`preorder`, `tanggalRilis` = `products.tanggal_rilis` at 00:00 WIB). No product in pre-order → every page behaves as before.

What pre-order mode changes: `PromoBanner` shows the v5 launch banner instead of the discount-code banner; `LandingPage` adds a "Indikator v5 · SEGERA" nav item and the hero button becomes "Pre-order Indikator v5"; `PricingIndikatorPage` uses layout A (owner strip, hero with countdown, 4 feature cards, early-bird badges from `landing_preview_config.planN_diskon`); `BayarPage` shows a PRE-ORDER label; `member/DashboardPage` shows `<IndikatorV5Info>` (status from `statusPreorder()` in `src/lib/indikatorV5.ts`, checked by `node scripts/check-indikator-v5.mjs`). Indicator buyers (tier "Indikator …") always get the regrouped sidebar `SIDEBAR_INDIKATOR` (usable items first, member-class items locked under "KHUSUS MEMBER KELAS").

**Admin checklist to start pre-order:** Katalog Produk → add "SMC by MenolakRugi v5" with status Pre-order, tanggal rilis 2026-12-01, lowest urutan; deactivate the v4.2 product (existing orders keep pointing at it); Preview Landing → set early-bird discount per plan. **On release day:** set v5 status to Tersedia and set the plan discounts back to 0. Spec: `docs/superpowers/specs/2026-11-15-indikator-v5-preorder-upgrade-design.md`.

**After v5 release — two products (2026-11-20):** v5 became a second product instead of replacing v4.2; both are sold. `/pricing-indikator` (outside pre-order) renders one price block per active product from `products.harga_*`/`diskon_*` via `useProdukDijual()` + `paketDariProduk()` (the product with the newest `tanggal_rilis` gets the TERBARU badge and the v5 feature cards); it falls back to the `landing_preview_config` plans only when no product has prices. Buy buttons go to `/bayar?produk=<id>&plan=<key>`, which takes price and `orders.product_id` from that product (no/unknown `produk` → old behaviour). `tanggal_rilis` is now kept for status Tersedia too: `useProdukRilis()` treats the newest released product as v5 and its release date as the cut-off for the free claim. `berhakKlaimV5()` (`src/lib/indikatorV5.ts`) = active **Lifetime** order for a non-v5 product activated before the cut-off (class-tier members — `memberKelasBerbayar(tier)` — have no cut-off, owner decision 2026-11-27), and no active v5 order; eligible members see a "Klaim v5 Gratis" button in `IndikatorV5Info` that opens admin WhatsApp with a prefilled message (no record is stored — admin sends the link manually). Spec: `docs/superpowers/specs/2026-11-20-rilis-v5-dua-indikator-design.md`.

### Promo Events (Black Friday etc.)

A time-boxed promo lives in `promo_event` (single row id=1; `supabase-promo-event-migration.sql`): `aktif`, `nama`, `judul`, `subjudul`, `mulai`/`selesai` (timestamptz, WIB), `diskon` jsonb `{ "<product_id>": { bulanan, tahunan, lifetime } }`, `bonus`, `unggulan` `{ product_id, plan }`. While `eventBerjalan(ev)` is true, `paketDariProduk(p, now, ev)` (`src/lib/indikatorV5.ts`) uses the larger of the event and product discount per plan — it is the single price source for `/pricing-indikator`, `/bayar`, the dashboard catalog + order creation, and `/promo`; outside the window prices fall back to `diskon_*`/`diskon_hingga` automatically. Discount codes never stack: `diskonEfektif(paket, kode)` = max of the two (same rule on `/bayar` and dashboard). `/promo` (alias `/black-friday`, `src/pages/PromoPage.tsx`) shows countdown, cards, backtest card, comparison table, FAQ; `PromoBanner` shows the event banner first while it runs. Class tiers join the event via `diskon._tier` `{ bronze, gold, platinum }` (% off the normal/strike price, used only if cheaper than `price`): `usePricingEvent()` applies it through `tierDenganEvent()` for `/pricing-kelas`, `/signup` and `/payment`, and `/promo` shows a "Kelas Mentoring" card section. Admin edits it in Admin → Produk → Preview Landing → "// EVENT PROMO" (`src/components/admin/EventPromoSection.tsx`). `fmtTanggalRilis` formats in `Asia/Jakarta` so WITA/WIT viewers see WIB dates. Spec: `docs/superpowers/specs/2026-11-24-event-promo-black-friday-design.md`.

### Member Upgrade (/checkout)

Logged-in members upgrade from the dashboard ("NAIK TIER", "AKTIFKAN LAGI", "UPGRADE KE GOLD") via `/checkout` (`src/pages/CheckoutPage.tsx`): it lists tiers above the member's current one (same tier only with `?aktifkan=1`), priced by `usePricingEvent()` (so promo events apply), and the member pays the difference `hargaUpgrade()` = target price − the old tier's regular `price` (Trial gives no credit) — `src/lib/upgradeKelas.ts`, checked by `node scripts/check-upgrade-kelas.mjs`. Choosing a tier inserts an `orders` row for the existing member with `kode_diskon = 'UPGRADE:<old tier id>'` (no migration) and goes to `/payment`, which recomputes the same difference and hides the coupon field. When admin sets that order to `aktif`, `AdminPage.updateOrderStatus` sets `members.tier` to the target `pricing_tiers.name` automatically.

### Backtest Page

`/backtest-indikator` serves `public/backtest-indikator.html` through Cloudflare Pages pretty URLs (static assets win over the `/* /index.html 200` SPA rewrite). Do NOT add a `/backtest-indikator /backtest-indikator.html 200` rule to `_redirects`: Pages canonicalises `.html` back to the bare path (308), causing an infinite redirect loop. The file is the user's own dashboard (`D:/backtest/BACKTEST FIX.html`, d3 inline) transformed by `node scripts/make-backtest-page.mjs "D:/backtest/BACKTEST FIX.html" public/backtest-indikator.html src/lib/supabase.ts`: Script menu and password locks removed, "Data & Simulasi" reduced to capital + risk-per-trade simulation, embedded data replaced by a loader that reads `backtest_config` from Supabase REST and then boots the deferred scripts. Re-run that script instead of hand-editing the HTML when the user updates their dashboard.

Data lives in `backtest_config` (single row id=1): `data` jsonb = `{ trades, settings }` in the dashboard's own format, `risk_asli` (risk % per trade used in the backtest — NOT the lot-calculator "Risk per Trade (%)" setting), `tampil`, `judul`. Admin updates it in Admin → Produk → Preview Landing → "// DATA BACKTEST" (`src/components/admin/BacktestUploadSection.tsx`). The pricing page shows a "Riwayat Data Jelas" card linking to it only while `tampil = true`. Check the reader with `node scripts/check-backtest.mjs <xlsx> "D:/backtest/BACKTEST FIX.html"`.

### Journal Corrections & Overall Review

Admin corrects a member's journal in Admin → Peringkat Member → DETAIL (`JurnalAdminTab` in `AdminPage.tsx`): per trade via `trading_journals.admin_note`/`admin_note_at`, and an overall evaluation in `journal_reviews` (one row per member: `catatan`, `oleh`, `updated_at`; `supabase-journal-reviews-migration.sql`, which also adds `journal_reviews` + `trading_journals` to realtime). Members see the "📋 Evaluasi dari Mentor" card, a "trade yang dikoreksi" filter and BARU labels in `JurnalPage`; `DashboardPage` shows a toast on new corrections (realtime) and a count badge on the "Jurnal Trading" menu. "Last seen" lives in `localStorage` `mr_koreksi_seen_<memberId>` (set when the Jurnal tab opens) — logic in `src/lib/koreksiJurnal.ts`, checked by `node scripts/check-koreksi-jurnal.mjs`. Spec: `docs/superpowers/specs/2026-11-26-evaluasi-jurnal-notifikasi-design.md`.

### Multi-Account Trading Journal

Members can keep several trading accounts (`trading_accounts`: `nama`, `jenis` `'pribadi'|'propfirm'|'demo'`, `equity_awal`, `utama` — max one per member) and `trading_journals.account_id` links trades to them (`supabase-trading-accounts-migration.sql`). `JurnalPage` shows an account picker ("Semua akun" + each account, ★ = utama) above the KPIs; accounts are managed in its Pengaturan sub-tab ("Kelola akun"). A member with no account gets "Akun 1" (utama) created on first open. **Peringkat, Kompetisi and Top jurnal only count the main account**: wrap the trade query with `tradeAkunUtama()` from `src/lib/akunTrading.ts` (trades with `account_id` NULL count as main). `journal_settings.equity_awal` is always kept equal to the main account's equity so ranking code can keep reading it. Stats/charts come from `src/lib/jurnalStats.ts` + `src/components/jurnal/GrafikJurnal.tsx`. Checks: `node scripts/check-akun-trading.mjs`, `node scripts/check-jurnal-stats.mjs`. Spec: `docs/superpowers/specs/2026-12-06-jurnal-multi-akun-design.md`.

**Skip scenarios & Break Even simulation:** `trading_journals` also has `hasil_skenario` + `rr_skenario` (for No Entry/Miss Entry rows: what would have happened if taken) and `mfe_r` (highest R reached) + `r_balik_entry` (highest R reached before price came back to the entry price; 0 = never came back). See `supabase-jurnal-skenario-migration.sql`. Nothing that computes equity, win rate, peringkat or kompetisi reads them; those still use only `hasil`/`rr`/`pnl`. The form edits them in a collapsible "Data simulasi (opsional)" section. A skip row shows a "Skenario: …" label and a "Jadikan Entry" button, which prefills the edit form from the scenario; the scenario columns are kept afterwards as a trace. Ringkasan shows "Setup yang Di-skip" (`ringkasSkip`) and "Simulasi Break Even" (`simulasiBE`/`rDenganBE`; a trade goes to 0R when `rBalik` ≥ X, and for Stop Loss `rBalik` = max(`r_balik_entry`, `mfe_r`)), both in `src/lib/jurnalStats.ts`. Save retries without the 4 columns if the DB doesn't have them yet. Spec: `docs/superpowers/specs/2026-12-19-jurnal-skenario-skip-simulasi-be-design.md`.

**Kelompok entry (range/POI):** `trading_journals.kelompok` (text, optional; `supabase-jurnal-kelompok-migration.sql`) tags the entries of one range or POI, such as aggressive Entry, Deep and the SCOB/stack confirmations, so the entry methods can be compared. The form has a datalist of existing groups, Daftar Trade shows a clickable ▦ badge and a Kelompok filter, and Ringkasan has the "Perbandingan cara entry per kelompok" card built by `bandingKelompok()` in `src/lib/jurnalStats.ts`. Skip rows count through their scenario R. Nothing that computes equity, peringkat or kompetisi reads the column. Spec: `docs/superpowers/specs/2026-12-20-jurnal-kelompok-entry-design.md`.

**Tags & TP simulation:** `trading_journals.tags text[]` (`supabase-jurnal-tags-migration.sql`) holds the entry-method tags (`TAG_CARA`) and context tags (`TAG_KONTEKS`), plus free-form tags. The tag filter bar above the KPIs filters `entries` for every tab. The per-kelompok comparisons still use whole groups: a filter only picks which groups to show, and "Hapus semua" counts the account (`entriesAkun`), not the filtered list. Ringkasan adds three things: "Simulasi TP" (`simulasiTP`, a fixed TP at X R checked against `mfe_r`), "Performa per tag" (`performaTag`), and "Kalau cuma pakai 1 cara" (`bandingCara`; "terbaik" counts only groups that have 2 or more methods). Spec: `docs/superpowers/specs/2026-12-20-jurnal-tag-simulasi-tp-design.md`.

**Published journals ("Jurnal Member"):**
- **Publishing.** `trading_accounts.publik` / `publik_at` (`supabase-jurnal-publik-migration.sql`) are toggled in Kelola akun.
- **Where it shows.** The Jurnal Trading tab renders `src/components/jurnal/JurnalTab.tsx`. Its sub-tab "Jurnal Saya" is the normal `JurnalPage`. Its sub-tab "Jurnal Member" is the gallery `JurnalMember.tsx`, which opens `JurnalPage` with a `lihat` prop: read-only, only the owner's public accounts, never "Semua akun".
- **Evaluations.** The mentor's overall evaluation is per member, not per account, so the read-only view shows it only on the owner's main account.
- **Peringkat.** It shows "📖 JURNAL" when a member's main account is public and opens the viewer through `DashboardPage.viewMemberJurnal`. Otherwise it falls back to the old 30-trade modal.
- **Mentor corrections.** They are marked as seen only while "Jurnal Saya" is on screen (`onSub`).
- **Code and checks.** Logic lives in `src/lib/jurnalPublik.ts`, checked by `node scripts/check-jurnal-publik.mjs`.
- **Spec:** `docs/superpowers/specs/2026-12-20-jurnal-publik-design.md`.

### cTrader Request & Product Tutorials

The member `produk` tab has three sub-views: `katalog`, `pesanan` and `tutorial`. `RequestCtrader` (`src/components/RequestCtrader.tsx`) is shown to anyone with an indicator order. A member with an active **Lifetime** indicator order (any product, v4.x or v5) can enter 1–2 cTrader account numbers (digits only, 4–12 long), which opens a prefilled WhatsApp message to admin. Nothing is stored: admin builds the account-locked `.algo` files with `build-member.ps1` in `D:\backtest\indikator\ctrader` and sends them by WA. `TutorialProduk` (`src/components/TutorialProduk.tsx`) lists the TradingView videos and the alarm guide, which are open to everyone. It also lists the cTrader guides (indicator on PC, cBot on PC, cBot on phone), which are locked unless the member has a Lifetime order. Guide images are in `public/tutorial/*.webp` and are generated from `screenshot-update/*.png`. Logic is in `src/lib/ctraderRequest.ts`, checked by `node scripts/check-ctrader-request.mjs`.

### Referral Commission & Withdrawals

A referrer earns **10% of the first payment** of each member they invite (class or indicator), as cash balance. `?ref=CODE` on any page is saved for 30 days (`simpanRefDariUrl` in `src/App.tsx`, localStorage `mr_ref`) and used by `/signup` and `/bayar`, which set `members.referred_by` and insert a `referrals` row. Orders store `total_bayar` (the amount actually paid). When admin sets an order to `aktif`, `AdminPage.updateOrderStatus` calls `buatKomisiUntukOrder()` (`src/lib/referralKomisi.ts`), which inserts `referral_komisi` (`member_id` unique → first payment only; prompts for the amount if `total_bayar` is empty). Balance = commissions − withdrawals in `proses`/`selesai` (`ditolak` returns the money). Member UI: `src/components/referral/ReferralTab.tsx` (balance, link, bank/e-wallet data in `members.tarik_*`, "Tarik" → inserts `referral_penarikan` status `proses` and opens a prefilled WhatsApp to admin; minimum Rp100.000). Admin UI: `src/components/admin/ReferralAdmin.tsx` (SUDAH TRANSFER → `selesai`, TOLAK → `ditolak` with reason). Indicator buyers can use the referral tab too. Logic in `src/lib/referral.ts`, checked by `node scripts/check-referral.mjs`. Migration: `supabase-referral-komisi-migration.sql` (also backfilled `referral_code` for all members). Spec: `docs/superpowers/specs/2026-12-07-referral-komisi-penarikan-design.md`.

### Key Files

| File | Purpose |
|---|---|
| `src/App.tsx` | Main router |
| `src/lib/theme.ts` | Design tokens, `initTheme`, `toggleTheme` |
| `src/index.css` | CSS variable definitions for dark + light themes |
| `src/types/mr.types.ts` | All TypeScript interfaces |
| `src/types/tradingPlan.ts` | Trading Plan types |
| `src/hooks/index.ts` | All custom hooks (Supabase queries) |
| `src/hooks/useWatchHistory.ts` | Video progress tracking |
| `src/components/LanjutkanBelajar.tsx` | "Continue Learning" widget shown on member dashboard — reads last-watched video and latest uploads |
| `src/components/PartnershipClaimForm.tsx` | Standalone form for submitting a partnership claim (embedded in PartnershipPage) |
| `src/pages/member/DashboardPage.tsx` | Member dashboard (sidebar + multi-tab) |
| `src/pages/admin/AdminPanel.tsx` | Admin control panel (single file, multi-tab) |
| `src/components/mr/index.tsx` | Shared atomic components (MRLogo, Ticker, CandleChart) |
| `src/constants.ts` | WhatsApp number and URL constants |
| `supabase-migration.sql` | Database schema with RLS policies |
| `supabase-competition-migration.sql` | `competitions` table schema with RLS |
| `supabase-competition-rls-fix.sql` | Fixes competition RLS to use `with check (true)` — run in Supabase SQL editor if competition saves are blocked |
| `supabase-oneonone-migration.sql` | Schema for `oneonone_requests` table (1-on-1 mentoring feature) |
| `supabase-activitylog-migration.sql` | Schema for `activity_log` table |
| `supabase-broker-logo-migration.sql` | Adds `logo_url` column to `brokers` table — run once in Supabase SQL editor |
| `supabase-products-migration.sql` | Schema tabel `products` dan `orders` untuk fitur produk indikator |
| `supabase-orders-rls-fix.sql` | Fixes `orders` RLS to include USING clause for UPDATE; also adds `plan_type`, `kode_diskon`, `diskon_applied` columns |
| `supabase-products-rls-fix.sql` | Fixes `products` RLS — same pattern: splits `for all with check (true)` into per-operation policies so UPDATE actually works |
| `supabase-products-panduan-migration.sql` | Adds `panduan_url` and `panduan_name` columns to `products` table — run once in Supabase SQL editor |
| `supabase-landing-preview-migration.sql` | Schema for `landing_preview_config` table (single-row upsert, id=1) |
| `supabase-backtest-config-migration.sql` | `backtest_config` table (single row id=1) for the public backtest page |
| `supabase-backtest-seed.sql` | Generated seed (SMC PTMR v5, 303 trades) — regenerate with `node scripts/generate-backtest-seed.mjs <xlsx>` |
| `src/lib/backtest.ts` | TradingView Strategy Tester export reader (port of the user's dashboard `btToTrades`) |
| `public/backtest-indikator.html` | Public backtest dashboard (built from `D:/backtest/BACKTEST FIX.html`) |
| `supabase-announcements-migration.sql` | Schema for `announcements` table (admin broadcast messages) |
| `supabase-discord-queue-migration.sql` | Schema for `discord_messages` queue table (bot message delivery fallback) |
| `supabase-indikator-tier-migration.sql` | One-time (already run) migration moving indicator buyers off the colliding `'SMC Trial'` tier value — documentation only |
| `supabase-orders-activated-at-migration.sql` | Adds `activated_at` column to `orders` — drives monthly/yearly product due-date calculation |
| `supabase-orders-no-hp-migration.sql` | Adds `no_hp` column to `orders` — buyer WhatsApp number from the `/bayar` form |
| `supabase-payment-methods-qris-migration.sql` | Adds `jenis` (`'bank'`\|`'qris'`) column to `payment_methods` |
| `supabase-tradingview-url-migration.sql` | Adds `tradingview_url` column to `members` |
| `supabase-trading-accounts-migration.sql` | `trading_accounts` table + `trading_journals.account_id` (multi-account journal) |
| `supabase-jurnal-skenario-migration.sql` | `trading_journals.hasil_skenario`, `rr_skenario`, `mfe_r`, `r_balik_entry` (skip scenarios + BE simulation) |
| `supabase-referral-komisi-migration.sql` | `referral_komisi`, `referral_penarikan`, `orders.total_bayar`, `members.tarik_*`, referral_code backfill |
| `src/lib/propfirmRules.ts` | Prop firm rules + `REPUTASI` ratings for the Funded hub (keep in sync with `public/panduan-propfirm.html`) |
| `functions/api/mrbot/[[path]].js` | Cloudflare Pages Function proxy — routes `/api/mrbot/*` to the Discord bot (Railway), bypassing CORS/mixed-content |
| `src/pages/BayarPage.tsx` | Visitor payment page reached from landing page CTA; creates the member row and order |
| `src/pages/BayarAkunPage.tsx` | Post-submit page (`/bayar/akun`) showing generated login credentials |
| `src/pages/PricingIndikatorPage.tsx` | Indicator product pricing page (`/pricing-indikator`) |
| `src/pages/PricingKelasPage.tsx` | Class/course pricing page (`/pricing-kelas`) |
| `src/pages/CompetitionPage.tsx` | Member-facing competition + live leaderboard |
| `src/pages/admin/AdminCompetitionPage.tsx` | Admin competition create/edit UI |
| `src/hooks/useMyCompetitionStats.ts` | Per-member competition stats hook |
| `src/pages/member/JurnalPage.tsx` | Member trading journal UI (embedded as `jurnal` tab in DashboardPage) |
