/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Organization,
  Employee,
  FoodPreferenceType,
  FoodPreferenceLabels,
  CelebrationEvent,
  EventStatus,
  EventType,
  VendorSuggestion,
  AuditLog,
  CustomMilestone,
  CustomMilestoneCategoryLabels,
  DEFAULT_REMINDER_OFFSETS,
  SentReminder,
  HandledEventState,
  PersistedAppState,
} from "../types";
import { DEFAULT_MILESTONE_BIRTHDAY_AGES, getBirthdayAgeDisplay } from "./birthdayPrivacy";

// Base simulation date: June 23, 2026
export const BASE_SIMULATION_DATE = "2026-06-23";

const INITIAL_ORGANIZATION: Organization = {
  id: "org-1",
  name: "Innova Consult AS",
  address: "Storgata 12, 0155 Oslo",
  leaderEmail: "leder@innovaconsult.no",
  showAgeInBirthdayReminders: "never",
  milestoneBirthdayAges: [...DEFAULT_MILESTONE_BIRTHDAY_AGES],
};

const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: "emp-1",
    firstName: "Maria",
    lastName: "Hansen",
    email: "maria.hansen@innovaconsult.no",
    birthMonth: 6,
    birthDay: 25, // Birthday coming up (June 25)
    birthYear: 1996,
    ageDisplayEnabled: true,
    birthdayPriority: "important",
    startDate: "2023-01-15",
    isActive: true,
    wantsMarking: true,
    foodPreferences: [FoodPreferenceType.GLUTEN_FREE],
  },
  {
    id: "emp-2",
    firstName: "Lise",
    lastName: "Pedersen",
    email: "lise.pedersen@innovaconsult.no",
    birthMonth: 6,
    birthDay: 28, // Birthday coming up (June 28)
    birthYear: 1986,
    ageDisplayEnabled: true,
    birthdayPriority: "normal",
    startDate: "2021-06-01",
    isActive: true,
    wantsMarking: true,
    foodPreferences: [FoodPreferenceType.LACTOSE_FREE, FoodPreferenceType.NUT_FREE],
  },
  {
    id: "emp-3",
    firstName: "Amir",
    lastName: "Khan",
    email: "amir.khan@innovaconsult.no",
    birthMonth: 6,
    birthDay: 30, // Birthday coming up (June 30)
    birthdayPriority: "normal",
    startDate: "2019-07-01",
    isActive: true,
    wantsMarking: true,
    foodPreferences: [FoodPreferenceType.VEGETARIAN, FoodPreferenceType.GLUTEN_FREE],
  },
  {
    id: "emp-4",
    firstName: "Sarah",
    lastName: "Olsen",
    email: "sarah.olsen@innovaconsult.no",
    birthMonth: 8,
    birthDay: 15,
    birthdayPriority: "normal",
    startDate: "2021-06-26", // Anniversary coming up (June 26)
    isActive: true,
    wantsMarking: true,
    foodPreferences: [FoodPreferenceType.NO_FOOD_CELEBRATION],
  },
  {
    id: "emp-5",
    firstName: "Henrik",
    lastName: "Solberg",
    email: "henrik.solberg@innovaconsult.no",
    birthMonth: 7,
    birthDay: 3,
    birthdayPriority: "normal",
    startDate: "2025-06-23",
    isActive: true,
    wantsMarking: false, // Wants no marking
    foodPreferences: [],
  },
  {
    id: "emp-6",
    firstName: "Emma",
    lastName: "Vik",
    email: "emma.vik@innovaconsult.no",
    birthMonth: 6,
    birthDay: 24, // Birthday TOMORROW! (June 24)
    birthdayPriority: "normal",
    startDate: "2024-03-01",
    isActive: true,
    wantsMarking: true,
    foodPreferences: [FoodPreferenceType.DAIRY_FREE],
  },
  {
    id: "emp-7",
    firstName: "Jonas",
    lastName: "Berg",
    email: "jonas.berg@innovaconsult.no",
    birthMonth: 9,
    birthDay: 12,
    birthdayPriority: "normal",
    startDate: "2022-10-10",
    isActive: true,
    wantsMarking: true,
    foodPreferences: [FoodPreferenceType.VEGAN],
  },
  {
    id: "emp-8",
    firstName: "Kristin",
    lastName: "Nygård",
    email: "kristin.nygaard@innovaconsult.no",
    birthMonth: 10,
    birthDay: 5,
    birthdayPriority: "normal",
    startDate: "2024-05-15",
    isActive: true,
    wantsMarking: true,
    foodPreferences: [],
  },
];

export const INITIAL_VENDORS: VendorSuggestion[] = [
  // Bakeries
  {
    id: "vend-1",
    name: "Samson Bakeri Storgata",
    type: "Bakeri",
    distance: "120m",
    address: "Storgata 10, 0155 Oslo",
    phone: "22 33 44 55",
    website: "www.samson.no",
    rating: 4.5,
    openingHours: "07:00 - 18:00",
    note: "Svært lokalt bakeri med utvalg av deilige marsipankaker, kremkaker og tilpassede alternativer.",
  },
  {
    id: "vend-2",
    name: "Oslo Kakebakeri",
    type: "Bakeri",
    distance: "350m",
    address: "Møllergata 8, 0179 Oslo",
    phone: "22 44 55 66",
    website: "www.oslokakebakeri.no",
    rating: 4.8,
    openingHours: "08:00 - 16:30",
    note: "Konditori med fantastiske spesialkaker. Tilbyr både glutenfrie og laktosefrie alternativer ved forhåndsbestilling.",
  },
  {
    id: "vend-3",
    name: "Baker Hansen Grensen",
    type: "Bakeri",
    distance: "600m",
    address: "Grensen 12, 0159 Oslo",
    phone: "22 11 22 33",
    website: "www.bakerhansen.no",
    rating: 4.6,
    openingHours: "07:00 - 17:00",
    note: "Pioner innen tilpasset bakst. Stort utvalg av ferske glutenfrie, laktosefrie og veganske kaker hver dag.",
  },
  // Florists
  {
    id: "vend-4",
    name: "Floriss Storgata",
    type: "Blomster",
    distance: "90m",
    address: "Storgata 14, 0155 Oslo",
    phone: "99 88 77 66",
    website: "www.floriss.no/oslo",
    rating: 4.7,
    openingHours: "09:00 - 19:00",
    note: "Hurtig lokal blomsterlevering direkte til kontoret. Setter opp flotte buketter til bursdager og jubileer.",
  },
  {
    id: "vend-5",
    name: "Mester Grønn Torggata",
    type: "Blomster",
    distance: "450m",
    address: "Torggata 5, 0181 Oslo",
    phone: "815 44 444",
    website: "www.mestergronn.no",
    rating: 4.4,
    openingHours: "09:00 - 20:00",
    note: "Alltid friske og fargerike blomster til gode priser. Mulighet for faste bedriftsavtaler og fakturering.",
  },
  {
    id: "vend-6",
    name: "Blomsterfeen Atrium",
    type: "Blomster",
    distance: "800m",
    address: "Karl Johans gate 18, 0154 Oslo",
    phone: "22 99 88 11",
    website: "www.blomsterfeen.no",
    rating: 4.9,
    openingHours: "08:30 - 18:00",
    note: "Eksklusive og kreative dekorasjoner. Spesialister på merkedager og representasjonsgaver.",
  },
  // Gifts
  {
    id: "vend-7",
    name: "Norsk Designstudio",
    type: "Gave",
    distance: "300m",
    address: "Storgata 5, 0155 Oslo",
    phone: "22 55 88 99",
    website: "www.norskdesignstudio.no",
    rating: 4.6,
    openingHours: "10:00 - 18:00",
    note: "Lokalt design- og gaveutsalg med flotte kontorartikler, sjokolade, kaffe og gaveposer.",
  },
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: "log-1",
    timestamp: "2026-06-23T08:30:00Z",
    action: "System initialisert",
    details: "Appen ble startet og initialisert med 6 ansatte for Innova Consult AS.",
  },
];

export function createInitialDemoState(): PersistedAppState {
  return {
    organization: { ...INITIAL_ORGANIZATION },
    employees: INITIAL_EMPLOYEES.map((employee) => ({
      ...employee,
      organizationId: INITIAL_ORGANIZATION.id,
      ageDisplayEnabled: employee.ageDisplayEnabled === true,
      birthdayPriority: employee.birthdayPriority || "normal",
      foodCelebrationEnabled: employee.foodCelebrationEnabled !== false,
      foodPreferences: [...employee.foodPreferences],
    })),
    handledEventsMap: {},
    auditLogs: INITIAL_AUDIT_LOGS.map((entry) => ({ ...entry })),
    simulationDate: BASE_SIMULATION_DATE,
    customMilestones: [],
    sentReminders: [],
    eventChecklists: {},
  };
}

export function createEmptyProductionState(organizationId: string): PersistedAppState {
  return {
    organization: {
      id: organizationId,
      name: "Produksjonskonto ikke konfigurert",
      address: "",
      showAgeInBirthdayReminders: "never",
      milestoneBirthdayAges: [...DEFAULT_MILESTONE_BIRTHDAY_AGES],
    },
    employees: [],
    handledEventsMap: {},
    auditLogs: [],
    simulationDate: new Date().toISOString().slice(0, 10),
    customMilestones: [],
    sentReminders: [],
    eventChecklists: {},
  };
}

// Helper to compute difference in days
export function getDaysDiff(date1Str: string, date2Str: string): number {
  const d1 = new Date(date1Str);
  const d2 = new Date(date2Str);
  // Reset hours to avoid timezone/DST issues
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  const diffTime = d1.getTime() - d2.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

// Format Date nicely
export function formatDateNorwegian(dateStr: string): string {
  const d = new Date(dateStr);
  const months = [
    "januar",
    "februar",
    "mars",
    "april",
    "mai",
    "juni",
    "juli",
    "august",
    "september",
    "oktober",
    "november",
    "desember",
  ];
  return `${d.getDate()}. ${months[d.getMonth()]}`;
}

// Helper to check if a year is a leap year
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

// Helper to return a safe date, adjusting February 29th to February 28th in non-leap years
export function getSafeEventDate(year: number, month: number, day: number): { dateStr: string; adjusted: boolean } {
  if (month === 2 && day === 29 && !isLeapYear(year)) {
    return { dateStr: `${year}-02-28`, adjusted: true };
  }
  return { dateStr: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`, adjusted: false };
}

/**
 * Sensurering og vasking av tekst for å ivareta personvern (GDPR-sikring) før innsending til AI.
 * Stripper etternavn, sensitive diagnoser, allergibegreper og erstatter dem med nøytrale beskrivelser.
 */
export function privacyFilterForAI(text: string, employeeFirstName?: string, employeeLastName?: string): string {
  if (!text) return "";
  let cleaned = text;

  // 1. Fjern etternavn hvis det er oppgitt
  if (employeeLastName && employeeLastName.trim().length > 1) {
    const lastNameRegex = new RegExp(employeeLastName.trim(), "gi");
    cleaned = cleaned.replace(lastNameRegex, "");
  }

  // 2. Erstatt spesifikke personsensitive medisinske termer med nøytrale ord
  const sensitiveMap: [RegExp, string][] = [
    [/diagnose/gi, "kosthensyn"],
    [/allergi[a-z]*/gi, "kosthensyn"],
    [/intoleran[a-z]*/gi, "kostbehov"],
    [/cøliaki/gi, "glutenfritt kostbehov"],
    [/syk[a-z]*/gi, "hensyn"],
    [/lege[a-z]*/gi, "kontorleder"],
    [/medisin[a-z]*/gi, "mat"],
  ];

  sensitiveMap.forEach(([regex, replacement]) => {
    cleaned = cleaned.replace(regex, replacement);
  });

  // 3. Trim og rydde opp ekstra mellomrom
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  return cleaned;
}

export function parseAllowedFoodPreference(value: string): FoodPreferenceType | undefined {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return undefined;
  const forbiddenTerms = ["cøliaki", "allergi", "diagnose", "diabetes", "intoleranse", "sykdom", "medisin"];
  if (forbiddenTerms.some((term) => normalized.includes(term))) return undefined;

  const match = Object.entries(FoodPreferenceLabels).find(([key, label]) =>
    key.toLowerCase() === normalized || label.toLowerCase() === normalized
  );
  return match?.[0] as FoodPreferenceType | undefined;
}

function deriveEventStatus(daysRemaining: number, saved?: HandledEventState): EventStatus {
  if (saved) return saved.status;
  if (daysRemaining >= -5 && daysRemaining <= 14) return EventStatus.NEEDS_ACTION;
  if (daysRemaining < -5) return EventStatus.EXPIRED;
  return EventStatus.UPCOMING;
}

// Generate birthdays, anniversaries and leader-created milestones for the simulated date.
export function generateEvents(
  employees: Employee[],
  simDate: string,
  handledEventsMap: Record<string, HandledEventState> = {},
  customMilestones: CustomMilestone[] = [],
  organizationSettings?: Pick<Organization, "showAgeInBirthdayReminders" | "milestoneBirthdayAges">
): CelebrationEvent[] {
  const events: CelebrationEvent[] = [];
  const simYear = new Date(simDate).getFullYear();

  employees.forEach((emp) => {
    const celebrationEnabled = emp.wantsMarking !== false;
    if (!emp.isActive || !celebrationEnabled) return;

    // 1. Birthday Event. Birth year is never stored, and birthday is optional.
    if (emp.birthMonth && emp.birthDay) {
      const { dateStr: bDateSafe } = getSafeEventDate(simYear, emp.birthMonth, emp.birthDay);
      let bDateStr = bDateSafe;
      let bDaysDiff = getDaysDiff(bDateStr, simDate);

      // If it passed more than 30 days ago, consider it for next year so it remains useful,
      // but if it is nearby (within -5 days), show it as recently passed.
      if (bDaysDiff < -30) {
        const nextYear = simYear + 1;
        const { dateStr: bDateNext } = getSafeEventDate(nextYear, emp.birthMonth, emp.birthDay);
        bDateStr = bDateNext;
        bDaysDiff = getDaysDiff(bDateStr, simDate);
      }

      const bEventId = `evt-birthday-${emp.id}-${bDateStr}`;
      const bHandled = handledEventsMap[bEventId];
      const bStatus = deriveEventStatus(bDaysDiff, bHandled);
      const birthdayAge = getBirthdayAgeDisplay(emp, organizationSettings, bDateStr);

      if (bDaysDiff >= -5 && bDaysDiff <= 60) {
        events.push({
          id: bEventId,
          employeeId: emp.id,
          employeeFirstName: emp.firstName,
          employeeLastName: emp.lastName,
          type: EventType.BIRTHDAY,
          title: `${emp.firstName} ${emp.lastName}`,
          typeLabel: EventType.BIRTHDAY,
          reminderEventType: "birthday",
          reminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
          date: bDateStr,
          daysRemaining: bDaysDiff,
          status: bStatus,
          ageLabel: birthdayAge.ageLabel,
          isMilestoneBirthday: birthdayAge.isMilestoneBirthday,
          birthdayPriority: emp.birthdayPriority || "normal",
          foodRelevant: true,
          flowerRelevant: true,
          greetingRelevant: true,
          handledAt: bHandled?.handledAt,
          handledAction: bHandled?.handledAction,
        });
      }
    }

    // 2. Work Anniversary Event (if startDate exists)
    if (emp.startDate) {
      const startD = new Date(emp.startDate);
      const startMonth = startD.getMonth() + 1;
      const startDay = startD.getDate();
      const yearsWorked = simYear - startD.getFullYear();

      if (yearsWorked > 0) {
        const { dateStr: annDateSafe } = getSafeEventDate(simYear, startMonth, startDay);
        let annDateStr = annDateSafe;
        let annDaysDiff = getDaysDiff(annDateStr, simDate);

        if (annDaysDiff < -30) {
          const nextYear = simYear + 1;
          const { dateStr: annDateNext } = getSafeEventDate(nextYear, startMonth, startDay);
          annDateStr = annDateNext;
          annDaysDiff = getDaysDiff(annDateStr, simDate);
        }

        const annEventId = `evt-anniversary-${emp.id}-${annDateStr}`;
        const annHandled = handledEventsMap[annEventId];

        const annStatus = deriveEventStatus(annDaysDiff, annHandled);

        if (annDaysDiff >= -5 && annDaysDiff <= 60) {
          events.push({
            id: annEventId,
            employeeId: emp.id,
            employeeFirstName: emp.firstName,
            employeeLastName: emp.lastName,
            type: EventType.ANNIVERSARY,
            title: `${emp.firstName} ${emp.lastName}`,
            typeLabel: EventType.ANNIVERSARY,
            reminderEventType: "work_anniversary",
            reminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
            date: annDateStr,
            daysRemaining: annDaysDiff,
            status: annStatus,
            foodRelevant: true,
            flowerRelevant: true,
            greetingRelevant: true,
            handledAt: annHandled?.handledAt,
            handledAction: annHandled?.handledAction,
            notes: `${yearsWorked} år på kontoret!`,
          });
        }
      }
    }

    // 3. Custom Milestone Event (if customEventDate exists)
    if (emp.customEventDate && emp.customEventName) {
      const customD = new Date(emp.customEventDate);
      const customMonth = customD.getMonth() + 1;
      const customDay = customD.getDate();

      const { dateStr: custDateSafe } = getSafeEventDate(simYear, customMonth, customDay);
      let custDateStr = custDateSafe;
      let custDaysDiff = getDaysDiff(custDateStr, simDate);

      if (custDaysDiff < -30) {
        const nextYear = simYear + 1;
        const { dateStr: custDateNext } = getSafeEventDate(nextYear, customMonth, customDay);
        custDateStr = custDateNext;
        custDaysDiff = getDaysDiff(custDateStr, simDate);
      }

      const custEventId = `evt-custom-${emp.id}-${custDateStr}`;
      const custHandled = handledEventsMap[custEventId];

      const custStatus = deriveEventStatus(custDaysDiff, custHandled);

      if (custDaysDiff >= -5 && custDaysDiff <= 60) {
        events.push({
          id: custEventId,
          employeeId: emp.id,
          employeeFirstName: emp.firstName,
          employeeLastName: emp.lastName,
          type: EventType.CUSTOM,
          title: emp.customEventName,
          typeLabel: EventType.CUSTOM,
          reminderEventType: "custom_milestone",
          reminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
          date: custDateStr,
          daysRemaining: custDaysDiff,
          status: custStatus,
          foodRelevant: true,
          flowerRelevant: true,
          greetingRelevant: true,
          handledAt: custHandled?.handledAt,
          handledAction: custHandled?.handledAction,
          notes: emp.customEventName,
        });
      }
    }
  });

  customMilestones.forEach((milestone) => {
    if (!milestone.celebrationEnabled) return;

    const daysRemaining = getDaysDiff(milestone.date, simDate);
    if (daysRemaining < -5 || daysRemaining > 365) return;

    const eventId = `evt-custom-milestone-${milestone.id}-${milestone.date}`;
    const saved = handledEventsMap[eventId];
    const employee = milestone.employeeId
      ? employees.find((candidate) => candidate.id === milestone.employeeId)
      : undefined;
    const scopeLabel = milestone.scope === "organization"
      ? "Hele virksomheten"
      : milestone.scope === "team"
        ? milestone.teamName || "Team"
        : milestone.scope === "employee"
          ? employee ? `${employee.firstName} ${employee.lastName}` : "Ansatt"
          : "Annet";

    events.push({
      id: eventId,
      milestoneId: milestone.id,
      employeeId: employee?.id,
      employeeFirstName: employee?.firstName,
      employeeLastName: employee?.lastName,
      type: EventType.CUSTOM,
      title: milestone.title,
      typeLabel: CustomMilestoneCategoryLabels[milestone.category],
      reminderEventType: "custom_milestone",
      reminderOffsets: milestone.reminderOffsets.length > 0
        ? [...milestone.reminderOffsets]
        : [...DEFAULT_REMINDER_OFFSETS],
      date: milestone.date,
      daysRemaining,
      status: deriveEventStatus(daysRemaining, saved),
      scopeLabel,
      foodRelevant: milestone.foodRelevant,
      flowerRelevant: milestone.flowerRelevant,
      greetingRelevant: milestone.greetingRelevant,
      handledAt: saved?.handledAt,
      handledAction: saved?.handledAction,
    });
  });

  // Sort events: closest days remaining first, handled/expired last
  return events.sort((a, b) => {
    // Handled goes to the bottom
    const aIsHandled = a.status === EventStatus.HANDLED || a.status === EventStatus.SKIPPED;
    const bIsHandled = b.status === EventStatus.HANDLED || b.status === EventStatus.SKIPPED;
    if (aIsHandled && !bIsHandled) return 1;
    if (!aIsHandled && bIsHandled) return -1;

    return a.daysRemaining - b.daysRemaining;
  });
}

// Calculate team aggregated food preferences (anonymized!)
export function getAggregatedFoodPreferences(employees: Employee[]): Record<FoodPreferenceType, number> {
  const summary: Record<FoodPreferenceType, number> = {
    [FoodPreferenceType.GLUTEN_FREE]: 0,
    [FoodPreferenceType.DAIRY_FREE]: 0,
    [FoodPreferenceType.LACTOSE_FREE]: 0,
    [FoodPreferenceType.NUT_FREE]: 0,
    [FoodPreferenceType.VEGETARIAN]: 0,
    [FoodPreferenceType.VEGAN]: 0,
    [FoodPreferenceType.NO_FOOD_CELEBRATION]: 0,
  };

  // Only aggregate active employees who wants to participate in food markings
  employees.forEach((emp) => {
    if (!emp.isActive) return;
    const celebrationEnabled = emp.wantsMarking !== false;
    if (!celebrationEnabled) return;
    if (emp.foodCelebrationEnabled === false) return;

    emp.foodPreferences.forEach((pref) => {
      if (summary[pref] !== undefined) {
        summary[pref]++;
      }
    });
  });

  return summary;
}

export interface GreetingPayload {
  firstName: string;
  eventType: string;
  tone: string;
  ageLabel?: string;
  isMilestoneBirthday?: boolean;
}

export interface CakePayload {
  eventType: string;
  peopleCount: number;
  foodRequirements: {
    glutenFree: number;
    dairyFree: number;
    lactoseFree: number;
    nutFree: number;
    vegetarian: number;
    vegan: number;
    noFoodCelebration: number;
  };
}

export interface FlowerPayload {
  eventType: string;
  budgetLevel: string;
  deliveryContext: string;
}

function sanitizeAgeLabel(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return /^\d{1,3} år$/.test(trimmed) ? trimmed : undefined;
}

export function buildAllowedAIPayload(type: "greeting", data: { firstName: string; eventType: string; tone: string; ageLabel?: string; isMilestoneBirthday?: boolean }): GreetingPayload;
export function buildAllowedAIPayload(type: "cake", data: { eventType: string; peopleCount: number; employees: Employee[] }): CakePayload;
export function buildAllowedAIPayload(type: "flower", data: { eventType: string; budgetLevel: string; deliveryContext: string }): FlowerPayload;
export function buildAllowedAIPayload(type: "greeting" | "cake" | "flower", data: any): any {
  if (type === "greeting") {
    const ageLabel = sanitizeAgeLabel(data.ageLabel);
    return {
      firstName: (data.firstName || "").split(" ")[0], // strictly ensure only first name is used
      eventType: data.eventType || "birthday",
      tone: data.tone || "warm",
      ...(ageLabel ? { ageLabel } : {}),
      ...(data.isMilestoneBirthday === true ? { isMilestoneBirthday: true } : {}),
    };
  }
  if (type === "cake") {
    const requirements = {
      glutenFree: 0,
      dairyFree: 0,
      lactoseFree: 0,
      nutFree: 0,
      vegetarian: 0,
      vegan: 0,
      noFoodCelebration: 0,
    };

    if (data.employees && Array.isArray(data.employees)) {
      data.employees.forEach((emp: Employee) => {
        if (!emp.isActive) return;
        const celebrationEnabled = emp.wantsMarking !== false;
        if (!celebrationEnabled) return;
        if (emp.foodCelebrationEnabled === false) return;
        
        emp.foodPreferences.forEach((pref) => {
          if (pref === FoodPreferenceType.GLUTEN_FREE) requirements.glutenFree++;
          if (pref === FoodPreferenceType.DAIRY_FREE) requirements.dairyFree++;
          if (pref === FoodPreferenceType.LACTOSE_FREE) requirements.lactoseFree++;
          if (pref === FoodPreferenceType.NUT_FREE) requirements.nutFree++;
          if (pref === FoodPreferenceType.VEGETARIAN) requirements.vegetarian++;
          if (pref === FoodPreferenceType.VEGAN) requirements.vegan++;
          if (pref === FoodPreferenceType.NO_FOOD_CELEBRATION) requirements.noFoodCelebration++;
        });
      });
    }

    return {
      eventType: data.eventType || "birthday",
      peopleCount: data.peopleCount || 10,
      foodRequirements: requirements,
    };
  }
  if (type === "flower") {
    return {
      eventType: data.eventType || "birthday",
      budgetLevel: data.budgetLevel || "medium",
      deliveryContext: data.deliveryContext || "workplace",
    };
  }
  return null;
}

// Generate safe audit log helper (GDPR-compliant, minimal technical log)
export function createSafeAuditEntry(
  actionType: string,
  objectId: string,
  status: string,
  shortSystemText: string
): AuditLog {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    action: actionType,
    details: `Bruker: leder-1 | Objekt: ${objectId} | Status: ${status} | System: ${shortSystemText}`,
  };
}

export function createMilestoneAuditEntry(
  actionType: string,
  milestone: Pick<CustomMilestone, "id" | "category">,
  status: string
): AuditLog {
  return createSafeAuditEntry(
    actionType,
    milestone.id,
    status,
    `Teknisk hendelse for merkedagskategori ${milestone.category}.`
  );
}

export function createCsvImportAuditEntry(successCount: number): AuditLog {
  return createSafeAuditEntry(
    "CSV-import",
    "csv-import",
    "Suksess",
    `${Math.max(0, Math.floor(successCount))} ansatte ble importert. Rå CSV ble ikke lagret.`
  );
}

// Generate audit log helper (legacy/safe wrapper delegating to safe entry)
export function createLog(action: string, details: string): AuditLog {
  return createSafeAuditEntry(action, "system", "Suksess", "Generell systemaktivitet registrert.");
}
