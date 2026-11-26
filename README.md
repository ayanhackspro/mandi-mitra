# Mandi Mitra: Documentation Pack
**Hackathon:** Hack2skill Build 2036 | **Theme:** Indore & MP, Bharat, Regional Growth | **Track:** AgriTech
**Stack:** Next.js + TypeScript only (UI, API and backend in one app). This pack is documentation, not code.

## One-liner
A Hindi, voice-first assistant that tells a farmer in Malwa where to sell soybean, wheat or gram today, and exactly how much will reach
their hand after freight, then prints it as a shareable estimate slip.

## Reading order
| File | Purpose |
|---|---|
| 01_problem_and_users.md | Problem, users, why now |
| 02_PRD.md | Scope, stories, metrics |
| 03_architecture_nextjs.md | Single-stack system design |
| 04_data_model.md | Database schema |
| 05_api_spec.md | Route handlers and contracts |
| 06_algorithms.md | Net price, hold/sell rule, grading, voice intents |
| 07_data_sources.md | Where prices come from, fallbacks, to verify |
| 08_build_plan.md | Phases, team split, repo layout |
| 09_test_and_eval.md | Tests and acceptance |
| 10_demo_and_pitch.md | Demo script, slides, judge Q&A |
| 11_risks_ethics.md | Risks, responsible AI, assumptions |
| design/DESIGN.md | Design system, layout, screens, motion, accessibility |
| design/copy_deck.md | Hindi and English interface copy |
| design/design_tokens.md | Colour, type and spacing tokens |
| prompts/ | LLM prompts: voice intent, photo grading, advice wording |
| AGENTS.md | Rules for AI coding agents |

## How to use with AI builders
Give the agent `AGENTS.md`, `02_PRD.md`, `03_architecture_nextjs.md`, `04_data_model.md`, `06_algorithms.md` and `design/DESIGN.md`, then follow `08_build_plan.md`.

## Not verified (check before relying)
Hack2skill Build 2036 rules and deliverables, the availability and licence of mandi price data, local freight rates, mandi fee and commission rules,
and any scheme or MSP figure you add. All numbers in these docs are illustrative.
