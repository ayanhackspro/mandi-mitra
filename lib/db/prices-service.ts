import type {
  Mandi,
  PriceQuote,
  PricesQuery,
  PricesResponse,
  PriceSeriesPoint,
  TodayByMandi,
} from "../schemas";
import { getNeonSql } from "./neon";
import { getDemoPriceHistory, SEED_MANDIS } from "./seed";

const STALE_WARN_MS = 36 * 60 * 60 * 1000;

function toIsoString(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return new Date(String(val)).toISOString();
}

function dedupeByDatePreferLive(quotes: readonly PriceQuote[]): PriceQuote[] {
  const byDate = new Map<string, PriceQuote>();
  for (const q of quotes) {
    const existing = byDate.get(q.price_date);
    if (!existing) {
      byDate.set(q.price_date, q);
      continue;
    }
    // Prefer non-demo live quotes, otherwise newer fetched_at
    if (existing.is_demo && !q.is_demo) {
      byDate.set(q.price_date, q);
    } else if (
      existing.is_demo === q.is_demo &&
      Date.parse(q.fetched_at) > Date.parse(existing.fetched_at)
    ) {
      byDate.set(q.price_date, q);
    }
  }
  return Array.from(byDate.values()).sort((a, b) =>
    a.price_date.localeCompare(b.price_date),
  );
}

export async function getPricesSeries(
  query: PricesQuery,
  now = new Date(),
): Promise<PricesResponse | null> {
  let mandis: readonly Mandi[] = SEED_MANDIS;
  let allQuotes: PriceQuote[] = getDemoPriceHistory(now, 30);

  const sql = getNeonSql();
  if (sql) {
    try {
      const [mandiRows, priceRows] = await Promise.all([
        sql`select id, name_hi, name_en, district, weekly_off from mandis`,
        sql`
          select
            mandi_id, crop_id, price_date::text as price_date,
            modal_price_rs, min_price_rs, max_price_rs, arrivals_qtl,
            source, is_demo, fetched_at
          from prices
          where crop_id = ${query.crop}
            and price_date >= (now() at time zone 'Asia/Kolkata')::date - interval '35 days'
          order by price_date desc, fetched_at desc
        `,
      ]);

      if (mandiRows.length > 0 && priceRows.length > 0) {
        mandis = mandiRows.map((r) => ({
          id: String(r.id),
          name_hi: String(r.name_hi),
          name_en: String(r.name_en),
          district: r.district ? String(r.district) : undefined,
          weekly_off:
            r.weekly_off === null || r.weekly_off === undefined
              ? null
              : Number(r.weekly_off),
        }));

        allQuotes = priceRows.map((p) => ({
          mandi_id: String(p.mandi_id),
          crop_id: query.crop,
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
      }
    } catch {
      // Fall back cleanly to seeded 30-day history if Neon is unreachable.
    }
  }

  const targetMandi = mandis.find((m) => m.id === query.mandi);
  if (!targetMandi) {
    return null;
  }

  const cropQuotes = allQuotes.filter((q) => q.crop_id === query.crop);
  const freshLiveCropQuotes = cropQuotes.filter(
    (q) => !q.is_demo && now.getTime() - Date.parse(q.fetched_at) <= 7 * 24 * 60 * 60 * 1000,
  );
  const todayQuotePool = freshLiveCropQuotes.length > 0 ? freshLiveCropQuotes : cropQuotes;

  const mandiQuotes = dedupeByDatePreferLive(
    cropQuotes.filter((q) => q.mandi_id === targetMandi.id),
  ).slice(-query.days);

  const series: PriceSeriesPoint[] = mandiQuotes.map((q) => ({
    date: q.price_date,
    price: q.modal_price_rs,
  }));

  const today_by_mandi: TodayByMandi[] = [];
  let freshestMs = -Infinity;
  let anyDemo = false;

  for (const mandi of mandis) {
    const mSeries = dedupeByDatePreferLive(
      todayQuotePool.filter((q) => q.mandi_id === mandi.id),
    );
    if (mSeries.length === 0) continue;
    const latest = mSeries[mSeries.length - 1];
    const prev = mSeries.length >= 2 ? mSeries[mSeries.length - 2] : null;
    const change_1d = prev ? latest.modal_price_rs - prev.modal_price_rs : 0;

    today_by_mandi.push({
      mandi,
      price: latest.modal_price_rs,
      change_1d,
    });

    const ts = Date.parse(latest.fetched_at);
    if (Number.isFinite(ts) && ts > freshestMs) {
      freshestMs = ts;
    }
    if (latest.is_demo) {
      anyDemo = true;
    }
  }

  const asOfMs = Number.isFinite(freshestMs) ? freshestMs : now.getTime();
  return {
    crop: query.crop,
    mandi: targetMandi,
    days: query.days,
    series,
    today_by_mandi,
    as_of: new Date(asOfMs).toISOString(),
    is_demo: anyDemo || today_by_mandi.length === 0,
    is_stale: now.getTime() - asOfMs > STALE_WARN_MS,
  };
}
