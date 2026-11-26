import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Creates a server-side Neon Postgres query helper when DATABASE_URL is configured.
 * Never reads NEXT_PUBLIC_ env vars per AGENTS.md rule 6.
 */
export function getNeonSql(): NeonQueryFunction<false, false> | null {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return null;
  }
  return neon(url);
}
