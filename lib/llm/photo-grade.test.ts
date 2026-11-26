import { describe, expect, it } from "vitest";
import { buildFallbackPhotoGrade, normalizePhotoGrade } from "./photo-grade";

describe("photo grade normalisation", () => {
  it("forces retake=true and grade=null when confidence < 0.5", () => {
    const res = normalizePhotoGrade(
      {
        crop_match: true,
        moisture: "ok",
        broken: "low",
        foreign: "low",
        grade: "A",
        confidence: 0.42,
        retake: false,
        retake_reason: null,
      },
      "soy",
      true,
    );
    expect(res.retake).toBe(true);
    expect(res.grade).toBeNull();
    expect(res.caveat_hi).toContain("लैब जाँच नहीं");
  });

  it("forces wrong_crop retake when crop_match is false", () => {
    const res = normalizePhotoGrade(
      {
        crop_match: false,
        moisture: "ok",
        broken: "medium",
        foreign: "low",
        grade: "B",
        confidence: 0.85,
        retake: false,
        retake_reason: null,
      },
      "wheat",
      false,
    );
    expect(res.retake).toBe(true);
    expect(res.retake_reason).toBe("wrong_crop");
    expect(res.grade).toBeNull();
  });

  it("returns retake for tiny/dark fallback images and Grade B for valid samples", () => {
    const tiny = new Uint8Array(120);
    const darkRes = buildFallbackPhotoGrade(tiny, "maize");
    expect(darkRes.retake).toBe(true);
    expect(darkRes.retake_reason).toBe("dark");
    expect(darkRes.grade).toBeNull();

    const valid = new Uint8Array(1024);
    const okRes = buildFallbackPhotoGrade(valid, "soy");
    expect(okRes.retake).toBe(false);
    expect(okRes.grade).toBe("B");
    expect(okRes.indicators).toEqual({
      moisture: "ok",
      broken: "low",
      foreign: "low",
    });
  });
});
