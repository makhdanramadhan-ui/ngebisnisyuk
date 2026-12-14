## ADDED Requirements

### Requirement: Account-scoped online plans persistence
Authenticated users SHALL have their online business plans persisted in Supabase `online_plans` scoped to `user_id = auth.uid()`. Anonymous users SHALL NOT silently attribute local plans to any user account upon login.

#### Scenario: Authenticated user creates and lists online plans
- **WHEN** an authenticated user calls `POST /api/online/plans` with a valid `OnlineAnalysisResult`
- **THEN** the server persists the plan in `online_plans` with `user_id` set to the session user's ID and returns `201`
- **WHEN** the same user calls `GET /api/online/plans`
- **THEN** only non-archived plans (unless `includeArchived=true`) belonging to that user are returned

#### Scenario: Auth transition isolates client caches
- **WHEN** a user logs out or switches accounts in the browser
- **THEN** account-scoped local caches MUST be cleared or keyed by `userId` (`guest` when unauthenticated) so another account's plans or extras are never displayed

### Requirement: Plan lifecycle metadata for rename, duplicate, archive, favorite, history, and compare
Both `reports` (offline) and `online_plans` (online) SHALL persist `title`, `is_favorite`, `is_archived`, `source_plan_id` / `source_report_id`, `updated_at`, and `extras` so subsequent UI phases can rename, duplicate, archive, favorite, view history, and compare plans without schema changes.

#### Scenario: Update and duplicate plan metadata
- **WHEN** an authenticated owner calls `PATCH /api/online/plans/[id]` or `PATCH /api/reports/[id]` with `title`, `isFavorite`, `isArchived`, or `extras`
- **THEN** the server updates only the owner's row and returns the updated metadata
- **WHEN** an authenticated owner calls `POST /api/online/plans/[id]/duplicate` or `POST /api/reports/[id]/duplicate`
- **THEN** a new owned copy is created with `source_plan_id` / `source_report_id` pointing to the original ID
