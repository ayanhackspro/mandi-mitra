import { describe, expect, it } from "vitest";
import { PricesResponseSchema } from "@/lib/schemas";
import { GET } from "./route";

describe("GET /api/prices", () => {
  it("returns 14-day series and today_by_mandi with as_of and is_demo", async () => {
    const req = new Request(
      "http://localhost:3000/api/prices?crop=soy&mandi=ujjain&days=14",
    );
    const res = await GET(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    const parsed = PricesResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.series).toHaveLength(14);
    expect(parsed.data.today_by_mandi).toHaveLength(5);
    expect(parsed.data.is_demo).toBe(true);
    expect(Number.isFinite(Date.parse(parsed.data.as_of))).toBe(true);
  });

  it("returns 400 on invalid crop or days", async () => {
    const req = new Request(
      "http://localhost:3000/api/prices?crop=rice&days=90",
    );
    const res = await GET(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("BAD_REQUEST");
  });

  it("returns 404 when mandi is unknown", async () => {
    const req = new Request(
      "http://localhost:3000/api/prices?crop=soy&mandi=bhopal",
    );
    const res = await GET(req);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NO_DATA");
  });
});
