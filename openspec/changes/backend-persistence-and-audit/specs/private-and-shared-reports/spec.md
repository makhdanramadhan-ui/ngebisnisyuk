## ADDED Requirements

### Requirement: Private-by-default access for owned plans and reports
Owned offline reports (`reports.user_id IS NOT NULL`) and online plans (`online_plans.user_id`) SHALL be private by default. Only the authenticated owner MAY read, mutate, or delete them via private API routes. Legacy unowned offline reports (`reports.user_id IS NULL`) MAY remain readable where safe for backward compatibility, but MUST NOT be claimed by another user.

#### Scenario: Non-owner requests an owned report
- **WHEN** an unauthenticated visitor or a different authenticated user requests `GET /api/reports/[id]`, `POST /api/reports/[id]/competitors`, or `DELETE /api/reports/[id]` for a report with `user_id != null` and `user_id != session.user.id`
- **THEN** the server MUST respond with `401` (if unauthenticated) or `403` (if authenticated as a different user)

### Requirement: Explicit, revocable, immutable public share snapshots
Owners SHALL be able to explicitly create a public share snapshot (`report_shares`) for an owned offline report or online plan, and revoke it at any time. Share snapshots MUST be immutable after creation and contain only minimal public-safe fields (no `user_id`, `email`, or `rawPois`).

#### Scenario: Owner creates and revokes a share link
- **WHEN** an authenticated owner calls `POST /api/shares` with `{ planType, sourceId }`
- **THEN** the server verifies ownership, freezes a minimal `snapshot_payload`, and returns `{ share: { token, url, createdAt, revokedAt: null } }`
- **WHEN** an anonymous visitor opens `/share/[token]` or calls `GET /api/shares/[token]`
- **THEN** the immutable snapshot is returned with `200`
- **WHEN** the owner calls `DELETE /api/shares/[token]`
- **THEN** `revoked_at` is set and subsequent `GET /api/shares/[token]` or `/share/[token]` requests return `404` or `410`
