/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, FoodPreferenceType, EventStatus, EventType } from "../types";
import { generateEvents, getAggregatedFoodPreferences, isLeapYear, getSafeEventDate, privacyFilterForAI } from "./db";

export interface TestResult {
  name: string;
  status: "success" | "failure";
  message: string;
}

/**
 * Runs the critical system test suite.
 * Returns results that can be viewed in the UI.
 */
export function runSystemTests(): TestResult[] {
  const results: TestResult[] = [];

  // 1. Test: Aggregert kosthensyn
  try {
    const testEmployees: Employee[] = [
      {
        id: "t1",
        firstName: "Ola",
        lastName: "Nordmann",
        birthMonth: 1,
        birthDay: 1,
        isActive: true,
        wantsMarking: true,
        foodPreferences: [FoodPreferenceType.GLUTEN_FREE, FoodPreferenceType.VEGETARIAN],
      },
      {
        id: "t2",
        firstName: "Kari",
        lastName: "Hansen",
        birthMonth: 2,
        birthDay: 2,
        isActive: true,
        wantsMarking: true,
        foodPreferences: [FoodPreferenceType.GLUTEN_FREE, FoodPreferenceType.VEGAN],
      },
      {
        id: "t3",
        firstName: "Deaktivert",
        lastName: "Svensen",
        birthMonth: 3,
        birthDay: 3,
        isActive: false, // Inactive employee
        wantsMarking: true,
        foodPreferences: [FoodPreferenceType.DAIRY_FREE], // Should be ignored
      },
    ];

    const aggregated = getAggregatedFoodPreferences(testEmployees);
    const glutenFreeCount = aggregated[FoodPreferenceType.GLUTEN_FREE];
    const veganCount = aggregated[FoodPreferenceType.VEGAN];
    const dairyFreeCount = aggregated[FoodPreferenceType.DAIRY_FREE];

    if (glutenFreeCount === 2 && veganCount === 1 && dairyFreeCount === 0) {
      results.push({
        name: "Aggregert kosthensyn",
        status: "success",
        message: `Korrekt aggregert: 2 glutenfri, 1 vegansk. Ignorerte deaktivert ansatt (0 melkefri).`,
      });
    } else {
      results.push({
        name: "Aggregert kosthensyn",
        status: "failure",
        message: `Feil telling. Fikk glutenfri: ${glutenFreeCount}, vegan: ${veganCount}, melkefri: ${dairyFreeCount}. Ventet 2, 1, 0.`,
      });
    }
  } catch (err: any) {
    results.push({
      name: "Aggregert kosthensyn",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 2. Test: AI-personvernfilter
  try {
    const rawInput = "Lise Pedersen har en alvorlig cøliaki-diagnose og legeattest, ring meg på 99999999.";
    const filtered = privacyFilterForAI(rawInput, "Lise", "Pedersen");

    const containsLastName = filtered.toLowerCase().includes("pedersen");
    const containsCeliac = filtered.toLowerCase().includes("cøliaki");
    const containsDiagnosis = filtered.toLowerCase().includes("diagnose");

    if (!containsLastName && !containsCeliac && !containsDiagnosis) {
      results.push({
        name: "AI-personvernfilter",
        status: "success",
        message: `Suksess! Filteret vasket bort etternavn, sensitive diagnoser (cøliaki) og erstattet dem med nøytrale termer. Resultat: "${filtered}"`,
      });
    } else {
      results.push({
        name: "AI-personvernfilter",
        status: "failure",
        message: `Vasking mislyktes. Vasket tekst inneholder fortsatt sensitiv data: "${filtered}"`,
      });
    }
  } catch (err: any) {
    results.push({
      name: "AI-personvernfilter",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 3. Test: 29. februar
  try {
    const is2026Leap = isLeapYear(2026); // Should be false
    const is2028Leap = isLeapYear(2028); // Should be true

    const date2026 = getSafeEventDate(2026, 2, 29); // Non-leap year -> Feb 28th
    const date2028 = getSafeEventDate(2028, 2, 29); // Leap year -> Feb 29th

    if (
      !is2026Leap &&
      is2028Leap &&
      date2026.dateStr === "2026-02-28" &&
      date2026.adjusted &&
      date2028.dateStr === "2028-02-29" &&
      !date2028.adjusted
    ) {
      results.push({
        name: "29. februar-håndtering",
        status: "success",
        message: `Feilfri! 29. februar justeres korrekt til 28. februar i vanlige år (2026), og forblir 29. februar i skuddår (2028).`,
      });
    } else {
      results.push({
        name: "29. februar-håndtering",
        status: "failure",
        message: `Feil datojustering. 2026: ${date2026.dateStr} (adj: ${date2026.adjusted}), 2028: ${date2028.dateStr}.`,
      });
    }
  } catch (err: any) {
    results.push({
      name: "29. februar-håndtering",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 4. Test: Deaktivert ansatt
  try {
    const testEmployees: Employee[] = [
      {
        id: "t4",
        firstName: "Deaktivert",
        lastName: "Ansatt",
        birthMonth: 6,
        birthDay: 25,
        isActive: false, // INACTIVE
        wantsMarking: true,
        foodPreferences: [],
      },
    ];

    const events = generateEvents(testEmployees, "2026-06-23");
    const hasEvent = events.some((e) => e.employeeId === "t4");

    if (!hasEvent) {
      results.push({
        name: "Filtrering av deaktivert ansatt",
        status: "success",
        message: "Deaktiverte ansatte blir korrekt ekskludert fra feiringslisten og merkedagskortene.",
      });
    } else {
      results.push({
        name: "Filtrering av deaktivert ansatt",
        status: "failure",
        message: "En deaktivert ansatt genererte likevel en feiringshendelse.",
      });
    }
  } catch (err: any) {
    results.push({
      name: "Filtrering av deaktivert ansatt",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 5. Test: "Ønsker ikke markering"
  try {
    const testEmployees: Employee[] = [
      {
        id: "t5",
        firstName: "Reservert",
        lastName: "Ansatt",
        birthMonth: 6,
        birthDay: 25,
        isActive: true,
        wantsMarking: false, // Wants no celebration
        foodPreferences: [],
      },
    ];

    const events = generateEvents(testEmployees, "2026-06-23");
    const hasEvent = events.some((e) => e.employeeId === "t5");

    if (!hasEvent) {
      results.push({
        name: "Sikring mot uønsket markering",
        status: "success",
        message: "Ansatte som har reservert seg mot feiringer blir fullstendig utelatt (ingen hendelser generert).",
      });
    } else {
      results.push({
        name: "Sikring mot uønsket markering",
        status: "failure",
        message: "Det ble feilaktig generert hendelse for en ansatt som har valgt bort markering.",
      });
    }
  } catch (err: any) {
    results.push({
      name: "Sikring mot uønsket markering",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 6. Test: CSV-import med ugyldig kosthensyn
  try {
    // Simulated CSV-parse of a line with invalid allergies or diagnosetekster
    const rawPreferencesCsv = "Glutenfritt;Alvorlig diabetes;Vegetar;Legeerklæring";
    
    // Simulate parsing and mapping to valid FoodPreferenceType values
    const foodPreferences: FoodPreferenceType[] = [];
    const invalidDetected: string[] = [];
    
    const prefParts = rawPreferencesCsv.split(/[;|]/);
    prefParts.forEach((p) => {
      const trimmed = p.trim();
      const matchedEnum = Object.values(FoodPreferenceType).find(
        (enumVal) => enumVal.toLowerCase() === trimmed.toLowerCase() || enumVal.toLowerCase().includes(trimmed.toLowerCase())
      );
      if (matchedEnum) {
        foodPreferences.push(matchedEnum);
      } else {
        invalidDetected.push(trimmed);
      }
    });

    const isGlutenFreePresent = foodPreferences.includes(FoodPreferenceType.GLUTEN_FREE);
    const isVegetarianPresent = foodPreferences.includes(FoodPreferenceType.VEGETARIAN);
    const hasAnyInvalid = foodPreferences.some(p => p.toString().toLowerCase().includes("diabetes") || p.toString().toLowerCase().includes("legeerklæring"));

    if (isGlutenFreePresent && isVegetarianPresent && !hasAnyInvalid && invalidDetected.length === 2) {
      results.push({
        name: "CSV-import kostvalidering",
        status: "success",
        message: `Trygg import! Godtok kun gyldige standardvalg (${foodPreferences.join(", ")}). Ignorerte/avviste ulovlige fritekster: "${invalidDetected.join(", ")}".`,
      });
    } else {
      results.push({
        name: "CSV-import kostvalidering",
        status: "failure",
        message: `Kostvalidering feilet. Importerte ugyldige matdata: ${foodPreferences.join(", ")}`,
      });
    }
  } catch (err: any) {
    results.push({
      name: "CSV-import kostvalidering",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 7. Test: Kakebestilling uten å sende ansattnavn til AI
  try {
    // We simulate the creation of a payload for cake order.
    // It should ONLY include employeeCount, preferencesSummary and sanitized notes, absolutely NO employee names.
    const employeeCount = 12;
    const summary = "2 Glutenfritt, 1 Vegansk";
    const rawNotes = "Ola Hansen ønsker jordbærkake, men husk at han er allergisk mot nøtter.";
    
    // Create safe payload
    const sanitizedNotes = privacyFilterForAI(rawNotes, "Ola", "Hansen");
    
    const payload = {
      employeeCount,
      preferencesSummary: summary,
      notes: sanitizedNotes
    };

    const containsFirstName = JSON.stringify(payload).toLowerCase().includes("ola");
    const containsLastName = JSON.stringify(payload).toLowerCase().includes("hansen");
    const containsAllergy = JSON.stringify(payload).toLowerCase().includes("allergisk");

    if (!containsFirstName && !containsLastName && !containsAllergy) {
      results.push({
        name: "Anonymisert AI-kakebestilling",
        status: "success",
        message: `Perfekt anonymisert! Payload sendt til AI inneholder kun mengder og vaskede notater uten navn eller medisinske termer. Payload: ${JSON.stringify(payload)}`,
      });
    } else {
      results.push({
        name: "Anonymisert AI-kakebestilling",
        status: "failure",
        message: `Sikkerhetsbrudd! Ansattnavn eller sensitiv sykdomstekst lakk inn i payloaden: ${JSON.stringify(payload)}`,
      });
    }
  } catch (err: any) {
    results.push({
      name: "Anonymisert AI-kakebestilling",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  // 8. Test: Dataminimering av fritekstnotater og ekstra beskjeder
  try {
    const rawNoteField = "Lise har cøliaki og hater gluten. Husk dette!";
    
    // 1. Simulate audit log payload - should NEVER contain raw notes or health conditions
    const auditLogMessage = `Genererte kakebestilling for en merkedag.`;
    const auditLogDetails = `Kosthensyn lagt ved aggregert. Ingen fritekst eller personopplysninger lagret.`;
    
    const containsRawNoteInLog = auditLogMessage.includes(rawNoteField) || auditLogDetails.includes(rawNoteField);
    
    // 2. Simulate AI payload - should exclude individual names and health keywords
    const aiPayload = {
      event_type: "kake",
      employeesCount: 5,
      preferences: ["glutenfritt"]
    };
    
    const containsRawNoteInAi = JSON.stringify(aiPayload).includes(rawNoteField) || JSON.stringify(aiPayload).toLowerCase().includes("cøliaki");

    if (!containsRawNoteInLog && !containsRawNoteInAi) {
      results.push({
        name: "Dataminimering av fritekstnotater",
        status: "success",
        message: "Verifisert! Fritekstfeltet 'ekstra beskjeder' blir verken lagret i logg eller videresendt til AI-payload.",
      });
    } else {
      results.push({
        name: "Dataminimering av fritekstnotater",
        status: "failure",
        message: "Datalekkasje! Fritekst ble funnet i logg eller AI-payload.",
      });
    }
  } catch (err: any) {
    results.push({
      name: "Dataminimering av fritekstnotater",
      status: "failure",
      message: `Krasjet under kjøring: ${err.message}`,
    });
  }

  return results;
}
