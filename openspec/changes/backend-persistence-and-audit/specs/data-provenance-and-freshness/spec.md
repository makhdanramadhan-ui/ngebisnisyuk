## ADDED Requirements

### Requirement: Separate reviews from sales and distinguish data sources
`OnlineCompetitor` SHALL distinguish `reviewCount` from `monthlySold` and carry `dataSource` (`"benchmark" | "live" | "manual"`). Live SerpAPI Google Shopping `reviews` MUST map to `reviewCount` with `monthlySold: null`, never fabricating sales volume from review counts.

#### Scenario: SerpAPI result normalization
- **WHEN** `fetchSerpApiShopping` normalizes a Google Shopping result with `reviews: 420`
- **THEN** `reviewCount` is `420`, `monthlySold` is `null`, and `dataSource` is `"live"`

### Requirement: Honest provenance for 84 benchmark samples and score suppression
All 84 benchmark samples in `data/online-benchmarks.json` SHALL include `provenance` metadata (`sourceName`, `verifiedAt`, `sourceUrl`, `verificationStatus`). Samples without an independently verifiable live URL/source MUST be flagged `verificationStatus: "unverified"` rather than fabricating URLs. When an online analysis has zero competitor samples (`competitors.length === 0`), market-comparison `score` MUST be suppressed (`score: null`, `label: null`, `hasMarketSample: false`).

#### Scenario: Custom niche with zero samples and no SerpAPI
- **WHEN** `scoreOnlineBusiness` runs for `nicheId: "lainnya"` with no `liveCompetitors` and no `manualCompetitors`
- **THEN** `hasMarketSample` is `false`, `score` is `null`, and `label` is `null`

### Requirement: Surface OSM cache age, stale state, and snapshot fallback
`/api/analyze` and `/api/reports/[id]` SHALL return `osmMeta: { dataSource, snapshotName, fetchedAt, expiresAt, isStale }` so clients can see whether OSM data is live, cached (and its age/staleness), or a demo snapshot.

#### Scenario: Stale cache fallback when Overpass fails
- **WHEN** Overpass fails and `/api/analyze` falls back to an expired `overpass_cache` row
- **THEN** `osmMeta.dataSource` is `"cache"`, `osmMeta.isStale` is `true`, and `osmMeta.fetchedAt` reflects the cached timestamp
