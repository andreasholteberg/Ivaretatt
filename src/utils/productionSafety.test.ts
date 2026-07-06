import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Employee, FoodPreferenceType } from "../types";
import {
  createCsvImportAuditEntry,
  generateEvents,
  getAggregatedFoodPreferences,
  parseAllowedFoodPreference,
} from "./db";

function createEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: "emp-test",
    organizationId: "org-1",
    firstName: "Test",
    lastName: "Person",
    birthDay: 3,
    birthMonth: 1,
    isActive: true,
    wantsMarking: true,
    foodCelebrationEnabled: true,
    foodPreferences: [],
    ...overrides,
  };
}

describe("production safety boundaries", () => {
  it("does not create reminders for a deactivated employee", () => {
    expect(generateEvents([createEmployee({ isActive: false })], "2026-12-25")).toEqual([]);
  });

  it("does not create reminders when celebrations are disabled", () => {
    expect(generateEvents([createEmployee({ wantsMarking: false })], "2026-12-25")).toEqual([]);
  });

  it("excludes an employee from food aggregation when food marking is disabled", () => {
    const summary = getAggregatedFoodPreferences([createEmployee({
      foodCelebrationEnabled: false,
      foodPreferences: [FoodPreferenceType.GLUTEN_FREE],
    })]);
    expect(summary[FoodPreferenceType.GLUTEN_FREE]).toBe(0);
  });

  it("accepts only allowlisted food preferences", () => {
    expect(parseAllowedFoodPreference("glutenFree")).toBe(FoodPreferenceType.GLUTEN_FREE);
    expect(parseAllowedFoodPreference("Vegansk")).toBe(FoodPreferenceType.VEGAN);
    expect(parseAllowedFoodPreference("lavkarbo")).toBeUndefined();
  });

  it.each(["cøliaki", "allergi mot nøtter", "diabetes", "medisinbruk"])(
    "rejects diagnosis or health wording: %s",
    (value) => expect(parseAllowedFoodPreference(value)).toBeUndefined()
  );

  it("does not retain raw CSV in the audit log", () => {
    const rawCsv = "Kari;Nordmann;kari@example.no;diagnose";
    const audit = createCsvImportAuditEntry(1);
    expect(JSON.stringify(audit)).not.toContain(rawCsv);
    expect(audit.details).toContain("Rå CSV ble ikke lagret");
  });

  it("calculates an annual birthday correctly across New Year", () => {
    const events = generateEvents([createEmployee()], "2026-12-25");
    const birthday = events.find((event) => event.reminderEventType === "birthday");
    expect(birthday?.date).toBe("2027-01-03");
    expect(birthday?.daysRemaining).toBe(9);
  });

  it("keeps server-only secrets empty in .env.example and ships a bundle scan script", () => {
    const envExample = readFileSync(join(process.cwd(), ".env.example"), "utf8");
    for (const key of ["SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "CRON_SECRET"]) {
      expect(envExample).toContain(`${key}=""`);
    }

    const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    expect(packageJson.scripts["scan:secrets"]).toBe("node scripts/scan-secrets.mjs");
  });
});
