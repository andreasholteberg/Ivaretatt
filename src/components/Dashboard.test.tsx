import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Dashboard from "./Dashboard";
import {
  CustomMilestone,
  DEFAULT_REMINDER_OFFSETS,
  Employee,
  FoodPreferenceType,
} from "../types";
import { generateEvents } from "../utils/db";

const foodSummary: Record<FoodPreferenceType, number> = {
  [FoodPreferenceType.GLUTEN_FREE]: 0,
  [FoodPreferenceType.DAIRY_FREE]: 0,
  [FoodPreferenceType.LACTOSE_FREE]: 0,
  [FoodPreferenceType.NUT_FREE]: 0,
  [FoodPreferenceType.VEGETARIAN]: 0,
  [FoodPreferenceType.VEGAN]: 0,
  [FoodPreferenceType.NO_FOOD_CELEBRATION]: 0,
};

function createMilestone(overrides: Partial<CustomMilestone> = {}): CustomMilestone {
  return {
    id: "milestone-launch",
    organizationId: "org-1",
    title: "Lansering av nytt produkt",
    date: "2026-07-07",
    category: "product_launch",
    scope: "organization",
    celebrationEnabled: true,
    foodRelevant: true,
    flowerRelevant: false,
    greetingRelevant: true,
    reminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
    status: "upcoming",
    createdAt: "2026-06-01T10:00:00.000Z",
    updatedAt: "2026-06-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("custom milestones in the dashboard", () => {
  it("shows a leader-created milestone together with calculated events", () => {
    const events = generateEvents([], "2026-06-23", {}, [createMilestone()]);
    const html = renderToStaticMarkup(
      <Dashboard
        organization={{ id: "org-1", name: "Testbedrift", address: "Oslo" }}
        employees={[]}
        events={events}
        foodSummary={foodSummary}
        simulationDate="2026-06-23"
        onSimulateDateChange={() => undefined}
        onOpenActionWizard={() => undefined}
        onSkipEvent={() => undefined}
        onMarkHandled={() => undefined}
        onSnoozeEvent={() => undefined}
        onAddCustomMilestone={() => undefined}
        appMode="demo"
      />
    );

    expect(html).toContain("Lansering av nytt produkt");
    expect(html).toContain("Produktlansering");
    expect(html).toContain("Planlegging bør starte");
  });

  it("supports a milestone without an employee", () => {
    const [event] = generateEvents([], "2026-06-23", {}, [
      createMilestone({ scope: "custom", employeeId: undefined }),
    ]);

    expect(event.title).toBe("Lansering av nytt produkt");
    expect(event.employeeId).toBeUndefined();
    expect(event.scopeLabel).toBe("Annet");
  });

  it("supports a milestone connected to an employee", () => {
    const employee: Employee = {
      id: "emp-1",
      firstName: "Maria",
      lastName: "Hansen",
      birthDay: 1,
      birthMonth: 1,
      isActive: true,
      wantsMarking: true,
      foodPreferences: [],
    };
    const events = generateEvents([employee], "2026-06-23", {}, [
      createMilestone({ scope: "employee", employeeId: employee.id }),
    ]);
    const event = events.find((candidate) => candidate.milestoneId === "milestone-launch");

    expect(event?.employeeId).toBe(employee.id);
    expect(event?.employeeFirstName).toBe("Maria");
    expect(event?.scopeLabel).toBe("Maria Hansen");
  });

  it("does not show the guided demo route in production mode", () => {
    const html = renderToStaticMarkup(
      <Dashboard
        organization={{ id: "prod-org", name: "Produksjon", address: "Oslo" }}
        employees={[]}
        events={[]}
        foodSummary={foodSummary}
        simulationDate="2026-06-23"
        onSimulateDateChange={() => undefined}
        onOpenActionWizard={() => undefined}
        onSkipEvent={() => undefined}
        onMarkHandled={() => undefined}
        onSnoozeEvent={() => undefined}
        onAddCustomMilestone={() => undefined}
        appMode="production"
      />
    );
    expect(html).not.toContain("Test Ivaretatt på 3 minutter");
  });
});
