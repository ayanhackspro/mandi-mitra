# 02. Product Requirements (MVP)

## Goal
In a live demo, a user picks a crop and quantity (by tap or voice) and sees mandis ranked by net price in hand, a plain-language hold/sell note,
a printable estimate slip, a 14-day price line with alert setting, and a photo-based grade estimate.

## Success metrics (demo level)
- Ranking correct against the reference calculation in 06 for all seeded cases (100%).
- Voice to ranked result in under 8 seconds on a normal 4G connection.
- Voice intent accuracy at least 90% on the 40-utterance set.
- First screen usable in under 3 seconds on a mid-range Android over 4G.
- Every projected number labelled as an estimate; demo data labelled as demo.

## User stories
| ID | Pri | Story |
|---|---|---|
| S1 | P0 | Choose crop (soybean, wheat, gram) and quantity in quintal with large tap targets |
| S2 | P0 | See mandis ranked by net price in hand with freight shown; best row clearly marked |
| S3 | P0 | Tap a mandi to retarget the estimate slip (price, freight, total, gain vs nearest mandi) |
| S4 | P0 | Share the slip to WhatsApp as an image |
| S5 | P0 | Ask by voice in Hindi/Hinglish ("40 quintal soybean kahan bechun") and get the same result |
| S6 | P0 | See hold/sell note with 7-day change and explicit uncertainty |
| S7 | P1 | View 14-day price line per crop and mandi; set a target-price alert |
| S8 | P1 | Photo grade estimate with three indicators and a retake prompt on poor photos |
| S9 | P1 | Hindi/English toggle; vehicle type setting (trolley, pickup, truck) |
| S10 | P2 | Offline: show last cached prices with timestamp |
| S11 | P2 | WhatsApp push for alerts; FPO collective mode |

## Functional requirements
- FR1 Net price per quintal = market price minus freight per quintal minus configured deductions (06).
- FR2 Ranking is deterministic code, never an LLM output.
- FR3 The LLM only (a) parses voice to an intent object, (b) estimates photo indicators, (c) words the advice from computed numbers.
- FR4 Staleness: if prices are older than a threshold, show "आज के भाव अभी नहीं आए" and the last known time.
- FR5 Money stored as integer rupees per quintal (no floats for currency); quantities in quintal.
- FR6 Demo data is flagged in the UI until a live feed is connected.

## Non-functional
Mobile first, installable PWA, Hindi default, touch targets 56px or more, first load under 150KB JS gzip, works at 200% text size,
no personally identifying data beyond a phone number for alerts (optional).
