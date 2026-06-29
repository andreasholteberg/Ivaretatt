import { describe, expect, it } from "vitest";
import { Employee, Organization } from "../types";
import {
  calculateAgeOnDate,
  getBirthdayAgeDisplay,
  isMilestoneBirthday,
  normalizeMilestoneBirthdayAges,
} from "./birthdayPrivacy";

const employee: Pick<Employee, "birthYear" | "birthMonth" | "birthDay" | "ageDisplayEnabled"> = {
  birthYear: 1990,
  birthMonth: 6,
  birthDay: 25,
  ageDisplayEnabled: true,
};

const organization: Pick<Organization, "showAgeInBirthdayReminders" | "milestoneBirthdayAges"> = {
  showAgeInBirthdayReminders: "always_when_available",
  milestoneBirthdayAges: [30, 40, 50, 60],
};

describe("birthday age privacy helpers", () => {
  it("calculates age before, on and after birthday", () => {
    expect(calculateAgeOnDate(1990, 6, 25, "2026-06-24")).toBe(35);
    expect(calculateAgeOnDate(1990, 6, 25, "2026-06-25")).toBe(36);
    expect(calculateAgeOnDate(1990, 6, 25, "2026-06-26")).toBe(36);
  });

  it("handles February 29 birthdays in leap and non-leap years", () => {
    expect(calculateAgeOnDate(1992, 2, 29, "2026-02-27")).toBe(33);
    expect(calculateAgeOnDate(1992, 2, 29, "2026-02-28")).toBe(34);
    expect(calculateAgeOnDate(1992, 2, 29, "2028-02-29")).toBe(36);
  });

  it("does not produce an age label without a birth year", () => {
    expect(getBirthdayAgeDisplay({ ...employee, birthYear: undefined }, organization, "2026-06-25")).toEqual({
      age: undefined,
      isMilestoneBirthday: false,
    });
  });

  it("defaults to never showing age even when birth year exists", () => {
    expect(getBirthdayAgeDisplay(employee, undefined, "2026-06-25")).toEqual({
      age: 36,
      isMilestoneBirthday: false,
    });
  });

  it("requires the employee-level age display setting", () => {
    const result = getBirthdayAgeDisplay({ ...employee, ageDisplayEnabled: false }, organization, "2026-06-25");
    expect(result.age).toBe(36);
    expect(result.ageLabel).toBeUndefined();
  });

  it("shows age when organization and employee settings allow it", () => {
    expect(getBirthdayAgeDisplay(employee, organization, "2026-06-25")).toMatchObject({
      age: 36,
      ageLabel: "36 år",
      isMilestoneBirthday: false,
    });
  });

  it("shows age only for configured milestone birthdays in milestones-only mode", () => {
    const milestoneOrg = { showAgeInBirthdayReminders: "milestones_only" as const, milestoneBirthdayAges: [36] };
    expect(getBirthdayAgeDisplay(employee, milestoneOrg, "2026-06-25")).toMatchObject({
      ageLabel: "36 år",
      isMilestoneBirthday: true,
    });
    expect(getBirthdayAgeDisplay(employee, { ...milestoneOrg, milestoneBirthdayAges: [40] }, "2026-06-25").ageLabel).toBeUndefined();
  });

  it("normalizes milestone ages and rejects impossible values", () => {
    expect(normalizeMilestoneBirthdayAges([50, 40, 40, 0, 121, 30.5, 30])).toEqual([50, 40, 30]);
    expect(isMilestoneBirthday(50, { milestoneBirthdayAges: [50] })).toBe(true);
  });
});
