import { PersistedAppState, StorageStatus } from "../types";

export interface StorageContext {
  organizationId: string;
}

export interface StorageProvider {
  getStatus(): StorageStatus;
  load(context: StorageContext): Promise<PersistedAppState>;
  save(context: StorageContext, state: PersistedAppState): Promise<void>;
  clear(context: StorageContext): Promise<void>;
  exportData(state: PersistedAppState): string;
}

export function stripTransientAndUnsafeFields(state: PersistedAppState): PersistedAppState {
  const handledEventsMap = Object.fromEntries(
    Object.entries(state.handledEventsMap).map(([eventId, value]) => [eventId, {
      status: value.status,
      ...(value.handledAction ? { handledAction: value.handledAction.slice(0, 80) } : {}),
      ...(value.handledAt ? { handledAt: value.handledAt } : {}),
    }])
  );

  return {
    organization: { ...state.organization },
    employees: state.employees.map((employee) => ({
      ...employee,
      foodPreferences: [...employee.foodPreferences],
    })),
    handledEventsMap,
    auditLogs: state.auditLogs.map((entry) => ({
      ...entry,
      action: entry.action.slice(0, 100),
      details: entry.details
        .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[e-post skjult]")
        .replace(/[\r\n]+/g, " ")
        .slice(0, 500),
    })),
    simulationDate: state.simulationDate,
    customMilestones: state.customMilestones.map((milestone) => ({ ...milestone })),
    sentReminders: state.sentReminders.map((reminder) => ({ ...reminder })),
    eventChecklists: Object.fromEntries(
      Object.entries(state.eventChecklists || {}).map(([eventId, checklist]) => [eventId, {
        ...(checklist.greeting ? { greeting: true } : {}),
        ...(checklist.food ? { food: true } : {}),
        ...(checklist.dietary ? { dietary: true } : {}),
        ...(checklist.flowers ? { flowers: true } : {}),
        ...(checklist.assignedTo ? { assignedTo: String(checklist.assignedTo).slice(0, 160) } : {}),
      }])
    ),
  };
}

export function assertOrganizationScope(
  state: PersistedAppState,
  organizationId: string,
  strictEmployees = false
): PersistedAppState {
  if (!organizationId || state.organization.id !== organizationId) {
    throw new Error("Lagringsdata tilhører ikke aktiv organisasjon.");
  }

  const outsideScope = state.customMilestones.some((item) => item.organizationId !== organizationId)
    || state.employees.some((employee) => strictEmployees
      ? employee.organizationId !== organizationId
      : !!employee.organizationId && employee.organizationId !== organizationId);
  if (outsideScope) {
    throw new Error("Organisasjonsavgrensing feilet for lagrede data.");
  }

  return stripTransientAndUnsafeFields({
    ...state,
    employees: state.employees.map((employee) => ({ ...employee, organizationId })),
  });
}
