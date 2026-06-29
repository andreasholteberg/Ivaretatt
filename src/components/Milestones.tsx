/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { CalendarPlus, ChevronRight, Power, Trash2, Download, Sparkles } from "lucide-react";
import { CelebrationEvent, CustomMilestone, EventStatus, EventType } from "../types";
import { formatDateNorwegian } from "../utils/db";
import { getNextReminderLabel } from "../utils/reminders";
import { downloadEventsICS } from "../utils/calendar";
import { summarizeActivity } from "../utils/activitySummary";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { PageHeader } from "./ui/PageHeader";
import { EmptyState } from "./ui/EmptyState";

interface MilestonesProps {
  events: CelebrationEvent[];
  customMilestones: CustomMilestone[];
  onOpenActionWizard: (event: CelebrationEvent) => void;
  onAddCustomMilestone: () => void;
  onToggleCustomMilestone: (milestoneId: string) => void;
  onDeleteCustomMilestone: (milestoneId: string) => void;
}

export default function Milestones({
  events,
  customMilestones,
  onOpenActionWizard,
  onAddCustomMilestone,
  onToggleCustomMilestone,
  onDeleteCustomMilestone,
}: MilestonesProps) {
  const upcoming = events.filter(
    (e) => e.status !== EventStatus.HANDLED && e.status !== EventStatus.SKIPPED
  );
  const handled = events.filter(
    (e) => e.status === EventStatus.HANDLED || e.status === EventStatus.SKIPPED
  );
  const summary = summarizeActivity(events);

  const displayTitle = (event: CelebrationEvent) =>
    event.type === EventType.BIRTHDAY && event.ageLabel
      ? `${event.title} fyller ${event.ageLabel}`
      : event.title;

  const daysText = (d: number) => {
    if (d === 0) return "I dag";
    if (d === 1) return "I morgen";
    if (d === 2) return "I overmorgen";
    if (d < 0) return `Passert for ${Math.abs(d)} dager siden`;
    return `Om ${d} dager`;
  };

  return (
    <div className="space-y-6 animate-fade-in" id="milestones-panel">

      <Card className="p-5">
        <PageHeader
          title="Merkedager"
          subtitle="Alle bursdager, arbeidsjubileer og egne markeringer ett sted. Vi sier fra i god tid."
          action={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => downloadEventsICS(upcoming)}>
                <Download className="h-4 w-4" /> Last ned kalender
              </Button>
              <Button onClick={onAddCustomMilestone} id="milestones-new">
                <CalendarPlus className="h-4 w-4" /> Ny merkedag
              </Button>
            </div>
          }
        />
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0"><Sparkles className="h-5 w-5" /></div>
          <div>
            <span className="text-xs font-semibold text-slate-400 block">Slik ligger du an</span>
            <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
              Du har ivaretatt <strong className="font-semibold text-slate-800">{summary.handled}</strong> {summary.handled === 1 ? "markering" : "markeringer"} så langt.
              {summary.upcomingSoon > 0
                ? ` ${summary.upcomingSoon} kommer de neste 30 dagene.`
                : " Ingenting haster akkurat nå – fint jobbet."}
              {summary.needsAction > 0 ? ` ${summary.needsAction} venter på deg nå.` : ""}
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
          Kommende ({upcoming.length})
        </h3>
        {upcoming.length === 0 ? (
          <Card>
            <EmptyState
              title="Ingenting på en stund"
              description="Når en merkedag nærmer seg, dukker den opp her – og du får et varsel i god tid."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {upcoming.map((event) => (
              <div key={event.id} className="bg-white rounded-xl border border-slate-200 p-3.5 flex justify-between items-start gap-3 hover:border-indigo-400 hover:shadow-xs transition-all">
                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] font-semibold text-slate-400 block">{event.typeLabel}</span>
                  <h4 className="font-semibold text-slate-800 text-sm truncate">{displayTitle(event)}</h4>
                  <p className="text-[11px] text-slate-500">{formatDateNorwegian(event.date)} · {daysText(event.daysRemaining)}</p>
                  <p className="text-[10px] text-indigo-600">{getNextReminderLabel(event)}</p>
                </div>
                <button type="button" onClick={() => onOpenActionWizard(event)} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors shrink-0" title="Følg opp" aria-label="Følg opp">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
          Egendefinerte merkedager ({customMilestones.length})
        </h3>
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-2">
          {customMilestones.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-400">Ingen egendefinerte merkedager er lagret ennå. Bruk «Ny merkedag» for å legge til lanseringer, teamdager eller andre markeringer.</p>
          ) : customMilestones.map((milestone) => (
            <div key={milestone.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-700">{milestone.title}</p>
                <p className="text-[10px] text-slate-400">{milestone.date} · {milestone.celebrationEnabled ? "Aktiv" : "Deaktivert"}</p>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onToggleCustomMilestone(milestone.id)} className="flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100">
                  <Power className="h-3 w-3" /> {milestone.celebrationEnabled ? "Deaktiver" : "Aktiver"}
                </button>
                <button type="button" onClick={() => {
                  if (confirm("Vil du slette denne merkedagen?")) onDeleteCustomMilestone(milestone.id);
                }} className="flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-[10px] font-semibold text-red-700 hover:bg-red-100">
                  <Trash2 className="h-3 w-3" /> Slett
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {handled.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-700 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            Markert ({handled.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {handled.map((event) => (
              <div key={event.id} className="bg-white rounded-xl border border-slate-100 p-3.5 opacity-75">
                <span className="text-[10px] font-semibold text-slate-400 block">{event.typeLabel}</span>
                <h4 className="font-semibold text-slate-700 text-sm truncate">{displayTitle(event)}</h4>
                <p className="text-[11px] text-slate-500">{formatDateNorwegian(event.date)}{event.handledAction ? ` · ${event.handledAction}` : ""}</p>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
