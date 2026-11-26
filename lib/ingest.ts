import { PriceQuoteSchema, type CropId, type PriceQuote } from "./schemas";

export interface RawExternalPriceRecord {
  mandi_id?: unknown;
  market?: unknown;
  crop_id?: unknown;
  commodity?: unknown;
  price_date?: unknown;
  arrival_date?: unknown;
  modal_price_rs?: unknown;
  modal_price?: unknown;
  min_price_rs?: unknown;
  min_price?: unknown;
  max_price_rs?: unknown;
  max_price?: unknown;
  arrivals_qtl?: unknown;
}

const MANDI_ALIASES: Record<string, string> = {
  sanwer: "sanwer",
  indore: "indore",
  dewas: "dewas",
  ujjain: "ujjain",
  mandsaur: "mandsaur",
};

const CROP_ALIASES: Record<string, CropId> = {
  soy: "soy",
  soybean: "soy",
  soyabean: "soy",
  soya: "soy",
  wheat: "wheat",
  gehun: "wheat",
  gram: "gram",
  chana: "gram",
  "bengal gram": "gram",
  "bengal gram(gram)(whole)": "gram",
};

export function normalizeMandiId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z\s]/g, " ")
    .trim();

  for (const [alias, id] of Object.entries(MANDI_ALIASES)) {
    if (cleaned === alias || cleaned.startsWith(`${alias} `) || cleaned.includes(` ${alias}`)) {
      return id;
    }
  }
  return null;
}

export function normalizeCropId(raw: unknown): CropId | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.toLowerCase().trim();
  if (CROP_ALIASES[cleaned]) return CROP_ALIASES[cleaned];

  // Exclude pulses that contain "gram" / "chana" but are not Desi Bengal Gram
  if (
    /red\s*gram|arhar|\btur\b|black\s*gram|\burd\b|\burad\b|green\s*gram|\bmoong\b|horse\s*gram|moth|kabuli|dollar/i.test(
      cleaned,
    )
  ) {
    return null;
  }

  if (cleaned.includes("soy")) return "soy";
  if (cleaned.includes("wheat")) return "wheat";
  if (
    cleaned.includes("bengal gram") ||
    cleaned === "gram" ||
    cleaned === "chana" ||
    /\bdesi\s*chana\b/i.test(cleaned)
  ) {
    return "gram";
  }
  return null;
}

export function normalizePriceDate(raw: unknown, fallbackDate: string): string | null {
  if (typeof raw !== "string" || !raw.trim()) return fallbackDate;
  const s = raw.trim();

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s;
  }

  // DD/MM/YYYY or DD-MM-YYYY (common in Agmarknet / data.gov.in)
  const dmy = s.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm}-${dd}`;
  }

  return null;
}

export function parseIntegerRupees(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

export interface NormalizeResult {
  quotes: PriceQuote[];
  skipped: number;
  errors: string[];
}

/**
 * Normalizes Agmarknet / data.gov.in or operator records into validated PriceQuote objects.
 * Stores integer rupees per quintal only.
 */
export function normaliseExternalRecords(
  records: readonly RawExternalPriceRecord[],
  options: {
    source: string;
    is_demo: boolean;
    now?: Date;
  },
): NormalizeResult {
  const now = options.now ?? new Date();
  const fallbackDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const fetchedAt = now.toISOString();

  const quotes: PriceQuote[] = [];
  const seenKeys = new Set<string>();
  const errors: string[] = [];
  let skipped = 0;

  records.forEach((rec, idx) => {
    const mandiId = normalizeMandiId(rec.mandi_id ?? rec.market);
    const cropId = normalizeCropId(rec.crop_id ?? rec.commodity);
    const modal = parseIntegerRupees(rec.modal_price_rs ?? rec.modal_price);
    const priceDate = normalizePriceDate(
      rec.price_date ?? rec.arrival_date,
      fallbackDate,
    );

    if (!mandiId || !cropId || modal === null || !priceDate) {
      skipped += 1;
      if (
        (!mandiId && (rec.mandi_id || rec.market)) ||
        (!cropId && (rec.crop_id || rec.commodity))
      ) {
        // Ignore out-of-region mandis or untracked commodities quietly
        return;
      }
      errors.push(`Row ${idx + 1}: invalid mandi, crop, date, or modal_price`);
      return;
    }

    const dedupeKey = `${mandiId}:${cropId}:${priceDate}`;
    if (seenKeys.has(dedupeKey)) {
      skipped += 1;
      return;
    }
    seenKeys.add(dedupeKey);

    const minPrice = parseIntegerRupees(rec.min_price_rs ?? rec.min_price);
    const maxPrice = parseIntegerRupees(rec.max_price_rs ?? rec.max_price);
    const arrivals =
      rec.arrivals_qtl !== undefined &&
      rec.arrivals_qtl !== null &&
      Number.isFinite(Number(rec.arrivals_qtl)) &&
      Number(rec.arrivals_qtl) >= 0
        ? Number(rec.arrivals_qtl)
        : undefined;

    const candidate: PriceQuote = {
      mandi_id: mandiId,
      crop_id: cropId,
      price_date: priceDate,
      modal_price_rs: modal,
      min_price_rs: minPrice ?? undefined,
      max_price_rs: maxPrice ?? undefined,
      arrivals_qtl: arrivals,
      source: options.source,
      is_demo: options.is_demo,
      fetched_at: fetchedAt,
    };

    const parsed = PriceQuoteSchema.safeParse(candidate);
    if (!parsed.success) {
      skipped += 1;
      errors.push(`Row ${idx + 1}: schema validation failed`);
      return;
    }

    quotes.push(parsed.data);
  });

  return { quotes, skipped, errors };
}
