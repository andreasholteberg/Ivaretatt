/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { CheckCircle2, Circle, ChevronRight, Rocket } from "lucide-react";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";

interface OnboardingChecklistProps {
  employeesCount: number;
  hasMarkering: boolean;
  hasCompanyVoice: boolean;
  onNavigate: (tab: string) => void;
  onAddCustomMilestone: () => void;
}

// Rolig, progresjons-bevisst onboarding. Viser hva som er gjort, og bare ETT
// neste-steg om gangen (ikke en knappevegg). Returnerer null når alt er klart,
// så den forsvinner av seg selv – ingen permanent maning.
export default function OnboardingChecklist({
  employeesCount,
  hasMarkering,
  hasCompanyVoice,
  onNavigate,
  onAddCustomMilestone,
}: OnboardingChecklistProps) {
  const steps = [
    {
      done: employeesCount > 0,
      title: "Legg til folkene dine",
      description: "Navn og bursdag holder for å komme i gang.",
      cta: "Gå til Ansatte",
      onClick: () => onNavigate("employees"),
    },
    {
      done: hasMarkering,
      title: "Ha minst én merkedag",
      description: "Bursdager kommer automatisk når du legger inn folk. Du kan også legge til egne markeringer.",
      cta: "Ny merkedag",
      onClick: onAddCustomMilestone,
    },
    {
      done: hasCompanyVoice,
      title: "Sett firmastemmen",
      description: "Velg et standard tonefall for hilsener i Innstillinger.",
      cta: "Gå til Innstillinger",
      onClick: () => onNavigate("settings"),
    },
  ];

  const doneCount = steps.filter((step) => step.done).length;
  if (doneCount === steps.length) return null;

  const nextIndex = steps.findIndex((step) => !step.done);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Rocket className="w-5 h-5" /></div>
          <h3 className="font-display font-bold text-slate-800 text-sm">Kom i gang</h3>
        </div>
        <span className="text-xs font-semibold text-slate-400">{doneCount} av {steps.length} klart</span>
      </div>

      <ul className="mt-4 space-y-2.5">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3">
            {step.done
              ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              : <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />}
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium ${step.done ? "text-slate-400 line-through" : "text-slate-800"}`}>
                {step.title}
              </p>
              {!step.done && index === nextIndex && (
                <>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{step.description}</p>
                  <Button onClick={step.onClick} className="mt-2.5">
                    {step.cta} <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
