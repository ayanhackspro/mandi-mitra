# 08. Build Plan

Adjust to the real hackathon timeline (unverified). Written for about 36 to 48 focused hours, team of 3 to 4.

## Team split
A. Backend and data (ingest, rank, advice rules, alerts). B. Frontend (screens, components, PWA). C. AI (voice, photo grading, prompts, eval set).
D. Design and demo (design system, slip image, video, deck).

## Phases
**0. Setup (0 to 2h):** repo, env, Supabase, deploy hello-world to Vercel, fonts and tokens from design/design_tokens.md.
**1. Core (2 to 12h, P0):** schema and seed, `/api/rank` with the algorithm in 06, Sell screen with Board, ledger rows and slip, unit tests for ranking.
**2. Data (12 to 18h, P0):** ingest job from the chosen source, backup snapshot, staleness handling, demo flag in UI.
**3. Voice and share (18 to 26h, P0):** mic capture, STT adapter, intent prompt, `/api/slip.png` and WhatsApp share.
**4. Advice and prices (26 to 34h, P1):** hold/sell rule, advice wording, price line, alerts.
**5. Photo grade and settings (34 to 40h, P1):** grading prompt, retake states, vehicle and language settings.
**6. Hardening (40 to 48h):** freeze features 6 hours before the end, test on a low-end Android and slow network, record backup demo video, final docs and deck.

## Definition of done (per feature)
Works on mobile Chrome, has a test, handles empty, stale and error states with the copy in design/copy_deck.md, labels estimates and demo data.

## Cut line
If time runs short drop in this order: photo grade, alerts, settings, offline. Never drop: ranking, slip, voice, honesty labels.
