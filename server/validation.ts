import {
  BirthdayPriority,
  CustomMilestoneCategory,
  CustomMilestoneScope,
  DEFAULT_REMINDER_OFFSETS,
  FoodPreferenceType,
} from "../src/types";

const FOOD_ALLOWLIST = new Set<string>(Object.values(FoodPreferenceType));
const BIRTHDAY_PRIORITY_ALLOWLIST = new Set<BirthdayPriority>(["normal", "important"]);
const CATEGORY_ALLOWLIST = new Set<CustomMilestoneCategory>([
  "product_launch", "project_milestone", "internal_celebration", "first_day",
  "farewell", "team_day", "course_day", "custom",
]);
const SCOPE_ALLOWLIST = new Set<CustomMilestoneScope>(["organization", "team", "employee", "custom"]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SENSITIVE_STATE_KEY_PATTERNS = [
  "diagnos",
  "health",
  "helse",
  "medical",
  "medisin",
  "sykdom",
  "allergi",
  "notes",
  "notat",
  "description",
];

export class ValidationError extends Error {
  readonly status = 400;
}

function assertObject(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("Forespørselen må være et objekt.");
  }
}

function rejectUnknownKeys(value: Record<string, unknown>, allowed: Set<string>): void {
  const unknown = Object.keys(value).find((key) => !allowed.has(key));
  if (unknown) throw new ValidationError(`Feltet '${unknown}' er ikke tillatt.`);
}

export function rejectSensitiveFieldsDeep(value: unknown): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach(rejectSensitiveFieldsDeep);
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    const normalized = key.toLowerCase();
    if (SENSITIVE_STATE_KEY_PATTERNS.some((pattern) => normalized.includes(pattern))) {
      throw new ValidationError(`Feltet '${key}' er ikke tillatt.`);
    }
    rejectSensitiveFieldsDeep(nested);
  }
}

function optionalString(value: unknown, maxLength: number): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string" || value.trim().length > maxLength) throw new ValidationError("Et tekstfelt er ugyldig.");
  return value.trim();
}

function requiredString(value: unknown, maxLength: number, label: string): string {
  const parsed = optionalString(value, maxLength);
  if (!parsed) throw new ValidationError(`${label} er påkrevd.`);
  return parsed;
}

function optionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") throw new ValidationError("Et ja/nei-felt er ugyldig.");
  return value;
}

export function validateUuid(value: string, label = "ID"): string {
  if (!UUID_PATTERN.test(value)) throw new ValidationError(`${label} er ugyldig.`);
  return value;
}

export function validateFoodPreferences(value: unknown): FoodPreferenceType[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new ValidationError("Kosthensyn må være en liste.");
  const preferences = value.map((entry) => {
    if (typeof entry !== "string" || !FOOD_ALLOWLIST.has(entry)) {
      throw new ValidationError("Et ukjent kosthensyn ble avvist.");
    }
    return entry as FoodPreferenceType;
  });
  return [...new Set(preferences)];
}

export function validateEmployeeInput(value: unknown, partial = false) {
  assertObject(value);
  rejectUnknownKeys(value, new Set([
    "firstName", "lastName", "email", "birthMonth", "birthDay", "birthYear", "ageDisplayEnabled", "birthdayPriority", "startDate",
    "isActive", "wantsMarking", "foodCelebrationEnabled", "foodPreferences",
  ]));
  const result: Record<string, unknown> = {};

  if (!partial || value.firstName !== undefined) result.firstName = requiredString(value.firstName, 100, "Fornavn");
  if (!partial || value.lastName !== undefined) result.lastName = requiredString(value.lastName, 100, "Etternavn");
  if (value.email !== undefined) {
    const email = optionalString(value.email, 320);
    if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new ValidationError("E-postadressen er ugyldig.");
    result.email = email;
  }
  if (!partial || value.birthMonth !== undefined) {
    if (!Number.isInteger(value.birthMonth) || Number(value.birthMonth) < 1 || Number(value.birthMonth) > 12) throw new ValidationError("Fødselsmåned er ugyldig.");
    result.birthMonth = Number(value.birthMonth);
  }
  if (!partial || value.birthDay !== undefined) {
    if (!Number.isInteger(value.birthDay) || Number(value.birthDay) < 1 || Number(value.birthDay) > 31) throw new ValidationError("Fødselsdag er ugyldig.");
    result.birthDay = Number(value.birthDay);
  }
  if (typeof result.birthMonth === "number" && typeof result.birthDay === "number") {
    const maxDay = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][result.birthMonth - 1];
    if (result.birthDay > maxDay) throw new ValidationError("Fødselsdato er ugyldig for valgt måned.");
  }
  if (value.birthYear !== undefined) {
    if (value.birthYear === null || value.birthYear === "") {
      result.birthYear = undefined;
    } else {
      const year = Number(value.birthYear);
      if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) throw new ValidationError("Fødselsår er ugyldig.");
      result.birthYear = year;
    }
  }
  if (value.birthdayPriority !== undefined) {
    if (typeof value.birthdayPriority !== "string" || !BIRTHDAY_PRIORITY_ALLOWLIST.has(value.birthdayPriority as BirthdayPriority)) throw new ValidationError("Bursdagsprioritet er ugyldig.");
    result.birthdayPriority = value.birthdayPriority;
  }
  if (value.startDate !== undefined) {
    const date = optionalString(value.startDate, 10);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ValidationError("Startdato er ugyldig.");
    result.startDate = date;
  }
  for (const field of ["isActive", "wantsMarking", "foodCelebrationEnabled", "ageDisplayEnabled"] as const) {
    const parsed = optionalBoolean(value[field]);
    if (parsed !== undefined) result[field] = parsed;
  }
  if (value.foodPreferences !== undefined) result.foodPreferences = validateFoodPreferences(value.foodPreferences);
  return result;
}

export function validateCustomMilestoneInput(value: unknown, partial = false) {
  assertObject(value);
  rejectUnknownKeys(value, new Set([
    "title", "date", "category", "scope", "employeeId", "teamName",
    "celebrationEnabled", "foodRelevant", "flowerRelevant", "greetingRelevant", "reminderOffsets", "status",
  ]));
  const result: Record<string, unknown> = {};
  if (!partial || value.title !== undefined) result.title = requiredString(value.title, 160, "Tittel");
  if (!partial || value.date !== undefined) {
    const date = requiredString(value.date, 10, "Dato");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ValidationError("Dato er ugyldig.");
    const [dy, dm, dd] = date.split("-").map(Number);
    const leap = dy % 4 === 0 && (dy % 100 !== 0 || dy % 400 === 0);
    const maxDay = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][dm - 1];
    if (dm < 1 || dm > 12 || dd < 1 || dd > maxDay) throw new ValidationError("Dato er ugyldig.");
    result.date = date;
  }
  if (!partial || value.category !== undefined) {
    if (typeof value.category !== "string" || !CATEGORY_ALLOWLIST.has(value.category as CustomMilestoneCategory)) throw new ValidationError("Kategori er ugyldig.");
    result.category = value.category;
  }
  if (!partial || value.scope !== undefined) {
    if (typeof value.scope !== "string" || !SCOPE_ALLOWLIST.has(value.scope as CustomMilestoneScope)) throw new ValidationError("Omfang er ugyldig.");
    result.scope = value.scope;
  }
  if (value.employeeId !== undefined) result.employeeId = value.employeeId ? validateUuid(String(value.employeeId), "Ansatt-ID") : undefined;
  if (value.teamName !== undefined) result.teamName = optionalString(value.teamName, 160);
  for (const field of ["celebrationEnabled", "foodRelevant", "flowerRelevant", "greetingRelevant"] as const) {
    const parsed = optionalBoolean(value[field]);
    if (parsed !== undefined) result[field] = parsed;
  }
  if (value.reminderOffsets !== undefined) {
    if (!Array.isArray(value.reminderOffsets) || value.reminderOffsets.some((offset) => !DEFAULT_REMINDER_OFFSETS.includes(offset as 0 | 1 | 7 | 14))) {
      throw new ValidationError("Varslingstidspunktene er ugyldige.");
    }
    result.reminderOffsets = [...new Set(value.reminderOffsets)];
  }
  if (value.status !== undefined) {
    if (!['upcoming', 'needs_action', 'handled', 'skipped', 'expired'].includes(String(value.status))) throw new ValidationError("Status er ugyldig.");
    result.status = value.status;
  }
  return result;
}
