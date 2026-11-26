import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IngestResponseSchema } from "@/lib/schemas";
import { POST } from "./route";

describe("POST /api/ingest/prices", () => {
  const originalSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    process.env.CRON_SECRET = "test-cron-secret";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalSecret;
    }
  });

  it("rejects unauthorized requests without matching cron secret", async () => {
    const req = new Request("http://localhost:3000/api/ingest/prices", {
      method: "POST",
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("normalizes and accepts valid operator price records when authorized", async () => {
    const req = new Request("http://localhost:3000/api/ingest/prices", {
      method: "POST",
      headers: {
        "x-cron-secret": "test-cron-secret",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        source: "manual",
        records: [
          {
            market: "Ujjain",
            commodity: "Soyabean",
            arrival_date: "26/11/2026",
            modal_price: "4910",
          },
          {
            market: "Dewas",
            commodity: "Wheat",
            arrival_date: "26/11/2026",
            modal_price: "2705",
          },
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = IngestResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.inserted).toBe(2);
    expect(parsed.data.skipped).toBe(0);
    expect(parsed.data.is_demo).toBe(false);
  });
});
