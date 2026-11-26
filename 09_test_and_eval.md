# 09. Test and Evaluation

1. **Ranking unit tests.** Fixed fixtures for each crop and vehicle; compare with hand-calculated results; edge cases: qty below one trip, qty over several trips, tied nets, closed mandi, missing price.
2. **Money rules.** No floats stored; rounding only at display; totals equal net per quintal times quantity within one rupee.
3. **Voice eval.** 40 utterances in Hindi, Hinglish and English including number words and noisy variants; measure intent accuracy and slot accuracy; target at least 90%.
4. **Hold/sell backtest.** On historical series (when available) compare direction accuracy with the naive baseline; if not better, label as trend only.
5. **Photo grading sanity.** 20 varied photos (good, blurry, dark, wrong crop); verify retake behaviour and that no numeric lab claims appear.
6. **Honesty checks.** Every estimate screen shows the estimate line; demo data always tagged; stale data warning appears when timestamps are old.
7. **Field usability.** Test with 3 to 5 real farmers or traders if possible: can they get a ranked answer in 10 seconds; read the screen in sunlight; reach key actions one-handed.
8. **Accessibility and performance.** Contrast, 200% text, 320px width, TalkBack pass on the Sell screen, first load under 3 seconds on throttled 4G.

**Acceptance for demo:** all P0 stories pass, ranking tests 100%, no crash in three consecutive full demo runs.
