import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CelebrationEvent,
  CustomMilestone,
  Employee,
  EventStatus,
  FoodPreferenceType,
  FoodSummary,
  SentReminder,
} from "../src/types";
import { DEFAULT_MILESTONE_BIRTHDAY_AGES, normalizeMilestoneBirthdayAges } from "../src/utils/birthdayPrivacy";
import { generateEvents } from "../src/utils/db";
import type { ReminderRepository } from "./reminderService";

function assertResult(error: { message: string } | null, operation: string): void {
  if (error) throw new Error(`${operation}: ${error.message}`);
}

function toEventStatus(value: string): EventStatus {
  const values: Record<string, EventStatus> = {
    upcoming: EventStatus.UPCOMING,
    needs_action: EventStatus.NEEDS_ACTION,
    handled: EventStatus.HANDLED,
    skipped: EventStatus.SKIPPED,
    snoozed: EventStatus.SNOOZED,
    expired: EventStatus.EXPIRED,
  };
  return values[value] || EventStatus.UPCOMING;
}

function dateFromEventId(eventId: string): string | undefined {
  return eventId.match(/(\d{4}-\d{2}-\d{2})$/)?.[1];
}

export class SupabaseReminderRepository implements ReminderRepository {
  private readonly eventDates = new Map<string, string>();

  constructor(private readonly client: SupabaseClient) {}

  async listOrganizationIds(): Promise<string[]> {
    const result = await this.client
      .from("organization_members")
      .select("organization_id")
      .is("deleted_at", null);
    assertResult(result.error, "Aktive organisasjoner kunne ikke leses");
    return [...new Set((result.data || []).map((row: any) => String(row.organization_id)))];
  }

  async getEvents(organizationId: string, today: string): Promise<CelebrationEvent[]> {
    const [organizationResult, employeesResult, datesResult, foodResult, milestonesResult, schedulesResult, tasksResult] = await Promise.all([
      this.client.from("organizations").select("show_age_in_birthday_reminders,milestone_birthday_ages").eq("id", organizationId).is("deleted_at", null).single(),
      this.client.from("employees").select("*").eq("organization_id", organizationId).eq("is_active", true).is("deleted_at", null),
      this.client.from("employee_dates").select("*").eq("organization_id", organizationId).is("deleted_at", null),
      this.client.from("food_preferences").select("employee_id,preference_type").eq("organization_id", organizationId).is("deleted_at", null),
      this.client.from("custom_milestones").select("*").eq("organization_id", organizationId).eq("celebration_enabled", true).is("deleted_at", null),
      this.client.from("reminder_schedules").select("*").eq("organization_id", organizationId).eq("enabled", true),
      this.client.from("action_tasks").select("event_id,status,action_type,handled_at").eq("organization_id", organizationId).is("deleted_at", null),
    ]);
    for (const result of [organizationResult, employeesResult, datesResult, foodResult, milestonesResult, schedulesResult, tasksResult]) {
      assertResult(result.error, "Påminnelsesdata kunne ikke leses");
    }

    const dates = datesResult.data || [];
    const preferences = foodResult.data || [];
    const employees: Employee[] = (employeesResult.data || []).map((row: any) => {
      const birthday = dates.find((entry: any) => entry.employee_id === row.id && entry.date_type === "birthday");
      const workStart = dates.find((entry: any) => entry.employee_id === row.id && entry.date_type === "work_start");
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
          .filter((entry: any) => entry.employee_id === row.id)
          .map((entry: any) => entry.preference_type as FoodPreferenceType),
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

    const handled = Object.fromEntries((tasksResult.data || []).map((row: any) => [row.event_id, {
      status: toEventStatus(row.status),
      ...(row.action_type ? { handledAction: row.action_type } : {}),
      ...(row.handled_at ? { handledAt: row.handled_at } : {}),
    }]));
    const organizationSettings = {
      showAgeInBirthdayReminders: organizationResult.data?.show_age_in_birthday_reminders || "never",
      milestoneBirthdayAges: normalizeMilestoneBirthdayAges(organizationResult.data?.milestone_birthday_ages || [...DEFAULT_MILESTONE_BIRTHDAY_AGES]),
    };
    const events = generateEvents(employees, today, handled, customMilestones, organizationSettings).map((event) => {
      if (event.reminderEventType === "custom_milestone") return event;
      const configured = schedules
        .filter((schedule: any) => schedule.event_type === event.reminderEventType && schedule.employee_id === event.employeeId)
        .map((schedule: any) => schedule.offset_days);
      return configured.length > 0 ? { ...event, reminderOffsets: configured } : event;
    });
    for (const event of events) this.eventDates.set(`${organizationId}:${event.id}`, event.date);
    return events;
  }

  async getSentReminders(organizationId: string): Promise<SentReminder[]> {
    const result = await this.client.from("sent_reminders").select("*").eq("organization_id", organizationId);
    assertResult(result.error, "Sendte påminnelser kunne ikke leses");
    return (result.data || []).map((row: any) => ({
      id: row.id,
      eventId: row.event_id,
      eventType: row.event_type,
      offsetDays: row.offset_days,
      sentAt: row.sent_at,
      recipientEmail: row.recipient_email,
      status: row.delivery_status,
    }));
  }

  async getRecipientEmail(organizationId: string): Promise<string> {
    const membership = await this.client
      .from("organization_members")
      .select("user_id,notification_email")
      .eq("organization_id", organizationId)
      .is("deleted_at", null)
      .in("role", ["owner", "leader"])
      .order("created_at")
      .limit(1)
      .maybeSingle();
    assertResult(membership.error, "Varslingsmottaker kunne ikke leses");
    if (!membership.data) throw new Error("Organisasjonen har ingen aktiv leder.");
    if (membership.data.notification_email) return membership.data.notification_email;
    const user = await this.client.from("users").select("email").eq("id", membership.data.user_id).is("deleted_at", null).single();
    assertResult(user.error, "Lederens e-post kunne ikke leses");
    if (!user.data.email) throw new Error("Lederen mangler varslingsadresse.");
    return user.data.email;
  }

  async getFoodSummary(organizationId: string): Promise<FoodSummary> {
    const result = await this.client.from("food_preferences").select("preference_type").eq("organization_id", organizationId).is("deleted_at", null);
    assertResult(result.error, "Aggregerte kosthensyn kunne ikke leses");
    const summary: FoodSummary = { glutenFree: 0, dairyFree: 0, lactoseFree: 0, nutFree: 0, vegetarian: 0, vegan: 0, noFoodCelebration: 0 };
    for (const row of result.data || []) {
      const key = row.preference_type as keyof FoodSummary;
      if (key in summary) summary[key] += 1;
    }
    return summary;
  }

  async saveSentReminder(organizationId: string, reminder: SentReminder): Promise<void> {
    const eventDate = this.eventDates.get(`${organizationId}:${reminder.eventId}`) || dateFromEventId(reminder.eventId);
    if (!eventDate) throw new Error("Hendelsesdato mangler for påminnelsen.");
    const result = await this.client.from("sent_reminders").upsert({
      id: reminder.id,
      organization_id: organizationId,
      event_type: reminder.eventType,
      event_id: reminder.eventId,
      event_date: eventDate,
      offset_days: reminder.offsetDays,
      recipient_email: reminder.recipientEmail,
      delivery_status: reminder.status,
      sent_at: reminder.sentAt,
    }, { onConflict: "organization_id,event_type,event_id,event_date,offset_days,recipient_email" });
    assertResult(result.error, "Påminnelsesresultatet kunne ikke lagres");
  }

  async writeAudit(organizationId: string, details: { sent: number; simulated: number; alreadySent: number; failed: number }): Promise<void> {
    const result = await this.client.from("audit_logs").insert({
      organization_id: organizationId,
      actor_user_id: null,
      action_type: "reminder_run",
      object_type: "system",
      object_id: "scheduled-reminders",
      status: details.failed > 0 ? "partial_failure" : "success",
      technical_metadata: {
        sent_count: details.sent,
        simulated_count: details.simulated,
        already_sent_count: details.alreadySent,
        failed_count: details.failed,
      },
    });
    assertResult(result.error, "Auditlogg for påminnelsesjobb kunne ikke skrives");
  }
}
