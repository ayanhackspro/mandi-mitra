import { getNeonSql } from "@/lib/db/neon";
import { getDemoPrices } from "@/lib/db/seed";
import { normaliseExternalRecords, type RawExternalPriceRecord } from "@/lib/ingest";
import type { IngestResponse, PriceQuote } from "@/lib/schemas";

const DEFAULT_DATA_GOV_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070";
const MALWA_DISTRICTS = ["Indore", "Dewas", "Ujjain", "Mandsaur"] as const;

export async function fetchFromDataGov(apiKey: string): Promise<RawExternalPriceRecord[]> {
  const resourceId =
    process.env.DATA_GOV_RESOURCE_ID ?? DEFAULT_DATA_GOV_RESOURCE_ID;

  const responses = await Promise.all(
    MALWA_DISTRICTS.map(async (district) => {
      const url = new URL(`https://api.data.gov.in/resource/${resourceId}`);
      url.searchParams.set("api-key", apiKey);
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", "100");
      url.searchParams.set("filters[state.keyword]", "Madhya Pradesh");
      url.searchParams.set("filters[district]", district);

      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) {
        throw new Error(`data.gov.in (${district}) returned ${res.status}`);
      }
      const json = (await res.json()) as { records?: RawExternalPriceRecord[] };
      return Array.isArray(json.records) ? json.records : [];
    }),
  );

  return responses.flat();
}

export async function upsertPricesToNeon(quotes: readonly PriceQuote[]): Promise<number> {
  const sql = getNeonSql();
  if (!sql || quotes.length === 0) return 0;

  let inserted = 0;
  for (const q of quotes) {
    await sql`
      insert into prices (
        mandi_id, crop_id, price_date, modal_price_rs,
        min_price_rs, max_price_rs, arrivals_qtl, source, is_demo, fetched_at
      ) values (
        ${q.mandi_id}, ${q.crop_id}, ${q.price_date}::date, ${q.modal_price_rs},
        ${q.min_price_rs ?? null}, ${q.max_price_rs ?? null}, ${q.arrivals_qtl ?? null},
        ${q.source}, ${q.is_demo}, ${q.fetched_at}::timestamptz
      )
      on conflict (mandi_id, crop_id, price_date, source) do update set
        modal_price_rs = excluded.modal_price_rs,
        min_price_rs = excluded.min_price_rs,
        max_price_rs = excluded.max_price_rs,
        arrivals_qtl = excluded.arrivals_qtl,
        is_demo = excluded.is_demo,
        fetched_at = excluded.fetched_at
    `;
    inserted += 1;
  }
  return inserted;
}

export interface IngestPricesOptions {
  now?: Date;
  bodyRecords?: RawExternalPriceRecord[] | null;
  requestedSource?: string;
  throwOnFeedError?: boolean;
}

/**
 * Fetches or normalises price records and persists them idempotently to Neon.
 */
export async function ingestPrices({
  now = new Date(),
  bodyRecords = null,
  requestedSource = "manual",
  throwOnFeedError = false,
}: IngestPricesOptions = {}): Promise<IngestResponse> {
  let quotes: PriceQuote[] = [];
  let skipped = 0;
  const errors: string[] = [];
  let isDemo = false;

  if (bodyRecords !== null) {
    const norm = normaliseExternalRecords(bodyRecords, {
      source: requestedSource,
      is_demo: false,
      now,
    });
    quotes = norm.quotes;
    skipped = norm.skipped;
    errors.push(...norm.errors);
  } else if (process.env.DATA_GOV_API_KEY) {
    try {
      const records = await fetchFromDataGov(process.env.DATA_GOV_API_KEY);
      const norm = normaliseExternalRecords(records, {
        source: "data.gov.in",
        is_demo: false,
        now,
      });
      quotes = norm.quotes;
      skipped = norm.skipped;
      errors.push(...norm.errors);
    } catch (err) {
      if (throwOnFeedError) {
        throw err;
      }
      errors.push((err as Error).message);
      // Fall back to keeping demo snapshot refreshed cleanly so UI stays honest.
      quotes = getDemoPrices(now);
      isDemo = true;
    }
  } else {
    if (throwOnFeedError) {
      throw new Error("DATA_GOV_API_KEY not configured.");
    }
    quotes = getDemoPrices(now);
    isDemo = true;
    errors.push("DATA_GOV_API_KEY not configured; refreshed demo snapshot.");
  }

  let inserted = quotes.length;
  if (getNeonSql() && quotes.length > 0) {
    inserted = await upsertPricesToNeon(quotes);
  }

  return {
    inserted,
    skipped,
    errors,
    as_of: now.toISOString(),
    is_demo: isDemo,
  };
}
