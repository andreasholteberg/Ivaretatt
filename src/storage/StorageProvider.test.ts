import { describe, expect, it } from "vitest";
import { resolveAppConfig } from "../config/appConfig";
import { EventStatus, PersistedAppState } from "../types";
import { createEmptyProductionState, createInitialDemoState } from "../utils/db";
import { DatabaseStorageProvider } from "./DatabaseStorageProvider";
import { LocalDemoStorageProvider, StorageLike } from "./LocalDemoStorageProvider";
import { assertOrganizationScope, stripTransientAndUnsafeFields } from "./StorageProvider";

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) || null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

describe("application mode and storage providers", () => {
  it("defaults to demo mode with the isolated demo organization", () => {
    const config = resolveAppConfig({});
    expect(config).toMatchObject({ mode: "demo", organizationId: "org-1" });
    expect(createInitialDemoState().employees.length).toBeGreaterThan(0);
  });

  it("production mode never returns demo employees when database config is missing", async () => {
    const config = resolveAppConfig({ VITE_APP_MODE: "production", VITE_ORGANIZATION_ID: "prod-org" });
    const provider = new DatabaseStorageProvider();
    const state = await provider.load({ organizationId: config.organizationId });

    expect(config.mode).toBe("production");
    expect(state.organization.id).toBe("prod-org");
    expect(state.employees).toEqual([]);
    expect(state.organization.name).not.toContain("Innova");
  });

  it("reads and writes demo state in an organization-specific namespace", async () => {
    const storage = new MemoryStorage();
    const provider = new LocalDemoStorageProvider(storage);
    const state = await provider.load({ organizationId: "org-1" });
    state.organization.name = "Endret demo";
    await provider.save({ organizationId: "org-1" }, state);

    expect((await provider.load({ organizationId: "org-1" })).organization.name).toBe("Endret demo");
    expect([...storage.values.keys()]).toEqual(["ivaretatt:v1:demo:org-1:state"]);
  });

  it("does not leak local state between organizations", async () => {
    const storage = new MemoryStorage();
    const orgOne = new LocalDemoStorageProvider(storage);
    await orgOne.save({ organizationId: "org-1" }, createInitialDemoState());
    const orgTwoSeed = () => createEmptyProductionState("org-2");
    const orgTwo = new LocalDemoStorageProvider(storage, orgTwoSeed);

    const state = await orgTwo.load({ organizationId: "org-2" });
    expect(state.organization.id).toBe("org-2");
    expect(state.employees).toEqual([]);
    expect([...storage.values.keys()].sort()).toEqual([
      "ivaretatt:v1:demo:org-1:state",
      "ivaretatt:v1:demo:org-2:state",
    ]);
  });

  it("rejects records outside the active organization", () => {
    const state = createInitialDemoState();
    state.employees[0].organizationId = "other-org";
    expect(() => assertOrganizationScope(state, "org-1", true)).toThrow(/Organisasjonsavgrensing/);
  });

  it("keeps event checklists through the save strip, but sanitizes them", () => {
    const state = createInitialDemoState();
    state.eventChecklists = {
      "evt-1": { greeting: true, food: false, assignedTo: "X".repeat(300) },
    };
    const stripped = stripTransientAndUnsafeFields(state);
    expect(stripped.eventChecklists?.["evt-1"]?.greeting).toBe(true);
    expect(stripped.eventChecklists?.["evt-1"]?.food).toBeUndefined();
    expect((stripped.eventChecklists?.["evt-1"]?.assignedTo || "").length).toBe(160);
  });

  it("strips permanent free-text notes and e-mail addresses from technical audit details", async () => {
    const storage = new MemoryStorage();
    const provider = new LocalDemoStorageProvider(storage);
    const state = createInitialDemoState() as PersistedAppState & {
      handledEventsMap: Record<string, { status: EventStatus; notes?: string }>;
    };
    state.handledEventsMap = {
      "evt-secret": { status: EventStatus.HANDLED, notes: "Privat notat som ikke skal lagres" },
    };
    state.auditLogs.push({
      id: "audit-email",
      timestamp: new Date().toISOString(),
      action: "Test",
      details: "Kontakt privat.person@example.no",
    });

    await provider.save({ organizationId: "org-1" }, state);
    const serialized = storage.getItem("ivaretatt:v1:demo:org-1:state") || "";
    expect(serialized).not.toContain("Privat notat");
    expect(serialized).not.toContain("privat.person@example.no");
  });
});
