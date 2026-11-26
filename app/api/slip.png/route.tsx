import fs from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { getRankedMandis } from "@/lib/db/rank-service";
import { SEED_CROPS } from "@/lib/db/seed";
import { formatIstTimestamp, formatRupees, t } from "@/lib/i18n";
import { SlipQuerySchema } from "@/lib/schemas";

let cachedFonts: { regular: ArrayBuffer; bold: ArrayBuffer } | null = null;

async function loadFonts() {
  if (cachedFonts) return cachedFonts;
  try {
    const fontsDir = path.join(process.cwd(), "lib", "fonts");
    const [regBuf, boldBuf] = await Promise.all([
      fs.readFile(path.join(fontsDir, "NotoSansDevanagari-400.ttf")),
      fs.readFile(path.join(fontsDir, "NotoSansDevanagari-700.ttf")),
    ]);
    cachedFonts = {
      regular: regBuf.buffer.slice(
        regBuf.byteOffset,
        regBuf.byteOffset + regBuf.byteLength,
      ),
      bold: boldBuf.buffer.slice(
        boldBuf.byteOffset,
        boldBuf.byteOffset + boldBuf.byteLength,
      ),
    };
    return cachedFonts;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawDeductions = searchParams.get("deductions");
  const parsedDeductions = rawDeductions
    ? rawDeductions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  const parsed = SlipQuerySchema.safeParse({
    crop: searchParams.get("crop") ?? undefined,
    qty: searchParams.get("qty") ?? undefined,
    mandi: searchParams.get("mandi") ?? undefined,
    village: searchParams.get("village") ?? undefined,
    vehicle: searchParams.get("vehicle") ?? undefined,
    deductions: parsedDeductions,
    lang: searchParams.get("lang") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "पर्ची के पैरामीटर सही नहीं हैं।",
          message_en: "Invalid slip query parameters.",
        },
      },
      { status: 400 },
    );
  }

  const { crop, qty, mandi, village, vehicle, deductions, lang } = parsed.data;
  const rank = await getRankedMandis({ crop, qty, village, vehicle, deductions });
  if (!rank || rank.rows.length === 0) {
    return NextResponse.json(
      {
        error: {
          code: "NO_DATA",
          message_hi: "पर्ची बनाने के लिए मंडी भाव उपलब्ध नहीं हैं।",
          message_en: "No mandi prices available for slip.",
        },
      },
      { status: 404 },
    );
  }

  const selected =
    (mandi ? rank.rows.find((r) => r.mandi.id === mandi) : null) ??
    rank.best ??
    rank.rows[0];
  const cropMeta = SEED_CROPS.find((c) => c.id === crop) ?? SEED_CROPS[0];
  const cropName = lang === "hi" ? cropMeta.name_hi : cropMeta.name_en;
  const mandiName =
    lang === "hi" ? selected.mandi.name_hi : selected.mandi.name_en;
  const nearestName = rank.nearest
    ? lang === "hi"
      ? rank.nearest.mandi.name_hi
      : rank.nearest.mandi.name_en
    : null;

  const fonts = await loadFonts();
  const fontFamily = fonts ? "NotoSansDevanagari" : "sans-serif";

  const showGain =
    rank.best?.mandi.id === selected.mandi.id &&
    nearestName &&
    rank.nearest?.mandi.id !== selected.mandi.id &&
    rank.gain_vs_nearest > 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#EDF0E8",
          padding: "36px",
          fontFamily,
          color: "#1B2B23",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#FFFFFF",
            borderRadius: "4px",
            border: "2px solid #C9D0C4",
            overflow: "hidden",
            flex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: "#123D2E",
              color: "#F4F6EF",
              padding: "24px 32px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "28px", fontWeight: 700 }}>
                {t("app.name", lang)}
              </span>
              <span style={{ fontSize: "20px", color: "#EDF0E8" }}>
                {t("slip.title", lang)}
              </span>
            </div>
            {rank.is_demo && (
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#F2B705",
                  color: "#1B2B23",
                  padding: "8px 16px",
                  borderRadius: "4px",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                {t("demo.tag", lang)}
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "28px 32px",
              flex: 1,
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "30px", fontWeight: 700 }}>
                {qty} {t("sell.qty", lang)} {cropName} — {mandiName}
              </span>
              <span style={{ fontSize: "18px", color: "#56605A", marginTop: "6px" }}>
                {formatIstTimestamp(rank.as_of, lang)}
              </span>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  marginTop: "28px",
                  gap: "16px",
                  borderTop: "1px solid #C9D0C4",
                  paddingTop: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "24px",
                  }}
                >
                  <span style={{ color: "#56605A" }}>
                    {lang === "hi" ? "मंडी भाव" : "Mandi price"}
                  </span>
                  <span style={{ fontWeight: 700 }}>
                    {formatRupees(selected.price)}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "24px",
                  }}
                >
                  <span style={{ color: "#56605A" }}>
                    {lang === "hi"
                      ? `भाड़ा (${selected.trips} फेरे)`
                      : `Freight (${selected.trips} trips)`}
                  </span>
                  <span style={{ fontWeight: 700, color: "#B3261E" }}>
                    −{formatRupees(selected.freight_per_qtl)}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "24px",
                  }}
                >
                  <span style={{ color: "#56605A" }}>
                    {lang === "hi" ? "कुल भाड़ा" : "Total freight"}
                  </span>
                  <span style={{ fontWeight: 700 }}>
                    {formatRupees(selected.freight_total)}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "26px",
                    borderTop: "1px solid #C9D0C4",
                    paddingTop: "16px",
                  }}
                >
                  <span style={{ fontWeight: 700 }}>
                    {lang === "hi" ? "हाथ में भाव" : "Net per quintal"}
                  </span>
                  <span style={{ fontWeight: 700 }}>
                    {formatRupees(selected.net_per_qtl)}
                  </span>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                borderTop: "3px solid #1B2B23",
                paddingTop: "20px",
                marginTop: "24px",
              }}
            >
              <span style={{ fontSize: "20px", color: "#56605A" }}>
                {t("slip.total", lang)}
              </span>
              <span
                style={{
                  fontSize: "64px",
                  fontWeight: 700,
                  lineHeight: 1.1,
                  marginTop: "6px",
                }}
              >
                {formatRupees(selected.total)}
              </span>
              {showGain && nearestName && (
                <span
                  style={{
                    fontSize: "22px",
                    fontWeight: 700,
                    color: "#1F7A45",
                    marginTop: "10px",
                  }}
                >
                  {t("slip.gain", lang, {
                    mandi: nearestName,
                    n: formatRupees(rank.gain_vs_nearest),
                  })}
                </span>
              )}
              <span
                style={{
                  fontSize: "18px",
                  color: "#56605A",
                  marginTop: "16px",
                }}
              >
                {t("slip.disclaimer", lang)}
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 720,
      height: 860,
      fonts: fonts
        ? [
            {
              name: "NotoSansDevanagari",
              data: fonts.regular,
              weight: 400,
              style: "normal",
            },
            {
              name: "NotoSansDevanagari",
              data: fonts.bold,
              weight: 700,
              style: "normal",
            },
          ]
        : undefined,
    },
  );
}
