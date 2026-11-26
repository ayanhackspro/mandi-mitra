import { beforeEach, describe, expect, it } from "vitest";
import { resetRateLimitsForTest } from "@/lib/rate-limit";
import { VoiceResponseSchema } from "@/lib/schemas";
import { POST } from "./route";

describe("POST /api/voice", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("parses transcript from multipart form data", async () => {
    const form = new FormData();
    form.append("transcript", "40 quintal soybean kahan bechun");
    form.append("duration_sec", "4");

    const req = new Request("http://localhost:3000/api/voice", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = VoiceResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.intent.intent).toBe("sell_query");
    expect(parsed.data.intent.crop).toBe("soy");
    expect(parsed.data.intent.qty_qtl).toBe(40);
  });

  it("rejects audio longer than 15 seconds or empty payload with BAD_AUDIO", async () => {
    const emptyReq = new Request("http://localhost:3000/api/voice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ transcript: "" }),
    });
    const emptyRes = await POST(emptyReq);
    expect(emptyRes.status).toBe(400);
    expect((await emptyRes.json()).error.code).toBe("BAD_AUDIO");

    const longForm = new FormData();
    longForm.append("transcript", "soybean");
    longForm.append("duration_sec", "20");
    const longRes = await POST(
      new Request("http://localhost:3000/api/voice", {
        method: "POST",
        body: longForm,
      }),
    );
    expect(longRes.status).toBe(400);
    expect((await longRes.json()).error.code).toBe("BAD_AUDIO");
  });

  it("rate limits excessive requests with 429 RATE_LIMITED", async () => {
    for (let i = 0; i < 20; i++) {
      const res = await POST(
        new Request("http://localhost:3000/api/voice", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "1.2.3.4",
          },
          body: JSON.stringify({ transcript: "40 quintal soy" }),
        }),
      );
      expect(res.status).toBe(200);
    }

    const blocked = await POST(
      new Request("http://localhost:3000/api/voice", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "1.2.3.4",
        },
        body: JSON.stringify({ transcript: "40 quintal soy" }),
      }),
    );
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe("RATE_LIMITED");
  });
});
