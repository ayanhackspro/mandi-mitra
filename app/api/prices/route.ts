import { NextResponse } from "next/server";
import { getPricesSeries } from "@/lib/db/prices-service";
import { PricesQuerySchema } from "@/lib/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const parsed = PricesQuerySchema.safeParse({
    crop: searchParams.get("crop") ?? undefined,
    mandi: searchParams.get("mandi") ?? undefined,
    days: searchParams.get("days") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "फसल या दिनों की संख्या सही नहीं है।",
          message_en: "Invalid crop, mandi, or days parameter.",
        },
      },
      { status: 400 },
    );
  }

  const result = await getPricesSeries(parsed.data);
  if (!result) {
    return NextResponse.json(
      {
        error: {
          code: "NO_DATA",
          message_hi: "इस मंडी के भाव के आँकड़े नहीं मिले।",
          message_en: "No price data found for the selected mandi.",
        },
      },
      { status: 404 },
    );
  }

  return NextResponse.json(result, { status: 200 });
}
