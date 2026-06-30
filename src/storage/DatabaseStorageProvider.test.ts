import { describe, expect, it, vi } from "vitest";
import { DatabaseStorageProvider } from "./DatabaseStorageProvider";

describe("DatabaseStorageProvider authentication", () => {
  it("refuses production requests without an access token", async () => {
    const provider = new DatabaseStorageProvider("https://api.example.no", () => undefined, vi.fn() as any);
    await expect(provider.createEmployee({
      firstName: "A", lastName: "B", birthMonth: 1, birthDay: 2,
      isActive: true, wantsMarking: true, foodPreferences: [],
    })).rejects.toThrow("innlogget");
  });

  it("sends the access token and never sends an organization selector", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => new Response(JSON.stringify({
      id: "11111111-1111-4111-8111-111111111111",
      organizationId: "org-from-server",
      firstName: "A", lastName: "B", birthMonth: 1, birthDay: 2,
      isActive: true, wantsMarking: true, foodPreferences: [],
    }), { status: 201, headers: { "Content-Type": "application/json" } }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);
    await provider.createEmployee({
      firstName: "A", lastName: "B", birthMonth: 1, birthDay: 2,
      isActive: true, wantsMarking: true, foodPreferences: [],
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.example.no/api/storage/employees");
    expect(init.headers).toMatchObject({ Authorization: "Bearer access-token" });
    expect(JSON.stringify(init)).not.toContain("organizationId");
  });

  it("calls browser fetch with the global context to avoid illegal invocation errors", async () => {
    const strictBrowserFetch = vi.fn(function (this: unknown, _url: RequestInfo | URL, _init?: RequestInit) {
      expect(this).toBe(globalThis);
      return Promise.resolve(new Response(JSON.stringify({
        id: "11111111-1111-4111-8111-111111111111",
        organizationId: "org-from-server",
        firstName: "A", lastName: "B", birthMonth: 1, birthDay: 2,
        isActive: true, wantsMarking: true, foodPreferences: [],
      }), { status: 201, headers: { "Content-Type": "application/json" } }));
    });
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", strictBrowserFetch as unknown as typeof fetch);

    await provider.createEmployee({
      firstName: "A", lastName: "B", birthMonth: 1, birthDay: 2,
      isActive: true, wantsMarking: true, foodPreferences: [],
    });

    expect(strictBrowserFetch).toHaveBeenCalledTimes(1);
  });

  it("surfaces an authenticated API error", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: "Tilgang avvist." }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);
    await expect(provider.deleteEmployee("11111111-1111-4111-8111-111111111111")).rejects.toThrow("Tilgang avvist");
  });

  it("maps 401 responses to a session-expired message", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({}), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);

    await expect(provider.load({ organizationId: "org-a" })).rejects.toThrow("Sesjonen er utløpt. Logg inn på nytt.");
  });

  it("rejects state returned for a different organization", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({
      organization: { id: "other-org", name: "Annen", address: "" },
      employees: [], handledEventsMap: {}, auditLogs: [], simulationDate: "2026-06-24",
      customMilestones: [], sentReminders: [],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);
    await expect(provider.load({ organizationId: "expected-org" })).rejects.toThrow("aktiv organisasjon");
  });

  it("updates an employee deactivation through the adapter", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ id: "employee-id", isActive: false }), {
      status: 200, headers: { "Content-Type": "application/json" },
    }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);
    await provider.updateEmployee("employee-id", { isActive: false });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/storage/employees/employee-id");
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ isActive: false }));
  });

  it("creates a custom milestone without an employee", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ id: "milestone-id" }), {
      status: 201, headers: { "Content-Type": "application/json" },
    }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);
    await provider.createCustomMilestone({
      title: "Teamdag", date: "2026-07-08", category: "team_day", scope: "organization",
      celebrationEnabled: true, foodRelevant: true, flowerRelevant: false, greetingRelevant: true,
      reminderOffsets: [14, 7, 1, 0], status: "upcoming",
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/storage/custom-milestones");
    expect(String(init.body)).not.toContain("employeeId");
  });

  it("requests soft deletion of a custom milestone", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 204 }));
    const provider = new DatabaseStorageProvider("https://api.example.no", () => "access-token", fetchMock as any);
    await provider.deleteCustomMilestone("milestone-id");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/storage/custom-milestones/milestone-id");
    expect(init.method).toBe("DELETE");
  });
});
