# 07. Data Sources (verify all before building on them)

| Need | Candidate | Notes |
|---|---|---|
| Daily mandi prices (modal, min, max, arrivals) | Agmarknet; data.gov.in "mandi prices" datasets and API | Needs an API key for data.gov.in. Check coverage for MP mandis, update frequency and licence. |
| Trading platform context | e-NAM | Reference only unless an API is available. |
| Mandi list, locations | Government mandi board listings, OpenStreetMap | Geocode once and store. |
| Road distance | OSRM (open routing) or one-time precomputed matrix | Precompute village-to-mandi distances for demo villages to avoid runtime dependency. |
| Freight rates | Interviews with 2 to 3 local transporters | Calibrate `vehicles` table; document the source. |
| Mandi fees, hamali, tulai, commission | Mandi board rules, local aadhatiyas | Vary by mandi and crop; keep deductions disabled by default. |
| Weekly off days | Mandi board or local confirmation | Store per mandi. |

## Fallback plan (important)
1. Primary: scheduled ingest from the open dataset.
2. Backup: a seeded CSV snapshot of the last 30 days for 5 to 8 mandis, flagged `is_demo` if not live.
3. Manual override screen for the demo operator to set today's prices.
The UI always shows the data timestamp and a "Demo data" tag when `is_demo` is true.
