import { describe, expect, it } from "vitest";
import { computeAdviceSignal } from "./advice-rules";
import { buildFallbackAdviceText } from "./llm/advice-wording";

describe("hold/sell advice rules", () => {
  it("returns hold when 7d gain >= +1.0% and volatility is low", () => {
    const rising = [
      4750, 4760, 4770, 4780, 4790, 4800, 4805, 4815, 4825, 4835, 4845, 4855, 4865, 4870,
    ];
    const sig = computeAdviceSignal(rising);
    expect(sig.verdict).toBe("hold");
    expect(sig.change_7d).toBe(4870 - 4805);
    expect(sig.pct_7d).toBeGreaterThanOrEqual(0.01);
  });

  it("returns sell when 7d drop <= -1.0%", () => {
    const falling = [
      5950, 5940, 5930, 5920, 5910, 5900, 5895, 5880, 5865, 5850, 5835, 5820, 5810, 5800,
    ];
    const sig = computeAdviceSignal(falling);
    expect(sig.verdict).toBe("sell");
    expect(sig.change_7d).toBe(5800 - 5895);
    expect(sig.pct_7d).toBeLessThanOrEqual(-0.01);
  });

  it("returns steady when change is within +/- 1.0% or volatility is high", () => {
    const flat = [
      2650, 2655, 2652, 2658, 2654, 2656, 2655, 2660, 2657, 2659, 2656, 2661, 2658, 2660,
    ];
    expect(computeAdviceSignal(flat).verdict).toBe("steady");

    // High volatility (>1.5% daily stdev) prevents hold even with >=1% gain
    const volatile = [4500, 4800, 4550, 4850, 4600, 4900, 4650, 4920];
    expect(computeAdviceSignal(volatile).verdict).toBe("steady");
  });

  it("applies storage-risk override nudging hold->steady and steady->sell", () => {
    const rising = [4750, 4760, 4770, 4780, 4790, 4800, 4805, 4815, 4825, 4835, 4845, 4855, 4865, 4870];
    expect(computeAdviceSignal(rising, true).verdict).toBe("steady");

    const flat = [2650, 2655, 2652, 2658, 2654, 2656, 2655, 2660, 2657, 2659, 2656, 2661, 2658, 2660];
    expect(computeAdviceSignal(flat, true).verdict).toBe("sell");
  });

  it("always includes अनुमान / estimate in fallback wording", () => {
    for (const verdict of ["hold", "sell", "steady"] as const) {
      const text = buildFallbackAdviceText(verdict, 65);
      expect(text.text_hi).toContain("अनुमान");
      expect(text.text_en.toLowerCase()).toContain("estimate");
    }
  });
});
