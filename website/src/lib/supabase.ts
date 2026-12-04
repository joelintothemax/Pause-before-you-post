import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Connects to the user's EXISTING PBUP Supabase project (ref pimkmtudpdqunflyfrac).
// Only the publishable (anon) key belongs here; every rule is enforced by RLS.
const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(url && key);
}

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: typeof window !== "undefined", autoRefreshToken: true },
    });
  }
  return client;
}

export const MEDIA_BUCKET = "pbup-site-media";