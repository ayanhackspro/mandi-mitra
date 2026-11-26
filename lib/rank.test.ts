import { describe, expect, it } from "vitest";
import { calculateDeductionsPerQtl, calculateFreight } from "./freight";
import { getIstWeekday, rankMandis } from "./rank";
import type { Deduction, Mandi, PriceQuote, Vehicle } from "./schemas";

const NOW = new Date("2026-11-26T04:00:00.000Z"); // 09:30 IST Thursday (weekday = 4)
const FETCHED_FRESH = "2026-11-26T03:30:00.000Z";

const MANDIS: Mandi[] = [
  { id: "sanwer", name_hi: "सांवेर", name_en: "Sanwer", district: "Indore", weekly_off: 0 },
  { id: "indore", name_hi: "इंदौर", name_en: "Indore", district: "Indore", weekly_off: 0 },
  { id: "dewas", name_hi: "देवास", name_en: "Dewas", district: "Dewas", weekly_off: 0 },
  { id: "ujjain", name_hi: "उज्जैन", name_en: "Ujjain", district: "Ujjain", weekly_off: 0 },
  { id: "mandsaur", name_hi: "मंदसौर", name_en: "Mandsaur", district: "Mandsaur", weekly_off: 0 },
];

const DISTANCES_SANWER: Record<string, number> = {
  sanwer: 6,
  indore: 32,
  dewas: 40,
  ujjain: 36,
  mandsaur: 165,
};

const TROLLEY: Vehicle = {
  id: "trolley",
  name_hi: "ट्रॉली",
  name_en: "Trolley",
  capacity_qtl: 30,
  base_cost_rs: 400,
  per_km_rs: 13,
  round_trip: true,
};

const PICKUP: Vehicle = {
  id: "pickup",
  name_hi: "पिकअप",
  name_en: "Pickup",
  capacity_qtl: 15,
  base_cost_rs: 300,
  per_km_rs: 12,
  round_trip: true,
};

const DISABLED_DEDUCTIONS: Deduction[] = [
  { id: "hamali", name_hi: "हमाली", name_en: "Hamali", mode: "per_qtl", value: 12, enabled: false },
  { id: "commission", name_hi: "आढ़त", name_en: "Commission", mode: "percent", value: 2, enabled: false },
];

function makeQuote(
  mandi_id: string,
  crop_id: "soy" | "wheat" | "maize",
  modal_price_rs: number,
  fetched_at = FETCHED_FRESH,
): PriceQuote {
  return {
    mandi_id,
    crop_id,
    price_date: "2026-11-26",
    modal_price_rs,
    source: "demo",
    is_demo: true,
    fetched_at,
  };
}

describe("freight calculation", () => {
  it("computes single trip when qty is below capacity", () => {
    const res = calculateFreight({ qty_qtl: 10, road_km: 36, vehicle: TROLLEY });
    // trips = ceil(10/30) = 1; trip_km = 36*2 = 72; total = 400 + 13*72 = 1336; per_qtl = 133.6
    expect(res.trips).toBe(1);
    expect(res.trip_km).toBe(72);
    expect(res.freight_total).toBe(1336);
    expect(res.freight_per_qtl).toBeCloseTo(133.6, 5);
  });

  it("computes multiple trips when qty spans several vehicle capacities", () => {
    const res = calculateFreight({ qty_qtl: 75, road_km: 40, vehicle: TROLLEY });
    // trips = ceil(75/30) = 3; trip_km = 80; total = 3 * (400 + 13*80) = 3 * 1440 = 4320; per_qtl = 57.6
    expect(res.trips).toBe(3);
    expect(res.trip_km).toBe(80);
    expect(res.freight_total).toBe(4320);
    expect(res.freight_per_qtl).toBeCloseTo(57.6, 5);
  });

  it("sums only enabled per_qtl and percent deductions", () => {
    const deductions: Deduction[] = [
      { id: "hamali", name_hi: "हमाली", name_en: "Hamali", mode: "per_qtl", value: 15, enabled: true },
      { id: "tulai", name_hi: "तुलाई", name_en: "Tulai", mode: "per_qtl", value: 5, enabled: false },
      { id: "commission", name_hi: "आढ़त", name_en: "Commission", mode: "percent", value: 2, enabled: true },
    ];
    expect(calculateDeductionsPerQtl(5000, deductions)).toBe(115);
  });
});

describe("mandi ranking", () => {
  it("ranks soybean across 5 mandis accurately (40 qtl, 2 trolley trips)", () => {
    const prices: PriceQuote[] = [
      makeQuote("sanwer", "soy", 4720),   // freight = 2*(400+13*12)=1112 => 27.8/qtl => net 4692.2 -> 4692
      makeQuote("indore", "soy", 4810),   // freight = 2*(400+13*64)=2464 => 61.6/qtl => net 4748.4 -> 4748
      makeQuote("dewas", "soy", 4840),    // freight = 2*(400+13*80)=2880 => 72.0/qtl => net 4768.0 -> 4768
      makeQuote("ujjain", "soy", 4870),   // freight = 2*(400+13*72)=2672 => 66.8/qtl => net 4803.2 -> 4803
      makeQuote("mandsaur", "soy", 5010), // freight = 2*(400+13*330)=9380 => 234.5/qtl => net 4775.5 -> 4776
    ];

    const res = rankMandis({
      crop: "soy",
      qty: 40,
      village: "sanwer",
      vehicle: TROLLEY,
      mandis: MANDIS,
      distances_km: DISTANCES_SANWER,
      prices,
      deductions: DISABLED_DEDUCTIONS,
      now: NOW,
    });

    expect(res.rows.map((r) => r.mandi.id)).toEqual([
      "ujjain",
      "mandsaur",
      "dewas",
      "indore",
      "sanwer",
    ]);
    expect(res.best?.mandi.id).toBe("ujjain");
    expect(res.best?.net_per_qtl).toBe(4803);
    expect(res.best?.total).toBe(192128); // Math.round(4803.2 * 40) = 192128
    expect(res.nearest?.mandi.id).toBe("sanwer");
    // gain_vs_nearest = Math.round((4803.2 - 4692.2) * 40) = 4440
    expect(res.gain_vs_nearest).toBe(4440);
    expect(res.is_demo).toBe(true);
    expect(res.is_stale).toBe(false);
    expect(res.excluded).toHaveLength(0);
  });

  it("ranks wheat with qty below one trip (10 qtl, 1 pickup trip)", () => {
    const prices: PriceQuote[] = [
      makeQuote("sanwer", "wheat", 2560),  // freight = 1*(300+12*12)=444 => 44.4/qtl => net 2515.6 -> 2516
      makeQuote("indore", "wheat", 2620),  // freight = 1*(300+12*64)=1068 => 106.8/qtl => net 2513.2 -> 2513
      makeQuote("dewas", "wheat", 2680),   // freight = 1*(300+12*80)=1260 => 126.0/qtl => net 2554.0 -> 2554
      makeQuote("ujjain", "wheat", 2660),  // freight = 1*(300+12*72)=1164 => 116.4/qtl => net 2543.6 -> 2544
      makeQuote("mandsaur", "wheat", 2790),// freight = 1*(300+12*330)=4260 => 426.0/qtl => net 2364.0 -> 2364
    ];

    const res = rankMandis({
      crop: "wheat",
      qty: 10,
      village: "sanwer",
      vehicle: PICKUP,
      mandis: MANDIS,
      distances_km: DISTANCES_SANWER,
      prices,
      deductions: DISABLED_DEDUCTIONS,
      now: NOW,
    });

    expect(res.rows.map((r) => r.mandi.id)).toEqual([
      "dewas",
      "ujjain",
      "sanwer",
      "indore",
      "mandsaur",
    ]);
    expect(res.best?.trips).toBe(1);
    expect(res.best?.net_per_qtl).toBe(2554);
    expect(res.best?.total).toBe(25540);
  });

  it("ranks maize over several trips (75 qtl, 3 trolley trips)", () => {
    const prices: PriceQuote[] = [
      makeQuote("sanwer", "maize", 2660),   // freight/qtl = 3*556/75 = 22.24 => net 2637.76 -> 2638
      makeQuote("indore", "maize", 2760),   // freight/qtl = 3*1232/75 = 49.28 => net 2710.72 -> 2711
      makeQuote("dewas", "maize", 2700),    // freight/qtl = 3*1440/75 = 57.6 => net 2642.4 -> 2642
      makeQuote("ujjain", "maize", 2715),   // freight/qtl = 3*1336/75 = 53.44 => net 2661.56 -> 2662
      makeQuote("mandsaur", "maize", 2890), // freight/qtl = 3*4690/75 = 187.6 => net 2702.4 -> 2702
    ];

    const res = rankMandis({
      crop: "maize",
      qty: 75,
      village: "sanwer",
      vehicle: TROLLEY,
      mandis: MANDIS,
      distances_km: DISTANCES_SANWER,
      prices,
      deductions: DISABLED_DEDUCTIONS,
      now: NOW,
    });

    expect(res.rows.map((r) => r.mandi.id)).toEqual([
      "indore",
      "mandsaur",
      "ujjain",
      "dewas",
      "sanwer",
    ]);
    expect(res.best?.trips).toBe(3);
    expect(res.best?.net_per_qtl).toBe(2711);
  });

  it("breaks tied net prices by shorter road distance", () => {
    const flatVehicle: Vehicle = {
      id: "trolley",
      name_hi: "ट्रॉली",
      name_en: "Trolley",
      capacity_qtl: 50,
      base_cost_rs: 0,
      per_km_rs: 10,
      round_trip: false,
    };
    const twoMandis: Mandi[] = [
      { id: "far", name_hi: "दूर", name_en: "Far", weekly_off: null },
      { id: "near", name_hi: "पास", name_en: "Near", weekly_off: null },
    ];
    // For qty = 10:
    // near: km = 10 -> freight_total = 100 -> freight_per_qtl = 10 -> price 5010 => net 5000
    // far:  km = 50 -> freight_total = 500 -> freight_per_qtl = 50 -> price 5050 => net 5000
    const res = rankMandis({
      crop: "soy",
      qty: 10,
      village: "sanwer",
      vehicle: flatVehicle,
      mandis: twoMandis,
      distances_km: { near: 10, far: 50 },
      prices: [makeQuote("far", "soy", 5050), makeQuote("near", "soy", 5010)],
      deductions: [],
      now: NOW,
    });

    expect(res.rows.map((r) => r.mandi.id)).toEqual(["near", "far"]);
    expect(res.rows[0].diff_vs_best).toBe(0);
    expect(res.rows[1].diff_vs_best).toBe(0);
  });

  it("excludes mandis closed today in Asia/Kolkata timezone and missing prices", () => {
    // 2026-11-25T19:00:00Z is 2026-11-26 00:30 IST (Thursday, weekday = 4)
    const istThursdayUtcWednesday = new Date("2026-11-25T19:00:00.000Z");
    expect(getIstWeekday(istThursdayUtcWednesday)).toBe(4);

    const mandisWithOff: Mandi[] = [
      { id: "sanwer", name_hi: "सांवेर", name_en: "Sanwer", weekly_off: 4 }, // closed Thursday IST
      { id: "indore", name_hi: "इंदौर", name_en: "Indore", weekly_off: 0 }, // open, missing price
      { id: "ujjain", name_hi: "उज्जैन", name_en: "Ujjain", weekly_off: 0 }, // open, has price
    ];

    const res = rankMandis({
      crop: "soy",
      qty: 30,
      village: "sanwer",
      vehicle: TROLLEY,
      mandis: mandisWithOff,
      distances_km: DISTANCES_SANWER,
      prices: [
        makeQuote("sanwer", "soy", 4900),
        makeQuote("ujjain", "soy", 4850),
      ],
      deductions: [],
      now: istThursdayUtcWednesday,
    });

    expect(res.rows.map((r) => r.mandi.id)).toEqual(["ujjain"]);
    expect(res.excluded).toEqual([
      expect.objectContaining({
        mandi: expect.objectContaining({ id: "sanwer" }),
        reason: "closed_today",
      }),
      expect.objectContaining({
        mandi: expect.objectContaining({ id: "indore" }),
        reason: "missing_price",
      }),
    ]);
  });

  it("flags stale prices >36h and excludes expired prices >7d", () => {
    const stale40h = new Date(NOW.getTime() - 40 * 60 * 60 * 1000).toISOString();
    const expired8d = new Date(NOW.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString();

    const res = rankMandis({
      crop: "soy",
      qty: 30,
      village: "sanwer",
      vehicle: TROLLEY,
      mandis: MANDIS.slice(0, 2),
      distances_km: DISTANCES_SANWER,
      prices: [
        makeQuote("sanwer", "soy", 4700, stale40h),
        makeQuote("indore", "soy", 4900, expired8d),
      ],
      deductions: [],
      now: NOW,
    });

    expect(res.rows.map((r) => r.mandi.id)).toEqual(["sanwer"]);
    expect(res.is_stale).toBe(true);
    expect(res.excluded).toEqual([
      expect.objectContaining({
        mandi: expect.objectContaining({ id: "indore" }),
        reason: "expired_price",
      }),
    ]);
  });
});
