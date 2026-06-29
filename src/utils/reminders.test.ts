import { describe, expect, it, vi } from "vitest";
import {
  CelebrationEvent,
  DEFAULT_REMINDER_OFFSETS,
  EventStatus,
  EventType,
  FoodSummary,
  SentReminder,
} from "../types";
import { buildAllowedAIPayload, createMilestoneAuditEntry } from "./db";
import { buildLeaderReminderEmailInput, runReminderCheck } from "./reminders";

function createEvent(overrides: Partial<CelebrationEvent> = {}): CelebrationEvent {
  return {
    id: "evt-1",
    employeeId: "emp-1",
    employeeFirstName: "Maria",
    employeeLastName: "Hansen",
    type: EventType.BIRTHDAY,
    title: "Maria Hansen",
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

const foodSummary: FoodSummary = {
  glutenFree: 2,
  dairyFree: 1,
  lactoseFree: 0,
  nutFree: 0,
  vegetarian: 0,
  vegan: 0,
  noFoodCelebration: 0,
};

describe("four-stage leader reminders", () => {
  it("uses [14, 7, 1, 0] as the standard reminder offsets", () => {
    expect([...DEFAULT_REMINDER_OFFSETS]).toEqual([14, 7, 1, 0]);
  });

  it.each([14, 7, 1, 0])("triggers a reminder %i days before", async (offset) => {
    const sender = vi.fn().mockResolvedValue({ status: "simulated", message: "ok" });
    const result = await runReminderCheck({
      events: [createEvent({ daysRemaining: offset })],
      sentReminders: [],
      recipientEmail: "leder@example.no",
      foodSummary,
      sender,
    });

    expect(sender).toHaveBeenCalledOnce();
    expect(result.simulated).toBe(1);
    expect(result.reminders[0].offsetDays).toBe(offset);
  });

  it("does not deliver the same event offset twice", async () => {
    const event = createEvent({ daysRemaining: 7 });
    const prior: SentReminder = {
      id: "reminder-old",
      eventId: event.id,
      eventType: event.reminderEventType,
      offsetDays: 7,
      sentAt: "2026-06-30T08:00:00.000Z",
      recipientEmail: "leder@example.no",
      status: "simulated",
    };
    const sender = vi.fn().mockResolvedValue({ status: "simulated", message: "ok" });
    const result = await runReminderCheck({
      events: [event],
      sentReminders: [prior],
      recipientEmail: "leder@example.no",
      sender,
    });

    expect(sender).not.toHaveBeenCalled();
    expect(result.alreadySent).toBe(1);
  });

  it("does not send for a handled event", async () => {
    const sender = vi.fn().mockResolvedValue({ status: "simulated", message: "ok" });
    await runReminderCheck({
      events: [createEvent({ status: EventStatus.HANDLED })],
      sentReminders: [],
      recipientEmail: "leder@example.no",
      sender,
    });
    expect(sender).not.toHaveBeenCalled();
  });

  it("does not send for a skipped event", async () => {
    const sender = vi.fn().mockResolvedValue({ status: "simulated", message: "ok" });
    await runReminderCheck({
      events: [createEvent({ status: EventStatus.SKIPPED })],
      sentReminders: [],
      recipientEmail: "leder@example.no",
      sender,
    });
    expect(sender).not.toHaveBeenCalled();
  });
});

describe("reminder and AI privacy boundaries", () => {
  it("keeps the full employee list out of the email payload", () => {
    const payload = buildLeaderReminderEmailInput(
      createEvent({ ageLabel: "40 år", isMilestoneBirthday: true, birthdayPriority: "important" }),
      "leder@example.no",
      foodSummary
    );

    expect("employees" in payload).toBe(false);
    expect(JSON.stringify(payload)).not.toContain("employeeLastName");
    expect((payload as any).birthYear).toBeUndefined();
    expect(payload.ageLabel).toBe("40 år");
    expect(payload.isMilestoneBirthday).toBe(true);
    expect(payload.birthdayPriority).toBe("important");
  });

  it("includes only aggregated food counts, never dietary needs tied to names", () => {
    const payload = buildLeaderReminderEmailInput(
      createEvent(),
      "leder@example.no",
      foodSummary
    );
    const serializedFoodSummary = JSON.stringify(payload.foodSummary);

    expect(payload.foodSummary).toEqual(foodSummary);
    expect(serializedFoodSummary).not.toContain("Maria");
    expect(serializedFoodSummary).not.toContain("Hansen");
  });

  it("does not include a custom milestone description in an AI payload", () => {
    const customInput = {
      firstName: "Ola",
      eventType: "custom",
      tone: "warm",
      description: "Privat beskrivelse som aldri skal deles",
    };
    const payload = buildAllowedAIPayload("greeting", customInput);

    expect("description" in payload).toBe(false);
    expect(JSON.stringify(payload)).not.toContain("Privat beskrivelse");
  });

  it("does not store a custom milestone title in the audit log", () => {
    const sensitiveTitle = "Privat behandling for Kari";
    const milestoneWithTitle = {
      id: "milestone-secret",
      category: "custom" as const,
      title: sensitiveTitle,
    };
    const entry = createMilestoneAuditEntry("Merkedag opprettet", milestoneWithTitle, "Suksess");

    expect(JSON.stringify(entry)).not.toContain(sensitiveTitle);
    expect(entry.details).toContain("milestone-secret");
  });
});
