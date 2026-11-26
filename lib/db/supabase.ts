import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Creates a server-side Supabase client when server env vars are configured.
 * Never reads NEXT_PUBLIC_ keys for credentials per AGENTS.md rule 6.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
