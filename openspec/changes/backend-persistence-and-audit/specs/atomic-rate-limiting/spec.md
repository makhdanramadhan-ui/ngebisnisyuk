## ADDED Requirements

### Requirement: Atomic hourly quota enforcement
Quota checks and increments for `advice`, `assistant`, and `serpapi` scopes MUST execute atomically in PostgreSQL (`consume_quota` RPC) so concurrent requests cannot exceed the configured hourly limit.

#### Scenario: Concurrent requests at quota boundary
- **WHEN** N concurrent requests arrive for the same IP hash and scope with 1 remaining quota slot
- **THEN** at most 1 request succeeds (`allowed: true`) and all remaining requests receive `allowed: false` (HTTP `429` for AI endpoints, fallback for SerpAPI)
