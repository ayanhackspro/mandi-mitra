import { NextResponse } from "next/server";
import { deleteAlert } from "@/lib/db/alerts-service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const deleted = await deleteAlert(id);
  if (!deleted) {
    return NextResponse.json(
      {
        error: {
          code: "NO_DATA",
          message_hi: "यह अलर्ट नहीं मिला।",
          message_en: "Alert not found.",
        },
      },
      { status: 404 },
    );
  }
  return new NextResponse(null, { status: 204 });
}
