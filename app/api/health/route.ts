import { NextResponse } from "next/server";
import { getNeonSql } from "@/lib/db/neon";
import { hasServerSttConfigured } from "@/lib/stt";

export async function GET() {
  const now = new Date().toISOString();
  const capabilities = {
    live_feed_configured: Boolean(process.env.DATA_GOV_API_KEY),
    cron_configured: Boolean(process.env.CRON_SECRET),
    ai_configured: Boolean(process.env.ANTHROPIC_API_KEY),
    stt_configured: hasServerSttConfigured(),
  };

  const sql = getNeonSql();
  if (!sql) {
    return NextResponse.json(
      {
        ok: true,
        db: "seed-fallback",
        latest_price_date: null,
        live_rows: 0,
        ...capabilities,
        timestamp: now,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  try {
    const rows = await sql`
      select
        max(price_date)::text as latest_price_date,
        count(*) filter (where is_demo = false)::int as live_rows
      from prices
    `;
    const row = rows[0] ?? {};
    return NextResponse.json(
      {
        ok: true,
        db: "neon",
        latest_price_date: row.latest_price_date ? String(row.latest_price_date) : null,
        live_rows: Number(row.live_rows ?? 0),
        ...capabilities,
        timestamp: now,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        db: "error",
        latest_price_date: null,
        live_rows: 0,
        ...capabilities,
        timestamp: now,
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
