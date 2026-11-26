import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { RawExternalPriceRecord } from "@/lib/ingest";
import { ingestPrices } from "@/lib/ingest-service";

function isAuthorized(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;

  const headerSecret =
    request.headers.get("x-cron-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";

  const a = Buffer.from(headerSecret);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message_hi: "अमान्य या अनुपस्थित क्रॉन कुंजी।",
          message_en: "Invalid or missing cron secret header.",
        },
      },
      { status: 401 },
    );
  }

  let bodyRecords: RawExternalPriceRecord[] | null = null;
  let requestedSource = "manual";

  try {
    const rawText = await request.text();
    if (rawText.trim()) {
      const body = JSON.parse(rawText) as {
        records?: RawExternalPriceRecord[];
        source?: string;
      };
      if (Array.isArray(body.records)) {
        bodyRecords = body.records;
      }
      if (typeof body.source === "string" && body.source.trim()) {
        requestedSource = body.source.trim();
      }
    }
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "अनुरोध का JSON प्रारूप सही नहीं है।",
          message_en: "Malformed JSON body.",
        },
      },
      { status: 400 },
    );
  }

  const result = await ingestPrices({
    now: new Date(),
    bodyRecords,
    requestedSource,
  });

  return NextResponse.json(result, { status: 200 });
}
