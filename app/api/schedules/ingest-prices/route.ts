import { handleSchedule } from "@vercel/schedules";
import { ingestPrices } from "@/lib/ingest-service";

/**
 * Private scheduled function invoked by Vercel Schedules (schedule/v1beta).
 * Runs idempotently on 10:00, 14:00, and 18:00 Asia/Kolkata to refresh Agmarknet quotes.
 */
export const POST = handleSchedule(async (metadata) => {
  const result = await ingestPrices({
    now: new Date(),
    throwOnFeedError: true,
  });
  console.log(
    `[schedule:${metadata.name}] execution=${metadata.executionId} scheduledAt=${metadata.scheduledAt.toISOString()} inserted=${result.inserted} skipped=${result.skipped}`,
  );
});
