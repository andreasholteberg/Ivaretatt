import { createInitialDemoState } from "../utils/db";
import { PersistedAppState, StorageStatus } from "../types";
import {
  assertOrganizationScope,
  StorageContext,
  StorageProvider,
  stripTransientAndUnsafeFields,
} from "./StorageProvider";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const LEGACY_KEYS = [
  "ivaretatt_org",
  "ivaretatt_employees",
  "ivaretatt_handled_map",
  "ivaretatt_logs",
  "ivaretatt_sim_date",
  "ivaretatt_custom_milestones",
  "ivaretatt_sent_reminders",
] as const;

export class LocalDemoStorageProvider implements StorageProvider {
  constructor(
    private readonly storage: StorageLike,
    private readonly seedFactory: () => PersistedAppState = createInitialDemoState
  ) {}

  getStatus(): StorageStatus {
    return {
      mode: "demo",
      kind: "local-demo",
      configured: true,
      label: "Lokal, isolert demalagring",
    };
  }

  async load(context: StorageContext): Promise<PersistedAppState> {
    const key = this.getKey(context.organizationId);
    const stored = this.storage.getItem(key);
    if (stored) {
      return assertOrganizationScope(JSON.parse(stored), context.organizationId);
    }

    const migrated = this.loadLegacyState(context.organizationId);
    const initial = migrated || this.seedFactory();
    const scoped = assertOrganizationScope(initial, context.organizationId);
    this.storage.setItem(key, JSON.stringify(scoped));
    return scoped;
  }

  async save(context: StorageContext, state: PersistedAppState): Promise<void> {
    const scoped = assertOrganizationScope(state, context.organizationId);
    this.storage.setItem(this.getKey(context.organizationId), JSON.stringify(scoped));
  }

  async clear(context: StorageContext): Promise<void> {
    this.storage.removeItem(this.getKey(context.organizationId));
    if (context.organizationId === "org-1") {
      LEGACY_KEYS.forEach((key) => this.storage.removeItem(key));
    }
  }

  exportData(state: PersistedAppState): string {
    return JSON.stringify(stripTransientAndUnsafeFields(state), null, 2);
  }

  private getKey(organizationId: string): string {
    return `ivaretatt:v1:demo:${organizationId}:state`;
  }

  private loadLegacyState(organizationId: string): PersistedAppState | null {
    if (organizationId !== "org-1") return null;
    const organization = this.storage.getItem("ivaretatt_org");
    if (!organization) return null;
    const seed = this.seedFactory();

    try {
      return {
        organization: JSON.parse(organization),
        employees: JSON.parse(this.storage.getItem("ivaretatt_employees") || "[]"),
        handledEventsMap: JSON.parse(this.storage.getItem("ivaretatt_handled_map") || "{}"),
        auditLogs: JSON.parse(this.storage.getItem("ivaretatt_logs") || "[]"),
        simulationDate: this.storage.getItem("ivaretatt_sim_date") || seed.simulationDate,
        customMilestones: JSON.parse(this.storage.getItem("ivaretatt_custom_milestones") || "[]"),
        sentReminders: JSON.parse(this.storage.getItem("ivaretatt_sent_reminders") || "[]"),
      };
    } catch {
      return null;
    }
  }
}
