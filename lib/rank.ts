import { calculateDeductionsPerQtl, calculateFreight } from "./freight";
import type {
  CropId,
  Deduction,
  ExcludedMandi,
  Mandi,
  PriceQuote,
  RankedRow,
  RankResponse,
  Vehicle,
} from "./schemas";

const STALE_WARN_MS = 36 * 60 * 60 * 1000;
const STALE_EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;

const IST_WEEKDAY_TO_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/**
 * Returns 0 (Sun) .. 6 (Sat) in Asia/Kolkata regardless of host timezone.
 */
export function getIstWeekday(date: Date): number {
  const shortDay = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  }).format(date);
  const idx = IST_WEEKDAY_TO_INDEX[shortDay];
  if (idx === undefined) {
    throw new Error(`Unexpected weekday from Intl.DateTimeFormat: ${shortDay}`);
  }
  return idx;
}

export interface RankMandisInput {
  crop: CropId;
  qty: number;
  village: string;
  vehicle: Vehicle;
  mandis: readonly Mandi[];
  distances_km: Readonly<Record<string, number>>;
  prices: readonly PriceQuote[];
  deductions: readonly Deduction[];
  now?: Date;
}

interface InternalScoredRow {
  row: RankedRow;
  exact_net_per_qtl: number;
  fetched_at_ms: number;
  is_demo: boolean;
}

function pickLatestPriceForMandi(
  prices: readonly PriceQuote[],
  mandi_id: string,
  crop: CropId,
): PriceQuote | null {
  let latest: PriceQuote | null = null;
  let latestMs = -Infinity;

  for (const quote of prices) {
    if (quote.mandi_id !== mandi_id || quote.crop_id !== crop) continue;
    const ts = Date.parse(quote.fetched_at);
    if (!Number.isFinite(ts)) continue;
    if (!latest) {
      latest = quote;
      latestMs = ts;
      continue;
    }
    const dateCmp = quote.price_date.localeCompare(latest.price_date);
    if (dateCmp > 0) {
      latest = quote;
      latestMs = ts;
    } else if (dateCmp === 0) {
      // On the same date, always prefer live (is_demo=false) over demo data
      if (latest.is_demo && !quote.is_demo) {
        latest = quote;
        latestMs = ts;
      } else if (latest.is_demo === quote.is_demo && ts > latestMs) {
        latest = quote;
        latestMs = ts;
      }
    }
  }
  return latest;
}

/**
 * Deterministically ranks open mandis by net price in hand (desc),
 * breaking ties by shorter road distance (asc), then mandi id (asc).
 * Implements 06_algorithms.md sections 1 and 5.
 */
export function rankMandis({
  crop,
  qty,
  village,
  vehicle,
  mandis,
  distances_km,
  prices,
  deductions,
  now = new Date(),
}: RankMandisInput): RankResponse {
  const nowMs = now.getTime();
  const istWeekday = getIstWeekday(now);

  const scored: InternalScoredRow[] = [];
  const excluded: ExcludedMandi[] = [];

  for (const mandi of mandis) {
    const km = distances_km[mandi.id];
    const hasKm = typeof km === "number" && Number.isFinite(km) && km >= 0;
    const quote = pickLatestPriceForMandi(prices, mandi.id, crop);

    if (mandi.weekly_off !== null && mandi.weekly_off === istWeekday) {
      excluded.push({
        mandi,
        km: hasKm ? km : null,
        reason: "closed_today",
        last_price_rs: quote ? quote.modal_price_rs : null,
        last_fetched_at: quote ? quote.fetched_at : null,
      });
      continue;
    }

    if (!quote || !hasKm) {
      excluded.push({
        mandi,
        km: hasKm ? km : null,
        reason: "missing_price",
        last_price_rs: quote ? quote.modal_price_rs : null,
        last_fetched_at: quote ? quote.fetched_at : null,
      });
      continue;
    }

    const fetchedMs = Date.parse(quote.fetched_at);
    const ageMs = nowMs - fetchedMs;
    if (ageMs > STALE_EXPIRE_MS) {
      excluded.push({
        mandi,
        km,
        reason: "expired_price",
        last_price_rs: quote.modal_price_rs,
        last_fetched_at: quote.fetched_at,
      });
      continue;
    }

    const freight = calculateFreight({
      qty_qtl: qty,
      road_km: km,
      vehicle,
    });
    const exactDeductions = calculateDeductionsPerQtl(
      quote.modal_price_rs,
      deductions,
    );
    const exactNet =
      quote.modal_price_rs - freight.freight_per_qtl - exactDeductions;

    scored.push({
      row: {
        mandi,
        km,
        price: quote.modal_price_rs,
        trips: freight.trips,
        freight_total: Math.round(freight.freight_total),
        freight_per_qtl: Math.round(freight.freight_per_qtl),
        deductions_per_qtl: Math.round(exactDeductions),
        net_per_qtl: Math.round(exactNet),
        total: Math.round(exactNet * qty),
        diff_vs_best: 0,
      },
      exact_net_per_qtl: exactNet,
      fetched_at_ms: fetchedMs,
      is_demo: quote.is_demo,
    });
  }

  scored.sort((a, b) => {
    const netDiff = b.exact_net_per_qtl - a.exact_net_per_qtl;
    if (Math.abs(netDiff) > 1e-9) return netDiff;
    const kmDiff = a.row.km - b.row.km;
    if (Math.abs(kmDiff) > 1e-9) return kmDiff;
    return a.row.mandi.id.localeCompare(b.row.mandi.id);
  });

  if (scored.length === 0) {
    return {
      crop,
      qty,
      village,
      vehicle: vehicle.id,
      rows: [],
      excluded,
      best: null,
      nearest: null,
      gain_vs_nearest: 0,
      as_of: now.toISOString(),
      is_demo: prices.some((p) => p.is_demo),
      is_stale: true,
    };
  }

  const bestInternal = scored[0];
  const bestNetRounded = bestInternal.row.net_per_qtl;

  const rows: RankedRow[] = scored.map((item) => ({
    ...item.row,
    diff_vs_best: Math.max(0, bestNetRounded - item.row.net_per_qtl),
  }));

  let nearestInternal = scored[0];
  for (let i = 1; i < scored.length; i++) {
    const candidate = scored[i];
    if (candidate.row.km < nearestInternal.row.km - 1e-9) {
      nearestInternal = candidate;
    } else if (
      Math.abs(candidate.row.km - nearestInternal.row.km) <= 1e-9 &&
      candidate.exact_net_per_qtl > nearestInternal.exact_net_per_qtl
    ) {
      nearestInternal = candidate;
    }
  }

  let freshestMs = -Infinity;
  for (const item of scored) {
    if (item.fetched_at_ms > freshestMs) {
      freshestMs = item.fetched_at_ms;
    }
  }

  const bestRow = rows[0];
  const nearestRow =
    rows.find((r) => r.mandi.id === nearestInternal.row.mandi.id) ?? bestRow;
  const gain_vs_nearest = Math.round(
    (bestInternal.exact_net_per_qtl - nearestInternal.exact_net_per_qtl) * qty,
  );

  return {
    crop,
    qty,
    village,
    vehicle: vehicle.id,
    rows,
    excluded,
    best: bestRow,
    nearest: nearestRow,
    gain_vs_nearest,
    as_of: new Date(freshestMs).toISOString(),
    is_demo: scored.some((s) => s.is_demo),
    is_stale: nowMs - freshestMs > STALE_WARN_MS,
  };
}
