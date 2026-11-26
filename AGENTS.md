# AGENTS.md: Instructions for AI coding agents

## Project
Mandi Mitra: Hindi, voice-first assistant that ranks mandis by net price in hand for Malwa farmers. Read README.md, 02_PRD.md, 03_architecture_nextjs.md,
04_data_model.md, 05_api_spec.md, 06_algorithms.md and design/DESIGN.md before coding.

## Hard rules
1. TypeScript only, strict mode. One Next.js app: UI in `app/`, API in `app/api/*/route.ts`, logic in `lib/`. Share zod schemas between client and server.
2. Ranking, freight and totals are deterministic code (06). LLMs never produce or alter numbers.
3. LLM output is untrusted: validate with zod, retry once, then fall back to manual controls.
4. Money in integer rupees per quintal; quantities in quintal; Asia/Kolkata timezone.
5. Every estimate screen carries the estimate line; demo data is tagged until a live feed is connected; always show data timestamp.
6. No secrets in the repo; server keys never use `NEXT_PUBLIC_`.
7. Follow design/DESIGN.md and design/copy_deck.md exactly: tokens, type, radius scale, copy. Do not add gradients, glassmorphism, emoji icons, all-caps eyebrows, numbered steps, or identical stacked cards.
8. Touch targets at least 56px, visible focus ring, respect `prefers-reduced-motion`, Hindi default.
9. Small increments; every commit leaves the app runnable and tested.

## Commands (fill once scaffolded)
dev `pnpm dev`; test `pnpm test`; typecheck `pnpm tsc --noEmit`; lint `pnpm lint`.

## Order of work
Follow 08_build_plan.md phases; do not start the next phase until the current checklist passes.
