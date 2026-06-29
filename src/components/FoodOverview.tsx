/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Coffee, Heart, Info, AlertTriangle, Check, BookOpen } from "lucide-react";
import { FoodPreferenceType, FoodPreferenceLabels } from "../types";
import { PrivacyNotice } from "./PrivacyNotice";

interface FoodOverviewProps {
  foodSummary: Record<FoodPreferenceType, number>;
  activeEmployeesCount: number;
}

export default function FoodOverview({ foodSummary, activeEmployeesCount }: FoodOverviewProps) {
  
  // Helpful guidelines for leaders on what to order based on aggregates
  const guidelines = [
    {
      type: FoodPreferenceType.GLUTEN_FREE,
      title: "Glutenfritt",
      description: "Tåler ikke gluten (hvetemel, bygg, rug).",
      advice: "Bestill egne glutenfrie porsjonsstykker eller en hel glutenfri kake (f.eks. suksesskake eller mandelbunn). Pass på at kniven som brukes til å skjære kaken er helt ren og ikke har vært brukt på vanlig kake.",
      severity: "critical"
    },
    {
      type: FoodPreferenceType.DAIRY_FREE,
      title: "Melkefritt",
      description: "Reagerer på melkeprotein.",
      advice: "Melkehensyn krever helt melkefrie produkter. Gelékake, marengs eller fruktfat laget uten smør, fløte eller melk er trygge alternativer.",
      severity: "high"
    },
    {
      type: FoodPreferenceType.NUT_FREE,
      title: "Nøttefritt",
      description: "Reaksjon mot mandler, hasselnøtter, valnøtter osv.",
      advice: "Mange klassiske festkaker bruker mandelbunn. Sjekk alltid merkingen nøye. Velg gjerne en klassisk sjokoladekake eller gulrotkake uten nøtter.",
      severity: "critical"
    },
    {
      type: FoodPreferenceType.VEGETARIAN,
      title: "Vegetar",
      description: "Spiser ikke kjøtt eller gelantin fra dyr.",
      advice: "Mange kaker og bakverk inneholder gelatin (f.eks. ostekaker, mousse og gelélokk). Spør bakeren om de bruker vegetabilsk geleringsmiddel (som agar-agar) i stedet.",
      severity: "medium"
    },
    {
      type: FoodPreferenceType.VEGAN,
      title: "Vegansk",
      description: "Spiser ingen animalske produkter (egg, melk, gelatin).",
      advice: "Velg kaker bakt med plantebasert melk (havre/mandel) og uten egg. Vegansk sjokoladekake eller veganske boller/kanelsnurrer smaker kjempegodt for hele kontoret!",
      severity: "medium"
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in" id="food-overview-panel">
      
      {/* Aggregation summary widget */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 block">Bedriftens matprofil</span>
            <h3 className="font-display font-bold text-slate-800 text-lg flex items-center gap-1.5">
              <Coffee className="w-5 h-5 text-amber-500" /> Kosthensyn på kontoret
            </h3>
            <p className="text-xs text-slate-500">
              Disse tallene viser totale matpreferanser på tvers av dine {activeEmployeesCount} aktive ansatte.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 mt-5">
          {Object.entries(foodSummary).map(([pref, count]) => {
            const hasMatches = count > 0;
            return (
              <div
                key={pref}
                className={`p-4 rounded-xl border flex flex-col justify-between h-24 transition-all ${
                  hasMatches 
                    ? "bg-amber-50/45 border-amber-200 ring-amber-100/50" 
                    : "bg-slate-50/20 border-slate-100"
                }`}
              >
                <span className={`text-xs font-semibold ${hasMatches ? "text-amber-800" : "text-slate-400"}`}>
                  {FoodPreferenceLabels[pref as FoodPreferenceType] ?? pref}
                </span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className={`text-2xl font-display font-black ${hasMatches ? "text-amber-900" : "text-slate-300"}`}>
                    {count}
                  </span>
                  <span className={`text-[10px] font-medium ${hasMatches ? "text-amber-700" : "text-slate-400"}`}>
                    av {activeEmployeesCount} aktive
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Guide Cards in Norwegian */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
          <BookOpen className="w-4.5 h-4.5 text-slate-400" />
          Praktiske kakeråd til lederen
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {guidelines.map((guide) => {
            const hasMatchOnTeam = (foodSummary[guide.type] || 0) > 0;
            return (
              <div
                key={guide.title}
                className={`p-4 rounded-2xl border transition-all ${
                  hasMatchOnTeam
                    ? "bg-white border-amber-200 shadow-3xs hover:shadow-2xs"
                    : "bg-slate-50/50 border-slate-100 opacity-75"
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
                      {guide.title}
                      {hasMatchOnTeam && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold rounded-full text-[9px]">
                          Gjelder ditt team
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">{guide.description}</p>
                  </div>
                  
                  {guide.severity === "critical" ? (
                    <div className="p-1 bg-red-50 text-red-500 rounded-md" title="Viktig å ta hensyn til">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="p-1 bg-slate-100 text-slate-400 rounded-md">
                      <Info className="w-4 h-4" />
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed font-sans">
                  {guide.advice}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Privacy notice */}
      <PrivacyNotice>
        Kosthensyn lagres bare som faste valg og vises som antall — ingen fritekst, diagnoser eller helseopplysninger. Du får oversikt uten å lagre sensitiv informasjon.
      </PrivacyNotice>
    </div>
  );
}
