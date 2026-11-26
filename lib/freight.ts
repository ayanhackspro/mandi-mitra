import type { Deduction, Vehicle } from "./schemas";

export interface FreightInput {
  qty_qtl: number;
  road_km: number;
  vehicle: Pick<
    Vehicle,
    "capacity_qtl" | "base_cost_rs" | "per_km_rs" | "round_trip"
  >;
}

export interface FreightBreakdown {
  trips: number;
  trip_km: number;
  freight_total: number;
  freight_per_qtl: number;
}

/**
 * Computes transport trips and freight costs per docs/06_algorithms.md section 1.
 * Keeps exact unrounded rupee values so rounding happens only at display.
 */
export function calculateFreight({
  qty_qtl,
  road_km,
  vehicle,
}: FreightInput): FreightBreakdown {
  if (!Number.isFinite(qty_qtl) || qty_qtl <= 0) {
    throw new Error("qty_qtl must be a positive finite number");
  }
  if (!Number.isFinite(road_km) || road_km < 0) {
    throw new Error("road_km must be a non-negative finite number");
  }
  if (!Number.isFinite(vehicle.capacity_qtl) || vehicle.capacity_qtl <= 0) {
    throw new Error("vehicle.capacity_qtl must be a positive finite number");
  }

  const trips = Math.ceil(qty_qtl / vehicle.capacity_qtl);
  const trip_km = road_km * (vehicle.round_trip ? 2 : 1);
  const freight_total =
    trips * (vehicle.base_cost_rs + vehicle.per_km_rs * trip_km);
  const freight_per_qtl = freight_total / qty_qtl;

  return {
    trips,
    trip_km,
    freight_total,
    freight_per_qtl,
  };
}

/**
 * Computes enabled mandi deductions per quintal per docs/06_algorithms.md section 1.
 */
export function calculateDeductionsPerQtl(
  price_rs: number,
  deductions: readonly Deduction[],
): number {
  let total = 0;
  for (const item of deductions) {
    if (!item.enabled) continue;
    if (item.mode === "per_qtl") {
      total += item.value;
    } else {
      total += (item.value * price_rs) / 100;
    }
  }
  return total;
}
