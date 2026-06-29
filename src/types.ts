/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Organization {
  id: string;
  name: string;
  address: string;
  leaderEmail?: string;
  showAgeInBirthdayReminders?: AgeDisplayMode;
  milestoneBirthdayAges?: number[];
  defaultGreetingTone?: string;
}

export type AppMode = "demo" | "production";
export type AgeDisplayMode = "never" | "milestones_only" | "always_when_available";
export type BirthdayPriority = "normal" | "important";

// Delt liste over tonefall for hilsener (firmastemme i Innstillinger + standard i ActionModal).
export const GREETING_TONES: string[] = ["Varm og profesjonell", "Munter og sprudlende", "Kort og formell"];

export interface OrganizationLocation {
  id: string;
  organizationId: string;
  name: string;
  address: string;
  isPrimary: boolean;
}

export interface AppUser {
  id: string;
  email: string;
  organizationId: string;
  role: "owner" | "leader";
}

export const DEFAULT_REMINDER_OFFSETS = [14, 7, 1, 0] as const;

export type ReminderOffset = (typeof DEFAULT_REMINDER_OFFSETS)[number];

export type CustomMilestoneCategory =
  | "product_launch"
  | "project_milestone"
  | "internal_celebration"
  | "first_day"
  | "farewell"
  | "team_day"
  | "course_day"
  | "custom";

export type CustomMilestoneScope = "organization" | "team" | "employee" | "custom";

export const CustomMilestoneCategoryLabels: Record<CustomMilestoneCategory, string> = {
  product_launch: "Produktlansering",
  project_milestone: "Prosjektmilepæl",
  internal_celebration: "Intern markering",
  first_day: "Første arbeidsdag",
  farewell: "Avslutning",
  team_day: "Teamdag",
  course_day: "Kursdag",
  custom: "Egendefinert",
};

export interface CustomMilestone {
  id: string;
  organizationId: string;
  title: string;
  description?: string;
  date: string;
  category: CustomMilestoneCategory;
  scope: CustomMilestoneScope;
  employeeId?: string;
  teamName?: string;
  createdByUserId?: string;
  celebrationEnabled: boolean;
  foodRelevant: boolean;
  flowerRelevant: boolean;
  greetingRelevant: boolean;
  reminderOffsets: number[];
  status: "upcoming" | "needs_action" | "handled" | "skipped" | "expired";
  createdAt: string;
  updatedAt: string;
}

export type ReminderEventType = "birthday" | "work_anniversary" | "custom_milestone";

export interface SentReminder {
  id: string;
  eventId: string;
  eventType: ReminderEventType;
  offsetDays: number;
  sentAt: string;
  recipientEmail: string;
  status: "sent" | "failed" | "simulated";
}

export interface ReminderCheckResult {
  sent: number;
  simulated: number;
  alreadySent: number;
  failed: number;
  reminders: SentReminder[];
}

export enum FoodPreferenceType {
  GLUTEN_FREE = "glutenFree",
  DAIRY_FREE = "dairyFree",
  LACTOSE_FREE = "lactoseFree",
  NUT_FREE = "nutFree",
  VEGETARIAN = "vegetarian",
  VEGAN = "vegan",
  NO_FOOD_CELEBRATION = "noFoodCelebration"
}

export const FoodPreferenceLabels: Record<FoodPreferenceType, string> = {
  [FoodPreferenceType.GLUTEN_FREE]: "Glutenfritt",
  [FoodPreferenceType.DAIRY_FREE]: "Melkefritt",
  [FoodPreferenceType.LACTOSE_FREE]: "Laktosefritt",
  [FoodPreferenceType.NUT_FREE]: "Nøttefritt",
  [FoodPreferenceType.VEGETARIAN]: "Vegetar",
  [FoodPreferenceType.VEGAN]: "Vegansk",
  [FoodPreferenceType.NO_FOOD_CELEBRATION]: "Ønsker ikke matmarkering"
};

export enum EventStatus {
  UPCOMING = "Upcoming",
  NEEDS_ACTION = "Needs action",
  HANDLED = "Handled",
  SKIPPED = "Skipped",
  SNOOZED = "Snoozed",
  EXPIRED = "Expired"
}

export enum EventType {
  BIRTHDAY = "Bursdag",
  ANNIVERSARY = "Arbeidsjubileum",
  CUSTOM = "Egendefinert merkedag"
}

export interface Employee {
  id: string;
  organizationId?: string;
  firstName: string;
  lastName: string;
  email?: string;
  birthMonth?: number; // 1-12; omitted when the employee has not shared a birthday
  birthDay?: number; // 1-31; omitted when the employee has not shared a birthday
  birthYear?: number | null; // Optional; used only to calculate age at runtime when allowed
  ageDisplayEnabled?: boolean; // Employee-level permission for showing calculated age in leader reminders
  birthdayPriority?: BirthdayPriority; // Manual signal for birthdays that need extra attention
  startDate?: string; // YYYY-MM-DD
  customEventDate?: string; // YYYY-MM-DD (annually recurring)
  customEventName?: string;
  isActive: boolean;
  wantsMarking: boolean; // default true. If false, CelebrationEvent is not generated
  foodCelebrationEnabled?: boolean;
  foodPreferences: FoodPreferenceType[]; // list of diet preferences
}

export interface CelebrationEvent {
  id: string;
  employeeId?: string;
  employeeFirstName?: string;
  employeeLastName?: string;
  type: EventType;
  title: string;
  typeLabel: string;
  reminderEventType: ReminderEventType;
  reminderOffsets: number[];
  date: string; // YYYY-MM-DD of the target celebration instance
  daysRemaining: number;
  status: EventStatus;
  ageLabel?: string; // Calculated at runtime, e.g. "50 år"; never a stored age
  isMilestoneBirthday?: boolean;
  birthdayPriority?: BirthdayPriority;
  milestoneId?: string;
  scopeLabel?: string;
  foodRelevant: boolean;
  flowerRelevant: boolean;
  greetingRelevant: boolean;
  handledAt?: string;
  handledAction?: string; // "Kake", "Blomster", "Gave", "Personlig hilsen"
  notes?: string;
}

export interface FoodSummary {
  glutenFree: number;
  dairyFree: number;
  lactoseFree: number;
  nutFree: number;
  vegetarian: number;
  vegan: number;
  noFoodCelebration: number;
}

export interface LeaderReminderEmailInput {
  recipientEmail: string;
  eventTitle: string;
  eventTypeLabel: string;
  eventDate: string;
  daysUntil: number;
  ageLabel?: string;
  isMilestoneBirthday?: boolean;
  birthdayPriority?: BirthdayPriority;
  actionUrl?: string;
  foodSummary?: FoodSummary;
}

export interface VendorSuggestion {
  id: string;
  name: string;
  type: "Bakeri" | "Blomster" | "Gave";
  distance: string;
  address: string;
  phone?: string;
  website?: string;
  openingHours?: string;
  note?: string;
  rating?: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  details: string;
}

export interface HandledEventState {
  status: EventStatus;
  handledAction?: string;
  handledAt?: string;
}

export interface EventChecklist {
  greeting?: boolean;
  food?: boolean;
  dietary?: boolean;
  flowers?: boolean;
  assignedTo?: string;
}

export interface PersistedAppState {
  organization: Organization;
  employees: Employee[];
  handledEventsMap: Record<string, HandledEventState>;
  auditLogs: AuditLog[];
  simulationDate: string;
  customMilestones: CustomMilestone[];
  sentReminders: SentReminder[];
  eventChecklists?: Record<string, EventChecklist>;
}

export interface StorageStatus {
  mode: AppMode;
  kind: "local-demo" | "database";
  configured: boolean;
  label: string;
}
