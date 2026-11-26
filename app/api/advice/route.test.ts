import { describe, expect, it } from "vitest";
import { AdviceResponseSchema } from "@/lib/schemas";
import { POST } from "./route";

describe("POST /api/advice", () => {
  it("computes deterministic verdict and returns Hindi & English wording", async () => {
    const req = new Request("http://localhost:3000/api/advice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        crop: "soy",
        mandi: "ujjain",
        qty: 40,
        history: [
          4750, 4760, 4770, 4780, 4790, 4800, 4805, 4815, 4825, 4835, 4845, 4855, 4865, 4870,
        ],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = AdviceResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.verdict).toBe("hold");
    expect(parsed.data.change_7d).toBe(65);
    expect(parsed.data.text_hi).toContain("अनुमान");
  });

  it("returns 400 on invalid advice payload", async () => {
    const req = new Request("http://localhost:3000/api/advice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ crop: "soy", mandi: "ujjain", history: [4800], qty: 40 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("BAD_REQUEST");
  });
});
