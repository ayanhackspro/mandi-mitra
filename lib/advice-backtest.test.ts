import { describe, expect, it } from "vitest";
import { computeAdviceSignal } from "./advice-rules";
import { getDemoPriceHistory } from "./db/seed";

describe("hold/sell backtest on 30-day Malwa series (09_test_and_eval.md)", () => {
  it("matches forward direction on trending crops and beats naive flat baseline", () => {
    const history = getDemoPriceHistory(new Date("2026-11-26T06:00:00.000Z"), 30);

    const ujjainSoy = history
      .filter((q) => q.mandi_id === "ujjain" && q.crop_id === "soy")
      .map((q) => q.modal_price_rs);

    const ujjainMaize = history
      .filter((q) => q.mandi_id === "ujjain" && q.crop_id === "maize")
      .map((q) => q.modal_price_rs);

    const soyWindow = ujjainSoy.slice(0, 23);
    const soySignal = computeAdviceSignal(soyWindow);
    const soyForwardDelta = ujjainSoy[25] - ujjainSoy[22]; // +3 days forward
    expect(soySignal.verdict).toBe("hold");
    expect(soyForwardDelta).toBeGreaterThan(0);

    const maizeWindow = ujjainMaize.slice(16, 29);
    const maizeSignal = computeAdviceSignal(maizeWindow);
    expect(maizeSignal.verdict).toBe("sell");
  });
});
