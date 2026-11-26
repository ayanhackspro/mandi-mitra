import { rankMandis } from "../rank";
import type {
  Mandi,
  PriceQuote,
  RankQuery,
  RankResponse,
  Vehicle,
} from "../schemas";
import {
  getDemoPrices,
  getSeedVehicle,
  SEED_DEDUCTIONS,
  SEED_DISTANCES_KM,
  SEED_MANDIS,
} from "./seed";
import { getSupabaseServerClient } from "./supabase";

export async function getRankedMandis(
  query: RankQuery,
  now = new Date(),
): Promise<RankResponse | null> {
  const distances = SEED_DISTANCES_KM[query.village];
  if (!distances) {
    return null;
  }

  let mandis: readonly Mandi[] = SEED_MANDIS;
  let prices: readonly PriceQuote[] = getDemoPrices(now);
  let vehicle: Vehicle = getSeedVehicle(query.vehicle);

  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const [mandisRes, pricesRes, vehicleRes] = await Promise.all([
        supabase
          .from("mandis")
          .select("id,name_hi,name_en,district,weekly_off"),
        supabase
          .from("prices")
          .select(
            "mandi_id,crop_id,price_date,modal_price_rs,min_price_rs,max_price_rs,arrivals_qtl,source,is_demo,fetched_at",
          )
          .eq("crop_id", query.crop)
          .order("fetched_at", { ascending: false })
          .limit(50),
        supabase
          .from("vehicles")
          .select("id,name_hi,name_en,capacity_qtl,base_cost_rs,per_km_rs,round_trip")
          .eq("id", query.vehicle)
          .maybeSingle(),
      ]);

      if (!mandisRes.error && mandisRes.data && mandisRes.data.length > 0) {
        mandis = mandisRes.data as Mandi[];
      }
      if (!pricesRes.error && pricesRes.data && pricesRes.data.length > 0) {
        prices = pricesRes.data as PriceQuote[];
      }
      if (!vehicleRes.error && vehicleRes.data) {
        vehicle = vehicleRes.data as Vehicle;
      }
    } catch {
      // Fall back cleanly to seeded demo data if Supabase is unreachable.
    }
  }

  return rankMandis({
    crop: query.crop,
    qty: query.qty,
    village: query.village,
    vehicle,
    mandis,
    distances_km: distances,
    prices,
    deductions: SEED_DEDUCTIONS,
    now,
  });
}
