# 03. Architecture (Next.js + TypeScript only)

## Stack
- **One app:** Next.js (App Router) + TypeScript. UI, API and background logic live in one repo and one deploy.
- **UI:** React, Tailwind, installable PWA, fonts via `next/font` (see design/DESIGN.md).
- **API:** Route Handlers in `app/api/*/route.ts`; validation with `zod` shared by client and server.
- **Database:** Postgres (Supabase) via `@supabase/supabase-js`, or SQLite for the fastest demo.
- **Scheduled ingest:** Vercel Cron (or Supabase scheduled function) calls `/api/ingest/prices` each morning.
- **LLM:** Claude through `@anthropic-ai/sdk`: voice intent, photo grading (vision), advice wording. Model ids in env.
- **Speech to text:** pluggable adapter `lib/stt.ts` (Sarvam, Google STT or Whisper API). Browser mic via MediaRecorder.
- **Share image:** `next/og` `ImageResponse` renders the slip as PNG.
- **Hosting:** Vercel.

## Flow diagram (text)
```
Cron -> /api/ingest/prices -> normalise -> prices table (+ staleness stamp)

Voice: PWA mic -> /api/voice -> STT -> LLM intent JSON (zod) -> same code path as taps
Tap:   crop+qty -> /api/rank -> SQL prices + vehicle settings -> compute net -> ranked JSON
                              -> /api/advice (computed numbers -> LLM wording)
Slip:  /api/slip.png?crop&qty&mandi -> ImageResponse
Photo: /api/grade (image) -> LLM vision -> zod -> indicators
Alert: /api/alerts (create) ; cron compares new prices to targets -> notify
```

## Principles
1. Code computes, LLM interprets and words. No LLM-generated numbers.
2. Every response carries `as_of` timestamp and `is_demo` flag.
3. Strict schemas, one retry, then graceful fallback (manual crop picker).
4. Single-language codebase; shared types between UI and API.
5. Small bundle: hand-rolled SVG for the price line, no chart library.

## Suggested structure
```
app/            (screens: sell, prices, check) and app/api/* (route handlers)
components/     Board, CropChips, QtyStepper, LedgerRow, Slip, AdviceNote, PriceLine, TabBar, Sheet
lib/            rank.ts, freight.ts, advice-rules.ts, stt.ts, llm/*, db/*, schemas.ts, i18n.ts
docs/           this pack
```

## Security and privacy
Server-only keys (never `NEXT_PUBLIC_*`), rate-limit `/api/voice` and `/api/grade`, discard uploaded photos after grading unless the user saves,
store phone numbers only for alerts with consent, no precise location stored (village-level only).
