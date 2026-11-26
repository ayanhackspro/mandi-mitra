# 05. API (Next.js Route Handlers)

All responses include `as_of` (ISO time of the freshest price used) and `is_demo` (boolean).

| Route | Method | Input | Output |
|---|---|---|---|
| `/api/rank` | GET | `crop`, `qty` (quintal), `village`, `vehicle` | `{ rows:[{mandi, km, price, freight_per_qtl, deductions_per_qtl, net_per_qtl, diff_vs_best}], best, nearest, as_of, is_demo }` |
| `/api/advice` | POST | `{crop, mandi, history[14], qty}` | `{ verdict: 'hold'|'sell'|'steady', text_hi, text_en, change_7d }` |
| `/api/slip.png` | GET | `crop`, `qty`, `mandi`, `lang` | PNG of the estimate slip |
| `/api/prices` | GET | `crop`, `mandi?`, `days` (default 14) | `{ series:[{date, price}], today_by_mandi:[{mandi, price, change_1d}] }` |
| `/api/alerts` | POST | `{crop, mandi, target, direction, phone?}` | `{ id, status }` |
| `/api/alerts/:id` | DELETE | | 204 |
| `/api/voice` | POST multipart | audio (<15 s) | `{ transcript, intent }` (see prompts/voice_intent.md) |
| `/api/grade` | POST multipart | image, `crop` | `{ grade, indicators:{moisture, broken, foreign}, confidence, retake }` |
| `/api/ingest/prices` | POST (cron only, secret header) | none | `{ inserted, skipped, errors[] }` |

Errors use `{ error: { code, message_hi, message_en } }` with codes `STALE_PRICES`, `NO_DATA`, `BAD_AUDIO`, `UNCLEAR_PHOTO`, `RATE_LIMITED`.
Rank sorting: descending `net_per_qtl`, tie broken by shorter distance.
