/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ShieldCheck, Database, EyeOff, Sparkles, ClipboardList, Clock, Download } from "lucide-react";
import { Organization, FoodPreferenceLabels, FoodPreferenceType } from "../types";
import { PageHeader } from "./ui/PageHeader";
import { Card } from "./ui/Card";
import { PrivacyNotice } from "./PrivacyNotice";

interface PrivacyPageProps {
  organization: Organization;
}

const ageSettingText: Record<string, string> = {
  never: "Alder vises aldri i påminnelser.",
  milestones_only: "Alder vises bare ved runde dager, for eksempel 30, 40 eller 50 år.",
  always_when_available: "Alder kan vises i påminnelser når den ansatte selv har sagt ja.",
};

// Rolig, leder-vennlig oppsummering av personvern. Beskriver hvordan appen
// faktisk oppfører seg – ikke et juridisk dokument. Behandlingsansvarlig må
// fastsette endelige rutiner før produksjon.
export default function PrivacyPage({ organization }: PrivacyPageProps) {
  const foodList = Object.values(FoodPreferenceType)
    .filter((type) => type !== FoodPreferenceType.NO_FOOD_CELEBRATION)
    .map((type) => FoodPreferenceLabels[type].toLowerCase())
    .join(", ");
  const ageText = ageSettingText[organization.showAgeInBirthdayReminders || "never"];

  return (
    <div className="space-y-5 animate-fade-in max-w-3xl">
      <PageHeader
        title="Personvern i Ivaretatt"
        subtitle="Kort og tydelig om hva appen lagrer, hva den ikke lagrer, og hva som deles med AI."
      />

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0"><ShieldCheck className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Tanken bak</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ivaretatt skal hjelpe deg å huske bursdager, jubileer og egne merkedager – uten å bli et HR-system.
              Derfor lagrer appen minst mulig, og bare det som faktisk trengs for å minne deg på en markering i god tid.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0"><Database className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Hva appen lagrer</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Navn på de ansatte, fødselsdato (dag og måned, og år bare hvis det er fylt inn), eventuell startdato i jobben,
              og e-post hvis du legger den inn. I tillegg lagres kosthensyn fra en fast liste: {foodList}.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              For hver person lagres også enkle valg: om de ønsker markering, om alder kan vises, og om de vil være med på mat-markeringer.
              Egne merkedager lagres med tittel, dato og type. Til slutt lagres bedriftens navn og adresse.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0"><EyeOff className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Hva appen ikke lagrer</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ingen diagnoser, helseopplysninger eller private notater om de ansatte. Felt som ser ut som sensitive opplysninger
              (for eksempel diagnose, helse, sykdom, allergi eller frie notater) blir automatisk avvist før noe lagres.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Alder lagres aldri som et tall – den regnes ut der og da hvis den skal vises. {ageText}
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0"><Sparkles className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Hva som sendes til AI</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Når du lager en hilsen eller en bestilling med AI, sendes bare det aller nødvendigste: fornavn til en hilsen,
              type markering og ønsket tone. Kosthensyn sendes kun som antall – for eksempel «3 trenger glutenfritt» – aldri
              koblet til navn.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hele lista over ansatte sendes aldri, og ingenting sensitivt sendes. Er AI utilgjengelig, bruker appen ferdige maler i stedet.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0"><ClipboardList className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Sjekklister og notater til leverandør</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sjekklisten for en markering lagrer bare avkrysninger og et valgfritt navn på hvem som er ansvarlig.
              Notatene dine til bakeren eller blomsterbutikken flettes inn i bestillingsteksten lokalt hos deg, og sendes aldri til AI.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0"><Clock className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Oppbevaring</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tanken er at slettede opplysninger fjernes helt etter en stund, og at tekniske spor (sendte påminnelser og
              aktivitetslogg) ryddes jevnlig. De foreslåtte vinduene er omtrent 90 dager for slettede data, 180 dager for
              sendte påminnelser og 365 dager for tekniske logger.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Dette er foreløpige forslag som må bekreftes av den som er ansvarlig for personopplysningene før de settes i drift.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0"><Download className="w-5 h-5" /></div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-slate-800 text-sm">Innsyn og eksport</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Du kan når som helst hente ut en kopi av bedriftens data fra Innstillinger. Aktivitetsloggen er teknisk og
              tellende – den er ment for feilsøking, ikke som overvåking av enkeltpersoner.
            </p>
          </div>
        </div>
      </Card>

      <PrivacyNotice>
        Ivaretatt er fortsatt under utvikling. Denne siden beskriver hvordan appen er bygd, men endelige personvernrutiner
        og avtaler fastsettes av bedriften før reell bruk.
      </PrivacyNotice>
    </div>
  );
}
