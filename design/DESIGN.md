# Mandi Mitra — Design System & Layout

## 1. Brief, grounded in the subject
- **Product:** Mandi Mitra tells a farmer in Malwa where to sell a crop today and what will actually reach their hand
  after transport, so a 60-km drive is judged by rupees, not rumour.
- **Audience:** Hindi-first farmers and small traders, 30–60, mid-range Android, outdoors in harsh sunlight, often one hand,
  mixed literacy. Many trust the *munim* (clerk) and the *kata parchi* (weighbridge slip) more than any app.
- **Primary job:** "Aaj kahan bechun, aur kitna milega?" answered in under 10 seconds, without typing.
- **World to borrow from (not decorate with):** the mandi bhav board (chalk on green), the weighbridge slip with perforated edge,
  the aadhatiya's ledger with dotted leaders, jute-sack stencil lettering, Malwa black soil, soybean yellow.

## 2. Design plan (token system)

### Colour (6 named values; sunlight-safe contrast)
| Token | Hex | Role |
|---|---|---|
| Khet | `#EDF0E8` | App background (cool green-grey, not cream) |
| Parchi | `#FFFFFF` | Slip and sheet surfaces |
| Board | `#123D2E` | The bhav board: the one dark, heavy element |
| Soya | `#F2B705` | Marker highlight for "best net" only, plus active tab bar |
| Hara | `#1F7A45` | Gains, confirmations |
| Laal | `#B3261E` | Losses, errors |
Supporting: Ink `#1B2B23` (text), Mitti `#56605A` (secondary text, 5.6:1 on Khet), Chalk `#F4F6EF` (text on Board), Rekha `#C9D0C4` (rules).
Rule: Soya is never a text colour on light backgrounds (fails contrast); it is a highlight behind Ink text.

### Type
- **Anek Devanagari** (variable: width 75–125, weight 100–800). One family for Hindi and Latin. The width axis is the hierarchy:
  condensed (wdth 75) bold for numbers and prices so five-digit rupee values fit large; normal width for reading.
- **Noto Serif Devanagari** for the advice voice only ("सलाह"), like a munim's handwritten note. Used nowhere else.
- Scale (mobile / desktop px): Number-XL 56/72, Number-L 32/40, Title 24/28, Body 18/18, Meta 15/15.
  Devanagari needs room: line-height 1.5 body, 1.15 for condensed numerals. Minimum text size 15px. Line length under 60 characters.
- Numbers: Latin digits with the rupee sign, Indian grouping (1,92,120), tabular figures.

### Layout concept
One-hand, thumb-zone-first. The page is built like the thing farmers already read: **board on top, ledger below, slip to take away.**

Mobile (single column, 16px gutters):
```
┌───────────────────────────┐
│ मंडी मित्र  [बोलें] सांवेर हि│  header 56px
├───────────────────────────┤
│ BOARD (dark)              │
│ आज कहाँ बेचें?              │
│ (सोयाबीन) गेहूँ  चना         │  crop chips, 56px
│  [ − ]  40 क्विंटल  [ + ]   │  steppers 64px
├───────────────────────────┤
│ उज्जैन ........ ₹4,803      │  ledger rows, left aligned,
│  भाव 4,870 − भाड़ा 67        │  net price right aligned
│ मंदसौर ........ ₹4,776      │
│ देवास ......... ₹4,766      │
│ ...                       │
│ सलाह (serif, 2 lines)       │
├───────────────────────────┤
│ SLIP (white, torn edge)   │
│ पर्ची: 40 क्विंटल उज्जैन     │
│ ... total ₹1,92,120        │
│ [WhatsApp पर भेजें]          │
└───────────────────────────┘
[ बेचें | भाव | माल जाँच ]  bottom tabs 64px
```
Desktop (≥960px): two columns, ledger left (max 640px), slip right (380px, sticky). Tabs move to the header. Alignment: text left, money right.

### Principles
1. **Money first.** The net rupee amount is the largest thing in every row. Distance and mandi name support it.
2. **One heavy element.** Only the Board is dark and large. Everything else is quiet paper.
3. **Structure carries information.** Dotted leaders connect mandi to price (as in a ledger). The torn slip edge says "take this with you".
   The Soya marker appears only behind the best net price. No numbering: the order *is* the rank.
4. **Honest estimates.** Every projected number says it is an estimate. Demo data is always labelled.
5. **Speak, tap, glance.** Voice is a first-class input, always one tap away in the header; no screen requires typing.

## 3. Plan review (what I rejected)
First instincts were (a) cream paper with serif and terracotta "heritage farm" accent and (b) a dark analytics dashboard with a neon green
accent and KPI tiles. Both are generic and neither works in sunlight. Changed to: cool light ground, the bhav-board as the single dark element,
ledger rows instead of identical cards, one marker colour with a function. Also dropped: all-caps eyebrows, numbered steps, middle-dot meta strings,
arrow suffixes on buttons, gradient washes, a card around everything.

## 4. Components
| Component | Spec |
|---|---|
| Board | Board bg, Chalk text, radius 6px (hard, like a framed board), padding 20px. Holds the question, crop chips, quantity stepper. |
| Crop chip | 56px tall, 1.5px Chalk outline; selected = Chalk fill with Board text. Radio group semantics. |
| Stepper | 64px square −/+ buttons, step 5 quintal, long-press repeats. Quantity number Number-L, condensed. |
| Ledger row | Button. Grid: name+meta, dotted leader, net price. Min height 76px. Selected: 3px Ink left bar. Best: Soya marker behind the net figure and a Hara text "सबसे ज़्यादा मिलेगा". Others show difference from best in Laal. |
| Slip | Parchi bg, radius 2px, bottom edge perforated via radial-gradient, dotted leaders between label and value, total in Number-XL. Footer line states it is an estimate. |
| Advice note | Noto Serif Devanagari 18/1.6, left rule 3px Hara. Max two sentences. Always includes "अनुमान". |
| Primary button | Board bg, Chalk text, 56px, radius 14px, label states the action ("WhatsApp पर भेजें"). |
| Secondary button | 1.5px Ink outline, same size. |
| Voice button | Pill in the sticky header on every screen (Board bg, mic icon, label "बोलें"), so it never covers prices. While listening it turns Laal and reads "सुन रहा हूँ". Full label "बोलकर पूछें" for screen readers. |
| Tabs | Bottom, 64px, icon + word always. Active = 4px Soya bar on top edge + bold. |
| Sheet | Bottom sheet, radius 24px top only, drag handle, used for mandi detail and settings. |
Radius scale is deliberately uneven: 2 (slip), 6 (board), 14 (buttons), 24 (sheet), full (chips only). Not one radius everywhere.

## 5. Screens
1. **बेचें (Sell), home.** Board, ranked ledger, advice, slip. Tapping a row re-targets the slip.
2. **भाव (Prices).** 14-day line for the selected crop at the selected mandi (single Ink line, Soya dot on today, no gridlines),
   all-mandi list with change since yesterday, and the alert setter ("₹5,000 होने पर बताएं").
3. **माल जाँच (Check).** Camera-first. Photo of sample → estimated grade with three indicators (नमी, टूटे दाने, कचरा) each as a plain-language
   word plus a short bar, and the line "फोटो से अंदाज़ा है, लैब जाँच नहीं."
4. **Settings sheet.** Village/location, language (हिंदी / English), vehicle type (ट्रॉली / पिकअप / ट्रक) to tune transport cost, saved deductions.

## 6. Motion (one moment, plus responses)
- **The slip prints.** When the ranking appears or the crop changes, rows feed in from the top in a stepped reveal (6 steps, 70ms stagger,
  ~500ms total), like a thermal printer. This is the only non-triggered animation.
- Responses to touch: button press scale 0.98 (80ms), stepper number swaps without tween, sheet slides 240ms ease-out.
- Respect `prefers-reduced-motion`: everything becomes instant.

## 7. Accessibility and field conditions
- Contrast ≥ 4.5:1 text, ≥ 3:1 UI. Ink on Khet 12:1. Chalk on Board 11:1.
- Touch targets ≥ 56px; key actions reachable in the bottom 40% of the screen.
- Visible 3px focus ring (Soya outer, Ink inner). Semantic radio groups, `aria-live="polite"` on results.
- Works at 200% text size, 320px width. Hindi default; one-tap language toggle in header.
- Low-end Android: no webfont blocking (font-display: swap), no heavy images, total first load target < 150KB JS gzip.
- Sunlight: no light-grey-on-white text; no thin weights below 400.

## 8. Voice and copy
See `copy_deck.md`. Rules: second person "आप", plain verbs, sentence case, no jargon (say "भाड़ा", "भाव", "अनुमान"), one job per line,
buttons name the action and the toast repeats it ("पर्ची भेजी गई"), errors say what happened and what to do, no apologies, no hype.

## 9. Next.js implementation notes
- Fonts via `next/font/google`: `Anek_Devanagari` (axes `wdth`, `wght`, subsets `devanagari`, `latin`) and `Noto_Serif_Devanagari`.
- Use the values in `design_tokens.md`. Tailwind v4 reads the `@theme` block; for Tailwind v3 map the same values in `tailwind.config.ts`.
- Component files: `components/{Board,CropChips,QtyStepper,LedgerRow,Slip,AdviceNote,VoiceButton,TabBar,Sheet,PriceLine}.tsx`.
- `PriceLine` is a hand-rolled SVG path (no chart library) to keep bundle small.
- Slip share image: render the slip to PNG server-side with `next/og` (`ImageResponse`) for the WhatsApp share.

## 10. Slop checklist (reject a PR if it has any)
- Cream-and-terracotta, or dark-with-neon palettes
- Identical rounded cards stacked as the main layout
- All-caps eyebrow labels, "A · B · C" meta strings, "→" on buttons
- Numbered 01/02/03 markers on non-sequences
- Gradient washes, glassmorphism, emoji as icons, stock tractor imagery
- One border radius everywhere; the same soft shadow on everything
- Motion on every section scroll
- Vague CTAs ("Submit", "Get started")
