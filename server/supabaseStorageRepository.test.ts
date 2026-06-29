import { describe, expect, it } from "vitest";
import { SupabaseStorageRepository } from "./supabaseStorageRepository";

type QueryCall = { table: string; op: string; column?: string; value?: unknown; payload?: unknown };

function createFakeStorageClient() {
  const calls: QueryCall[] = [];
  const data: Record<string, any[]> = {
    organizations: [{ id: "org-a", name: "Organization A", show_age_in_birthday_reminders: "never", milestone_birthday_ages: [30, 40, 50, 60] }],
    organization_locations: [{ id: "loc-a", organization_id: "org-a", address: "Testveien 1" }],
    organization_members: [{ user_id: "user-a", organization_id: "org-a", notification_email: "leder-a@example.no" }],
    employees: [{
      id: "employee-a",
      organization_id: "org-a",
      first_name: "Ada",
      last_name: "Nord",
      email: null,
      is_active: true,
      celebration_enabled: true,
      food_celebration_enabled: true,
      age_display_enabled: false,
      birthday_priority: "normal",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    }],
    employee_dates: [],
    food_preferences: [],
    custom_milestones: [{
      id: "milestone-a",
      organization_id: "org-a",
      title: "Teamdag",
      event_date: "2026-07-01",
      category: "team_day",
      scope: "organization",
      employee_id: null,
      team_name: null,
      created_by_user_id: "user-a",
      celebration_enabled: true,
      food_relevant: false,
      flower_relevant: false,
      greeting_relevant: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    }],
    reminder_schedules: [],
    action_tasks: [
      { event_id: "birthday-emp-2026-06-25", status: "upcoming", action_type: null, handled_at: null, checklist: { greeting: true, assignedTo: "Kari" } },
      { event_id: "birthday-emp-2026-07-01", status: "handled", action_type: "direct", handled_at: "2026-07-01T10:00:00Z", checklist: {} },
    ],
    sent_reminders: [],
    audit_logs: [],
  };

  class Builder implements PromiseLike<{ data: any[]; error: null }> {
    constructor(readonly table: string) {}
    select() { calls.push({ table: this.table, op: "select" }); return this; }
    eq(column: string, value: unknown) { calls.push({ table: this.table, op: "eq", column, value }); return this; }
    is(column: string, value: unknown) { calls.push({ table: this.table, op: "is", column, value }); return this; }
    order() { return this; }
    limit() { return this; }
    not(column: string, _operator: string, value: unknown) { calls.push({ table: this.table, op: "not", column, value }); return this; }
    maybeSingle() { return Promise.resolve({ data: data[this.table]?.[0] || null, error: null }); }
    single() { return Promise.resolve({ data: data[this.table]?.[0] || null, error: null }); }
    update(payload: unknown) { calls.push({ table: this.table, op: "update", payload }); return this; }
    upsert(payload: unknown) { calls.push({ table: this.table, op: "upsert", payload }); return this; }
    insert(payload: unknown) { calls.push({ table: this.table, op: "insert", payload }); return this; }
    delete() { calls.push({ table: this.table, op: "delete" }); return this; }
    then<TResult1 = { data: any[]; error: null }, TResult2 = never>(
      onfulfilled?: ((value: { data: any[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
    ): PromiseLike<TResult1 | TResult2> {
      return Promise.resolve({ data: data[this.table] || [], error: null }).then(onfulfilled, onrejected);
    }
  }

  return {
    client: { from: (table: string) => new Builder(table) } as any,
    calls,
  };
}

describe("SupabaseStorageRepository organization scoping", () => {
  it("loads production state with explicit organization filters", async () => {
    const fake = createFakeStorageClient();
    const repository = new SupabaseStorageRepository(fake.client);

    const state = await repository.loadState("org-a", "user-a");

    expect(state.organization.id).toBe("org-a");
    for (const table of [
      "organization_locations",
      "organization_members",
      "employees",
      "employee_dates",
      "food_preferences",
      "custom_milestones",
      "reminder_schedules",
      "action_tasks",
      "sent_reminders",
      "audit_logs",
    ]) {
      expect(fake.calls).toContainEqual(expect.objectContaining({ table, op: "eq", column: "organization_id", value: "org-a" }));
    }
  });

  it("scopes employee deletion to the authenticated organization and soft-deletes", async () => {
    const fake = createFakeStorageClient();
    const repository = new SupabaseStorageRepository(fake.client);

    await repository.deleteEmployee("org-a", "user-a", "employee-a");

    expect(fake.calls).toContainEqual(expect.objectContaining({ table: "employees", op: "eq", column: "id", value: "employee-a" }));
    expect(fake.calls).toContainEqual(expect.objectContaining({ table: "employees", op: "eq", column: "organization_id", value: "org-a" }));
    expect(fake.calls).toContainEqual(expect.objectContaining({
      table: "employees",
      op: "update",
      payload: expect.objectContaining({ is_active: false }),
    }));
  });

  it("scopes custom milestone updates to the authenticated organization", async () => {
    const fake = createFakeStorageClient();
    const repository = new SupabaseStorageRepository(fake.client);

    await repository.updateCustomMilestone("org-a", "user-a", "milestone-a", { title: "Ny tittel" });

    expect(fake.calls).toContainEqual(expect.objectContaining({ table: "custom_milestones", op: "eq", column: "id", value: "milestone-a" }));
    expect(fake.calls).toContainEqual(expect.objectContaining({ table: "custom_milestones", op: "eq", column: "organization_id", value: "org-a" }));
    expect(JSON.stringify(fake.calls)).not.toContain("org-b");
  });

  it("maps checklist into eventChecklists without freezing status in handledEventsMap", async () => {
    const fake = createFakeStorageClient();
    const repository = new SupabaseStorageRepository(fake.client);

    const state = await repository.loadState("org-a", "user-a");

    // En rad uten handling, kun sjekkliste: skal IKKE havne i handledEventsMap (ellers fryses status).
    expect(state.eventChecklists?.["birthday-emp-2026-06-25"]).toEqual({ greeting: true, assignedTo: "Kari" });
    expect(state.handledEventsMap["birthday-emp-2026-06-25"]).toBeUndefined();
    // En håndtert rad med tom sjekkliste: status beholdes, men ingen tom sjekkliste-oppføring.
    expect(state.handledEventsMap["birthday-emp-2026-07-01"]?.status).toBeDefined();
    expect(state.eventChecklists?.["birthday-emp-2026-07-01"]).toBeUndefined();
  });
});
