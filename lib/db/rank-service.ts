import { rankMandis } from "../rank";
import type {
  CropId,
  Deduction,
  Mandi,
  PriceQuote,
  RankQuery,
  RankResponse,
  Vehicle,
} from "../schemas";
import { getNeonSql } from "./neon";
import {
  getDemoPrices,
  getSeedVehicle,
  SEED_DEDUCTIONS,
  SEED_DISTANCES_KM,
  SEED_MANDIS,
} from "./seed";

function toIsoString(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return new Date(String(val)).toISOString();
}

function applyDeductionOverrides(
  deductions: readonly Deduction[],
  enabledIds?: readonly string[],
): Deduction[] {
  if (!enabledIds || enabledIds.length === 0) {
    return deductions.map((d) => ({ ...d }));
  }
  const set = new Set(enabledIds);
  return deductions.map((d) => ({
    ...d,
    enabled: d.enabled || set.has(d.id),
  }));
}

export async function getRankedMandis(
  query: Omit<RankQuery, "deductions"> & { deductions?: readonly string[] },
  now = new Date(),
): Promise<RankResponse | null> {
  const sql = getNeonSql();

  if (sql) {
    try {
      const [mandiRows, distanceRows, vehicleRows, deductionRows, priceRows] =
        await Promise.all([
          sql`select id, name_hi, name_en, district, weekly_off from mandis`,
          sql`select mandi_id, road_km from distances where village_id = ${query.village}`,
          sql`select id, name_hi, name_en, capacity_qtl, base_cost_rs, per_km_rs, round_trip from vehicles where id = ${query.vehicle} limit 1`,
          sql`select id, name_hi, name_en, mode, value, enabled from deductions`,
          sql`select mandi_id, crop_id, price_date::text as price_date, modal_price_rs, min_price_rs, max_price_rs, arrivals_qtl, source, is_demo, fetched_at from prices where crop_id = ${query.crop} order by price_date desc, is_demo asc, fetched_at desc limit 50`,
        ]);

      if (distanceRows.length === 0) {
        return null;
      }

      if (mandiRows.length > 0 && vehicleRows.length > 0 && priceRows.length > 0) {
        const mandis: Mandi[] = mandiRows.map((r) => ({
          id: String(r.id),
          name_hi: String(r.name_hi),
          name_en: String(r.name_en),
          district: r.district ? String(r.district) : undefined,
          weekly_off: r.weekly_off === null || r.weekly_off === undefined ? null : Number(r.weekly_off),
        }));

        const distances_km: Record<string, number> = {};
        for (const r of distanceRows) {
          distances_km[String(r.mandi_id)] = Number(r.road_km);
        }

        const v = vehicleRows[0];
        const vehicle: Vehicle = {
          id: String(v.id) as Vehicle["id"],
          name_hi: String(v.name_hi),
          name_en: String(v.name_en),
          capacity_qtl: Number(v.capacity_qtl),
          base_cost_rs: Number(v.base_cost_rs),
          per_km_rs: Number(v.per_km_rs),
          round_trip: Boolean(v.round_trip),
        };

        const deductions: Deduction[] = deductionRows.map((d) => ({
          id: String(d.id),
          name_hi: String(d.name_hi),
          name_en: String(d.name_en),
          mode: String(d.mode) as Deduction["mode"],
          value: Number(d.value),
          enabled: Boolean(d.enabled),
        }));

        const prices: PriceQuote[] = priceRows.map((p) => ({
          mandi_id: String(p.mandi_id),
          crop_id: String(p.crop_id) as CropId,
          price_date: String(p.price_date),
          modal_price_rs: Number(p.modal_price_rs),
          min_price_rs:
            p.min_price_rs === null || p.min_price_rs === undefined
              ? undefined
              : Number(p.min_price_rs),
          max_price_rs:
            p.max_price_rs === null || p.max_price_rs === undefined
              ? undefined
              : Number(p.max_price_rs),
          arrivals_qtl:
            p.arrivals_qtl === null || p.arrivals_qtl === undefined
              ? undefined
              : Number(p.arrivals_qtl),
          source: String(p.source),
          is_demo: Boolean(p.is_demo),
          fetched_at: toIsoString(p.fetched_at),
        }));

        // When non-expired live quotes exist for this crop, rank using live data only
        // so mandis without a live quote appear cleanly in `excluded` instead of mixing demo rows.
        const freshLivePrices = prices.filter(
          (p) => !p.is_demo && now.getTime() - Date.parse(p.fetched_at) <= 7 * 24 * 60 * 60 * 1000,
        );
        const effectivePrices = freshLivePrices.length > 0 ? freshLivePrices : prices;

        return rankMandis({
          crop: query.crop,
          qty: query.qty,
          village: query.village,
          vehicle,
          mandis,
          distances_km,
          prices: effectivePrices,
          deductions: applyDeductionOverrides(deductions, query.deductions),
          now,
        });
      }
    } catch {
      // Fall back cleanly to seeded demo data if Neon is unreachable.
    }
  }

  const distances = SEED_DISTANCES_KM[query.village];
  if (!distances) {
    return null;
  }

  return rankMandis({
    crop: query.crop,
    qty: query.qty,
    village: query.village,
    vehicle: getSeedVehicle(query.vehicle),
    mandis: SEED_MANDIS,
    distances_km: distances,
    prices: getDemoPrices(now),
    deductions: applyDeductionOverrides(SEED_DEDUCTIONS, query.deductions),
    now,
  });
}
