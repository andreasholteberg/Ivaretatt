import { describe, expect, it, vi } from "vitest";
import type { EmailService } from "./emailService";
import { runReminderCheck } from "./reminderService";
import { SupabaseReminderRepository } from "./supabaseReminderRepository";

type TableData = Record<string, any[]>;

function createFakeSupabase(overrides: Partial<TableData> = {}) {
  const mutations: Array<{ table: string; operation: string; value: any }> = [];
  const tables: TableData = {
    organizations: [{
      id: "org-1",
      show_age_in_birthday_reminders: "milestones_only",
      milestone_birthday_ages: [40, 50, 60],
    }],
    employees: [{
      id: "20000000-0000-4000-8000-000000000001", first_name: "Ada", last_name: "Nordli",
      email: "ada@example.no", is_active: true, celebration_enabled: true, food_celebration_enabled: true,
      age_display_enabled: true, birthday_priority: "important",
    }],
    employee_dates: [{
      employee_id: "20000000-0000-4000-8000-000000000001", date_type: "birthday", month: 7, day: 7, birth_year: 1986, date_value: null,
    }],
    food_preferences: [{ employee_id: "20000000-0000-4000-8000-000000000001", preference_type: "glutenFree" }],
    custom_milestones: [{
      id: "30000000-0000-4000-8000-000000000001", title: "Fiktiv teamdag", event_date: "2026-07-07",
      category: "team_day", scope: "organization", employee_id: null, team_name: null,
      created_by_user_id: null, celebration_enabled: true, food_relevant: false, flower_relevant: false,
      greeting_relevant: true, created_at: "2026-06-01T00:00:00Z", updated_at: "2026-06-01T00:00:00Z",
    }],
    reminder_schedules: [
      { event_type: "birthday", employee_id: "20000000-0000-4000-8000-000000000001", custom_milestone_id: null, offset_days: 14 },
      { event_type: "custom_milestone", employee_id: null, custom_milestone_id: "30000000-0000-4000-8000-000000000001", offset_days: 14 },
    ],
    action_tasks: [],
    sent_reminders: [],
    organization_members: [{ user_id: "user-1", notification_email: "leder@example.no", role: "owner" }],
    users: [{ email: "leder@example.no" }],
    audit_logs: [],
    ...overrides,
  };

  class Builder implements PromiseLike<{ data: any[]; error: null }> {
    constructor(readonly table: string) {}
    select() { return this; }
    eq() { return this; }
    is() { return this; }
    in() { return this; }
    order() { return this; }
    limit() { return this; }
    maybeSingle() { return Promise.resolve({ data: tables[this.table][0] || null, error: null }); }
    single() { return Promise.resolve({ data: tables[this.table][0] || null, error: null }); }
    upsert(value: any) { mutations.push({ table: this.table, operation: "upsert", value }); return this; }
    insert(value: any) { mutations.push({ table: this.table, operation: "insert", value }); return this; }
    then<TResult1 = { data: any[]; error: null }, TResult2 = never>(
      onfulfilled?: ((value: { data: any[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
    ): PromiseLike<TResult1 | TResult2> {
      return Promise.resolve({ data: tables[this.table] || [], error: null }).then(onfulfilled, onrejected);
    }
  }

  return {
    client: { from: (table: string) => new Builder(table) } as any,
    mutations,
  };
}

function simulatedEmail() {
  const send = vi.fn().mockResolvedValue({ status: "simulated", message: "ok" });
  return { service: { isConfigured: () => false, send } as EmailService, send };
}

describe("SupabaseReminderRepository", () => {
  it("builds and sends database events, persists results and writes minimal audit", async () => {
    const fake = createFakeSupabase();
    const repository = new SupabaseReminderRepository(fake.client);
    const email = simulatedEmail();
    const result = await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, {
      repository,
      emailService: email.service,
    });

    expect(result.simulated).toBe(2);
    expect(email.send).toHaveBeenCalledTimes(2);
    const payloads = email.send.mock.calls.map((call) => call[0]);
    expect(payloads.some((payload) => payload.eventTitle === "Fiktiv teamdag")).toBe(true);
    expect(payloads.some((payload) => payload.ageLabel === "40 år" && payload.birthdayPriority === "important")).toBe(true);
    expect(JSON.stringify(payloads)).not.toContain("lastName");
    expect(JSON.stringify(payloads)).not.toContain("birth_year");
    expect(JSON.stringify(payloads)).not.toContain("foodPreferences");
    expect(fake.mutations.filter((entry) => entry.table === "sent_reminders" && entry.operation === "upsert")).toHaveLength(2);
    const audit = fake.mutations.find((entry) => entry.table === "audit_logs");
    expect(audit?.value.technical_metadata).toEqual({
      sent_count: 0, simulated_count: 2, already_sent_count: 0, failed_count: 0,
    });
    expect(JSON.stringify(audit)).not.toContain("Fiktiv teamdag");
  });

  it("deduplicates a delivered database reminder", async () => {
    const fake = createFakeSupabase({
      custom_milestones: [],
      sent_reminders: [{
        id: "40000000-0000-4000-8000-000000000001",
        event_id: "evt-birthday-20000000-0000-4000-8000-000000000001-2026-07-07",
        event_type: "birthday", offset_days: 14, sent_at: "2026-06-23T08:00:00Z",
        recipient_email: "leder@example.no", delivery_status: "sent",
      }],
    });
    const repository = new SupabaseReminderRepository(fake.client);
    const email = simulatedEmail();
    const result = await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: email.service });
    expect(result.alreadySent).toBe(1);
    expect(email.send).not.toHaveBeenCalled();
  });

  it("does not send a handled database event", async () => {
    const fake = createFakeSupabase({
      custom_milestones: [],
      action_tasks: [{
        event_id: "evt-birthday-20000000-0000-4000-8000-000000000001-2026-07-07",
        status: "handled", action_type: "direct", handled_at: "2026-06-20T08:00:00Z",
      }],
    });
    const repository = new SupabaseReminderRepository(fake.client);
    const email = simulatedEmail();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: email.service });
    expect(email.send).not.toHaveBeenCalled();
  });
});
