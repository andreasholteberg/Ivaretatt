import { describe, expect, it, vi } from "vitest";
import {
  CelebrationEvent,
  DEFAULT_REMINDER_OFFSETS,
  EventStatus,
  EventType,
  FoodSummary,
  SentReminder,
} from "../src/types";
import { EmailService } from "./emailService";
import { ReminderRepository, runReminderCheck } from "./reminderService";

function createEvent(overrides: Partial<CelebrationEvent> = {}): CelebrationEvent {
  return {
    id: "evt-1",
    employeeId: "emp-1",
    employeeFirstName: "Maria",
    employeeLastName: "Hansen",
    type: EventType.BIRTHDAY,
    title: "Maria",
    typeLabel: "Bursdag",
    reminderEventType: "birthday",
    reminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
    date: "2026-07-07",
    daysRemaining: 14,
    status: EventStatus.NEEDS_ACTION,
    foodRelevant: true,
    flowerRelevant: true,
    greetingRelevant: true,
    ...overrides,
  };
}

class MemoryReminderRepository implements ReminderRepository {
  saved: SentReminder[] = [];
  audit: unknown[] = [];
  constructor(
    readonly events: CelebrationEvent[],
    readonly sent: SentReminder[] = [],
    readonly foodSummary?: FoodSummary
  ) {}
  async getEvents() { return this.events; }
  async getSentReminders() { return this.sent; }
  async getRecipientEmail() { return "leder@example.no"; }
  async getFoodSummary() { return this.foodSummary; }
  async saveSentReminder(_organizationId: string, reminder: SentReminder) { this.saved.push(reminder); }
  async writeAudit(_organizationId: string, details: unknown) { this.audit.push(details); }
}

function createEmailService() {
  const send = vi.fn().mockResolvedValue({ status: "simulated", message: "ok" });
  const service: EmailService = { isConfigured: () => false, send };
  return { service, send };
}

describe("server reminder orchestration", () => {
  it.each([
    [14, "2026-06-23"],
    [7, "2026-06-30"],
    [1, "2026-07-06"],
    [0, "2026-07-07"],
  ])("sends at offset %i", async (offset, today) => {
    const repository = new MemoryReminderRepository([createEvent()]);
    const { service, send } = createEmailService();
    const result = await runReminderCheck({ organizationId: "org-1", today }, { repository, emailService: service });

    expect(send).toHaveBeenCalledOnce();
    expect(result.simulated).toBe(1);
    expect(repository.saved[0].offsetDays).toBe(offset);
  });

  it("deduplicates a previously delivered event and offset", async () => {
    const previous: SentReminder = {
      id: "old",
      eventId: "evt-1",
      eventType: "birthday",
      offsetDays: 14,
      sentAt: "2026-06-23T08:00:00Z",
      recipientEmail: "leder@example.no",
      status: "sent",
    };
    const repository = new MemoryReminderRepository([createEvent()], [previous]);
    const { service, send } = createEmailService();
    const result = await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });

    expect(send).not.toHaveBeenCalled();
    expect(result.alreadySent).toBe(1);
  });

  it.each([EventStatus.HANDLED, EventStatus.SKIPPED])("skips status %s", async (status) => {
    const repository = new MemoryReminderRepository([createEvent({ status })]);
    const { service, send } = createEmailService();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });
    expect(send).not.toHaveBeenCalled();
  });

  it("skips expired events", async () => {
    const repository = new MemoryReminderRepository([createEvent({ status: EventStatus.EXPIRED })]);
    const { service, send } = createEmailService();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });
    expect(send).not.toHaveBeenCalled();
  });

  it("sends a custom milestone without employee fields", async () => {
    const repository = new MemoryReminderRepository([createEvent({
      id: "custom-1",
      employeeId: undefined,
      employeeFirstName: undefined,
      employeeLastName: undefined,
      type: EventType.CUSTOM,
      title: "Sommeravslutning",
      typeLabel: "Intern markering",
      reminderEventType: "custom_milestone",
      foodRelevant: false,
    })]);
    const { service, send } = createEmailService();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });

    const payload = send.mock.calls[0][0];
    expect(payload.eventTitle).toBe("Sommeravslutning");
    expect("employeeId" in payload).toBe(false);
    expect("foodSummary" in payload).toBe(false);
  });

  it("persists a sent reminder after delivery", async () => {
    const repository = new MemoryReminderRepository([createEvent()]);
    const { service } = createEmailService();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });

    expect(repository.saved).toHaveLength(1);
    expect(repository.saved[0]).toMatchObject({
      eventId: "evt-1",
      eventType: "birthday",
      offsetDays: 14,
      status: "simulated",
    });
  });

  it("passes calculated birthday age metadata without birth year", async () => {
    const repository = new MemoryReminderRepository([createEvent({
      ageLabel: "40 år",
      isMilestoneBirthday: true,
      birthdayPriority: "important",
    })]);
    const { service, send } = createEmailService();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });

    const payload = send.mock.calls[0][0];
    expect(payload.ageLabel).toBe("40 år");
    expect(payload.isMilestoneBirthday).toBe(true);
    expect(payload.birthdayPriority).toBe("important");
    expect(JSON.stringify(payload)).not.toContain("birthYear");
  });

  it("handles multiple events on the same day independently", async () => {
    const repository = new MemoryReminderRepository([
      createEvent({ id: "evt-a" }),
      createEvent({ id: "evt-b", title: "Ola" }),
    ]);
    const { service, send } = createEmailService();
    const result = await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });

    expect(send).toHaveBeenCalledTimes(2);
    expect(result.reminders).toHaveLength(2);
  });

  it("writes count-only audit metadata without event titles", async () => {
    const repository = new MemoryReminderRepository([createEvent({ title: "Privat tittel" })]);
    const { service } = createEmailService();
    await runReminderCheck({ organizationId: "org-1", today: "2026-06-23" }, { repository, emailService: service });

    expect(JSON.stringify(repository.audit)).not.toContain("Privat tittel");
    expect(repository.audit).toEqual([{ sent: 0, simulated: 1, alreadySent: 0, failed: 0 }]);
  });
});
