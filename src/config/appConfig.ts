import { AppMode } from "../types";

export interface AppConfig {
  mode: AppMode;
  organizationId: string;
  storageApiUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseConfigured: boolean;
  configurationErrors: string[];
}

type Environment = Record<string, string | boolean | undefined>;

export function resolveAppConfig(environment: Environment = import.meta.env): AppConfig {
  const requestedMode = String(environment.VITE_APP_MODE || "demo").toLowerCase();
  const mode: AppMode = requestedMode === "production" ? "production" : "demo";
  const configuredOrganizationId = String(environment.VITE_ORGANIZATION_ID || "").trim();
  const storageApiUrl = String(environment.VITE_STORAGE_API_URL || "").trim();
  const supabaseUrl = String(environment.VITE_SUPABASE_URL || "").trim();
  const supabaseAnonKey = String(environment.VITE_SUPABASE_ANON_KEY || "").trim();
  const supabaseConfigured = !!supabaseUrl && !!supabaseAnonKey;
  const configurationErrors: string[] = [];
  if (mode === "production") {
    if (!supabaseUrl) configurationErrors.push("VITE_SUPABASE_URL mangler.");
    if (!supabaseAnonKey) configurationErrors.push("VITE_SUPABASE_ANON_KEY mangler.");
    if (!storageApiUrl) configurationErrors.push("VITE_STORAGE_API_URL mangler.");
  }

  return {
    mode,
    organizationId: configuredOrganizationId || (mode === "demo" ? "org-1" : ""),
    ...(storageApiUrl ? { storageApiUrl: storageApiUrl.replace(/\/$/, "") } : {}),
    ...(supabaseUrl ? { supabaseUrl: supabaseUrl.replace(/\/$/, "") } : {}),
    ...(supabaseAnonKey ? { supabaseAnonKey } : {}),
    supabaseConfigured,
    configurationErrors,
  };
}
