import { createClient, SupabaseClient } from "@supabase/supabase-js";

export function getSupabaseAdminConfig(): {
  url: string;
  serviceRoleKey: string;
} | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

export function createAdminSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
