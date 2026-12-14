# Proposal

## Why

Ngebisnisyuk currently stores online business plans only in browser `localStorage`, allows unauthenticated reads/mutations on offline reports by ID, enforces AI/SerpAPI rate limits with a non-atomic read-then-insert pattern, conflates marketplace review counts with monthly sales, and lacks verifiable source provenance on benchmark samples as well as OSM cache age visibility. Completing this backend and persistence audit establishes multi-account isolation, private-by-default ownership with revocable immutable public share snapshots, atomic quota enforcement, and transparent data provenance before the UI polish phase.

## What Changes

- **Account-scoped persistence & offline-safe sync**:
  - Add `online_plans` table in Supabase scoped to `auth.users(id)` with RLS, soft-archive, favorite, title/rename, duplicate lineage (`source_plan_id`), version/history metadata, and extras (`shopUrls`, `bepInput`, `bepResult`, `advice`, `checkedPermits`).
  - Extend `reports` (additive columns only) with `title`, `is_favorite`, `is_archived`, `updated_at`, `source_report_id`, `extras`, and `osm_fetched_at` / `data_source` / `snapshot_name` metadata to support rename, duplicate, archive, favorite, history, and compare.
  - Scope browser local caches (`localStorage`) by account/guest namespace and clear/isolate caches on auth transitions without silently attributing prior unowned data to a newly signed-in account.
- **Private-by-default & revocable public share snapshots**:
  - Enforce owner-only access on owned reports and online plans (`user_id = auth.uid()`). Legacy unowned reports (`user_id IS NULL`) remain accessible only where safe and never silently claimed.
  - Add `report_shares` table storing immutable, minimal, read-only public snapshots (`token`, `plan_type`, `source_id`, `owner_id`, `snapshot_payload`, `revoked_at`, `created_at`).
  - Add `/api/shares` and `/api/shares/[token]` endpoints plus working share/revoke UI and anonymous public view `/share/[token]`.
- **Atomic AI & SerpAPI quota**:
  - Add PostgreSQL `consume_quota` RPC function using advisory lock / atomic window count+insert on `ai_usage` so concurrent requests cannot bypass hourly limits.
- **Provenance, sales vs reviews, & OSM freshness**:
  - Separate `reviewCount` from `monthlySold` (and `salesSource: "benchmark" | "live" | "manual" | "unverified"`) in `OnlineCompetitor` and `SerpAPI` normalization (SerpAPI `reviews` maps to `reviewCount`, never `monthlySold`).
  - Annotate all 84 benchmark samples in `data/online-benchmarks.json` with honest `provenance` (`sourceName`, `verifiedAt`, `sourceUrl`, `verificationStatus: "verified" | "unverified"`), never fabricating URLs or sales figures.
  - Suppress misleading market-comparison scores when zero competitor samples exist (`score: null` / `pricePosition: null` / `hasMarketSample: false` as appropriate).
  - Surface OSM cache age (`osmFetchedAt`, `osmExpiresAt`, `isStale`, `dataSource`, `snapshotName`) in `/api/analyze` and `/api/reports/[id]`.

## Capabilities

### New Capabilities
- `account-scoped-plans`: Account-scoped Supabase persistence for offline and online plans, auth-transition cache isolation, and metadata for rename/duplicate/archive/favorite/history/compare.
- `private-and-shared-reports`: Private-by-default ownership checks and explicitly created, revocable, immutable read-only public share snapshots with anonymous view.
- `atomic-rate-limiting`: Atomic PostgreSQL quota consumption for AI advice, AI assistant, and SerpAPI requests.
- `data-provenance-and-freshness`: Separation of reviews vs sales, benchmark provenance tracking, score suppression without samples, and OSM cache age/stale/snapshot surfacing.

### Modified Capabilities
<!-- None: no pre-existing OpenSpec specs in repo. -->

## Impact

- **Database**: New additive migrations in `supabase/migrations/` (`online_plans`, `report_shares`, additive `reports` columns, `consume_quota` RPC, RLS policies).
- **Backend APIs**: `src/app/api/analyze/route.ts`, `src/app/api/reports/**`, `src/app/api/online/**`, new `src/app/api/shares/**`, `src/lib/ai/rateLimit.ts`, `src/lib/supabase/reports.ts`, `src/lib/supabase/onlinePlans.ts`, `src/lib/supabase/shares.ts`.
- **Domain & Data**: `src/lib/online/types.ts`, `src/lib/online/engine.ts`, `src/lib/online/serpapi.ts`, `data/online-benchmarks.json`, `src/lib/client/storage.ts`, `src/lib/client/onlineStorage.ts`, `src/lib/client/planHistory.ts`.
- **UI (Minimal Share & Anonymous View)**: Working share/revoke controls and `/share/[token]` anonymous read-only page; full dashboard UI polish deferred to UI phase handoff.
