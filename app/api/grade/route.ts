import { NextResponse } from "next/server";
import {
  gradeProducePhoto,
  type SupportedImageMediaType,
} from "@/lib/llm/photo-grade";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { CropIdSchema } from "@/lib/schemas";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB

function mapMediaType(raw: string): SupportedImageMediaType | null {
  const lower = raw.toLowerCase();
  if (lower === "image/jpeg" || lower === "image/jpg") return "image/jpeg";
  if (lower === "image/png") return "image/png";
  if (lower === "image/webp") return "image/webp";
  if (lower === "image/gif") return "image/gif";
  return null;
}

export async function POST(request: Request) {
  const limit = checkRateLimit(`grade:${getClientKey(request)}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message_hi: "बहुत ज़्यादा फोटो भेजी गईं। थोड़ी देर बाद कोशिश करें।",
          message_en: "Too many photo checks. Please wait a moment.",
        },
      },
      { status: 429 },
    );
  }

  let cropRaw: unknown;
  let imageFile: Blob | null = null;

  try {
    const form = await request.formData();
    cropRaw = form.get("crop");
    const fileField = form.get("image");
    if (fileField instanceof Blob && fileField.size > 0) {
      imageFile = fileField;
    }
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "UNCLEAR_PHOTO",
          message_hi:
            "फोटो साफ़ नहीं है। दिन की रोशनी में माल पर कैमरा रखकर दोबारा लें।",
          message_en:
            "The photo is unclear. Retake it in daylight, close to the produce.",
        },
      },
      { status: 400 },
    );
  }

  const parsedCrop = CropIdSchema.safeParse(cropRaw);
  if (!parsedCrop.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "कृपया सही फसल चुनें।",
          message_en: "Please select a valid crop.",
        },
      },
      { status: 400 },
    );
  }

  if (!imageFile || imageFile.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      {
        error: {
          code: "UNCLEAR_PHOTO",
          message_hi:
            "फोटो साफ़ नहीं है। दिन की रोशनी में माल पर कैमरा रखकर दोबारा लें।",
          message_en:
            "The photo is unclear. Retake it in daylight, close to the produce.",
        },
      },
      { status: 400 },
    );
  }

  const mediaType = mapMediaType(imageFile.type || "image/jpeg");
  if (!mediaType) {
    return NextResponse.json(
      {
        error: {
          code: "UNCLEAR_PHOTO",
          message_hi:
            "कृपया JPG, PNG या WebP फोटो चुनें और दिन की रोशनी में दोबारा लें।",
          message_en:
            "Please upload a JPG, PNG, or WebP photo taken in daylight.",
        },
      },
      { status: 400 },
    );
  }

  // Read in memory only; never persist uploaded photo per architecture privacy rules.
  const bytes = new Uint8Array(await imageFile.arrayBuffer());
  const result = await gradeProducePhoto({
    bytes,
    mediaType,
    crop: parsedCrop.data,
  });

  return NextResponse.json(result, { status: 200 });
}
