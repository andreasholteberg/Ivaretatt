import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseServerConfig {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

export function getSupabaseServerConfig(environment: NodeJS.ProcessEnv = process.env): SupabaseServerConfig | null {
  const url = environment.SUPABASE_URL?.trim();
  const anonKey = (environment.SUPABASE_ANON_KEY || environment.VITE_SUPABASE_ANON_KEY)?.trim();
  const serviceRoleKey = environment.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anonKey || !serviceRoleKey) return null;
  return { url, anonKey, serviceRoleKey };
}

export function createSupabaseServiceClient(config: SupabaseServerConfig): SupabaseClient {
  return createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function createSupabaseUserClient(config: SupabaseServerConfig, accessToken: string): SupabaseClient {
  return createClient(config.url, config.anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function checkSupabaseConnection(client: SupabaseClient): Promise<boolean> {
  const { error } = await client.from("organizations").select("id").limit(1);
  return !error;
}
