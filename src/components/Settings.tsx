/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Settings as SettingsIcon, MapPin, Building, ShieldCheck, RefreshCw, Sparkles, Check, AlertCircle, ShieldAlert, CheckSquare, BellRing, Mail, Download, Trash2, Power } from "lucide-react";
import { Button } from "./ui/Button";
import { FormField } from "./ui/FormField";
import { AgeDisplayMode, AppMode, CustomMilestone, GREETING_TONES, Organization, ReminderCheckResult, StorageStatus } from "../types";
import { AuthStatus } from "../auth/AuthContext";
import { runSystemTests, TestResult } from "../utils/tests";
import { DEFAULT_MILESTONE_BIRTHDAY_AGES, normalizeMilestoneBirthdayAges } from "../utils/birthdayPrivacy";

interface SettingsProps {
  organization: Organization;
  onUpdateOrganization: (updated: Organization) => void;
  onResetFactoryData: () => void | Promise<void>;
  developerMode: boolean;
  onRunReminderCheck: () => Promise<ReminderCheckResult>;
  reminderCheckResult: ReminderCheckResult | null;
  sentReminderCount: number;
  appMode: AppMode;
  storageStatus: StorageStatus;
  storageError: string;
  customMilestones: CustomMilestone[];
  onToggleCustomMilestone: (milestoneId: string) => void;
  onDeleteCustomMilestone: (milestoneId: string) => void;
  onExportOrganizationData: () => void;
  authStatus: AuthStatus;
  authenticatedEmail?: string;
  onSignOut: () => Promise<void>;
  configurationErrors: string[];
}

export default function Settings({
  organization,
  onUpdateOrganization,
  onResetFactoryData,
  developerMode,
  onRunReminderCheck,
  reminderCheckResult,
  sentReminderCount,
  appMode,
  storageStatus,
  storageError,
  customMilestones,
  onToggleCustomMilestone,
  onDeleteCustomMilestone,
  onExportOrganizationData,
  authStatus,
  authenticatedEmail,
  onSignOut,
  configurationErrors,
}: SettingsProps) {
  const [orgName, setOrgName] = useState<string>(organization.name);
  const [orgAddress, setOrgAddress] = useState<string>(organization.address);
  const [leaderEmail, setLeaderEmail] = useState<string>(organization.leaderEmail || "");
  const [ageMode, setAgeMode] = useState<AgeDisplayMode>(organization.showAgeInBirthdayReminders || "never");
  const [milestoneAgesInput, setMilestoneAgesInput] = useState<string>(
    (organization.milestoneBirthdayAges || [...DEFAULT_MILESTONE_BIRTHDAY_AGES]).join(", ")
  );
  const [toneMode, setToneMode] = useState<string>(organization.defaultGreetingTone || GREETING_TONES[0]);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [checkingReminders, setCheckingReminders] = useState(false);
  const [reminderError, setReminderError] = useState("");
  const saveMessageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Diagnostic states
  const [checkingHealth, setCheckingHealth] = useState<boolean>(false);
  const [healthStatus, setHealthStatus] = useState<{ status: string; geminiConfigured: boolean; emailConfigured?: boolean; emailMode?: string; fromEmailConfigured?: boolean; reminderEndpointProtected?: boolean; supabaseConfigured?: boolean; databaseConnected?: boolean } | null>(null);

  // Test results state
  const [testResults, setTestResults] = useState<TestResult[]>([]);

  const handleRunTests = () => {
    const results = runSystemTests();
    setTestResults(results);
  };

  useEffect(() => {
    setOrgName(organization.name);
    setOrgAddress(organization.address);
    setLeaderEmail(organization.leaderEmail || "");
    setAgeMode(organization.showAgeInBirthdayReminders || "never");
    setMilestoneAgesInput((organization.milestoneBirthdayAges || [...DEFAULT_MILESTONE_BIRTHDAY_AGES]).join(", "));
    setToneMode(organization.defaultGreetingTone || GREETING_TONES[0]);
  }, [organization]);

  useEffect(() => () => {
    if (saveMessageTimer.current) clearTimeout(saveMessageTimer.current);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const milestoneAges = normalizeMilestoneBirthdayAges(
      milestoneAgesInput
        .split(/[,\s;]+/)
        .map((value) => Number(value))
    );
    if (ageMode === "milestones_only" && milestoneAges.length === 0) {
      alert("Legg inn minst én gyldig milepælsalder, for eksempel 30, 40, 50, 60.");
      return;
    }
    onUpdateOrganization({
      id: organization.id,
      name: orgName,
      address: orgAddress,
      leaderEmail: leaderEmail.trim() || undefined,
      showAgeInBirthdayReminders: ageMode,
      milestoneBirthdayAges: milestoneAges.length > 0 ? milestoneAges : [...DEFAULT_MILESTONE_BIRTHDAY_AGES],
      defaultGreetingTone: toneMode,
    });
    setIsSaved(true);
    if (saveMessageTimer.current) clearTimeout(saveMessageTimer.current);
    saveMessageTimer.current = setTimeout(() => setIsSaved(false), 3000);
  };

  const handleReminderCheck = async () => {
    setCheckingReminders(true);
    setReminderError("");
    try {
      await onRunReminderCheck();
    } catch (error) {
      setReminderError(error instanceof Error ? error.message : "Varslingssjekken feilet.");
    } finally {
      setCheckingReminders(false);
    }
  };

  const checkServerHealth = async () => {
    setCheckingHealth(true);
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      setHealthStatus(data);
    } catch (err) {
      console.error(err);
      setHealthStatus({ status: "Frakoblet", geminiConfigured: false });
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkServerHealth();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in" id="settings-panel">
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left 2 columns: Org details */}
        <div className="md:col-span-2 space-y-6">
          <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-50 pb-3">
              <Building className="w-4.5 h-4.5 text-slate-400" />
              Virksomhetsinformasjon
            </h3>

            <div className="grid grid-cols-1 gap-4 text-xs">
              <FormField label="Bedriftens navn">
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Innova Consult AS"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                  id="input-settings-orgname"
                />
              </FormField>

              <FormField label="Lederens e-post for varsler" htmlFor="input-settings-leader-email" hint="Brukes bare som mottaker for merkedagsvarsler.">
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={leaderEmail}
                    onChange={(event) => setLeaderEmail(event.target.value)}
                    placeholder="leder@bedrift.no"
                    className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-4 focus:outline-hidden"
                    id="input-settings-leader-email"
                  />
                </div>
              </FormField>

              <FormField label="Bedriftens kontoradresse (for leverandøranbefalinger)" hint="Adressen låses som lokasjonsutgangspunkt. Dette forhindrer behov for GPS/leder-lokasjonssporing i henhold til personvernsretningslinjene.">
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={orgAddress}
                    onChange={(e) => setOrgAddress(e.target.value)}
                    placeholder="Storgata 12, 0155 Oslo"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                    id="input-settings-orgaddress"
                  />
                </div>
              </FormField>

              <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                <div>
                  <label className="font-semibold text-slate-700">Alder i bursdagsvarsler</label>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                    Fødselsår er valgfritt. Alder beregnes bare når varselet lages, og vises aldri med mindre både virksomheten og den ansatte har åpnet for det.
                  </p>
                </div>
                <select
                  value={ageMode}
                  onChange={(event) => setAgeMode(event.target.value as AgeDisplayMode)}
                  className="w-full rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
                  id="input-settings-age-mode"
                >
                  <option value="never">Vis aldri alder</option>
                  <option value="milestones_only">Vis bare ved milepælsbursdager</option>
                  <option value="always_when_available">Vis når fødselsår finnes og ansattinnstilling tillater det</option>
                </select>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-600">Milepælsaldre</label>
                  <input
                    type="text"
                    value={milestoneAgesInput}
                    onChange={(event) => setMilestoneAgesInput(event.target.value)}
                    placeholder="30, 40, 50, 60"
                    className="w-full rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs focus:outline-hidden"
                    id="input-settings-milestone-ages"
                  />
                  <p className="text-[10px] text-slate-500">Bruk komma eller mellomrom. Gyldige verdier er 1–120 år, maks 20 verdier.</p>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                <div>
                  <label className="font-semibold text-slate-700">Firmastemme for hilsener</label>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                    Standard tonefall som forhåndsvelges når du lager en hilsen. Du kan alltid endre tonen for den enkelte hilsenen.
                  </p>
                </div>
                <select
                  value={toneMode}
                  onChange={(event) => setToneMode(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-hidden"
                  id="input-settings-greeting-tone"
                >
                  {GREETING_TONES.map((tone) => (
                    <option key={tone} value={tone}>{tone}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-50">
              {isSaved && (
                <span className="text-emerald-600 font-medium text-xs flex items-center gap-1 mr-2 animate-fade-in">
                  <Check className="w-4 h-4" /> Endringer lagret!
                </span>
              )}
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-2xs"
                id="btn-save-settings"
              >
                Lagre endringer
              </button>
            </div>
          </form>

          {/* GDPR, Privacy & Guidelines */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-50 pb-3">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
              Retningslinjer for GDPR og personvern
            </h3>

            <div className="text-xs text-slate-600 space-y-3 leading-relaxed font-sans">
              <p>
                <strong>Bruk av appen:</strong> Denne appen hjelper ledere å huske merkedager og praktiske hensyn ved markeringer. Ikke legg inn diagnoser, helseforklaringer eller sensitive opplysninger. Kosthensyn skal kun brukes for praktisk matbestilling.
              </p>
              
              <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="font-bold text-slate-700 block mb-1">Informasjonstekst du kan dele med dine ansatte:</span>
                <p className="italic text-[11px] text-slate-500">
                  &quot;For å markere bursdager og arbeidsjubileer på en god måte, bruker vi et enkelt verktøy kalt &apos;Ivaretatt&apos;. Vi lagrer navn, fødselsdag og startdato. Fødselsår er valgfritt og brukes bare til å beregne alder i bursdagsvarsler dersom både virksomheten og du har åpnet for det. Vi registrerer eventuelle kosthensyn aggregert for å bestille riktig mat, helt uten medisinske diagnoser. Du kan når som helst be om å deaktivere, korrigere eller slette dine oppføringer.&quot;
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3 border-b border-slate-50 pb-3">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-800">
                <ShieldCheck className="h-4.5 w-4.5 text-indigo-600" /> Dataeksport
              </h3>
              <Button variant="secondary" size="sm" onClick={onExportOrganizationData} id="export-organization-data">
                <Download className="h-3.5 w-3.5" /> Eksporter JSON
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Eksporten inneholder organisasjonens lagrede data for utvikling og egen kontroll. Midlertidige tekstutkast og private notater tas ikke med.
            </p>
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-400">Egendefinerte merkedager administreres nå under «Merkedager».</p>
          </div>
        </div>

        {/* Right column: Diagnostics & system actions */}
        <div className="space-y-6">

          <div className="space-y-4 rounded-2xl border border-indigo-100 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-1.5 border-b border-indigo-50 pb-3 font-display text-sm font-bold text-indigo-800">
              <BellRing className="h-4.5 w-4.5 text-indigo-500" />
              Ledervarsler
            </h3>
            <div className="space-y-2 text-xs text-slate-500">
              <p>Kontrollerer 14, 7, 1 og 0 dager før og sender bare ett varsel per tidspunkt.</p>
              {developerMode && (
                <dl className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-[10px]">
                  <div className="flex justify-between gap-3"><dt>Appmodus</dt><dd className="font-semibold text-slate-700">{appMode === "demo" ? "Demo" : "Produksjon"}</dd></div>
                  <div className="flex justify-between gap-3"><dt>Lagring</dt><dd className={`font-semibold ${storageStatus.configured ? "text-emerald-700" : "text-amber-700"}`}>{storageStatus.label}</dd></div>
                  <div className="flex justify-between gap-3"><dt>Auth</dt><dd className={`font-semibold ${authStatus === "authenticated" || authStatus === "demo" ? "text-emerald-700" : "text-amber-700"}`}>{authStatus === "demo" ? "Demo" : authStatus === "authenticated" ? "Aktiv" : authStatus === "misconfigured" ? "Ikke konfigurert" : "Ikke innlogget"}</dd></div>
                  <div className="flex justify-between gap-3"><dt>Database</dt><dd className={`font-semibold ${healthStatus?.databaseConnected ? "text-emerald-700" : "text-amber-700"}`}>{healthStatus?.databaseConnected ? "Tilkoblet" : "Ikke tilkoblet"}</dd></div>
                  <div className="flex justify-between gap-3"><dt>Organisasjon</dt><dd className="max-w-36 truncate font-mono font-semibold text-slate-700">{organization.id || "Mangler"}</dd></div>
                  <div className="flex justify-between gap-3"><dt>E-post</dt><dd className={`font-semibold ${healthStatus?.emailConfigured ? "text-emerald-700" : "text-amber-700"}`}>{healthStatus?.emailConfigured ? "Aktivert" : "Simulert"}</dd></div>
                  <div className="flex justify-between gap-3"><dt>Varslingsendepunkt</dt><dd className="font-semibold text-slate-700">{healthStatus?.reminderEndpointProtected ? "Cron-beskyttet" : "Kun utvikling"}</dd></div>
                </dl>
              )}
              {storageError && <p role="alert" className="rounded-lg bg-red-50 p-2 text-[10px] text-red-700">{storageError}</p>}
              {developerMode && configurationErrors.map((error) => <p key={error} role="alert" className="rounded-lg bg-amber-50 p-2 text-[10px] text-amber-800">{error}</p>)}
              {authenticatedEmail && <p className="text-[10px] text-slate-400">Innlogget som {authenticatedEmail}</p>}
              <p className="text-[10px] text-slate-400">{sentReminderCount} varsler er registrert som sendt eller simulert i aktiv lagring.</p>
            </div>
            {reminderCheckResult && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-[10px] text-slate-600">
                <span>{reminderCheckResult.sent} sendt</span>
                <span>{reminderCheckResult.simulated} simulert</span>
                <span>{reminderCheckResult.alreadySent} allerede sendt</span>
                <span>{reminderCheckResult.failed} feil</span>
              </div>
            )}
            {reminderError && <p role="alert" className="text-xs text-red-600">{reminderError}</p>}
            <button type="button" onClick={handleReminderCheck} disabled={checkingReminders || appMode === "production"} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50" id="run-reminder-check" title={appMode === "production" ? "Produksjonskjøring må gjøres av en beskyttet serverjobb." : undefined}>
              <RefreshCw className={`h-4 w-4 ${checkingReminders ? "animate-spin" : ""}`} />
              {checkingReminders ? "Kjører varslingssjekk…" : appMode === "production" ? "Kjøres av serverjobb" : "Kjør varslingssjekk nå"}
            </button>
            {appMode === "production" && authStatus === "authenticated" && (
              <Button variant="secondary" onClick={onSignOut} className="w-full">Logg ut</Button>
            )}
          </div>
          
          {developerMode ? (
            <>
              {/* Gemini & Server Status card */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
                <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-50 pb-3">
                  <Sparkles className="w-4.5 h-4.5 text-indigo-500" />
                  AI & Integrasjoner
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1.5 border-b border-slate-50">
                    <span className="text-slate-500">Server Status:</span>
                    {checkingHealth ? (
                      <span className="text-slate-400 font-semibold animate-pulse">Sjekker...</span>
                    ) : healthStatus ? (
                      <span className="text-emerald-600 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Aktiv
                      </span>
                    ) : (
                      <span className="text-slate-400 font-semibold">Ukjent</span>
                    )}
                  </div>

                  <div className="flex justify-between items-center py-1.5 border-b border-slate-50">
                    <span className="text-slate-500">Gemini 3.5 AI:</span>
                    {checkingHealth ? (
                      <span className="text-slate-400 font-semibold animate-pulse">Sjekker...</span>
                    ) : healthStatus?.geminiConfigured ? (
                      <span className="text-indigo-600 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Tilkoblet
                      </span>
                    ) : (
                      <span className="text-amber-600 font-semibold flex items-center gap-1" title="Mangler API-nøkkel. Bruker smart fallback-modus.">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Fallback aktiv
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-slate-400 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-150">
                    {healthStatus?.geminiConfigured ? (
                      "Gemini API-nøkkel er konfigurert. Kake-, blomsterbestillinger og hilsener blir generert direkte av AI på serveren uten å dele private personopplysninger."
                    ) : (
                      "API-nøkkel mangler eller er ikke lagret. Appen kjører i en smart fallback-modus og produserer ferdige forhåndsdefinerte norske maler. Du kan legge inn en server-side AI-nøkkel i miljøvariablene (.env) for å slå på AI."
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={checkServerHealth}
                    disabled={checkingHealth}
                    className="w-full py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? "animate-spin" : ""}`} /> Oppdater diagnostikk
                  </button>
                </div>
              </div>

              {/* System Test Card */}
              <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-xs space-y-4">
                <h3 className="font-display font-bold text-indigo-800 text-sm flex items-center gap-1.5 border-b border-indigo-50 pb-3">
                  <ShieldAlert className="w-4.5 h-4.5 text-indigo-500" />
                  Ivaretatt Systemtester (Kritisk Audit)
                </h3>

                <p className="text-xs text-slate-500 leading-relaxed">
                  Kjør de innebygde, strenge personvern- og robusthetstestene for å verifisere at appen ivaretar GDPR, leap-year-beregninger, anonymisering og ekskluderingstester feilfritt.
                </p>

                {testResults.length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-150">
                    {testResults.map((r, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs border-b border-slate-100 pb-1.5 last:border-0 last:pb-0">
                        {r.status === "success" ? (
                          <span className="text-emerald-600 font-bold shrink-0 flex items-center justify-center w-4 h-4 bg-emerald-50 rounded-full mt-0.5" title="Suksess">✓</span>
                        ) : (
                          <span className="text-red-500 font-bold shrink-0 flex items-center justify-center w-4 h-4 bg-red-50 rounded-full mt-0.5" title="Feilet">✗</span>
                        )}
                        <div>
                          <span className="font-bold text-slate-700 block">{r.name}</span>
                          <p className="text-[10px] text-slate-500 leading-normal">{r.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRunTests}
                  className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-xl text-xs border border-indigo-150 transition-colors flex items-center justify-center gap-1.5"
                >
                  <CheckSquare className="w-4 h-4 text-indigo-500" />
                  Kjør innebygde systemtester
                </button>
              </div>
            </>
          ) : (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-2">
              <span className="font-semibold text-slate-700 block">Systeminnstillinger</span>
              <p className="leading-relaxed">
                Tekniske integrasjoner og systemsikkerhetsdiagnostikk er skjult for testbrukere for å unngå unødvendig kompleksitet.
              </p>
              <p className="text-[11px] text-indigo-600">
                Tips: Slå på <strong>Teknisk visning</strong> for systemstatus og diagnostikk.
              </p>
            </div>
          )}

          {/* Demo data can never reset production storage. */}
          {appMode === "demo" ? <div className="bg-white p-5 rounded-2xl border border-red-100 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-red-800 text-sm flex items-center gap-1.5 border-b border-red-50 pb-3">
              <RefreshCw className="w-4.5 h-4.5 text-red-500" />
              Demomodus og nullstilling
            </h3>

            <p className="text-xs leading-relaxed text-slate-500">
              Nullstiller all demodata til utgangspunktet. Dette påvirker bare denne nettleseren og kan ikke angres.
            </p>
            <button
              type="button"
              onClick={onResetFactoryData}
              className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-700 font-semibold rounded-xl text-xs border border-red-150 transition-colors flex items-center justify-center gap-1.5"
              id="btn-reset-factory-data"
            >
              <RefreshCw className="w-4 h-4 text-red-500" />
              Nullstill demodata
            </button>
          </div> : null}
        </div>
      </div>
    </div>
  );
}
