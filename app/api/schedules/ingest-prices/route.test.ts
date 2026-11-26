import {
  CLOUD_EVENT_ID_HEADER,
  CLOUD_EVENT_SOURCE_HEADER,
  CLOUD_EVENT_SPEC_VERSION_HEADER,
  CLOUD_EVENT_TYPE_HEADER,
  SCHEDULE_CLOUD_EVENT_TYPE,
  SCHEDULE_EXPRESSION_HEADER,
  SCHEDULE_ID_HEADER,
  SCHEDULE_NAME_HEADER,
  SCHEDULE_NAMESPACE_HEADER,
  SCHEDULE_SCHEDULED_AT_HEADER,
  SCHEDULE_SOURCE_HEADER,
} from "@vercel/schedules";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

describe("POST /api/schedules/ingest-prices (Vercel Schedule)", () => {
  const originalKey = process.env.DATA_GOV_API_KEY;
  const originalDb = process.env.DATABASE_URL;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.DATA_GOV_API_KEY;
    } else {
      process.env.DATA_GOV_API_KEY = originalKey;
    }
    if (originalDb === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDb;
    }
    globalThis.fetch = originalFetch;
  });

  it("rejects non-schedule requests missing CloudEvent headers with 400", async () => {
    const req = new Request("http://localhost:3000/api/schedules/ingest-prices", {
      method: "POST",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("ingests live data.gov.in quotes when invoked with valid schedule CloudEvent headers", async () => {
    process.env.DATA_GOV_API_KEY = "test-data-gov-key";
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          records: [
            {
              market: "Indore",
              commodity: "Maize",
              arrival_date: "26/11/2026",
              modal_price: "2741",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    ) as unknown as typeof fetch;

    const req = new Request("http://localhost:3000/api/schedules/ingest-prices", {
      method: "POST",
      headers: {
        [CLOUD_EVENT_SPEC_VERSION_HEADER]: "1.0",
        [CLOUD_EVENT_TYPE_HEADER]: SCHEDULE_CLOUD_EVENT_TYPE,
        [CLOUD_EVENT_SOURCE_HEADER]: "vercel-schedules",
        [CLOUD_EVENT_ID_HEADER]: "exec_test_123",
        [SCHEDULE_ID_HEADER]: "sched_test_123",
        [SCHEDULE_NAME_HEADER]: "ingest-mandi-prices",
        [SCHEDULE_NAMESPACE_HEADER]: "default",
        [SCHEDULE_SCHEDULED_AT_HEADER]: "2026-11-26T04:30:00.000Z",
        [SCHEDULE_SOURCE_HEADER]: "static",
        [SCHEDULE_EXPRESSION_HEADER]: "0 10,14,18 * * *",
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(globalThis.fetch).toHaveBeenCalledTimes(4);
  });
});
