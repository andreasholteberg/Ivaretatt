import type { Employee, Organization } from "../types";

export const DEFAULT_AGE_DISPLAY_MODE = "never" as const;
export const DEFAULT_MILESTONE_BIRTHDAY_AGES = [30, 40, 50, 60] as const;

function isValidCalendarParts(month?: number, day?: number): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return false;
  const maxDay = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][Number(month) - 1];
  return Number(day) <= maxDay;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function birthdayDateInYear(year: number, month: number, day: number): Date {
  const adjustedDay = month === 2 && day === 29 && !isLeapYear(year) ? 28 : day;
  return new Date(Date.UTC(year, month - 1, adjustedDay, 12, 0, 0));
}

function parseUtcDate(date: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function normalizeMilestoneBirthdayAges(value?: number[] | readonly number[]): number[] {
  const ages = Array.isArray(value) ? value : [...DEFAULT_MILESTONE_BIRTHDAY_AGES];
  return [...new Set(
    ages
      .map((age) => Number(age))
      .filter((age) => Number.isInteger(age) && age >= 1 && age <= 120)
  )].slice(0, 20);
}

export function calculateAgeOnDate(
  birthYear: number | null | undefined,
  birthMonth: number | undefined,
  birthDay: number | undefined,
  targetDate: string
): number | undefined {
  const target = parseUtcDate(targetDate);
  if (!target) return undefined;
  if (!Number.isInteger(birthYear)) return undefined;
  const year = Number(birthYear);
  if (year < 1900 || year > target.getUTCFullYear()) return undefined;
  if (!isValidCalendarParts(birthMonth, birthDay)) return undefined;

  const month = Number(birthMonth);
  const day = Number(birthDay);
  let age = target.getUTCFullYear() - year;
  const birthdayThisYear = birthdayDateInYear(target.getUTCFullYear(), month, day);
  if (target.getTime() < birthdayThisYear.getTime()) age -= 1;
  return age >= 0 && age <= 120 ? age : undefined;
}

export function isMilestoneBirthday(age: number | undefined, organization?: Pick<Organization, "milestoneBirthdayAges">): boolean {
  if (!Number.isInteger(age)) return false;
  return normalizeMilestoneBirthdayAges(organization?.milestoneBirthdayAges).includes(Number(age));
}

export function getBirthdayAgeDisplay(
  employee: Pick<Employee, "birthYear" | "birthMonth" | "birthDay" | "ageDisplayEnabled">,
  organization: Pick<Organization, "showAgeInBirthdayReminders" | "milestoneBirthdayAges"> | undefined,
  eventDate: string
): { age?: number; ageLabel?: string; isMilestoneBirthday: boolean } {
  const age = calculateAgeOnDate(employee.birthYear, employee.birthMonth, employee.birthDay, eventDate);
  const milestone = isMilestoneBirthday(age, organization);
  const mode = organization?.showAgeInBirthdayReminders || DEFAULT_AGE_DISPLAY_MODE;
  const employeeAllowsAge = employee.ageDisplayEnabled === true;

  if (age === undefined || !employeeAllowsAge || mode === "never") {
    return { age, isMilestoneBirthday: milestone };
  }
  if (mode === "milestones_only" && !milestone) {
    return { age, isMilestoneBirthday: milestone };
  }

  return { age, ageLabel: `${age} år`, isMilestoneBirthday: milestone };
}
