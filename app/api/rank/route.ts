import { NextResponse } from "next/server";
import { getRankedMandis } from "@/lib/db/rank-service";
import { RankQuerySchema } from "@/lib/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawDeductions = searchParams.get("deductions");
  const deductions = rawDeductions
    ? rawDeductions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  const parsed = RankQuerySchema.safeParse({
    crop: searchParams.get("crop") ?? undefined,
    qty: searchParams.get("qty") ?? undefined,
    village: searchParams.get("village") ?? undefined,
    vehicle: searchParams.get("vehicle") ?? undefined,
    deductions,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "फसल या मात्रा सही नहीं है। कृपया दोबारा चुनें।",
          message_en: "Invalid crop, quantity, village, or vehicle parameter.",
        },
      },
      { status: 400 },
    );
  }

  const result = await getRankedMandis(parsed.data);
  if (!result) {
    return NextResponse.json(
      {
        error: {
          code: "NO_DATA",
          message_hi: "इस गाँव के लिए दूरी के आँकड़े नहीं मिले।",
          message_en: "No distance data found for the selected village.",
        },
      },
      { status: 404 },
    );
  }

  return NextResponse.json(result, { status: 200 });
}
