# Design: Backend Persistence, Privacy, Atomic Quota & Data Provenance

## Architecture Overview

1. **Database Schema (Additive Only)**
   - `supabase/migrations/202612140001_audit_persistence_and_quota.sql`:
     - `reports` (additive): `title text`, `is_favorite boolean not null default false`, `is_archived boolean not null default false`, `updated_at timestamptz not null default now()`, `source_report_id text references public.reports(id) on delete set null`, `extras jsonb not null default '{}'::jsonb`, `osm_meta jsonb`.
     - `online_plans` table: `id text primary key`, `user_id uuid not null references auth.users(id) on delete cascade`, `title text`, `business_idea text not null`, `niche_id text not null`, `niche_label text not null`, `platform text not null`, `analysis jsonb not null`, `extras jsonb not null default '{}'::jsonb`, `is_favorite boolean not null default false`, `is_archived boolean not null default false`, `source_plan_id text references public.online_plans(id) on delete set null`, `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`.
     - `report_shares` table: `token text primary key`, `plan_type text not null check (plan_type in ('offline', 'online'))`, `source_id text not null`, `owner_id uuid not null references auth.users(id) on delete cascade`, `snapshot_payload jsonb not null`, `created_at timestamptz not null default now()`, `revoked_at timestamptz`.
     - RLS enabled on all tables; owner policies on `reports`, `online_plans`, `report_shares` using `(select auth.uid())`. Server routes continue using `getSupabaseAdmin()` with explicit server-side owner checks so both RLS and API boundaries enforce isolation.
     - `consume_quota(p_ip_hash text, p_limit integer, p_window_seconds integer default 3600) returns boolean`: uses `pg_advisory_xact_lock(hashtext(p_ip_hash))` to serialize concurrent checks per IP+scope, counts rows in `ai_usage` within the window, and inserts a row only if `count < p_limit`.

2. **Account Isolation & Auth Transitions**
   - Client storage (`storage.ts`, `onlineStorage.ts`) scopes keys by active `accountKey` (`user:<id>` or `guest`).
   - On auth state change (`AuthProvider` / session check / login / logout), `setStorageAccountScope(userId | null)` switches namespace and clears in-memory caches so user A's plans/extras never leak to user B or guest.
   - `resolvePostLoginPath` and `usePlanOptions` never silently attribute `guest` localStorage items to a newly logged-in user's server account.

3. **Private-by-Default & Share Snapshots**
   - Owned offline reports (`report.user_id !== null`) require `session.user?.id === report.user_id` on `GET /api/reports/[id]`, `PATCH /api/reports/[id]`, `DELETE /api/reports/[id]`, `/api/reports/[id]/advice`, and `/api/reports/[id]/competitors*`.
   - Unowned legacy reports (`report.user_id === null`) remain readable on `/laporan/[id]` for backward compatibility without claiming ownership.
   - Public sharing uses explicit `POST /api/shares` (owner-only) -> immutable minimal `snapshot_payload` -> `/share/[token]` anonymous read-only view, revocable via `DELETE /api/shares/[token]`.
   - Existing `/laporan/online/[id]` preserves local-device fallback while also supporting owned server-loaded plans when signed in.

4. **Provenance, Reviews vs Sales, Score Suppression & OSM Age**
   - `OnlineCompetitor`: `reviewCount?: number | null`, `monthlySold?: number | null`, `dataSource?: "benchmark" | "live" | "manual"`, `provenance?: { sourceName: string; verifiedAt: string; sourceUrl: string | null; verificationStatus: "verified" | "unverified" }`.
   - `SerpAPI` maps `item.reviews` -> `reviewCount`, sets `monthlySold: null`, `dataSource: "live"`.
   - `scoreOnlineBusiness`: when `competitors.length === 0`, sets `hasMarketSample: false`, `score: null`, `label: null`, `priceStats: null` (suppressing misleading competition/price scores).
   - `overpass_cache` & `/api/analyze`: returns `osmMeta: { dataSource, snapshotName, fetchedAt, expiresAt, isStale }`, persisted in `reports.osm_meta` and returned by `GET /api/reports/[id]`.
