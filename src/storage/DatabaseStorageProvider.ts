import { createEmptyProductionState } from "../utils/db";
import { CustomMilestone, Employee, PersistedAppState, StorageStatus } from "../types";
import { assertOrganizationScope, StorageContext, StorageProvider, stripTransientAndUnsafeFields } from "./StorageProvider";

export class DatabaseStorageProvider implements StorageProvider {
  constructor(
    private readonly baseUrl?: string,
    private readonly getAccessToken: () => string | undefined = () => undefined,
    private readonly fetchImplementation: typeof fetch = fetch
  ) {}

  getStatus(): StorageStatus {
    return {
      mode: "production",
      kind: "database",
      configured: !!this.baseUrl,
      label: this.baseUrl ? "Supabase storage-API konfigurert" : "Supabase storage-API mangler",
    };
  }

  async load(context: StorageContext): Promise<PersistedAppState> {
    if (!this.baseUrl) {
      return createEmptyProductionState(context.organizationId);
    }
    const response = await this.request("/api/storage/state", {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    const state = await response.json() as PersistedAppState;
    const organizationId = context.organizationId || state.organization.id;
    return assertOrganizationScope(state, organizationId, true);
  }

  async save(context: StorageContext, state: PersistedAppState): Promise<void> {
    if (!this.baseUrl) {
      throw new Error("Produksjonslagring er ikke konfigurert. Ingen data ble lagret.");
    }
    const organizationId = context.organizationId || state.organization.id;
    const scoped = assertOrganizationScope(state, organizationId, true);
    await this.request("/api/storage/state", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scoped),
    });
  }

  async clear(_context: StorageContext): Promise<void> {
    throw new Error("Produksjonsdata kan ikke nullstilles fra demokontrollen.");
  }

  exportData(state: PersistedAppState): string {
    return JSON.stringify(stripTransientAndUnsafeFields(state), null, 2);
  }

  async createEmployee(employee: Omit<Employee, "id" | "organizationId">): Promise<Employee> {
    const response = await this.request("/api/storage/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(employee),
    });
    return response.json();
  }

  async updateEmployee(id: string, patch: Partial<Employee>): Promise<Employee> {
    const response = await this.request(`/api/storage/employees/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return response.json();
  }

  async deleteEmployee(id: string): Promise<void> {
    await this.request(`/api/storage/employees/${encodeURIComponent(id)}`, { method: "DELETE" });
  }

  async createCustomMilestone(milestone: Omit<CustomMilestone, "id" | "organizationId" | "createdAt" | "updatedAt">): Promise<CustomMilestone> {
    const response = await this.request("/api/storage/custom-milestones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(milestone),
    });
    return response.json();
  }

  async updateCustomMilestone(id: string, patch: Partial<CustomMilestone>): Promise<CustomMilestone> {
    const response = await this.request(`/api/storage/custom-milestones/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return response.json();
  }

  async deleteCustomMilestone(id: string): Promise<void> {
    await this.request(`/api/storage/custom-milestones/${encodeURIComponent(id)}`, { method: "DELETE" });
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    if (!this.baseUrl) throw new Error("Supabase storage-API mangler konfigurasjon.");
    const token = this.getAccessToken();
    if (!token) throw new Error("Du må være innlogget for å bruke produksjonsmodus.");
    const response = await this.fetchImplementation.call(globalThis, `${this.baseUrl}${path}`, {
      ...init,
      headers: {
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) throw new Error(data.error || "Sesjonen er utløpt. Logg inn på nytt.");
      throw new Error(data.error || `Storage-API svarte ${response.status}.`);
    }
    return response;
  }
}
