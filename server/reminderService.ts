import { randomUUID } from "node:crypto";
import {
  CelebrationEvent,
  EventStatus,
  FoodSummary,
  LeaderReminderEmailInput,
  ReminderCheckResult,
  SentReminder,
} from "../src/types";
import { EmailService } from "./emailService";

export interface ReminderRepository {
  getEvents(organizationId: string, today: string): Promise<CelebrationEvent[]>;
  getSentReminders(organizationId: string): Promise<SentReminder[]>;
  getRecipientEmail(organizationId: string): Promise<string>;
  getFoodSummary(organizationId: string): Promise<FoodSummary | undefined>;
  saveSentReminder(organizationId: string, reminder: SentReminder): Promise<void>;
  writeAudit(organizationId: string, details: { sent: number; simulated: number; alreadySent: number; failed: number }): Promise<void>;
}

function getDaysDiff(eventDate: string, today: string): number {
  const eventTime = Date.parse(`${eventDate}T12:00:00Z`);
  const todayTime = Date.parse(`${today}T12:00:00Z`);
  return Math.round((eventTime - todayTime) / 86_400_000);
}

function alreadyDelivered(reminders: SentReminder[], eventId: string, offset: number): boolean {
  return reminders.some((reminder) =>
    reminder.eventId === eventId
    && reminder.offsetDays === offset
    && (reminder.status === "sent" || reminder.status === "simulated")
  );
}

export async function runReminderCheck(
  input: { organizationId: string; today: string; actionUrl?: string },
  dependencies: { repository: ReminderRepository; emailService: EmailService }
): Promise<ReminderCheckResult> {
  const result: ReminderCheckResult = { sent: 0, simulated: 0, alreadySent: 0, failed: 0, reminders: [] };
  const [events, sentReminders, recipientEmail, foodSummary] = await Promise.all([
    dependencies.repository.getEvents(input.organizationId, input.today),
    dependencies.repository.getSentReminders(input.organizationId),
    dependencies.repository.getRecipientEmail(input.organizationId),
    dependencies.repository.getFoodSummary(input.organizationId),
  ]);

  for (const event of events) {
    if ([EventStatus.HANDLED, EventStatus.SKIPPED, EventStatus.EXPIRED].includes(event.status)) continue;
    const daysUntil = getDaysDiff(event.date, input.today);
    if (!event.reminderOffsets.includes(daysUntil)) continue;
    if (alreadyDelivered(sentReminders, event.id, daysUntil)) {
      result.alreadySent += 1;
      continue;
    }

    const payload: LeaderReminderEmailInput = {
      recipientEmail,
      eventTitle: event.reminderEventType === "custom_milestone"
        ? event.title
        : event.employeeFirstName || event.title,
      eventTypeLabel: event.typeLabel,
      eventDate: event.date,
      daysUntil,
      ...(event.ageLabel ? { ageLabel: event.ageLabel } : {}),
      ...(event.isMilestoneBirthday ? { isMilestoneBirthday: true } : {}),
      ...(event.birthdayPriority ? { birthdayPriority: event.birthdayPriority } : {}),
      ...(input.actionUrl ? { actionUrl: input.actionUrl } : {}),
      ...(event.foodRelevant && foodSummary ? { foodSummary } : {}),
    };
    const reminder: SentReminder = {
      id: randomUUID(),
      eventId: event.id,
      eventType: event.reminderEventType,
      offsetDays: daysUntil,
      sentAt: new Date().toISOString(),
      recipientEmail,
      status: "failed",
    };

    try {
      const delivery = await dependencies.emailService.send(payload);
      reminder.status = delivery.status;
      result[delivery.status] += 1;
    } catch {
      result.failed += 1;
    }
    await dependencies.repository.saveSentReminder(input.organizationId, reminder);
    result.reminders.push(reminder);
  }

  await dependencies.repository.writeAudit(input.organizationId, {
    sent: result.sent,
    simulated: result.simulated,
    alreadySent: result.alreadySent,
    failed: result.failed,
  });
  return result;
}

export class RequestReminderRepository implements ReminderRepository {
  private readonly newReminders: SentReminder[] = [];

  constructor(private readonly data: {
    organizationId: string;
    events: CelebrationEvent[];
    sentReminders: SentReminder[];
    recipientEmail: string;
    foodSummary?: FoodSummary;
  }) {}

  async getEvents(organizationId: string): Promise<CelebrationEvent[]> {
    this.assertScope(organizationId);
    return this.data.events;
  }

  async getSentReminders(organizationId: string): Promise<SentReminder[]> {
    this.assertScope(organizationId);
    return [...this.data.sentReminders, ...this.newReminders];
  }

  async getRecipientEmail(organizationId: string): Promise<string> {
    this.assertScope(organizationId);
    return this.data.recipientEmail;
  }

  async getFoodSummary(organizationId: string): Promise<FoodSummary | undefined> {
    this.assertScope(organizationId);
    return this.data.foodSummary;
  }

  async saveSentReminder(organizationId: string, reminder: SentReminder): Promise<void> {
    this.assertScope(organizationId);
    this.newReminders.push(reminder);
  }

  async writeAudit(organizationId: string, details: { sent: number; simulated: number; alreadySent: number; failed: number }): Promise<void> {
    this.assertScope(organizationId);
    console.info("[Ivaretatt reminder audit]", { organizationId, ...details });
  }

  private assertScope(organizationId: string): void {
    if (!organizationId || organizationId !== this.data.organizationId) {
      throw new Error("Ugyldig organisasjonsavgrensing.");
    }
  }
}
