import { describe, expect, it } from "vitest";
import { summarizeActivity } from "./activitySummary";
import { CelebrationEvent, EventStatus, EventType } from "../types";

function ev(partial: Partial<CelebrationEvent>): CelebrationEvent {
  return {
    id: "e",
    title: "Test",
    type: EventType.BIRTHDAY,
    typeLabel: "Bursdag",
    date: "2026-07-01",
    daysRemaining: 5,
    status: EventStatus.UPCOMING,
    ...partial,
  } as CelebrationEvent;
}

describe("summarizeActivity", () => {
  it("counts handled, upcoming-soon and needs-action", () => {
    const events = [
      ev({ status: EventStatus.HANDLED, daysRemaining: -3 }),
      ev({ status: EventStatus.HANDLED, daysRemaining: -10 }),
      ev({ status: EventStatus.NEEDS_ACTION, daysRemaining: 4 }),
      ev({ status: EventStatus.UPCOMING, daysRemaining: 20 }),
      ev({ status: EventStatus.UPCOMING, daysRemaining: 60 }),
    ];
    const s = summarizeActivity(events);
    expect(s.handled).toBe(2);
    expect(s.needsAction).toBe(1);
    expect(s.upcomingSoon).toBe(2);
  });

  it("respects the withinDays window", () => {
    const events = [ev({ status: EventStatus.UPCOMING, daysRemaining: 10 })];
    expect(summarizeActivity(events, 7).upcomingSoon).toBe(0);
    expect(summarizeActivity(events, 14).upcomingSoon).toBe(1);
  });

  it("does not count handled events as upcoming", () => {
    const events = [ev({ status: EventStatus.HANDLED, daysRemaining: 3 })];
    const s = summarizeActivity(events);
    expect(s.upcomingSoon).toBe(0);
    expect(s.handled).toBe(1);
  });
});
