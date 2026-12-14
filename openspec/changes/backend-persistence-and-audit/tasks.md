# Tasks

## Phase 1: Backend, Persistence, Provenance & Share Foundation (Completed)

- [x] 1.1 Verify clean baseline (`typecheck`, `vitest`, `eslint`) and live Supabase connectivity
- [x] 1.2 Add additive Supabase migration (`supabase/migrations/202612140001_audit_persistence_and_quota.sql`) for `reports` lifecycle columns, `online_plans`, `report_shares`, RLS policies, and `consume_quota` RPC
- [x] 1.3 Implement atomic `tryConsumeQuota` via `consume_quota` RPC in `src/lib/ai/rateLimit.ts` with tests
- [x] 1.4 Implement `src/lib/supabase/onlinePlans.ts` and `/api/online/plans` (`GET`, `POST`), `/api/online/plans/[id]` (`GET`, `PATCH`, `DELETE`), `/api/online/plans/[id]/duplicate` (`POST`)
- [x] 1.5 Enforce private-by-default ownership checks on `reports` routes + add `PATCH /api/reports/[id]`, `POST /api/reports/[id]/duplicate`, and `osmMeta` surfacing in `/api/analyze` & `/api/reports/[id]`
- [x] 1.6 Implement `src/lib/supabase/shares.ts`, `/api/shares` (`GET`, `POST`), `/api/shares/[token]` (`GET`, `DELETE`), `/share/[token]` anonymous view, and working Share/Revoke controls
- [x] 1.7 Scope client localStorage (`storage.ts`, `onlineStorage.ts`, `planHistory.ts`) per account and handle auth transitions without cross-account bleed or silent attribution
- [x] 1.8 Separate `reviewCount` vs `monthlySold`, distinguish `benchmark`/`live`/`manual`, add honest provenance to all 84 samples in `data/online-benchmarks.json`, and suppress misleading scores when `competitors.length === 0`
- [x] 1.9 Update `docs/API.md` with exact API/storage contract and run `typecheck`, `vitest`, `eslint`, and live verification

## Phase 2: UI Polish, Bilingual Foundation & Full Lifecycle Controls (Completed)

- [x] 2.1 Dashboard plan management UI (`PlanManagerDrawer`) for search, rename, duplicate, archive/restore, favorite toggle, timestamped analysis change history, and side-by-side compare (`OfflineCompareModal`) up to 3 offline locations
- [x] 2.2 Visual provenance badges (`verified` vs `unverified`), `reviewCount` vs `monthlySold` separation, suppressed-score empty state, OSM age/stale indicator, confidence explanation, separated packing/admin donut chart, and pessimistic/base/optimistic + min-safe/competitive/premium pricing
- [x] 2.3 Bilingual ID/EN foundation (`LocaleToggle`, `Navbar`, `PlanningWorkspace`, `CategoryPicker`, `CompetitorShop`, `Landing`, `Dashboard`, `Reports`, `Share`, `Privacy`/`Terms`, validation & AI language), real draft persistence + `Ctrl/Cmd+K` search + onboarding, grounded AI 30-day plan, present mode, and downloadable online/offline PDFs
