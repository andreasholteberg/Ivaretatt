import { describe, expect, it } from "vitest";
import { rejectSensitiveFieldsDeep, ValidationError, validateCustomMilestoneInput, validateEmployeeInput, validateFoodPreferences, validateUuid } from "./validation";

describe("storage input validation", () => {
  it("accepts a minimal employee", () => {
    expect(validateEmployeeInput({
      firstName: "Ada",
      lastName: "Lovelace",
      birthMonth: 12,
      birthDay: 10,
      birthYear: 1986,
      ageDisplayEnabled: true,
      birthdayPriority: "important",
    })).toMatchObject({
      firstName: "Ada",
      lastName: "Lovelace",
      birthMonth: 12,
      birthDay: 10,
      birthYear: 1986,
      ageDisplayEnabled: true,
      birthdayPriority: "important",
    });
  });

  it("rejects invalid birth year and birthday priority", () => {
    expect(() => validateEmployeeInput({ firstName: "Ada", lastName: "Lovelace", birthMonth: 12, birthDay: 10, birthYear: 1800 }))
      .toThrow(ValidationError);
    expect(() => validateEmployeeInput({ firstName: "Ada", lastName: "Lovelace", birthMonth: 12, birthDay: 10, birthdayPriority: "vip" }))
      .toThrow(ValidationError);
  });

  it("rejects unknown and sensitive employee fields", () => {
    expect(() => validateEmployeeInput({ firstName: "A", lastName: "B", birthMonth: 1, birthDay: 2, diagnosis: "x" }))
      .toThrow(ValidationError);
  });

  it("rejects arbitrary food preferences", () => {
    expect(() => validateFoodPreferences(["glutenFree", "medical-note"])).toThrow(ValidationError);
  });

  it("rejects invalid UUID route parameters", () => {
    expect(() => validateUuid("employee-1")).toThrow(ValidationError);
  });

  it("accepts an allowlisted custom milestone", () => {
    expect(validateCustomMilestoneInput({
      title: "Lansering", date: "2026-07-01", category: "product_launch", scope: "organization",
    })).toMatchObject({ category: "product_launch", scope: "organization" });
  });

  it("rejects custom milestone descriptions from the API", () => {
    expect(() => validateCustomMilestoneInput({
      title: "Dag", date: "2026-07-01", category: "custom", scope: "custom", description: "fritekst",
    })).toThrow(ValidationError);
  });

  it("rejects sensitive free-text fields in full state payloads", () => {
    expect(() => rejectSensitiveFieldsDeep({
      organization: { id: "org-1" },
      customMilestones: [{ id: "milestone-1", description: "privat notat" }],
    })).toThrow(ValidationError);
    expect(() => rejectSensitiveFieldsDeep({
      employees: [{ firstName: "Ada", diagnosis: "skal aldri lagres" }],
    })).toThrow(ValidationError);
  });

  it("rejects impossible calendar birthdays (e.g. 31 February)", () => {
    expect(() => validateEmployeeInput({ firstName: "A", lastName: "B", birthMonth: 2, birthDay: 31 }))
      .toThrow(ValidationError);
    expect(validateEmployeeInput({ firstName: "A", lastName: "B", birthMonth: 2, birthDay: 29 }))
      .toMatchObject({ birthMonth: 2, birthDay: 29 });
  });

  it("rejects impossible custom milestone dates", () => {
    expect(() => validateCustomMilestoneInput({ title: "X", date: "2026-02-31", category: "custom", scope: "custom" }))
      .toThrow(ValidationError);
    expect(validateCustomMilestoneInput({ title: "X", date: "2026-02-28", category: "custom", scope: "custom" }))
      .toMatchObject({ date: "2026-02-28" });
  });
});
