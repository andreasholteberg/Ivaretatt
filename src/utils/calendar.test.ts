import { describe, it, expect } from "vitest";
import { eventsToICS } from "./calendar";
import { CelebrationEvent, EventStatus, EventType } from "../types";

function evt(partial: Partial<CelebrationEvent>): CelebrationEvent {
  return {
    id: "evt-1",
    type: EventType.BIRTHDAY,
    title: "Maria Hansen",
    typeLabel: "Bursdag",
    reminderEventType: "birthday",
    reminderOffsets: [14, 7, 1, 0],
    date: "2026-06-25",
    daysRemaining: 3,
    status: EventStatus.UPCOMING,
    foodRelevant: true,
    flowerRelevant: false,
    greetingRelevant: true,
    ...partial,
  };
}

describe("eventsToICS", () => {
  it("wraps events in a valid VCALENDAR with an all-day date", () => {
    const ics = eventsToICS([evt({})]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("DTSTART;VALUE=DATE:20260625");
    expect(ics).toContain("SUMMARY:Maria Hansen");
  });

  it("adds yearly recurrence for birthdays/anniversaries but not custom milestones", () => {
    expect(eventsToICS([evt({ reminderEventType: "birthday" })])).toContain("RRULE:FREQ=YEARLY");
    expect(eventsToICS([evt({ reminderEventType: "work_anniversary" })])).toContain("RRULE:FREQ=YEARLY");
    expect(eventsToICS([evt({ reminderEventType: "custom_milestone" })])).not.toContain("RRULE");
  });

  it("escapes special characters in the summary", () => {
    const ics = eventsToICS([evt({ title: "Lansering, fase 2" })]);
    expect(ics).toContain("SUMMARY:Lansering\\, fase 2");
  });
});
