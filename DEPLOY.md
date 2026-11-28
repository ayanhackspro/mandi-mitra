# Production Deployment Guide (Vercel + Neon)

## 1. Prerequisites
- Install/upgrade Vercel CLI (`65.11+` recommended for `vercel schedules` management):
  ```bash
  pnpm add -g vercel@latest
  vercel login
  vercel link
  ```
- Confirm Neon Postgres already has [db/schema.sql](db/schema.sql) and [db/seed.sql](db/seed.sql) applied (`crops`: `soy`, `wheat`, `maize`; `mandis`: `sanwer`, `indore`, `dewas`, `ujjain`, `mandsaur`).

## 2. Configure Vercel Environment Variables (Server-Only)
Add all secrets as **Secret** variables in Production (never prefix secrets with `NEXT_PUBLIC_`):

- **Required**
  - `DATABASE_URL` — Neon Postgres pooled connection URL (`?sslmode=require`)
  - `DATA_GOV_API_KEY` — `data.gov.in` Agmarknet API key
  - `CRON_SECRET` — Random >= 16-character string (for manual `POST /api/ingest/prices` calls)
- **Optional (enables cloud AI / audio transcription instead of local deterministic fallbacks)**
  - `ANTHROPIC_API_KEY` (and optional `ANTHROPIC_MODEL`, `ANTHROPIC_VISION_MODEL`)
  - `SARVAM_API_KEY` or `OPENAI_API_KEY` (for non-Web-Speech audio upload transcription)

Using Vercel CLI:
```bash
vercel env add DATABASE_URL production
vercel env add DATA_GOV_API_KEY production
vercel env add CRON_SECRET production
```

## 3. Scheduled Mandi Price Ingestion
- Configured in [vercel.json](vercel.json) using **Vercel Schedules** (`schedule/v1beta`):
  - Name: `ingest-mandi-prices`
  - Schedule: `0 10,14,18 * * *` (`Asia/Kolkata` — 10:00 AM, 2:00 PM, 6:00 PM IST daily)
  - Target: Private function `api/schedules/ingest-prices` ([app/api/schedules/ingest-prices/route.ts](app/api/schedules/ingest-prices/route.ts))
- Note: Static schedules activate automatically in **Production** when a deployment is promoted. Vercel Schedules requires Schedules beta enabled on the Vercel team.

## 4. Pre-Deploy Verification
```bash
pnpm test
pnpm tsc --noEmit
pnpm lint
pnpm build
```

## 5. Deploy & Smoke Check
```bash
vercel deploy --prod
```
After deployment, verify:
1. `GET https://<your-domain>/api/health` returns `200` with `"ok": true`, `"db": "neon"`, and `"live_feed_configured": true`.
2. Trigger an initial live ingest via Vercel Schedules (or `POST /api/ingest/prices` with `Authorization: Bearer $CRON_SECRET`):
   ```bash
   vercel schedules invoke ingest-mandi-prices
   vercel schedules executions list ingest-mandi-prices
   ```
3. Verify `/`, `/sell`, `/prices`, `/check`, `/api/rank?crop=soy`, `/api/rank?crop=wheat`, `/api/rank?crop=maize`, and `/api/slip.png?crop=maize&qty=40&village=sanwer&vehicle=trolley`.
