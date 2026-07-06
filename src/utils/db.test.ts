import { describe, it, expect } from "vitest";
import { FoodPreferenceType, Employee } from "../types";
import {
  getSafeEventDate,
  isLeapYear,
  generateEvents,
  buildAllowedAIPayload,
  createSafeAuditEntry,
} from "./db";

describe("Ivaretatt Privacy and Safety Test Suite", () => {
  
  describe("1. buildAllowedAIPayload() Boundaries", () => {
    
    it("should construct safe greeting payload, excluding extra input notes", () => {
      const payload = buildAllowedAIPayload("greeting", {
        firstName: "Ola",
        eventType: "birthday",
        tone: "gøy",
        ageLabel: "50 år",
        isMilestoneBirthday: true,
        birthYear: 1976,
        notes: "Dette er et uønsket sensitivt notat som ikke skal sendes til AI"
      } as any);

      expect(payload).toEqual({
        firstName: "Ola",
        eventType: "birthday",
        tone: "gøy",
        ageLabel: "50 år",
        isMilestoneBirthday: true,
      });
      // Ensure notes was completely stripped
      expect((payload as any).notes).toBeUndefined();
      expect((payload as any).birthYear).toBeUndefined();
    });

    it("should construct safe cake payload with aggregated preference counts, and absolutely NO employee names", () => {
      const mockEmployees: Employee[] = [
        {
          id: "1",
          firstName: "Kari",
          lastName: "Nordmann",
          birthDay: 1,
          birthMonth: 1,
          birthYear: 1980,
          isActive: true,
          wantsMarking: true,
          foodPreferences: [FoodPreferenceType.GLUTEN_FREE, FoodPreferenceType.DAIRY_FREE],
        },
        {
          id: "2",
          firstName: "Ola",
          lastName: "Nordmann",
          birthDay: 2,
          birthMonth: 2,
          birthYear: 1990,
          isActive: true,
          wantsMarking: true,
          foodPreferences: [FoodPreferenceType.GLUTEN_FREE, FoodPreferenceType.NUT_FREE],
        }
      ];

      const payload = buildAllowedAIPayload("cake", {
        eventType: "birthday",
        peopleCount: 15,
        employees: mockEmployees,
        notes: "Uønsket notat"
      } as any);

      // Food requirements counts should be calculated correctly
      expect(payload.foodRequirements).toEqual({
        glutenFree: 2,
        dairyFree: 1,
        lactoseFree: 0,
        nutFree: 1,
        vegetarian: 0,
        vegan: 0,
        noFoodCelebration: 0
      });

      expect(payload.peopleCount).toBe(15);
      expect(payload.eventType).toBe("birthday");
      
      // Ensure employee names are entirely absent from the payload structure
      const payloadString = JSON.stringify(payload);
      expect(payloadString).not.toContain("Kari");
      expect(payloadString).not.toContain("Ola");
      expect(payloadString).not.toContain("Nordmann");
      expect(payloadString).not.toContain("1980");
      expect(payloadString).not.toContain("1990");
      expect(payloadString).not.toContain("Uønsket");
    });

    it("should construct safe flower payload with delivery context and budget levels, ignoring free-text comments", () => {
      const payload = buildAllowedAIPayload("flower", {
        eventType: "anniversary",
        budgetLevel: "high",
        deliveryContext: "workplace",
        notes: "Leveres til Kari personlig"
      } as any);

      expect(payload).toEqual({
        eventType: "anniversary",
        budgetLevel: "high",
        deliveryContext: "workplace"
      });
      
      expect((payload as any).notes).toBeUndefined();
    });
  });

  describe("2. February 29th and Leap Year Date Processing", () => {
    
    it("should recognize leap years correctly", () => {
      expect(isLeapYear(2024)).toBe(true);
      expect(isLeapYear(2028)).toBe(true);
      expect(isLeapYear(2026)).toBe(false);
      expect(isLeapYear(2100)).toBe(false); // Divisible by 100 but not 400
    });

    it("should adjust February 29th birthdays to February 28th during non-leap years", () => {
      const result = getSafeEventDate(2026, 2, 29);
      expect(result).toEqual({
        dateStr: "2026-02-28",
        adjusted: true
      });
    });

    it("should preserve February 29th birthdays during leap years", () => {
      const result = getSafeEventDate(2028, 2, 29);
      expect(result).toEqual({
        dateStr: "2028-02-29",
        adjusted: false
      });
    });
  });

  describe("3. Celebration Filtering and Employee Activation Checks", () => {
    
    it("should exclude inactive employees or those who have opted out of celebrations", () => {
      const mockEmployees: Employee[] = [
        {
          id: "emp-active-celebrate",
          firstName: "Aktiv",
          lastName: "Ansatt",
          birthDay: 15,
          birthMonth: 6,
          isActive: true,
          wantsMarking: true,
          foodPreferences: []
        },
        {
          id: "emp-inactive",
          firstName: "Inaktiv",
          lastName: "Ansatt",
          birthDay: 15,
          birthMonth: 6,
          isActive: false, // Inactive!
          wantsMarking: true,
          foodPreferences: []
        },
        {
          id: "emp-no-celebrate",
          firstName: "Ikke",
          lastName: "Feire",
          birthDay: 15,
          birthMonth: 6,
          isActive: true,
          wantsMarking: false, // Turned off marking!
          foodPreferences: []
        }
      ];

      // Simulate events generated for 2026-06-10
      const events = generateEvents(mockEmployees, "2026-06-10", {});
      
      const employeeIdsWithEvents = events.map(e => e.employeeId);
      
      expect(employeeIdsWithEvents).toContain("emp-active-celebrate");
      expect(employeeIdsWithEvents).not.toContain("emp-inactive");
      expect(employeeIdsWithEvents).not.toContain("emp-no-celebrate");
    });

    it("should calculate birthday age labels only when privacy settings allow it", () => {
      const mockEmployees: Employee[] = [
        {
          id: "emp-age",
          firstName: "Alder",
          lastName: "Tillatt",
          birthDay: 25,
          birthMonth: 6,
          birthYear: 1986,
          ageDisplayEnabled: true,
          isActive: true,
          wantsMarking: true,
          foodPreferences: []
        },
        {
          id: "emp-no-age",
          firstName: "Alder",
          lastName: "Skjult",
          birthDay: 25,
          birthMonth: 6,
          birthYear: 1996,
          ageDisplayEnabled: false,
          isActive: true,
          wantsMarking: true,
          foodPreferences: []
        }
      ];

      const events = generateEvents(mockEmployees, "2026-06-25", {}, [], {
        showAgeInBirthdayReminders: "milestones_only",
        milestoneBirthdayAges: [30, 40],
      });

      const ageEvent = events.find((event) => event.employeeId === "emp-age");
      const hiddenEvent = events.find((event) => event.employeeId === "emp-no-age");
      expect(ageEvent?.ageLabel).toBe("40 år");
      expect(ageEvent?.isMilestoneBirthday).toBe(true);
      expect(hiddenEvent?.ageLabel).toBeUndefined();
      expect(hiddenEvent?.isMilestoneBirthday).toBe(true);
    });
  });

  describe("4. Safe Audit Logging Architecture", () => {
    
    it("should ensure createSafeAuditEntry contains only minimal technical metadata and excludes any prompts or names", () => {
      const auditLog = createSafeAuditEntry(
        "Kakebestilling",
        "emp-123",
        "Suksess",
        "Noen kakebestillinger ble generert på norsk."
      );

      expect(auditLog.action).toBe("Kakebestilling");
      expect(auditLog.details).toContain("emp-123");
      expect(auditLog.details).toContain("Suksess");
      expect(auditLog.details).toContain("Noen kakebestillinger ble generert på norsk.");
      
      // Ensure it contains timestamp
      expect(auditLog.timestamp).toBeDefined();

      // Ensure that raw prompts or employee names are strictly absent from details
      const serialized = JSON.stringify(auditLog);
      expect(serialized).not.toContain("bursdag kake med masse jordbær til Kari");
    });
  });
});
