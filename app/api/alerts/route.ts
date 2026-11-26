import { NextResponse } from "next/server";
import { createAlert, listAlerts } from "@/lib/db/alerts-service";
import { AlertCreateSchema } from "@/lib/schemas";

export async function GET() {
  const alerts = await listAlerts();
  return NextResponse.json(
    {
      alerts,
      as_of: new Date().toISOString(),
      is_demo: true,
    },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "अनुरोध सही नहीं है।",
          message_en: "Malformed JSON body.",
        },
      },
      { status: 400 },
    );
  }

  const parsed = AlertCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "कृपया सही फसल, मंडी और लक्ष्य भाव दर्ज करें।",
          message_en: "Please enter a valid crop, mandi, and target price.",
        },
      },
      { status: 400 },
    );
  }

  const created = await createAlert(parsed.data);
  return NextResponse.json(
    {
      id: created.id,
      status: "active",
      alert: created,
      as_of: new Date().toISOString(),
      is_demo: true,
    },
    { status: 201 },
  );
}
