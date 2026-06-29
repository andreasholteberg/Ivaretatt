import {
  CelebrationEvent,
  EventStatus,
  FoodSummary,
  LeaderReminderEmailInput,
  ReminderCheckResult,
  SentReminder,
} from "../types";

export interface ReminderDeliveryResult {
  status: "sent" | "simulated";
  message: string;
}

export type ReminderSender = (
  input: LeaderReminderEmailInput
) => Promise<ReminderDeliveryResult>;

export interface RemoteReminderCheckInput {
  organizationId: string;
  today: string;
  events: CelebrationEvent[];
  sentReminders: SentReminder[];
  recipientEmail: string;
  foodSummary?: FoodSummary;
  actionUrl?: string;
}

export function buildLeaderReminderEmailInput(
  event: CelebrationEvent,
  recipientEmail: string,
  foodSummary?: FoodSummary,
  actionUrl?: string
): LeaderReminderEmailInput {
  return {
    recipientEmail: recipientEmail.trim(),
    eventTitle: event.title,
    eventTypeLabel: event.typeLabel,
    eventDate: event.date,
    daysUntil: event.daysRemaining,
    ...(event.ageLabel ? { ageLabel: event.ageLabel } : {}),
    ...(event.isMilestoneBirthday ? { isMilestoneBirthday: true } : {}),
    ...(event.birthdayPriority ? { birthdayPriority: event.birthdayPriority } : {}),
    ...(actionUrl ? { actionUrl } : {}),
    ...(event.foodRelevant && foodSummary ? { foodSummary: { ...foodSummary } } : {}),
  };
}

export async function sendLeaderReminderEmail(
  input: LeaderReminderEmailInput
): Promise<ReminderDeliveryResult> {
  const response = await fetch("/api/send-leader-reminder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "E-postvarselet kunne ikke behandles.");
  }

  return data;
}

export async function runReminderCheckRemote(
  input: RemoteReminderCheckInput
): Promise<ReminderCheckResult> {
  const response = await fetch("/api/reminders/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Varslingssjekken kunne ikke kjøres på serveren.");
  }
  return data;
}

export function getNextReminderLabel(event: CelebrationEvent): string {
  const nextOffset = [...event.reminderOffsets]
    .sort((a, b) => b - a)
    .find((offset) => offset <= event.daysRemaining);
  if (nextOffset === undefined) return "Ingen flere varsler";
  const daysUntilReminder = event.daysRemaining - nextOffset;
  if (daysUntilReminder === 0) return "Neste varsel: i dag";
  if (daysUntilReminder === 1) return "Neste varsel: i morgen";
  return `Neste varsel: om ${daysUntilReminder} dager`;
}

function isAlreadySent(
  sentReminders: SentReminder[],
  event: CelebrationEvent,
  recipientEmail: string
): boolean {
  return sentReminders.some((reminder) =>
    reminder.eventId === event.id
    && reminder.offsetDays === event.daysRemaining
    && reminder.recipientEmail.toLowerCase() === recipientEmail.toLowerCase()
    && (reminder.status === "sent" || reminder.status === "simulated")
  );
}

export async function runReminderCheck(input: {
  events: CelebrationEvent[];
  sentReminders: SentReminder[];
  recipientEmail: string;
  foodSummary?: FoodSummary;
  actionUrl?: string;
  sender?: ReminderSender;
}): Promise<ReminderCheckResult> {
  const result: ReminderCheckResult = {
    sent: 0,
    simulated: 0,
    alreadySent: 0,
    failed: 0,
    reminders: [],
  };
  const sender = input.sender || sendLeaderReminderEmail;

  for (const event of input.events) {
    if (event.status === EventStatus.HANDLED || event.status === EventStatus.SKIPPED) continue;
    if (!event.reminderOffsets.includes(event.daysRemaining)) continue;

    if (isAlreadySent(input.sentReminders, event, input.recipientEmail)) {
      result.alreadySent += 1;
      continue;
    }

    const payload = buildLeaderReminderEmailInput(
      event,
      input.recipientEmail,
      input.foodSummary,
      input.actionUrl
    );

    try {
      const delivery = await sender(payload);
      const reminder: SentReminder = {
        id: `reminder-${Date.now()}-${result.reminders.length}`,
        eventId: event.id,
        eventType: event.reminderEventType,
        offsetDays: event.daysRemaining,
        sentAt: new Date().toISOString(),
        recipientEmail: input.recipientEmail,
        status: delivery.status,
      };
      result.reminders.push(reminder);
      result[delivery.status] += 1;
    } catch {
      result.failed += 1;
      result.reminders.push({
        id: `reminder-${Date.now()}-${result.reminders.length}`,
        eventId: event.id,
        eventType: event.reminderEventType,
        offsetDays: event.daysRemaining,
        sentAt: new Date().toISOString(),
        recipientEmail: input.recipientEmail,
        status: "failed",
      });
    }
  }

  return result;
}
