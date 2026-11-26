import { describe, expect, it } from "vitest";
import { GET } from "./route";
import { RankResponseSchema } from "@/lib/schemas";

describe("GET /api/rank", () => {
  it("returns ranked mandis with as_of and is_demo=true for soybean", async () => {
    const req = new Request(
      "http://localhost:3000/api/rank?crop=soy&qty=40&village=sanwer&vehicle=trolley",
    );
    const res = await GET(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    const parsed = RankResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.is_demo).toBe(true);
    expect(Number.isFinite(Date.parse(parsed.data.as_of))).toBe(true);
    expect(parsed.data.rows.length).toBeGreaterThan(0);
    // Verify descending net_per_qtl order
    for (let i = 1; i < parsed.data.rows.length; i++) {
      expect(parsed.data.rows[i - 1].net_per_qtl).toBeGreaterThanOrEqual(
        parsed.data.rows[i].net_per_qtl,
      );
    }
  });

  it("uses defaults for village and vehicle when omitted", async () => {
    const req = new Request("http://localhost:3000/api/rank?crop=wheat&qty=25");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.village).toBe("sanwer");
    expect(body.vehicle).toBe("trolley");
    expect(body.is_demo).toBe(true);
  });

  it("returns 400 with bilingual error when query params are invalid", async () => {
    const req = new Request("http://localhost:3000/api/rank?crop=corn&qty=-5");
    const res = await GET(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("BAD_REQUEST");
    expect(body.error.message_hi).toBeTruthy();
    expect(body.error.message_en).toBeTruthy();
  });

  it("returns 404 when village has no distance data", async () => {
    const req = new Request(
      "http://localhost:3000/api/rank?crop=soy&qty=40&village=unknown_village",
    );
    const res = await GET(req);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NO_DATA");
  });
});
