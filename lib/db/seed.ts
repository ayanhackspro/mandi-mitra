import type {
  Crop,
  CropId,
  Deduction,
  Mandi,
  PriceQuote,
  Vehicle,
  VehicleId,
  Village,
} from "../schemas";

export const SEED_MANDIS: readonly Mandi[] = [
  { id: "sanwer", name_hi: "सांवेर", name_en: "Sanwer", district: "Indore", weekly_off: 0 },
  { id: "indore", name_hi: "इंदौर", name_en: "Indore", district: "Indore", weekly_off: 0 },
  { id: "dewas", name_hi: "देवास", name_en: "Dewas", district: "Dewas", weekly_off: 0 },
  { id: "ujjain", name_hi: "उज्जैन", name_en: "Ujjain", district: "Ujjain", weekly_off: 0 },
  { id: "mandsaur", name_hi: "मंदसौर", name_en: "Mandsaur", district: "Mandsaur", weekly_off: 0 },
];

export const SEED_CROPS: readonly Crop[] = [
  { id: "soy", name_hi: "सोयाबीन", name_en: "Soybean", unit: "quintal" },
  { id: "wheat", name_hi: "गेहूँ", name_en: "Wheat", unit: "quintal" },
  { id: "maize", name_hi: "मक्का", name_en: "Maize", unit: "quintal" },
];

export const SEED_VILLAGES: readonly Village[] = [
  { id: "sanwer", name_hi: "सांवेर", name_en: "Sanwer", district: "Indore" },
  { id: "kshipra", name_hi: "क्षिप्रा", name_en: "Kshipra", district: "Indore" },
  { id: "hatod", name_hi: "हातोद", name_en: "Hatod", district: "Indore" },
  { id: "ghattiya", name_hi: "घट्टिया", name_en: "Ghattiya", district: "Ujjain" },
  { id: "hatpipliya", name_hi: "हाटपीपल्या", name_en: "Hatpipliya", district: "Dewas" },
];

export const SEED_DISTANCES_KM: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  sanwer: { sanwer: 6, indore: 32, ujjain: 36, dewas: 40, mandsaur: 165 },
  kshipra: { sanwer: 20, indore: 26, ujjain: 38, dewas: 18, mandsaur: 176 },
  hatod: { sanwer: 24, indore: 20, ujjain: 48, dewas: 56, mandsaur: 172 },
  ghattiya: { sanwer: 52, indore: 72, ujjain: 18, dewas: 54, mandsaur: 138 },
  hatpipliya: { sanwer: 62, indore: 52, ujjain: 68, dewas: 28, mandsaur: 204 },
};

export const SEED_VEHICLES: readonly Vehicle[] = [
  {
    id: "trolley",
    name_hi: "ट्रॉली",
    name_en: "Trolley",
    capacity_qtl: 30,
    base_cost_rs: 400,
    per_km_rs: 13,
    round_trip: true,
  },
  {
    id: "pickup",
    name_hi: "पिकअप",
    name_en: "Pickup",
    capacity_qtl: 15,
    base_cost_rs: 300,
    per_km_rs: 12,
    round_trip: true,
  },
  {
    id: "truck",
    name_hi: "ट्रक",
    name_en: "Truck",
    capacity_qtl: 100,
    base_cost_rs: 1200,
    per_km_rs: 24,
    round_trip: true,
  },
];

export const SEED_DEDUCTIONS: readonly Deduction[] = [
  {
    id: "hamali",
    name_hi: "हमाली",
    name_en: "Hamali",
    mode: "per_qtl",
    value: 12,
    enabled: false,
  },
  {
    id: "tulai",
    name_hi: "तुलाई",
    name_en: "Tulai",
    mode: "per_qtl",
    value: 5,
    enabled: false,
  },
  {
    id: "commission",
    name_hi: "आढ़त",
    name_en: "Commission",
    mode: "percent",
    value: 2,
    enabled: false,
  },
];

const DEMO_PRICES_RS: Readonly<Record<CropId, Readonly<Record<string, number>>>> = {
  soy: {
    sanwer: 4720,
    indore: 4810,
    dewas: 4838,
    ujjain: 4870,
    mandsaur: 5010,
  },
  wheat: {
    sanwer: 2560,
    indore: 2635,
    dewas: 2690,
    ujjain: 2660,
    mandsaur: 2740,
  },
  maize: {
    sanwer: 2660,
    indore: 2741,
    dewas: 2700,
    ujjain: 2715,
    mandsaur: 2890,
  },
};

function getIstDateParts(now: Date): { year: string; month: string; day: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

function getLatestBulletinMs(now: Date): number {
  const parts = getIstDateParts(now);
  const priceDate = `${parts.year}-${parts.month}-${parts.day}`;
  const todayBulletinMs = Date.parse(`${priceDate}T09:40:00+05:30`);
  return now.getTime() >= todayBulletinMs
    ? todayBulletinMs
    : todayBulletinMs - 24 * 60 * 60 * 1000;
}

function formatIstDate(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

// Deterministic historical offset (in Rs/qtl) for daysAgo >= 1 so today (daysAgo=0) stays exact.
function getHistoricalOffset(cropId: CropId, mandiIndex: number, daysAgo: number): number {
  if (daysAgo === 0) return 0;
  const wave = ((daysAgo * 7 + mandiIndex * 3) % 5) - 2; // -2..+2
  if (cropId === "soy") {
    // Upward trend (~+70 Rs/qtl over 7 days -> >= +1.0% -> 'hold')
    return -Math.round(daysAgo * 10) + wave * 5;
  }
  if (cropId === "wheat") {
    // Mostly steady (+/- ~0.4% -> 'steady')
    return wave * 5;
  }
  // Maize: recent dip (~-84 Rs/qtl over 7 days -> <= -1.0% -> 'sell')
  return Math.round(Math.min(daysAgo, 14) * 12) + wave * 6;
}

/**
 * Generates up to 30 days of illustrative Malwa demo prices tagged is_demo=true.
 * Day 0 uses the latest 09:40 IST morning bulletin timestamp.
 */
export function getDemoPriceHistory(now = new Date(), days = 30): PriceQuote[] {
  const latestMs = getLatestBulletinMs(now);
  const quotes: PriceQuote[] = [];

  for (let daysAgo = days - 1; daysAgo >= 0; daysAgo--) {
    const dayMs = latestMs - daysAgo * 24 * 60 * 60 * 1000;
    const fetchedAt = new Date(dayMs).toISOString();
    const effectiveDate = formatIstDate(dayMs);

    for (const crop of SEED_CROPS) {
      SEED_MANDIS.forEach((mandi, idx) => {
        const baseModal = DEMO_PRICES_RS[crop.id][mandi.id];
        const modal = Math.max(500, baseModal + getHistoricalOffset(crop.id, idx, daysAgo));
        quotes.push({
          mandi_id: mandi.id,
          crop_id: crop.id,
          price_date: effectiveDate,
          modal_price_rs: modal,
          min_price_rs: modal - 120,
          max_price_rs: modal + 110,
          source: "demo",
          is_demo: true,
          fetched_at: fetchedAt,
        });
      });
    }
  }
  return quotes;
}

/**
 * Generates today's illustrative Malwa demo prices tagged is_demo=true.
 */
export function getDemoPrices(now = new Date()): PriceQuote[] {
  return getDemoPriceHistory(now, 1);
}

export function getSeedVehicle(vehicleId: VehicleId): Vehicle {
  return SEED_VEHICLES.find((v) => v.id === vehicleId) ?? SEED_VEHICLES[0];
}
