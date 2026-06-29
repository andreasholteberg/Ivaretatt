/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Calendar,
  Users,
  Clock,
  Sparkles,
  ChevronRight,
  Info,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Coffee,
  CalendarPlus
} from "lucide-react";
import { AppMode, CelebrationEvent, Employee, FoodPreferenceType, FoodPreferenceLabels, Organization, EventStatus, EventType } from "../types";
import { formatDateNorwegian } from "../utils/db";
import { getNextReminderLabel } from "../utils/reminders";
import { PrivacyNotice } from "./PrivacyNotice";
import { Button } from "./ui/Button";
import { StatusBadge } from "./ui/StatusBadge";
import { Card } from "./ui/Card";
import { EmptyState } from "./ui/EmptyState";
import OnboardingChecklist from "./OnboardingChecklist";

interface DashboardProps {
  organization: Organization;
  employees: Employee[];
  events: CelebrationEvent[];
  foodSummary: Record<FoodPreferenceType, number>;
  simulationDate: string;
  onSimulateDateChange: (newDate: string) => void;
  onOpenActionWizard: (event: CelebrationEvent) => void;
  onSkipEvent: (eventId: string) => void;
  onMarkHandled: (eventId: string) => void;
  onSnoozeEvent: (eventId: string) => void;
  onAddCustomMilestone: () => void;
  appMode: AppMode;
  developerMode?: boolean;
  onNavigate?: (tab: string) => void;
}

export default function Dashboard({
  organization,
  employees,
  events,
  foodSummary,
  simulationDate,
  onSimulateDateChange,
  onOpenActionWizard,
  onSkipEvent,
  onMarkHandled,
  onSnoozeEvent,
  onAddCustomMilestone,
  appMode,
  developerMode = false,
  onNavigate,
}: DashboardProps) {
  const [showSimulateInfo, setShowSimulateInfo] = useState<boolean>(false);

  // Split events into Needs Immediate Action and Upcoming
  const activeEmployeesCount = employees.filter((e) => e.isActive).length;
  const totalWantsMarking = employees.filter((e) => e.isActive && e.wantsMarking).length;

  const urgentEvents = events.filter((e) => e.status === EventStatus.NEEDS_ACTION);

  const futureEvents = events.filter((e) =>
    e.status === EventStatus.UPCOMING || e.status === EventStatus.SNOOZED
  );

  const handledEvents = events.filter(
    (e) => e.status === EventStatus.HANDLED || e.status === EventStatus.SKIPPED
  );

  const getEventDisplayTitle = (event: CelebrationEvent) =>
    event.type === EventType.BIRTHDAY && event.ageLabel
      ? `${event.title} fyller ${event.ageLabel}`
      : event.title;

  const describeWhen = (event: CelebrationEvent) =>
    event.daysRemaining === 0 ? "i dag" :
    event.daysRemaining === 1 ? "i morgen" :
    event.daysRemaining < 0 ? `for ${Math.abs(event.daysRemaining)} dager siden` :
    `om ${event.daysRemaining} dager`;

  const focusHint = (event: CelebrationEvent) =>
    event.type === EventType.BIRTHDAY ? "En hilsen – og kanskje litt kake – gjør dagen ekstra fin." :
    event.type === EventType.ANNIVERSARY ? "Noen ord om innsatsen betyr mye." :
    "En god anledning til å planlegge i ro.";

  const sortedUrgent = [...urgentEvents].sort((a, b) => a.daysRemaining - b.daysRemaining);
  const focusEvent = sortedUrgent.find((event) => event.daysRemaining >= 0) || sortedUrgent[0];
  const sortedFuture = [...futureEvents].sort((a, b) => a.daysRemaining - b.daysRemaining);
  const nextEvent = sortedFuture.find((event) => event.daysRemaining >= 0) || sortedFuture[0];

  const renderBirthdayBadges = (event: CelebrationEvent) => {
    if (event.type !== EventType.BIRTHDAY) return null;
    return (
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {event.isMilestoneBirthday && (
          <StatusBadge tone="accent">Rund dag</StatusBadge>
        )}
        {event.birthdayPriority === "important" && (
          <StatusBadge tone="warning">Viktig bursdag</StatusBadge>
        )}
        {event.ageLabel && (
          <StatusBadge tone="info">Alder vises etter innstilling</StatusBadge>
        )}
      </div>
    );
  };

  if (employees.length === 0 && events.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in" id="dashboard-onboarding">
        <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-xs text-center max-w-2xl mx-auto">
          <h2 className="font-display text-2xl font-bold text-slate-800">Velkommen til Ivaretatt</h2>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
            To raske steg, så holder Ivaretatt styr på bursdager, jubileer og egne merkedager – og minner deg i god tid.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 text-left">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Users className="w-5 h-5" /></div>
                <span className="font-semibold text-slate-800 text-sm">1. Legg til folkene dine</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">Navn og bursdag holder for å komme i gang. Legg til én og én, eller importer en liste.</p>
              <Button onClick={() => onNavigate?.("employees")} className="mt-3">
                Gå til Ansatte <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><CalendarPlus className="w-5 h-5" /></div>
                <span className="font-semibold text-slate-800 text-sm">2. Legg til en merkedag</span>
              </div>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">Lanseringer, teamdager eller andre markeringer kan du legge inn som egne merkedager.</p>
              <Button variant="secondary" onClick={onAddCustomMilestone} className="mt-3">
                <CalendarPlus className="w-3.5 h-3.5" /> Ny merkedag
              </Button>
            </div>
          </div>
          <div className="mt-6 flex justify-center">
            <PrivacyNotice>Ivaretatt lagrer bare det som trengs for å huske merkedager – ingen diagnoser eller helseopplysninger.</PrivacyNotice>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Welcome & Simulation Control Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold text-slate-400 block">Dagens status</span>
          <h2 className="font-display text-xl font-bold text-slate-800 mt-0.5">
            Velkommen til {organization.name}
          </h2>
          <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Kontoradresse: <strong className="text-slate-600 font-medium">{organization.address}</strong></span>
          </div>
        </div>

        {/* Actions; simulated-date control only in technical view */}
        <div className="flex items-center gap-2 shrink-0">
          {developerMode && (
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-2 px-3 flex items-center gap-3">
              <div className="text-left">
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-bold text-slate-400">Simulert dato</span>
                  <button
                    onClick={() => setShowSimulateInfo(!showSimulateInfo)}
                    className="text-slate-400 hover:text-slate-600 focus:outline-hidden"
                    aria-label="Vis hjelp for datosimulering"
                  >
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-xs font-semibold text-slate-700 block mt-0.5">
                  {formatDateNorwegian(simulationDate)} 2026
                </span>
              </div>
              <input
                type="date"
                value={simulationDate}
                onChange={(e) => onSimulateDateChange(e.target.value)}
                className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden cursor-pointer"
                id="simulation-date-picker"
              />
            </div>
          )}
          <button type="button" onClick={onAddCustomMilestone} className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700" id="new-custom-milestone">
            <CalendarPlus className="h-4 w-4" /> Ny merkedag
          </button>
        </div>
      </div>

      {developerMode && showSimulateInfo && (
        <div className="p-3.5 bg-indigo-50 text-indigo-950 border border-indigo-100 rounded-xl text-xs flex gap-2.5 animate-fade-in">
          <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold block">Hvordan teste varslinger:</span>
            <p className="opacity-90 leading-relaxed">
              Endre datoen for å teste de fire varslingstidspunktene: 14 dager, 7 dager, 1 dag og samme dag. Bursdager, arbeidsjubileer og egne merkedager følger den samme modellen.
            </p>
          </div>
        </div>
      )}

      <OnboardingChecklist
        employeesCount={employees.length}
        hasMarkering={events.length > 0}
        hasCompanyVoice={!!organization.defaultGreetingTone}
        onNavigate={(tab) => onNavigate?.(tab)}
        onAddCustomMilestone={onAddCustomMilestone}
      />

      {/* Dagens lederhandling — én rolig blokk som peker på det viktigste nå */}
      {focusEvent ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs animate-fade-in">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 block">Dagens lederhandling</span>
                <h3 className="font-display text-lg font-bold text-slate-800 mt-0.5">{getEventDisplayTitle(focusEvent)}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {focusEvent.typeLabel} • {describeWhen(focusEvent)}{focusEvent.scopeLabel ? ` • ${focusEvent.scopeLabel}` : ""}
                </p>
                <p className="text-xs text-slate-500 mt-1.5">{focusHint(focusEvent)}</p>
              </div>
            </div>
            <div className="shrink-0">
              <Button onClick={() => onOpenActionWizard(focusEvent)} id="todays-action">
                Følg opp <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ) : nextEvent ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs animate-fade-in">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-slate-50 text-slate-400 rounded-xl shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 block">Dagens lederhandling</span>
                <h3 className="font-display text-lg font-bold text-slate-800 mt-0.5">Ingenting haster i dag</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Neste på lista: <strong className="font-medium text-slate-600">{getEventDisplayTitle(nextEvent)}</strong> {describeWhen(nextEvent)}. Vi sier fra i god tid.
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <Button variant="secondary" onClick={() => onOpenActionWizard(nextEvent)}>
                Se nærmere <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Stats Quick-Overview Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Active Members Card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-400 block">Ansatte på kontoret</span>
            <span className="text-xl font-display font-bold text-slate-800">{activeEmployeesCount} aktive</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">{totalWantsMarking} ønsker markering</span>
          </div>
        </div>

        {/* Needs action count Card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-4">
          <div className={`p-3 rounded-xl ${urgentEvents.length > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-400'}`}>
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-400 block">Å følge opp nå</span>
            <span className="text-xl font-display font-bold text-slate-800">{urgentEvents.length} på vent</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Planlegging innen 14 dager</span>
          </div>
        </div>

        {/* Handled milestones */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-400 block">Fullført</span>
            <span className="text-xl font-display font-bold text-slate-800">{handledEvents.length} markert</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Fint jobbet</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Reminders and Aggregated dietary specs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Milestone Tasks list */}
        <div className="lg:col-span-2 space-y-5">
          
          {/* Section: Urgent Actions */}
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              Krever oppfølging ({urgentEvents.length})
            </h3>

            {urgentEvents.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<CheckCircle2 className="w-6 h-6" />}
                  iconClassName="bg-emerald-50 text-emerald-600"
                  title="Alt er ivaretatt!"
                  description="Det er ingen merkedager som krever handling de neste 14 dagene. Du har full kontroll."
                />
              </Card>
            ) : (
              <div className="space-y-3" id="urgent-events-list">
                {urgentEvents.map((event) => {
                  let daysLabel = "";
                  if (event.daysRemaining === 0) daysLabel = "IDAG!";
                  else if (event.daysRemaining === 1) daysLabel = "I morgen!";
                  else if (event.daysRemaining === 2) daysLabel = "I overmorgen!";
                  else if (event.daysRemaining < 0) daysLabel = `Passert for ${Math.abs(event.daysRemaining)} dager siden`;
                  else daysLabel = `Om ${event.daysRemaining} dager`;

                  return (
                    <div
                      key={event.id}
                      className="space-y-3 rounded-2xl border-2 border-indigo-500 bg-white p-4 shadow-sm transition-all hover:border-indigo-600 hover:shadow-md"
                      id={`event-card-${event.id}`}
                    >
                      <div className="flex gap-3.5 items-start">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl mt-0.5 font-display flex flex-col items-center justify-center min-w-12 h-12 shrink-0">
                          <span className="text-[10px] font-bold text-indigo-500 leading-none">
                            {event.type === EventType.BIRTHDAY ? "Bursdag" : event.type === EventType.ANNIVERSARY ? "Jubileum" : "Merkedag"}
                          </span>
                          <span className="text-base font-bold text-slate-800 mt-0.5 leading-none">
                            {new Date(event.date).getDate()}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
                            {getEventDisplayTitle(event)}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {event.typeLabel} • {formatDateNorwegian(event.date)}{event.scopeLabel ? ` • ${event.scopeLabel}` : ""}
                          </p>
                          {event.daysRemaining === 14 && (
                            <p className="mt-1 text-[10px] font-semibold text-amber-700">Status: Planlegging bør starte</p>
                          )}
                          <p className="mt-1 text-[10px] text-indigo-600">{getNextReminderLabel(event)}</p>
                          {event.notes && (
                            <span className="inline-block mt-1.5 px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-mono rounded">
                              {event.notes}
                            </span>
                          )}
                          {renderBirthdayBadges(event)}
                        </div>
                      </div>

                      <div className="flex w-full flex-col items-start gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                        <span className={`font-mono text-xs font-semibold px-2.5 py-1 rounded-md ${
                          event.daysRemaining === 0 
                            ? "bg-red-50 text-red-600" 
                            : event.daysRemaining < 0 
                              ? "bg-slate-100 text-slate-500" 
                              : "bg-amber-50 text-amber-700"
                        }`}>
                          {daysLabel}
                        </span>
                        
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            onClick={() => onSkipEvent(event.id)}
                            className="px-2.5 py-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-medium transition-colors"
                            id={`btn-skip-${event.id}`}
                          >
                            Hopp over
                          </button>
                          <button
                            onClick={() => onSnoozeEvent(event.id)}
                            className="px-2.5 py-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-medium transition-colors"
                            id={`btn-snooze-${event.id}`}
                          >
                            Utsett
                          </button>
                          <button
                            onClick={() => onMarkHandled(event.id)}
                            className="px-2.5 py-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg text-xs font-medium transition-colors"
                            id={`btn-handled-${event.id}`}
                          >
                            Ferdig
                          </button>
                          <button
                            onClick={() => onOpenActionWizard(event)}
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors shadow-2xs"
                            id={`btn-action-${event.id}`}
                          >
                            Følg opp <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section: Future Milestones */}
          <div className="space-y-3 pt-2">
            <h3 className="font-display text-base font-bold text-slate-700 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              Kommende merkedager ({futureEvents.length})
            </h3>

            {futureEvents.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Ingenting mer på en stund. Vi sier fra i god tid.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="future-events-list">
                {futureEvents.map((event) => (
                  <div
                    key={event.id}
                    className="bg-white rounded-xl border border-slate-200 p-3.5 flex justify-between items-start text-xs hover:border-indigo-400 hover:shadow-xs transition-all opacity-90 hover:opacity-100"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-slate-400 block">
                        {event.typeLabel}
                      </span>
                      <h4 className="font-semibold text-slate-800">
                        {getEventDisplayTitle(event)}
                      </h4>
                      <p className="text-slate-500 text-[11px]">
                        {formatDateNorwegian(event.date)} (Om {event.daysRemaining} dager)
                      </p>
                      <p className="text-[10px] text-indigo-600">{getNextReminderLabel(event)}</p>
                      {event.status === EventStatus.SNOOZED && (
                        <span className="text-[10px] font-semibold text-indigo-600">Oppfølging utsatt</span>
                      )}
                      {renderBirthdayBadges(event)}
                    </div>
                    <button
                      onClick={() => onOpenActionWizard(event)}
                      className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Planlegg feiring"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Column: Anonymized food preference statistics */}
        <div className="space-y-5">
          
          {/* Demo-only guided test route */}
          {appMode === "demo" && <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/40 rounded-2xl border border-indigo-150 p-5 shadow-xs space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="p-2 bg-indigo-500 text-white rounded-xl shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-800 text-sm">
                  Test Ivaretatt på 3 minutter
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Følg denne enkle ruten for å teste prototypen:
                </p>
              </div>
            </div>

            <ol className="text-xs text-slate-600 space-y-2.5 list-decimal list-inside font-sans leading-relaxed">
              <li>
                <span className="font-semibold text-slate-700">Se hvilken merkedag</span> som kommer først under "Krever oppfølging".
              </li>
              <li>
                Trykk på knappen <span className="font-semibold text-indigo-700">“Følg opp”</span>.
              </li>
              <li>
                Trykk på <span className="font-semibold text-pink-600">“Bestill kake”</span> og kontroller at kosthensyn vises som antall i varselet.
              </li>
              <li>
                Klikk <span className="font-semibold text-emerald-600">“Generer med AI”</span> for å lage en ferdig bestillingstekst.
              </li>
              <li>
                Trykk <span className="font-semibold text-emerald-600">“Fullfør”</span> for å markere hendelsen som håndtert.
              </li>
              <li>
                Gå til <span className="font-semibold text-slate-700">“Ansatte”</span> i sidemenyen og legg til én testansatt.
              </li>
              <li>
                Sjekk at den nye merkedagen dukker opp i listen.
              </li>
            </ol>
            
            <p className="text-[10px] text-indigo-600/80 italic mt-1 leading-tight">
              Dette er en prototypevisning med simulerte eksempler for ledere.
            </p>
          </div>}

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-800 text-sm">
                  Kosthensyn på kontoret
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Aggregert anonym oversikt for alle aktive ansatte. Brukes for felles kakebestillinger.
                </p>
              </div>
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                <Coffee className="w-5 h-5" />
              </div>
            </div>

            {/* Bento Grid layout for food aggregates */}
            <div className="grid grid-cols-2 gap-2.5 mt-4" id="dietary-preferences-bento">
              {Object.entries(foodSummary).map(([prefName, count]) => {
                const hasMatch = count > 0;
                return (
                  <div
                    key={prefName}
                    className={`p-3 rounded-xl border flex flex-col justify-between h-20 transition-all ${
                      hasMatch
                        ? "bg-amber-50/50 border-amber-200/80 ring-amber-100"
                        : "bg-slate-50/30 border-slate-100"
                    }`}
                  >
                    <span className={`text-[10px] font-semibold ${hasMatch ? "text-amber-800" : "text-slate-400"}`}>
                      {FoodPreferenceLabels[prefName as FoodPreferenceType] ?? prefName}
                    </span>
                    <div className="flex justify-between items-baseline mt-2">
                      <span className={`text-xl font-display font-black ${hasMatch ? "text-amber-900" : "text-slate-300"}`}>
                        {count}
                      </span>
                      {hasMatch && (
                        <span className="text-[10px] text-amber-700 font-medium">trenger</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Privacy notice */}
            <PrivacyNotice className="mt-4">
              Appen lagrer ikke diagnoser eller helseopplysninger. Kosthensyn vises bare som antall, for å unngå unødvendig deling av individuelle hensyn.
            </PrivacyNotice>
          </div>
        </div>
      </div>
    </div>
  );
}
