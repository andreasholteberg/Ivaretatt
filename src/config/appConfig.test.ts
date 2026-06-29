import { describe, expect, it } from "vitest";
import { resolveAppConfig } from "./appConfig";

describe("resolveAppConfig", () => {
  it("keeps demo mode independent of Supabase", () => {
    const config = resolveAppConfig({ VITE_APP_MODE: "demo" });
    expect(config.mode).toBe("demo");
    expect(config.organizationId).toBe("org-1");
    expect(config.configurationErrors).toEqual([]);
  });

  it("reports every missing public production setting", () => {
    const config = resolveAppConfig({ VITE_APP_MODE: "production" });
    expect(config.supabaseConfigured).toBe(false);
    expect(config.configurationErrors).toEqual([
      "VITE_SUPABASE_URL mangler.",
      "VITE_SUPABASE_ANON_KEY mangler.",
      "VITE_STORAGE_API_URL mangler.",
    ]);
  });

  it("accepts a complete production configuration", () => {
    const config = resolveAppConfig({
      VITE_APP_MODE: "production",
      VITE_SUPABASE_URL: "https://example.supabase.co/",
      VITE_SUPABASE_ANON_KEY: "public-anon",
      VITE_STORAGE_API_URL: "https://api.example.no/",
    });
    expect(config.supabaseConfigured).toBe(true);
    expect(config.supabaseUrl).toBe("https://example.supabase.co");
    expect(config.storageApiUrl).toBe("https://api.example.no");
    expect(config.configurationErrors).toEqual([]);
  });

  it("never exposes a service-role value from the environment", () => {
    const config = resolveAppConfig({
      VITE_APP_MODE: "demo",
      SUPABASE_SERVICE_ROLE_KEY: "server-secret",
    });
    expect(JSON.stringify(config)).not.toContain("server-secret");
    expect(config).not.toHaveProperty("serviceRoleKey");
  });
});
