interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Simple in-memory fixed-window rate limiter per IP/key for voice & grade endpoints.
 */
export function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000,
  nowMs = Date.now(),
): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || nowMs >= existing.resetAt) {
    const resetAt = nowMs + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: limit - existing.count,
    resetAt: existing.resetAt,
  };
}

export function resetRateLimitsForTest(): void {
  buckets.clear();
}

export function getClientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}
