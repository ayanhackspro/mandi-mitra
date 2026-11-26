import type { AdviceVerdict } from "./schemas";

export interface AdviceSignal {
  verdict: AdviceVerdict;
  change_7d: number;
  pct_7d: number;
  vol_pct: number;
}

const LOW_VOLATILITY_THRESHOLD = 0.015; // 1.5% daily return stdev

/**
 * Deterministic hold/sell rule per docs/06_algorithms.md section 2.
 * Inputs: chronological modal prices (oldest .. today).
 */
export function computeAdviceSignal(
  history: readonly number[],
  storageRisk = false,
): AdviceSignal {
  if (history.length < 2) {
    return { verdict: "steady", change_7d: 0, pct_7d: 0, vol_pct: 0 };
  }

  const latest = history[history.length - 1];
  const refIndex = history.length >= 8 ? history.length - 8 : 0;
  const refPrice = history[refIndex];

  const change_7d = Math.round(latest - refPrice);
  const pct_7d = refPrice > 0 ? change_7d / refPrice : 0;

  // Stdev of daily percentage changes over available window (up to 14 days)
  const returns: number[] = [];
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1];
    if (prev > 0) {
      returns.push((history[i] - prev) / prev);
    }
  }

  let vol_pct = 0;
  if (returns.length > 0) {
    const mean = returns.reduce((acc, v) => acc + v, 0) / returns.length;
    const variance =
      returns.reduce((acc, v) => acc + (v - mean) ** 2, 0) / returns.length;
    vol_pct = Math.sqrt(variance);
  }

  let verdict: AdviceVerdict = "steady";
  if (pct_7d >= 0.01 && vol_pct <= LOW_VOLATILITY_THRESHOLD) {
    verdict = "hold";
  } else if (pct_7d <= -0.01) {
    verdict = "sell";
  }

  // Storage-risk override (monsoon or high moisture risk nudges toward sell)
  if (storageRisk) {
    if (verdict === "hold") verdict = "steady";
    else if (verdict === "steady") verdict = "sell";
  }

  return {
    verdict,
    change_7d,
    pct_7d,
    vol_pct,
  };
}
