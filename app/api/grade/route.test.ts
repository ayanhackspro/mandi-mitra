import { beforeEach, describe, expect, it } from "vitest";
import { resetRateLimitsForTest } from "@/lib/rate-limit";
import { GradeResponseSchema } from "@/lib/schemas";
import { POST } from "./route";

describe("POST /api/grade", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("grades a valid sample image and returns categorical indicators + caveat", async () => {
    const form = new FormData();
    form.append("crop", "soy");
    form.append(
      "image",
      new File([new Uint8Array(2048)], "sample.jpg", { type: "image/jpeg" }),
    );

    const res = await POST(
      new Request("http://localhost:3000/api/grade", {
        method: "POST",
        body: form,
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = GradeResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.crop).toBe("soy");
    expect(parsed.data.grade).toBe("B");
    expect(parsed.data.caveat_hi).toContain("लैब जाँच नहीं");
  });

  it("returns UNCLEAR_PHOTO 400 when image is missing or unsupported type", async () => {
    const form = new FormData();
    form.append("crop", "wheat");
    const res = await POST(
      new Request("http://localhost:3000/api/grade", {
        method: "POST",
        body: form,
      }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("UNCLEAR_PHOTO");
  });

  it("returns 429 RATE_LIMITED after 20 requests", async () => {
    for (let i = 0; i < 20; i++) {
      const form = new FormData();
      form.append("crop", "maize");
      form.append(
        "image",
        new File([new Uint8Array(1024)], "sample.png", { type: "image/png" }),
      );
      const res = await POST(
        new Request("http://localhost:3000/api/grade", {
          method: "POST",
          headers: { "x-forwarded-for": "9.9.9.9" },
          body: form,
        }),
      );
      expect(res.status).toBe(200);
    }

    const blockedForm = new FormData();
    blockedForm.append("crop", "maize");
    blockedForm.append(
      "image",
      new File([new Uint8Array(1024)], "sample.png", { type: "image/png" }),
    );
    const blocked = await POST(
      new Request("http://localhost:3000/api/grade", {
        method: "POST",
        headers: { "x-forwarded-for": "9.9.9.9" },
        body: blockedForm,
      }),
    );
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe("RATE_LIMITED");
  });
});
