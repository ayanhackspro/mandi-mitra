import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  const originalDb = process.env.DATABASE_URL;

  afterEach(() => {
    if (originalDb === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDb;
    }
  });

  it("returns 200 with seed-fallback status when DATABASE_URL is unset", async () => {
    delete process.env.DATABASE_URL;
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.db).toBe("seed-fallback");
    expect(typeof body.timestamp).toBe("string");
  });
});
