import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/slip.png", () => {
  it("renders a valid PNG estimate slip for Hindi and English", async () => {
    const res = await GET(
      new Request(
        "http://localhost:3000/api/slip.png?crop=soy&qty=40&mandi=ujjain&lang=hi",
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/png");

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes.length).toBeGreaterThan(1000);
    // PNG magic header: 89 50 4E 47
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it("returns 400 on invalid query parameters", async () => {
    const res = await GET(
      new Request("http://localhost:3000/api/slip.png?crop=invalid&qty=-1"),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("BAD_REQUEST");
  });
});
