# 06. Algorithms

## 1. Net price in hand (deterministic)
```
trips            = ceil(qty / vehicle.capacity_qtl)
trip_km          = road_km * (round_trip ? 2 : 1)
freight_total    = trips * (vehicle.base_cost + vehicle.per_km * trip_km)
freight_per_qtl  = freight_total / qty
deduction_per_qtl = sum(per_qtl deductions) + sum(percent deductions) * price / 100   (only those enabled)
net_per_qtl      = price - freight_per_qtl - deduction_per_qtl
total            = net_per_qtl * qty
gain_vs_nearest  = (net_per_qtl[best] - net_per_qtl[nearest]) * qty
```
Round money to whole rupees only at display. Vehicle parameters and deductions are configuration to be calibrated with local transporters and mandi rules (unverified).
Exclude mandis closed today (weekly off) or without a fresh price; show them in a separate muted list.

## 2. Hold or sell rule (MVP, rules not ML)
Inputs: last 14 modal prices at the chosen mandi, arrivals if available.
```
change_7d = price[t] - price[t-7]
pct_7d    = change_7d / price[t-7]
vol       = stdev of daily changes over 14 days
if pct_7d >= +1.0% and vol is low  -> 'hold'   (wait 2 to 3 days may help)
if pct_7d <= -1.0%                 -> 'sell'   (price falling)
else                               -> 'steady'
```
Always append the uncertainty line. Add a storage-risk override: if monsoon or high moisture risk for the crop, nudge toward 'sell'.
Evaluate by backtesting direction accuracy against a naive "tomorrow equals today" baseline; if no better, present it only as a trend summary.
The LLM words the advice from these computed fields and may not add numbers.

## 3. Photo grade (vision, advisory)
Output categorical indicators, never numbers that imply lab precision:
`moisture: low|ok|high`, `broken: low|medium|high`, `foreign: low|medium|high`, `grade: A|B|C`, `confidence: 0..1`.
If confidence < 0.5 or image is blurry or dark, return `retake: true` with the reason. Show "फोटो से अंदाज़ा है, लैब जाँच नहीं."

## 4. Voice intents
`sell_query {crop, qty_qtl}`, `price_query {crop, mandi?}`, `set_alert {crop, mandi?, target_rs, direction}`, `change_language {lang}`, `unknown`.
Number words must be normalised: "दो सौ" 200, "डेढ़ सौ" 150, "चालीस क्विंटल" 40. Missing slots trigger a one-tap picker, not a free-text question.

## 5. Staleness
Prices older than 36 hours: show last known time and a warning. Older than 7 days: do not rank.
