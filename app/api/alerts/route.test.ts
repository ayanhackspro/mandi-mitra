import { beforeEach, describe, expect, it } from "vitest";
import { resetMemoryAlertsForTest } from "@/lib/db/alerts-service";
import { DELETE } from "./[id]/route";
import { GET, POST } from "./route";

describe("/api/alerts CRUD", () => {
  beforeEach(() => {
    resetMemoryAlertsForTest();
  });

  it("creates, lists, and deletes an alert", async () => {
    const createReq = new Request("http://localhost:3000/api/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        crop: "soy",
        mandi: "ujjain",
        target: 5000,
        direction: "at_or_above",
      }),
    });
    const createRes = await POST(createReq);
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.id).toBeTruthy();
    expect(created.status).toBe("active");

    const listRes = await GET();
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.alerts.some((a: { id: string }) => a.id === created.id)).toBe(
      true,
    );

    const delRes = await DELETE(
      new Request(`http://localhost:3000/api/alerts/${created.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(delRes.status).toBe(204);
  });

  it("returns 400 on invalid target and 404 when deleting missing alert", async () => {
    const badRes = await POST(
      new Request("http://localhost:3000/api/alerts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ crop: "soy", mandi: "ujjain", target: -10 }),
      }),
    );
    expect(badRes.status).toBe(400);

    const missRes = await DELETE(
      new Request("http://localhost:3000/api/alerts/00000000-0000-0000-0000-000000000000", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "00000000-0000-0000-0000-000000000000" }) },
    );
    expect(missRes.status).toBe(404);
  });
});
