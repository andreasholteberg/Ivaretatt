import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AuditLog,
  CustomMilestone,
  Employee,
  EventStatus,
  FoodPreferenceType,
  PersistedAppState,
  SentReminder,
} from "../src/types";
import { DEFAULT_MILESTONE_BIRTHDAY_AGES, normalizeMilestoneBirthdayAges } from "../src/utils/birthdayPrivacy";

function ensureNoError(error: { message: string } | null, fallback: string): void {
  if (error) throw new Error(`${fallback}: ${error.message}`);
}

function toEventStatus(value: string): EventStatus {
  const mapping: Record<string, EventStatus> = {
    upcoming: EventStatus.UPCOMING,
    needs_action: EventStatus.NEEDS_ACTION,
    handled: EventStatus.HANDLED,
    skipped: EventStatus.SKIPPED,
    snoozed: EventStatus.SNOOZED,
    expired: EventStatus.EXPIRED,
  };
  return mapping[value] || EventStatus.UPCOMING;
}

function toDatabaseStatus(value: EventStatus): string {
  return value.toLowerCase().replace(" ", "_");
}

function eventDateFromId(eventId: string): string {
  return eventId.match(/(\d{4}-\d{2}-\d{2})$/)?.[1] || new Date().toISOString().slice(0, 10);
}

export class SupabaseStorageRepository {
  constructor(private readonly client: SupabaseClient) {}

  async loadState(organizationId: string, userId: string): Promise<PersistedAppState> {
    const [organizationResult, locationResult, membershipResult, employeesResult, datesResult, foodResult, milestonesResult, schedulesResult, tasksResult, remindersResult, auditsResult] = await Promise.all([
      this.client.from("organizations").select("id,name,show_age_in_birthday_reminders,milestone_birthday_ages,default_greeting_tone").eq("id", organizationId).is("deleted_at", null).single(),
      this.client.from("organization_locations").select("id,address").eq("organization_id", organizationId).eq("is_primary", true).is("deleted_at", null).maybeSingle(),
      this.client.from("organization_members").select("notification_email").eq("organization_id", organizationId).eq("user_id", userId).is("deleted_at", null).single(),
      this.client.from("employees").select("*").eq("organization_id", organizationId).is("deleted_at", null).order("created_at"),
      this.client.from("employee_dates").select("*").eq("organization_id", organizationId).is("deleted_at", null),
      this.client.from("food_preferences").select("employee_id,preference_type").eq("organization_id", organizationId).is("deleted_at", null),
      this.client.from("custom_milestones").select("*").eq("organization_id", organizationId).is("deleted_at", null).order("event_date"),
      this.client.from("reminder_schedules").select("*").eq("organization_id", organizationId).eq("enabled", true),
      this.client.from("action_tasks").select("*").eq("organization_id", organizationId).is("deleted_at", null),
      this.client.from("sent_reminders").select("*").eq("organization_id", organizationId).order("sent_at", { ascending: false }).limit(5000),
      this.client.from("audit_logs").select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(500),
    ]);
    for (const result of [organizationResult, locationResult, membershipResult, employeesResult, datesResult, foodResult, milestonesResult, schedulesResult, tasksResult, remindersResult, auditsResult]) {
      ensureNoError(result.error, "Supabase-spørring feilet");
    }

    const employeeDates = datesResult.data || [];
    const preferences = foodResult.data || [];
    const employees: Employee[] = (employeesResult.data || []).map((row: any) => {
      const birthday = employeeDates.find((date: any) => date.employee_id === row.id && date.date_type === "birthday");
      const workStart = employeeDates.find((date: any) => date.employee_id === row.id && date.date_type === "work_start");
      return {
        id: row.id,
        organizationId,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email || undefined,
        birthMonth: birthday?.month || undefined,
        birthDay: birthday?.day || undefined,
        birthYear: birthday?.birth_year ?? undefined,
        ageDisplayEnabled: row.age_display_enabled === true,
        birthdayPriority: row.birthday_priority || "normal",
        startDate: workStart?.date_value || undefined,
        isActive: row.is_active,
        wantsMarking: row.celebration_enabled,
        foodCelebrationEnabled: row.food_celebration_enabled,
        foodPreferences: preferences
          .filter((preference: any) => preference.employee_id === row.id)
          .map((preference: any) => preference.preference_type as FoodPreferenceType),
      };
    });

    const schedules = schedulesResult.data || [];
    const customMilestones: CustomMilestone[] = (milestonesResult.data || []).map((row: any) => ({
      id: row.id,
      organizationId,
      title: row.title,
      date: row.event_date,
      category: row.category,
      scope: row.scope,
      employeeId: row.employee_id || undefined,
      teamName: row.team_name || undefined,
      createdByUserId: row.created_by_user_id || undefined,
      celebrationEnabled: row.celebration_enabled,
      foodRelevant: row.food_relevant,
      flowerRelevant: row.flower_relevant,
      greetingRelevant: row.greeting_relevant,
      reminderOffsets: schedules
        .filter((schedule: any) => schedule.custom_milestone_id === row.id)
        .map((schedule: any) => schedule.offset_days),
      status: "upcoming",
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    const actionRows = tasksResult.data || [];
    const handledEventsMap = Object.fromEntries(actionRows
      .filter((row: any) => ["handled", "skipped", "snoozed"].includes(row.status))
      .map((row: any) => [row.event_id, {
        status: toEventStatus(row.status),
        ...(row.action_type ? { handledAction: row.action_type } : {}),
        ...(row.handled_at ? { handledAt: row.handled_at } : {}),
      }]));
    const eventChecklists = Object.fromEntries(actionRows
      .filter((row: any) => row.checklist && Object.keys(row.checklist).length > 0)
      .map((row: any) => [row.event_id, row.checklist]));
    const sentReminders: SentReminder[] = (remindersResult.data || []).map((row: any) => ({
      id: row.id,
      eventId: row.event_id,
      eventType: row.event_type,
      offsetDays: row.offset_days,
      sentAt: row.sent_at,
      recipientEmail: row.recipient_email,
      status: row.delivery_status,
    }));
    const auditLogs: AuditLog[] = (auditsResult.data || []).map((row: any) => ({
      id: row.id,
      timestamp: row.created_at,
      action: row.action_type,
      details: `Objekt: ${row.object_id || "system"} | Status: ${row.status}`,
    }));

    return {
      organization: {
        id: organizationResult.data.id,
        name: organizationResult.data.name,
        address: locationResult.data?.address || "",
        leaderEmail: membershipResult.data.notification_email || undefined,
        showAgeInBirthdayReminders: organizationResult.data.show_age_in_birthday_reminders || "never",
        milestoneBirthdayAges: normalizeMilestoneBirthdayAges(organizationResult.data.milestone_birthday_ages || [...DEFAULT_MILESTONE_BIRTHDAY_AGES]),
        defaultGreetingTone: organizationResult.data.default_greeting_tone || undefined,
      },
      employees,
      handledEventsMap,
      auditLogs,
      simulationDate: new Date().toISOString().slice(0, 10),
      customMilestones,
      sentReminders,
      eventChecklists,
    };
  }

  async saveState(organizationId: string, userId: string, state: PersistedAppState): Promise<void> {
    if (state.organization.id !== organizationId) throw new Error("Organisasjonsavgrensing feilet.");
    ensureNoError((await this.client.from("organizations").update({
      name: state.organization.name,
      show_age_in_birthday_reminders: state.organization.showAgeInBirthdayReminders || "never",
      milestone_birthday_ages: normalizeMilestoneBirthdayAges(state.organization.milestoneBirthdayAges || [...DEFAULT_MILESTONE_BIRTHDAY_AGES]),
      default_greeting_tone: state.organization.defaultGreetingTone || null,
    }).eq("id", organizationId)).error, "Organisasjon kunne ikke lagres");
    const existingLocation = await this.client.from("organization_locations").select("id").eq("organization_id", organizationId).eq("is_primary", true).is("deleted_at", null).maybeSingle();
    ensureNoError(existingLocation.error, "Lokasjon kunne ikke leses");
    const locationResult = existingLocation.data
      ? await this.client.from("organization_locations").update({ address: state.organization.address }).eq("id", existingLocation.data.id).eq("organization_id", organizationId)
      : await this.client.from("organization_locations").insert({ organization_id: organizationId, name: "Hovedkontor", address: state.organization.address, is_primary: true });
    ensureNoError(locationResult.error, "Lokasjon kunne ikke lagres");
    ensureNoError((await this.client.from("organization_members").update({ notification_email: state.organization.leaderEmail || null }).eq("organization_id", organizationId).eq("user_id", userId)).error, "Varslingsadresse kunne ikke lagres");

    for (const employee of state.employees) await this.upsertEmployee(organizationId, employee);
    const employeeIds = state.employees.map((employee) => employee.id);
    let missingEmployees = this.client.from("employees").update({ deleted_at: new Date().toISOString(), is_active: false }).eq("organization_id", organizationId).is("deleted_at", null);
    if (employeeIds.length > 0) missingEmployees = missingEmployees.not("id", "in", `(${employeeIds.join(",")})`);
    ensureNoError((await missingEmployees).error, "Slettede ansatte kunne ikke synkroniseres");

    for (const milestone of state.customMilestones) await this.upsertCustomMilestone(organizationId, userId, milestone);
    const milestoneIds = state.customMilestones.map((milestone) => milestone.id);
    let missingMilestones = this.client.from("custom_milestones").update({ deleted_at: new Date().toISOString(), celebration_enabled: false }).eq("organization_id", organizationId).is("deleted_at", null);
    if (milestoneIds.length > 0) missingMilestones = missingMilestones.not("id", "in", `(${milestoneIds.join(",")})`);
    ensureNoError((await missingMilestones).error, "Slettede merkedager kunne ikke synkroniseres");

    const eventChecklists = state.eventChecklists || {};
    const actionEventIds = new Set<string>([...Object.keys(state.handledEventsMap), ...Object.keys(eventChecklists)]);
    for (const eventId of actionEventIds) {
      const task = state.handledEventsMap[eventId];
      const checklist = eventChecklists[eventId];
      ensureNoError((await this.client.from("action_tasks").upsert({
        organization_id: organizationId,
        event_type: eventId.includes("birthday") ? "birthday" : eventId.includes("anniversary") ? "work_anniversary" : "custom_milestone",
        event_id: eventId,
        action_type: task?.handledAction ? "direct" : null,
        status: task ? toDatabaseStatus(task.status) : "upcoming",
        handled_at: task?.handledAt || null,
        checklist: checklist || {},
        deleted_at: null,
      }, { onConflict: "organization_id,event_id" })).error, "Oppgavestatus kunne ikke lagres");
    }
    for (const reminder of state.sentReminders) {
      ensureNoError((await this.client.from("sent_reminders").upsert({
        id: reminder.id,
        organization_id: organizationId,
        event_type: reminder.eventType,
        event_id: reminder.eventId,
        event_date: eventDateFromId(reminder.eventId),
        offset_days: reminder.offsetDays,
        recipient_email: reminder.recipientEmail,
        delivery_status: reminder.status,
        sent_at: reminder.sentAt,
      }, { onConflict: "organization_id,event_type,event_id,event_date,offset_days,recipient_email" })).error, "Sendt varsel kunne ikke lagres");
    }
    await this.writeAudit(organizationId, userId, "state_sync", "system", "system", "success", {
      employee_count: state.employees.length,
      milestone_count: state.customMilestones.length,
    });
  }

  async createEmployee(organizationId: string, userId: string, input: any): Promise<Employee> {
    const employee: Employee = {
      id: randomUUID(), organizationId, isActive: true, wantsMarking: true,
      ageDisplayEnabled: false, birthdayPriority: "normal",
      foodCelebrationEnabled: true, foodPreferences: [], ...input,
    };
    await this.upsertEmployee(organizationId, employee);
    await this.writeAudit(organizationId, userId, "employee_created", "employee", employee.id, "success");
    return employee;
  }

  async updateEmployee(organizationId: string, userId: string, employeeId: string, patch: any): Promise<Employee> {
    const current = await this.getEmployee(organizationId, employeeId);
    const updated = { ...current, ...patch, id: employeeId, organizationId };
    await this.upsertEmployee(organizationId, updated);
    await this.writeAudit(organizationId, userId, "employee_updated", "employee", employeeId, "success");
    return updated;
  }

  async deleteEmployee(organizationId: string, userId: string, employeeId: string): Promise<void> {
    const result = await this.client.from("employees").update({ deleted_at: new Date().toISOString(), is_active: false }).eq("id", employeeId).eq("organization_id", organizationId);
    ensureNoError(result.error, "Ansatt kunne ikke slettes");
    await this.writeAudit(organizationId, userId, "employee_deleted", "employee", employeeId, "success");
  }

  async createCustomMilestone(organizationId: string, userId: string, input: any): Promise<CustomMilestone> {
    const now = new Date().toISOString();
    const milestone: CustomMilestone = {
      id: randomUUID(), organizationId, createdByUserId: userId, createdAt: now, updatedAt: now,
      celebrationEnabled: true, foodRelevant: false, flowerRelevant: false, greetingRelevant: true,
      reminderOffsets: [14, 7, 1, 0], status: "upcoming", ...input,
    };
    await this.upsertCustomMilestone(organizationId, userId, milestone);
    await this.writeAudit(organizationId, userId, "milestone_created", "custom_milestone", milestone.id, "success");
    return milestone;
  }

  async updateCustomMilestone(organizationId: string, userId: string, milestoneId: string, patch: any): Promise<CustomMilestone> {
    const state = await this.client.from("custom_milestones").select("*").eq("id", milestoneId).eq("organization_id", organizationId).is("deleted_at", null).single();
    ensureNoError(state.error, "Merkedag kunne ikke leses");
    const row = state.data;
    const current: CustomMilestone = {
      id: row.id, organizationId, title: row.title, date: row.event_date, category: row.category, scope: row.scope,
      employeeId: row.employee_id || undefined, teamName: row.team_name || undefined, celebrationEnabled: row.celebration_enabled,
      foodRelevant: row.food_relevant, flowerRelevant: row.flower_relevant, greetingRelevant: row.greeting_relevant,
      reminderOffsets: [14, 7, 1, 0], status: "upcoming", createdAt: row.created_at, updatedAt: row.updated_at,
    };
    const updated = { ...current, ...patch, id: milestoneId, organizationId, updatedAt: new Date().toISOString() };
    await this.upsertCustomMilestone(organizationId, userId, updated);
    await this.writeAudit(organizationId, userId, "milestone_updated", "custom_milestone", milestoneId, "success");
    return updated;
  }

  async deleteCustomMilestone(organizationId: string, userId: string, milestoneId: string): Promise<void> {
    const result = await this.client.from("custom_milestones").update({ deleted_at: new Date().toISOString(), celebration_enabled: false }).eq("id", milestoneId).eq("organization_id", organizationId);
    ensureNoError(result.error, "Merkedag kunne ikke slettes");
    await this.writeAudit(organizationId, userId, "milestone_deleted", "custom_milestone", milestoneId, "success");
  }

  private async getEmployee(organizationId: string, employeeId: string): Promise<Employee> {
    const [employeeResult, datesResult, foodResult] = await Promise.all([
      this.client.from("employees").select("*").eq("id", employeeId).eq("organization_id", organizationId).is("deleted_at", null).single(),
      this.client.from("employee_dates").select("date_type,month,day,birth_year,date_value").eq("employee_id", employeeId).eq("organization_id", organizationId).is("deleted_at", null),
      this.client.from("food_preferences").select("preference_type").eq("employee_id", employeeId).eq("organization_id", organizationId).is("deleted_at", null),
    ]);
    ensureNoError(employeeResult.error, "Ansatt kunne ikke leses");
    ensureNoError(datesResult.error, "Ansattdatoer kunne ikke leses");
    ensureNoError(foodResult.error, "Kosthensyn kunne ikke leses");
    const row = employeeResult.data;
    const birthday = datesResult.data?.find((date: any) => date.date_type === "birthday");
    const workStart = datesResult.data?.find((date: any) => date.date_type === "work_start");
    return {
      id: row.id, organizationId, firstName: row.first_name, lastName: row.last_name,
      email: row.email || undefined, birthMonth: birthday?.month || undefined, birthDay: birthday?.day || undefined,
      birthYear: birthday?.birth_year ?? undefined,
      ageDisplayEnabled: row.age_display_enabled === true,
      birthdayPriority: row.birthday_priority || "normal",
      startDate: workStart?.date_value || undefined, isActive: row.is_active, wantsMarking: row.celebration_enabled,
      foodCelebrationEnabled: row.food_celebration_enabled,
      foodPreferences: (foodResult.data || []).map((entry: any) => entry.preference_type as FoodPreferenceType),
    };
  }

  private async upsertEmployee(organizationId: string, employee: Employee): Promise<void> {
    if (employee.organizationId && employee.organizationId !== organizationId) throw new Error("Ansatt tilhører feil organisasjon.");
    ensureNoError((await this.client.from("employees").upsert({
      id: employee.id,
      organization_id: organizationId,
      first_name: employee.firstName,
      last_name: employee.lastName,
      email: employee.email || null,
      is_active: employee.isActive,
      celebration_enabled: employee.wantsMarking,
      food_celebration_enabled: employee.foodCelebrationEnabled !== false,
      age_display_enabled: employee.ageDisplayEnabled === true,
      birthday_priority: employee.birthdayPriority || "normal",
      deleted_at: null,
    })).error, "Ansatt kunne ikke lagres");
    if (employee.birthMonth && employee.birthDay) {
      ensureNoError((await this.client.from("employee_dates").upsert({ organization_id: organizationId, employee_id: employee.id, date_type: "birthday", month: employee.birthMonth, day: employee.birthDay, birth_year: employee.birthYear ?? null, date_value: null, deleted_at: null }, { onConflict: "employee_id,date_type" })).error, "Fødselsdato kunne ikke lagres");
    } else {
      ensureNoError((await this.client.from("employee_dates").update({ deleted_at: new Date().toISOString() }).eq("organization_id", organizationId).eq("employee_id", employee.id).eq("date_type", "birthday").is("deleted_at", null)).error, "Fødselsdato kunne ikke fjernes");
    }
    if (employee.startDate) {
      ensureNoError((await this.client.from("employee_dates").upsert({ organization_id: organizationId, employee_id: employee.id, date_type: "work_start", month: null, day: null, date_value: employee.startDate, deleted_at: null }, { onConflict: "employee_id,date_type" })).error, "Startdato kunne ikke lagres");
    } else {
      ensureNoError((await this.client.from("employee_dates").update({ deleted_at: new Date().toISOString() }).eq("organization_id", organizationId).eq("employee_id", employee.id).eq("date_type", "work_start").is("deleted_at", null)).error, "Startdato kunne ikke fjernes");
    }
    ensureNoError((await this.client.from("food_preferences").delete().eq("organization_id", organizationId).eq("employee_id", employee.id)).error, "Kosthensyn kunne ikke oppdateres");
    if ((employee.foodPreferences || []).length > 0) {
      ensureNoError((await this.client.from("food_preferences").insert(employee.foodPreferences.map((preference) => ({ organization_id: organizationId, employee_id: employee.id, preference_type: preference })))).error, "Kosthensyn kunne ikke lagres");
    }
  }

  private async upsertCustomMilestone(organizationId: string, userId: string, milestone: CustomMilestone): Promise<void> {
    if (milestone.organizationId !== organizationId) throw new Error("Merkedag tilhører feil organisasjon.");
    ensureNoError((await this.client.from("custom_milestones").upsert({
      id: milestone.id, organization_id: organizationId, title: milestone.title, description: null, event_date: milestone.date,
      category: milestone.category, scope: milestone.scope, employee_id: milestone.employeeId || null, team_name: milestone.teamName || null,
      celebration_enabled: milestone.celebrationEnabled, food_relevant: milestone.foodRelevant, flower_relevant: milestone.flowerRelevant,
      greeting_relevant: milestone.greetingRelevant, created_by_user_id: milestone.createdByUserId || userId, deleted_at: null,
    })).error, "Merkedag kunne ikke lagres");
    ensureNoError((await this.client.from("reminder_schedules").delete().eq("organization_id", organizationId).eq("custom_milestone_id", milestone.id)).error, "Varslingsplan kunne ikke oppdateres");
    if (milestone.reminderOffsets.length > 0) {
      ensureNoError((await this.client.from("reminder_schedules").insert(milestone.reminderOffsets.map((offset) => ({ organization_id: organizationId, event_type: "custom_milestone", custom_milestone_id: milestone.id, employee_id: null, offset_days: offset, enabled: true })))).error, "Varslingsplan kunne ikke lagres");
    }
  }

  private async writeAudit(organizationId: string, userId: string | null, actionType: string, objectType: string, objectId: string, status: string, metadata: Record<string, number> = {}): Promise<void> {
    const result = await this.client.from("audit_logs").insert({ organization_id: organizationId, actor_user_id: userId, action_type: actionType, object_type: objectType, object_id: objectId, status, technical_metadata: metadata });
    ensureNoError(result.error, "Auditlogg kunne ikke skrives");
  }
}
