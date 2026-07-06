/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  Heart,
  Calendar,
  Users,
  Coffee,
  Activity,
  Settings as SettingsIcon,
  ShieldAlert,
  Shield,
  Sparkles,
  MapPin,
  Clock,
  ClipboardCheck,
  Star
} from "lucide-react";

import {
  Organization,
  Employee,
  FoodPreferenceType,
  CelebrationEvent,
  EventStatus,
  AuditLog,
  CustomMilestone,
  SentReminder,
  ReminderCheckResult,
  HandledEventState,
  PersistedAppState,
  EventChecklist
} from "./types";

import {
  generateEvents,
  getAggregatedFoodPreferences,
  createSafeAuditEntry,
  createMilestoneAuditEntry,
  createCsvImportAuditEntry,
  parseAllowedFoodPreference,
  createInitialDemoState,
  createEmptyProductionState
} from "./utils/db";

import Dashboard from "./components/Dashboard";
import Milestones from "./components/Milestones";
import EmployeeList from "./components/EmployeeList";
import FoodOverview from "./components/FoodOverview";
import AuditLogs from "./components/AuditLogs";
import Settings from "./components/Settings";
import PrivacyPage from "./components/PrivacyPage";
import ActionModal from "./components/ActionModal";
import PilotEvaluation from "./components/PilotEvaluation";
import { AlertTriangle } from "lucide-react";
import { CustomMilestoneModal } from "./components/CustomMilestoneModal";
import { runReminderCheckRemote } from "./utils/reminders";
import { resolveAppConfig } from "./config/appConfig";
import { createStorageProvider } from "./storage/createStorageProvider";
import { useAuth } from "./auth/AuthContext";
import { LoginScreen } from "./auth/LoginScreen";

type TabType = "dashboard" | "milestones" | "employees" | "food" | "logs" | "settings" | "pilot" | "personvern";

export default function App() {
  const auth = useAuth();
  const appConfig = useMemo(() => resolveAppConfig(), []);
  const accessToken = auth.session?.access_token;
  const storageProvider = useMemo(
    () => createStorageProvider(appConfig, window.localStorage, () => accessToken),
    [accessToken, appConfig]
  );
  const storageContext = useMemo(() => ({ organizationId: appConfig.organizationId }), [appConfig.organizationId]);
  const initialState = useMemo(
    () => appConfig.mode === "demo"
      ? createInitialDemoState()
      : createEmptyProductionState(appConfig.organizationId),
    [appConfig.mode, appConfig.organizationId]
  );

  const [organization, setOrganization] = useState<Organization>(initialState.organization);
  const [employees, setEmployees] = useState<Employee[]>(initialState.employees);
  const [handledEventsMap, setHandledEventsMap] = useState<Record<string, HandledEventState>>(initialState.handledEventsMap);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialState.auditLogs);
  const [simulationDate, setSimulationDate] = useState<string>(initialState.simulationDate);
  const [customMilestones, setCustomMilestones] = useState<CustomMilestone[]>(initialState.customMilestones);
  const [sentReminders, setSentReminders] = useState<SentReminder[]>(initialState.sentReminders);
  const [eventChecklists, setEventChecklists] = useState<Record<string, EventChecklist>>(initialState.eventChecklists || {});
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [developerMode, setDeveloperMode] = useState<boolean>(false);
  const [showCustomMilestoneModal, setShowCustomMilestoneModal] = useState(false);
  const [reminderCheckResult, setReminderCheckResult] = useState<ReminderCheckResult | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState("");

  // Follow-up Wizard State
  const [selectedEventForAction, setSelectedEventForAction] = useState<CelebrationEvent | null>(null);

  useEffect(() => {
    if (appConfig.mode === "production" && auth.status !== "authenticated") {
      setStorageReady(false);
      return;
    }
    let active = true;
    storageProvider.load(storageContext)
      .then((state) => {
        if (!active) return;
        setOrganization(state.organization);
        setEmployees(state.employees);
        setHandledEventsMap(state.handledEventsMap);
        setAuditLogs(state.auditLogs);
        setSimulationDate(state.simulationDate);
        setCustomMilestones(state.customMilestones);
        setSentReminders(state.sentReminders);
        setEventChecklists(state.eventChecklists || {});
        setStorageError("");
      })
      .catch((error) => {
        if (active) setStorageError(error instanceof Error ? error.message : "Lagring kunne ikke lastes.");
      })
      .finally(() => {
        if (active) setStorageReady(true);
      });
    return () => {
      active = false;
    };
  }, [appConfig.mode, auth.status, storageProvider, storageContext]);

  // Persist through the active provider only after initial hydration.
  useEffect(() => {
    if (!storageReady) return;
    const state: PersistedAppState = {
      organization,
      employees,
      handledEventsMap,
      auditLogs,
      simulationDate,
      customMilestones,
      sentReminders,
      eventChecklists,
    };
    storageProvider.save(storageContext, state)
      .then(() => setStorageError(""))
      .catch((error) => setStorageError(error instanceof Error ? error.message : "Lagring feilet."));
  }, [storageReady, storageProvider, storageContext, organization, employees, handledEventsMap, auditLogs, simulationDate, customMilestones, sentReminders, eventChecklists]);

  if (appConfig.mode === "production" && auth.status !== "authenticated") {
    return <LoginScreen />;
  }

  // Dynamically calculate events and dietary profiles based on active employees and simulation date
  const events = generateEvents(employees, simulationDate, handledEventsMap, customMilestones, organization);
  const foodSummary = getAggregatedFoodPreferences(employees);

  // Action: Add new employee
  const handleAddEmployee = (newEmpData: Omit<Employee, "id">) => {
    const newEmp: Employee = {
      ...newEmpData,
      id: crypto.randomUUID(),
      organizationId: organization.id,
      foodCelebrationEnabled: newEmpData.foodCelebrationEnabled !== false,
    };
    const updated = [newEmp, ...employees];
    setEmployees(updated);
    
    const newLogs = [
      createSafeAuditEntry("Ansatt opprettet", newEmp.id, "Suksess", "En ansatt ble opprettet i medlemsregisteret."),
      ...auditLogs,
    ];
    setAuditLogs(newLogs);
  };

  // Action: Update existing employee
  const handleUpdateEmployee = (updatedEmp: Employee) => {
    const updated = employees.map((e) => (e.id === updatedEmp.id ? updatedEmp : e));
    setEmployees(updated);

    const newLogs = [
      createSafeAuditEntry("Ansatt oppdatert", updatedEmp.id, "Suksess", "Opplysninger for en ansatt ble endret."),
      ...auditLogs,
    ];
    setAuditLogs(newLogs);
  };

  // Action: Delete employee
  const handleDeleteEmployee = (id: string) => {
    const updated = employees.filter((e) => e.id !== id);
    setEmployees(updated);
    setCustomMilestones((current) => current.map((milestone) => milestone.employeeId === id
      ? { ...milestone, employeeId: undefined, scope: "custom", updatedAt: new Date().toISOString() }
      : milestone));
    setHandledEventsMap((current) => Object.fromEntries(
      Object.entries(current).filter(([eventId]) => !eventId.includes(id))
    ));

    const newLogs = [
      createSafeAuditEntry("Ansatt slettet", id, "Suksess", "En ansatt ble slettet permanent."),
      ...auditLogs,
    ];
    setAuditLogs(newLogs);
  };

  // Action: Import employees from CSV paste
  const handleImportCSV = (csvText: string) => {
    const lines = csvText.split("\n");
    let successCount = 0;
    const errors: string[] = [];
    const parsedEmployees: Employee[] = [];
    const header = (lines[0] || "").toLowerCase();
    const csvHasBirthYearColumn = header.includes("fødselsår") || header.includes("fodselsar") || header.includes("birthyear") || header.includes("birth year");

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Detect separator
      const separator = line.includes(";") ? ";" : ",";
      const columns = line.split(separator);

      if (columns.length < 2) {
        errors.push(`Rad ${i + 1}: Mangler obligatorisk fornavn/etternavn.`);
        continue;
      }

      const firstName = columns[0]?.trim();
      const lastName = columns[1]?.trim();
      const email = columns[2]?.trim() || undefined;
      const birthDayStr = columns[3]?.trim();
      const birthMonthStr = columns[4]?.trim();
      const birthYearStr = csvHasBirthYearColumn ? columns[5]?.trim() : undefined;
      const startDateStr = (csvHasBirthYearColumn ? columns[6] : columns[5])?.trim() || undefined;
      const prefStr = (csvHasBirthYearColumn ? columns[7] : columns[6])?.trim();

      if (!firstName || !lastName) {
        errors.push(`Rad ${i + 1}: Fornavn og etternavn kan ikke være tomme.`);
        continue;
      }

      // Validate birth day and month
      const birthDay = birthDayStr ? parseInt(birthDayStr) : NaN;
      const birthMonth = birthMonthStr ? parseInt(birthMonthStr) : NaN;

      if (isNaN(birthDay) || birthDay < 1 || birthDay > 31) {
        errors.push(`Rad ${i + 1} (${firstName}): Datoformatet kunne ikke leses. Fødselsdag må være et tall mellom 1 og 31.`);
        continue;
      }
      if (isNaN(birthMonth) || birthMonth < 1 || birthMonth > 12) {
        errors.push(`Rad ${i + 1} (${firstName}): Datoformatet kunne ikke leses. Fødselsmåned må være et tall mellom 1 og 12.`);
        continue;
      }

      const birthYear = birthYearStr ? parseInt(birthYearStr) : undefined;
      if (birthYearStr && (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > new Date().getFullYear())) {
        errors.push(`Rad ${i + 1} (${firstName}): Fødselsår må være et årstall mellom 1900 og inneværende år.`);
        continue;
      }

      // Validate start date (Anniversary) format
      if (startDateStr) {
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(startDateStr) || isNaN(Date.parse(startDateStr))) {
          errors.push(`Rad ${i + 1} (${firstName}): Datoformatet kunne ikke leses. Startdato må være i formatet YYYY-MM-DD.`);
          continue;
        }
      }

      const foodPreferences: FoodPreferenceType[] = [];
      let hasErrorForLine = false;
      if (prefStr) {
        const prefParts = prefStr.split(/[;,|]/);
        for (const p of prefParts) {
          const trimmed = p.trim();
          if (!trimmed) continue;

          const matchedPreference = parseAllowedFoodPreference(trimmed);
          if (matchedPreference) {
            foodPreferences.push(matchedPreference);
          } else {
            errors.push(`Kosthensynet '${trimmed}' kan ikke importeres. Bruk bare forhåndsdefinerte valg.`);
            hasErrorForLine = true;
            break;
          }
        }
      }

      if (hasErrorForLine) {
        continue;
      }

      parsedEmployees.push({
        id: crypto.randomUUID(),
        organizationId: organization.id,
        firstName,
        lastName,
        email,
        birthDay,
        birthMonth,
        birthYear,
        ageDisplayEnabled: false,
        birthdayPriority: "normal",
        startDate: startDateStr,
        isActive: true,
        wantsMarking: true,
        foodCelebrationEnabled: true,
        foodPreferences,
      });
      successCount++;
    }

    if (parsedEmployees.length > 0) {
      const updated = [...employees, ...parsedEmployees];
      setEmployees(updated);

      const newLogs = [
        createCsvImportAuditEntry(successCount),
        ...auditLogs,
      ];
      setAuditLogs(newLogs);
    }

    return { success: successCount, errors };
  };

  // Action: Complete wizard event handling (Kake, Blomster, Hilsen)
  const handleCompleteEventAction = (actionType: string, _notes: string) => {
    if (!selectedEventForAction) return;

    const eventId = selectedEventForAction.id;
    const updatedMap = {
      ...handledEventsMap,
      [eventId]: {
        status: EventStatus.HANDLED,
        handledAction: actionType,
        handledAt: new Date().toISOString(),
      },
    };
    setHandledEventsMap(updatedMap);

    const newLogs = [
      createSafeAuditEntry(
        "Markering fullført",
        eventId,
        "Håndtert",
        `Fullførte markering av type ${selectedEventForAction.type.toLowerCase()}. Handling: ${actionType}.`
      ),
      ...auditLogs,
    ];
    setAuditLogs(newLogs);
  };

  // Action: Skip event
  const handleSkipEvent = (eventId: string) => {
    const targetEvent = events.find((e) => e.id === eventId);
    if (!targetEvent) return;

    const updatedMap = {
      ...handledEventsMap,
      [eventId]: {
        status: EventStatus.SKIPPED,
        handledAction: "Ignorert",
        handledAt: new Date().toISOString(),
      },
    };
    setHandledEventsMap(updatedMap);

    const newLogs = [
      createSafeAuditEntry(
        "Feiring hoppet over",
        eventId,
        "Ignorert",
        `Merkedagen av type ${targetEvent.type.toLowerCase()} ble markert som ikke feiret.`
      ),
      ...auditLogs,
    ];
    setAuditLogs(newLogs);
  };

  const handleMarkEvent = (eventId: string) => {
    const targetEvent = events.find((event) => event.id === eventId);
    if (!targetEvent) return;
    setHandledEventsMap({
      ...handledEventsMap,
      [eventId]: {
        status: EventStatus.HANDLED,
        handledAction: "Direkte markert",
        handledAt: new Date().toISOString(),
      },
    });
    setAuditLogs([
      createSafeAuditEntry("Merkedag håndtert", eventId, "Håndtert", `En merkedag av type ${targetEvent.type.toLowerCase()} ble håndtert.`),
      ...auditLogs,
    ]);
  };

  const handleSnoozeEvent = (eventId: string) => {
    setHandledEventsMap({
      ...handledEventsMap,
      [eventId]: {
        status: EventStatus.SNOOZED,
        handledAction: "Utsatt",
        handledAt: new Date().toISOString(),
      },
    });
    setAuditLogs([
      createSafeAuditEntry("Merkedag utsatt", eventId, "Utsatt", "Oppfølgingen ble utsatt av lederen."),
      ...auditLogs,
    ]);
  };

  const handleAddCustomMilestone = (milestone: CustomMilestone) => {
    setCustomMilestones([milestone, ...customMilestones]);
    setAuditLogs([
      createMilestoneAuditEntry("Merkedag opprettet", milestone, "Suksess"),
      ...auditLogs,
    ]);
    setShowCustomMilestoneModal(false);
  };

  const handleToggleCustomMilestone = (milestoneId: string) => {
    setCustomMilestones((current) => current.map((milestone) => milestone.id === milestoneId
      ? { ...milestone, celebrationEnabled: !milestone.celebrationEnabled, updatedAt: new Date().toISOString() }
      : milestone));
    setAuditLogs((current) => [
      createSafeAuditEntry("Merkedag endret", milestoneId, "Suksess", "Aktiv status for merkedagen ble endret."),
      ...current,
    ]);
  };

  const handleDeleteCustomMilestone = (milestoneId: string) => {
    setCustomMilestones((current) => current.filter((milestone) => milestone.id !== milestoneId));
    setHandledEventsMap((current) => Object.fromEntries(
      Object.entries(current).filter(([eventId]) => !eventId.includes(milestoneId))
    ));
    setSentReminders((current) => current.filter((reminder) => !reminder.eventId.includes(milestoneId)));
    setAuditLogs((current) => [
      createSafeAuditEntry("Merkedag slettet", milestoneId, "Suksess", "En egendefinert merkedag ble slettet."),
      ...current,
    ]);
  };

  const handleRunReminderCheck = async () => {
    if (!organization.leaderEmail) {
      throw new Error("Legg inn lederens e-postadresse før du kjører varslingssjekken.");
    }
    const result = await runReminderCheckRemote({
      organizationId: organization.id,
      today: simulationDate,
      events,
      sentReminders,
      recipientEmail: organization.leaderEmail,
      foodSummary,
      actionUrl: window.location.origin,
    });
    setSentReminders([...sentReminders, ...result.reminders]);
    setReminderCheckResult(result);
    setAuditLogs([
      createSafeAuditEntry(
        "Varslingssjekk",
        "reminder-engine",
        result.failed > 0 ? "Delvis feil" : "Suksess",
        `${result.sent} sendt, ${result.simulated} simulert, ${result.alreadySent} allerede behandlet, ${result.failed} feil.`
      ),
      ...auditLogs,
    ]);
    return result;
  };

  // Only the demo provider can be reset from the UI.
  const handleResetFactoryData = async () => {
    if (appConfig.mode !== "demo") return;
    await storageProvider.clear(storageContext);
    window.location.reload();
  };

  const handleExportOrganizationData = () => {
    const state: PersistedAppState = {
      organization,
      employees,
      handledEventsMap,
      auditLogs,
      simulationDate,
      customMilestones,
      sentReminders,
      eventChecklists,
    };
    const blob = new Blob([storageProvider.exportData(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ivaretatt-${organization.id || "organisasjon"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClearLogs = () => {
    setAuditLogs([]);
  };

  const handleUpdateChecklist = (eventId: string, patch: Partial<EventChecklist>) => {
    setEventChecklists((current) => ({
      ...current,
      [eventId]: { ...current[eventId], ...patch },
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      
      {/* Top Professional Navigation Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
          
          {/* Logo & Vibe line */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-red-500 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0">
              <Heart className="w-5 h-5 fill-white" />
            </div>
            <div>
              <span className="font-display font-black text-slate-800 text-lg tracking-tight leading-none block">
                Ivaretatt
              </span>
              <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">
                Husk de som betyr noe
              </span>
            </div>
          </div>

          {/* Quick Stats bubble */}
          <div className="hidden md:flex items-center gap-6 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-150 px-3 py-1.5 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
              <span>{employees.filter(e => e.isActive).length} ansatte</span>
            </div>
            <div className="flex items-center gap-1.5 bg-amber-50/50 border border-amber-100 px-3 py-1.5 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span>{events.filter(e => e.status === EventStatus.NEEDS_ACTION).length} å følge opp</span>
            </div>
          </div>
        </div>
      </header>

      {/* Explicit runtime mode banner */}
      {(appConfig.mode === "demo" || developerMode) && (
      <div className={`${appConfig.mode === "demo" ? "border-amber-700 bg-amber-600" : "border-indigo-800 bg-indigo-700"} flex flex-col items-center justify-between gap-2 border-b px-4 py-2.5 text-center text-xs font-medium text-white shadow-xs sm:flex-row sm:text-left`}>
        <span className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-white" />
          <span>
            {appConfig.mode === "demo"
              ? <><strong>Demo:</strong> Bruk bare demodata eller fiktive ansatte. Ingen sensitive personopplysninger må registreres.</>
              : <><strong>Produksjonsmodus:</strong> Demodata er av. Database og innlogging må være konfigurert før reelle data registreres.</>}
          </span>
        </span>
        <span className="bg-white/20 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
          {appConfig.mode === "demo" ? "Demomodus" : "Produksjonsmodus"} · v0.9
        </span>
      </div>
      )}

      {storageError && (
        <div role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-700">
          {developerMode ? storageError : "Noe gikk galt med lagringen. Prøv igjen om litt."}
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        
        {/* Navigation Sidebar/Rail */}
        <aside className="lg:w-64 shrink-0 flex flex-col gap-2">
          <nav className="bg-white p-2.5 rounded-2xl border border-slate-100 shadow-2xs flex flex-row lg:flex-col gap-1 overflow-x-auto sm:overflow-x-visible">
            
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
              id="nav-dashboard"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Oversikt</span>
              {events.filter(e => e.status === EventStatus.NEEDS_ACTION).length > 0 && (
                <span className={`ml-auto font-mono text-[10px] px-2 py-0.5 rounded-full font-bold leading-none ${
                  activeTab === "dashboard" ? "bg-white/20 text-white" : "bg-red-500 text-white"
                }`}>
                  {events.filter(e => e.status === EventStatus.NEEDS_ACTION).length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("milestones")}
              className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                activeTab === "milestones"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
              id="nav-milestones"
            >
              <Star className="w-4 h-4 shrink-0" />
              <span>Merkedager</span>
            </button>

            <button
              onClick={() => setActiveTab("employees")}
              className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                activeTab === "employees"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
              id="nav-employees"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Ansatte</span>
            </button>

            <button
              onClick={() => setActiveTab("food")}
              className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                activeTab === "food"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
              id="nav-food"
            >
              <Coffee className="w-4 h-4 shrink-0" />
              <span>Kosthensyn</span>
              {Object.values(foodSummary).some(c => c > 0) && (
                <span className={`ml-auto w-2 h-2 rounded-full ${activeTab === "food" ? "bg-white" : "bg-amber-500"}`}></span>
              )}
            </button>

            {developerMode && (
              <button
                onClick={() => setActiveTab("pilot")}
                className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                  activeTab === "pilot"
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                id="nav-pilot"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span>Lederpilot</span>
                <span className="ml-auto text-[9px] font-bold bg-indigo-500 text-white px-1.5 py-0.5 rounded-full scale-90">v0.9</span>
              </button>
            )}

            {developerMode && (
              <button
                onClick={() => setActiveTab("logs")}
                className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                  activeTab === "logs"
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                id="nav-logs"
              >
                <Activity className="w-4 h-4 shrink-0" />
                <span>Aktivitetslogg</span>
              </button>
            )}

            <div className="hidden lg:block my-2 border-t border-slate-100"></div>

            <button
              onClick={() => setActiveTab("settings")}
              className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                activeTab === "settings"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
              id="nav-settings"
            >
              <SettingsIcon className="w-4 h-4 shrink-0" />
              <span>Innstillinger</span>
            </button>

            <button
              onClick={() => setActiveTab("personvern")}
              className={`flex-1 lg:flex-none px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all shrink-0 ${
                activeTab === "personvern"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
              id="nav-personvern"
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>Personvern</span>
            </button>
          </nav>

          {/* Teknisk visning (developerMode) toggle */}
          <div className="hidden lg:flex items-center justify-between px-4 py-2.5 bg-white border border-slate-100 rounded-2xl shadow-2xs text-[11px] text-slate-500 font-medium">
            <span>Teknisk visning</span>
            <button
              onClick={() => {
                const newMode = !developerMode;
                setDeveloperMode(newMode);
                if (!newMode && (activeTab === "logs" || activeTab === "pilot")) {
                  setActiveTab("dashboard");
                }
              }}
              className={`w-8 h-4 rounded-full transition-colors relative ${developerMode ? "bg-indigo-600" : "bg-slate-300"}`}
              id="toggle-dev-mode"
              title="Aktiver utvikler- og systemdiagnostikk"
            >
              <span className={`absolute top-0.5 left-0.5 bg-white w-3 h-3 rounded-full transition-transform ${developerMode ? "translate-x-4" : ""}`} />
            </button>
          </div>

          <div className="hidden lg:block bg-slate-100/50 rounded-2xl p-4 border border-slate-150/50 space-y-2 mt-1">
            <span className="text-[10px] font-bold text-slate-400 block">Bedrift</span>
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <span className="font-semibold block truncate">{organization.name}</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500 leading-none">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{organization.address}</span>
            </div>
          </div>
        </aside>

        {/* View Component Stage */}
        <main className="flex-1 min-w-0">
          {activeTab === "dashboard" && (
            <Dashboard
              organization={organization}
              employees={employees}
              events={events}
              foodSummary={foodSummary}
              simulationDate={simulationDate}
              onSimulateDateChange={setSimulationDate}
              onOpenActionWizard={setSelectedEventForAction}
              onSkipEvent={handleSkipEvent}
              onMarkHandled={handleMarkEvent}
              onSnoozeEvent={handleSnoozeEvent}
              onAddCustomMilestone={() => setShowCustomMilestoneModal(true)}
              appMode={appConfig.mode}
              developerMode={developerMode}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "milestones" && (
            <Milestones
              events={events}
              customMilestones={customMilestones}
              onOpenActionWizard={setSelectedEventForAction}
              onAddCustomMilestone={() => setShowCustomMilestoneModal(true)}
              onToggleCustomMilestone={handleToggleCustomMilestone}
              onDeleteCustomMilestone={handleDeleteCustomMilestone}
            />
          )}

          {activeTab === "employees" && (
            <EmployeeList
              employees={employees}
              onAddEmployee={handleAddEmployee}
              onUpdateEmployee={handleUpdateEmployee}
              onDeleteEmployee={handleDeleteEmployee}
              onImportCSV={handleImportCSV}
            />
          )}

          {activeTab === "food" && (
            <FoodOverview
              foodSummary={foodSummary}
              activeEmployeesCount={employees.filter((e) => e.isActive).length}
            />
          )}

          {activeTab === "logs" && (
            <AuditLogs
              logs={auditLogs}
              onClearLogs={handleClearLogs}
            />
          )}

          {activeTab === "settings" && (
            <Settings
              organization={organization}
              onUpdateOrganization={setOrganization}
              onResetFactoryData={handleResetFactoryData}
              developerMode={developerMode}
              onRunReminderCheck={handleRunReminderCheck}
              reminderCheckResult={reminderCheckResult}
              sentReminderCount={sentReminders.filter((reminder) => reminder.status !== "failed").length}
              appMode={appConfig.mode}
              storageStatus={storageProvider.getStatus()}
              storageError={storageError}
              customMilestones={customMilestones}
              onToggleCustomMilestone={handleToggleCustomMilestone}
              onDeleteCustomMilestone={handleDeleteCustomMilestone}
              onExportOrganizationData={handleExportOrganizationData}
              authStatus={auth.status}
              authenticatedEmail={auth.userEmail}
              onSignOut={auth.signOut}
              configurationErrors={appConfig.configurationErrors}
            />
          )}

          {activeTab === "pilot" && (
            <PilotEvaluation
              onAddAuditLog={(newLog) => setAuditLogs([newLog, ...auditLogs])}
            />
          )}

          {activeTab === "personvern" && (
            <PrivacyPage organization={organization} />
          )}
        </main>
      </div>

      {/* Persistent Follow-up Action Wizard Modal */}
      {selectedEventForAction && (
        <ActionModal
          event={selectedEventForAction}
          employeesCount={employees.filter((e) => e.isActive).length}
          allEmployeesFoodSummary={foodSummary}
          employees={employees}
          checklist={eventChecklists[selectedEventForAction.id] || {}}
          onChecklistChange={(patch) => handleUpdateChecklist(selectedEventForAction.id, patch)}
          defaultGreetingTone={organization.defaultGreetingTone}
          authToken={accessToken}
          organizationId={organization.id}
          organizationName={organization.name}
          onClose={() => setSelectedEventForAction(null)}
          onComplete={(actionType, notes) => {
            handleCompleteEventAction(actionType, notes);
          }}
        />
      )}

      {showCustomMilestoneModal && (
        <CustomMilestoneModal
          organizationId={organization.id}
          employees={employees}
          onClose={() => setShowCustomMilestoneModal(false)}
          onSave={handleAddCustomMilestone}
        />
      )}
    </div>
  );
}
