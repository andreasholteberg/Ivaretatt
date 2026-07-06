/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  X,
  Cake,
  Flower,
  Mail,
  CheckCircle,
  Copy,
  Sparkles,
  MapPin,
  Phone,
  Globe,
  Clock,
  ChevronRight,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Check,
  Gift
} from "lucide-react";
import { CelebrationEvent, EventChecklist, FoodPreferenceType, FoodPreferenceLabels, GREETING_TONES, VendorSuggestion, Employee } from "../types";
import { INITIAL_VENDORS, buildAllowedAIPayload } from "../utils/db";
import { PrivacyNotice } from "./PrivacyNotice";

interface ActionModalProps {
  event: CelebrationEvent;
  employeesCount: number;
  allEmployeesFoodSummary: Record<FoodPreferenceType, number>;
  employees: Employee[];
  checklist?: EventChecklist;
  onChecklistChange?: (patch: Partial<EventChecklist>) => void;
  defaultGreetingTone?: string;
  authToken?: string;
  organizationId: string;
  organizationName: string;
  onClose: () => void;
  onComplete: (actionType: string, notes: string) => void;
}

type TabType = "select" | "kake" | "blomster" | "hilsen" | "ferdig";

export default function ActionModal({
  event,
  employeesCount,
  allEmployeesFoodSummary,
  employees,
  checklist = {},
  onChecklistChange,
  defaultGreetingTone,
  authToken,
  organizationId,
  organizationName,
  onClose,
  onComplete,
}: ActionModalProps) {
  const [currentTab, setCurrentTab] = useState<TabType>("select");
  const [loading, setLoading] = useState<boolean>(false);
  const [generatedText, setGeneratedText] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [aiSource, setAiSource] = useState<string>("");
  const [vendorRecipientEmail, setVendorRecipientEmail] = useState<string>("");
  const [vendorInquiryStatus, setVendorInquiryStatus] = useState<"idle" | "sending" | "sent" | "simulated" | "error">("idle");
  const [vendorInquiryMessage, setVendorInquiryMessage] = useState<string>("");

  const formatAiSource = (source: string): string => {
    if (!source) return "";
    if (source.toLowerCase().includes("fallback") || source.toLowerCase().includes("mal")) {
      return "ferdig mal";
    }
    return "laget med AI";
  };

  // Leders egne innspill flettes inn lokalt i teksten, men sendes aldri til AI.
  const withNotes = (text: string, notes: string, label: string) =>
    notes.trim() ? text + "\n\n" + label + ": " + notes.trim() : text;

  // Kake State
  const [cakeNotes, setCakeNotes] = useState<string>("");
  
  // Blomster State
  const [flowerBudget, setFlowerBudget] = useState<string>("500");
  const [flowerNotes, setFlowerNotes] = useState<string>("");

  // Hilsen State
  const [greetingTone, setGreetingTone] = useState<string>(defaultGreetingTone || "Varm og profesjonell");

  // Loading indicator messages
  const [loadingMsg, setLoadingMsg] = useState<string>("Tenker...");

  const vendors = INITIAL_VENDORS;
  const bakeries = vendors.filter((v) => v.type === "Bakeri");
  const florists = vendors.filter((v) => v.type === "Blomster");

  // Format aggregated preferences for upcoming cake orders
  const activePrefs = Object.entries(allEmployeesFoodSummary)
    .filter(([pref, count]) => count > 0 && pref !== FoodPreferenceType.NO_FOOD_CELEBRATION)
    .map(([pref, count]) => `${count} trenger ${FoodPreferenceLabels[pref as FoodPreferenceType].toLowerCase()}`);

  const preferencesSummaryString = activePrefs.length > 0 
    ? activePrefs.join(", ") 
    : "Ingen registrerte kosthensyn på teamet.";

  // Ferdige hilsen-maler (uten AI): fylles inn lokalt, sparer tokens.
  const greetingName = event.employeeFirstName ? `Kjære ${event.employeeFirstName}` : "Kjære alle";
  const greetingOccasion = event.type === "Bursdag" ? "dagen" : event.type === "Arbeidsjubileum" ? "jubileet" : "markeringen";
  const greetingTemplates = [
    { label: "Varm", text: `${greetingName}, gratulerer så mye med ${greetingOccasion}! Vi setter stor pris på deg og alt du bidrar med. Håper du får en riktig fin dag.` },
    { label: "Kort og enkel", text: `Gratulerer med ${greetingOccasion}${event.employeeFirstName ? ", " + event.employeeFirstName : ""}! Vi håper du får en flott dag.` },
    { label: "Takk for innsatsen", text: `${greetingName}, tusen takk for den verdifulle innsatsen din – den betyr mye for oss alle. Gratulerer med ${greetingOccasion}!` },
  ];

  // Reset copied state when text changes
  useEffect(() => {
    setCopied(false);
    setVendorInquiryStatus("idle");
    setVendorInquiryMessage("");
  }, [generatedText]);

  // Loading animation message rotating
  useEffect(() => {
    let interval: any;
    if (loading) {
      const msgs = [
        "Sjekker personvernsregler...",
        "Formulerer på feilfri norsk...",
        "Søker etter de beste formuleringene...",
        "Ferdigstiller utkast..."
      ];
      let i = 0;
      interval = setInterval(() => {
        setLoadingMsg(msgs[i % msgs.length]);
        i++;
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const requestHeaders = () => ({
    "Content-Type": "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
  });

  // 1. Generate Custom Greeting with AI
  const generateGreeting = async () => {
    setLoading(true);
    setLoadingMsg("Skriver personlig hilsen...");
    if (!event.employeeFirstName) {
      setGeneratedText(`Vi markerer ${event.title} og ønsker alle en fin og meningsfull markering. Takk til alle som bidrar til å gjøre dagen god.`);
      setAiSource("fallback (ingen ansattdata sendt)");
      setLoading(false);
      return;
    }
    try {
      const safePayload = buildAllowedAIPayload("greeting", {
        firstName: event.employeeFirstName,
        eventType: event.type === "Bursdag" ? "birthday" : event.type === "Arbeidsjubileum" ? "anniversary" : "custom",
        tone: greetingTone,
        ageLabel: event.ageLabel,
        isMilestoneBirthday: event.isMilestoneBirthday,
      });

      const response = await fetch("/api/generate-greeting", {
        method: "POST",
        headers: requestHeaders(),
        body: JSON.stringify({ ...safePayload, organizationId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Hilsen kunne ikke genereres.");
      setGeneratedText(data.text);
      setAiSource(data.source);
    } catch (error) {
      console.error(error);
      setGeneratedText(`Kjære ${event.employeeFirstName}, gratulerer så mye med ${event.type.toLowerCase()}! Vi setter utrolig stor pris på deg og den flotte innsatsen din på kontoret.`);
      setAiSource("fallback (nettverksfeil)");
    } finally {
      setLoading(false);
    }
  };

  // 2. Generate Cake Order email with AI
  const generateCakeOrder = async () => {
    setLoading(true);
    setLoadingMsg("Analyserer kosthensyn og lager forespørsel...");
    try {
      const safePayload = buildAllowedAIPayload("cake", {
        eventType: event.type === "Bursdag" ? "birthday" : event.type === "Arbeidsjubileum" ? "anniversary" : "custom",
        peopleCount: employeesCount,
        employees: employees,
      });

      const response = await fetch("/api/generate-cake-order", {
        method: "POST",
        headers: requestHeaders(),
        body: JSON.stringify({ ...safePayload, organizationId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Kakeforespørsel kunne ikke genereres.");
      setGeneratedText(withNotes(data.text, cakeNotes, "PS til bakeren"));
      setAiSource(data.source);
    } catch (error) {
      console.error(error);
      setGeneratedText(withNotes(`Hei! Vi ønsker å høre om dere kan levere kake til en markering for ${employeesCount} personer. Vi må ta hensyn til: ${preferencesSummaryString}.`, cakeNotes, "PS til bakeren"));
      setAiSource("fallback (nettverksfeil)");
    } finally {
      setLoading(false);
    }
  };

  // 3. Generate Flower Order email with AI
  const generateFlowerOrder = async () => {
    setLoading(true);
    setLoadingMsg("Skriver til blomsterbutikken...");
    try {
      const safePayload = buildAllowedAIPayload("flower", {
        eventType: event.type === "Bursdag" ? "birthday" : event.type === "Arbeidsjubileum" ? "anniversary" : "custom",
        budgetLevel: flowerBudget === "300" ? "low" : flowerBudget === "800" ? "high" : "medium",
        deliveryContext: "workplace",
      });

      const response = await fetch("/api/generate-flower-order", {
        method: "POST",
        headers: requestHeaders(),
        body: JSON.stringify({ ...safePayload, organizationId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Blomsterforespørsel kunne ikke genereres.");
      setGeneratedText(withNotes(data.text, flowerNotes, "PS til blomsterbutikken"));
      setAiSource(data.source);
    } catch (error) {
      console.error(error);
      setGeneratedText(withNotes(`Hei! Vi ønsker å høre om dere kan lage en blomsterbukett til ${event.type.toLowerCase()} med budsjett ${flowerBudget} kr. Kan dere levere dette til vår adresse?`, flowerNotes, "PS til blomsterbutikken"));
      setAiSource("fallback (nettverksfeil)");
    } finally {
      setLoading(false);
    }
  };

  const sendVendorInquiry = async (inquiryType: "cake" | "flower") => {
    setVendorInquiryStatus("sending");
    setVendorInquiryMessage("");
    try {
      if (!vendorRecipientEmail.trim()) {
        throw new Error("Skriv inn leverandørens e-postadresse før du sender forespørselen.");
      }
      const cakePayload = inquiryType === "cake"
        ? buildAllowedAIPayload("cake", {
          eventType: event.type === "Bursdag" ? "birthday" : event.type === "Arbeidsjubileum" ? "anniversary" : "custom",
          peopleCount: employeesCount,
          employees,
        })
        : undefined;
      const response = await fetch("/api/vendor-inquiries/send", {
        method: "POST",
        headers: requestHeaders(),
        body: JSON.stringify({
          confirmed: true,
          organizationId,
          organizationName,
          recipientEmail: vendorRecipientEmail.trim(),
          inquiryType,
          ...(inquiryType === "cake" ? {
            peopleCount: employeesCount,
            foodRequirements: cakePayload?.foodRequirements,
          } : {
            budgetLevel: flowerBudget === "300" ? "low" : flowerBudget === "800" ? "high" : "medium",
            deliveryContext: "workplace",
          }),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Forespørselen kunne ikke sendes.");
      setVendorInquiryStatus(data.status === "sent" ? "sent" : "simulated");
      setVendorInquiryMessage(data.message || (data.status === "sent" ? "Forespørsel er sendt." : "Simulert forespørsel er registrert."));
    } catch (error) {
      setVendorInquiryStatus("error");
      setVendorInquiryMessage(error instanceof Error ? error.message : "Forespørselen kunne ikke sendes.");
    }
  };

  const renderVendorInquiryControls = (inquiryType: "cake" | "flower", buttonId: string) => (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
      <p className="text-[11px] text-slate-600 leading-relaxed">
        Dette sender en forespørsel til leverandøren. Det er ikke en automatisk bestilling eller betaling.
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          value={vendorRecipientEmail}
          onChange={(e) => setVendorRecipientEmail(e.target.value)}
          placeholder="leverandor@example.no"
          className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          aria-label="Leverandørens e-postadresse"
        />
        <button
          type="button"
          onClick={() => sendVendorInquiry(inquiryType)}
          disabled={vendorInquiryStatus === "sending"}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1"
          id={buttonId}
        >
          <Mail className="w-3.5 h-3.5" />
          {vendorInquiryStatus === "sending" ? "Sender..." : "Send forespørsel"}
        </button>
      </div>
      {vendorInquiryMessage && (
        <p className={`text-[11px] ${vendorInquiryStatus === "error" ? "text-red-700" : "text-emerald-700"}`}>
          {vendorInquiryMessage}
        </p>
      )}
    </div>
  );

  const handleFinish = (actionType: string) => {
    onComplete(actionType, generatedText || `Markert som håndtert via ${actionType}`);
    setCurrentTab("ferdig");
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="action-modal">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full">
              {event.type}
            </span>
            <h3 className="font-display text-lg font-bold text-slate-800 mt-1">
              Følg opp: {event.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            id="close-modal-btn"
            aria-label="Lukk oppfølging"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Tabs */}
        <div className="p-6 overflow-y-auto flex-1">
          {currentTab === "select" && (
            <div className="space-y-4">
              <p className="text-slate-600 text-sm">
                Velg hva du ønsker å gjøre for å markere denne dagen. Appen hjelper deg å forberede tekst eller forespørsler, helt lokalt og personvernvennlig.
              </p>

              {/* Aggregated alert for dietary if cake is related */}
              {event.foodRelevant && activePrefs.length > 0 && (
                <div className="p-3.5 bg-amber-50 text-amber-900 rounded-xl border border-amber-100 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block mb-0.5">Viktig angående kosthensyn på kontoret:</span>
                    <span className="opacity-90">{preferencesSummaryString}.</span>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <span className="text-xs font-semibold text-slate-600 block">Sjekkliste for markeringen</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!checklist.greeting} onChange={() => onChecklistChange?.({ greeting: !checklist.greeting })} className="h-4 w-4 accent-indigo-600" />
                    Hilsen skrevet
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!checklist.food} onChange={() => onChecklistChange?.({ food: !checklist.food })} className="h-4 w-4 accent-indigo-600" />
                    Kake/mat avklart
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!checklist.dietary} onChange={() => onChecklistChange?.({ dietary: !checklist.dietary })} className="h-4 w-4 accent-indigo-600" />
                    Kosthensyn sjekket
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!checklist.flowers} onChange={() => onChecklistChange?.({ flowers: !checklist.flowers })} className="h-4 w-4 accent-indigo-600" />
                    Blomster vurdert
                  </label>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">Ansvarlig (valgfritt)</label>
                  <input type="text" value={checklist.assignedTo || ""} onChange={(e) => onChecklistChange?.({ assignedTo: e.target.value || undefined })} placeholder="Hvem ordner dette?" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {event.foodRelevant && <button
                  onClick={() => {
                    setCurrentTab("kake");
                    setGeneratedText("");
                  }}
                  className="p-4 rounded-xl border border-slate-200 text-left hover:border-indigo-500 hover:bg-indigo-50/20 hover:shadow-xs transition-all group flex gap-3.5 items-start"
                  id="btn-action-cake"
                >
                  <div className="p-2.5 bg-pink-50 text-pink-600 rounded-lg group-hover:bg-pink-100 transition-colors">
                    <Cake className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-800 text-sm">Lag kakeforespørsel</h4>
                    <p className="text-xs text-slate-500 mt-1">Viser lokale bakerier og setter opp en forespørsel basert på aggregerte kosthensyn.</p>
                  </div>
                </button>}

                {event.flowerRelevant && <button
                  onClick={() => {
                    setCurrentTab("blomster");
                    setGeneratedText("");
                  }}
                  className="p-4 rounded-xl border border-slate-200 text-left hover:border-indigo-500 hover:bg-indigo-50/20 hover:shadow-xs transition-all group flex gap-3.5 items-start"
                  id="btn-action-flowers"
                >
                  <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-100 transition-colors">
                    <Flower className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-800 text-sm">Lag blomsterforespørsel</h4>
                    <p className="text-xs text-slate-500 mt-1">Finn lokale blomsterbutikker og opprett en trygg forespørsel.</p>
                  </div>
                </button>}

                {event.greetingRelevant && <button
                  onClick={() => {
                    setCurrentTab("hilsen");
                    setGeneratedText("");
                  }}
                  className="p-4 rounded-xl border border-slate-200 text-left hover:border-indigo-500 hover:bg-indigo-50/20 hover:shadow-xs transition-all group flex gap-3.5 items-start"
                  id="btn-action-greeting"
                >
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-100 transition-colors">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-800 text-sm">Lag hilsen</h4>
                    <p className="text-xs text-slate-500 mt-1">Lag en varm norsk tekst. Merkedager uten ansatt bruker en trygg, generell mal.</p>
                  </div>
                </button>}

                <button
                  onClick={() => handleFinish("Direkte markert")}
                  className="p-4 rounded-xl border border-slate-200 text-left hover:border-slate-400 hover:bg-slate-50 transition-all group flex gap-3.5 items-start"
                  id="btn-action-direct"
                >
                  <div className="p-2.5 bg-slate-100 text-slate-600 rounded-lg">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-800 text-sm">Marker som ordnet</h4>
                    <p className="text-xs text-slate-500 mt-1">Lukk oppgaven som håndtert direkte, uten kake- eller hilsengenerering.</p>
                  </div>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <PrivacyNotice>
                  Ingen sensitive opplysninger registreres. Bare anonymiserte, aggregerte tall sendes til AI.
                </PrivacyNotice>
              </div>
            </div>
          )}

          {/* TAB 1: KAKEFORESPØRSEL */}
          {currentTab === "kake" && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-slate-800 flex items-center gap-2">
                  <Cake className="w-5 h-5 text-pink-500" /> Kakeforespørsel til kontoret
                </h4>
                <button onClick={() => setCurrentTab("select")} className="text-xs text-indigo-600 hover:underline">
                  Tilbake til valg
                </button>
              </div>

              {/* Dietary Preferences aggregate block */}
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-100 space-y-2">
                <span className="text-xs font-semibold text-amber-800 block">Kosthensyn på kontoret ({employeesCount} ansatte):</span>
                {activePrefs.length > 0 ? (
                  <ul className="grid grid-cols-2 gap-1.5 text-xs text-amber-900">
                    {activePrefs.map((pref, index) => (
                      <li key={index} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        {pref}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">Ingen spesielle kosthensyn registrert på aktive ansatte.</p>
                )}
                <p className="text-[10px] text-amber-700/80 leading-relaxed mt-2 pt-1 border-t border-amber-100/50">
                  Personvernbeskyttet: Ingen ansattnavn knyttes til disse kosthensynene i forespørselsmalen.
                </p>
              </div>

              {/* Local bakeries suggestions */}
              <div>
                <div className="flex justify-between items-center mb-2.5">
                  <span className="text-xs font-semibold text-slate-500">Lokale bakerier (eksempler)</span>
                </div>
                <div className="space-y-2.5">
                  {bakeries.map((bakery) => (
                    <div key={bakery.id} className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 text-xs transition-all flex justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          {bakery.name}
                          <span className="px-1.5 py-0.5 bg-yellow-50 text-yellow-700 rounded-md font-mono text-[10px]">★ {bakery.rating}</span>
                        </div>
                        <div className="text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {bakery.address} ({bakery.distance} unna)
                        </div>
                        <div className="text-slate-600 italic mt-1 font-sans">{bakery.note}</div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col justify-between text-[11px] text-slate-400">
                        <span><Clock className="w-3 h-3 inline mr-1" />{bakery.openingHours}</span>
                        <span className="text-indigo-600 hover:underline cursor-pointer"><Globe className="w-3 h-3 inline mr-1" />{bakery.website}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Input for custom requests */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Egne innspill til bakeren (f.eks. kakesmak, tekst på kaken eller leveringstid):</label>
                <textarea
                  value={cakeNotes}
                  onChange={(e) => setCakeNotes(e.target.value)}
                  placeholder="F.eks. Skriv 'Gratulerer med dagen, Lise!' på kaken. Ønsker levering kl. 11:30."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                  rows={2}
                />
                <span className="text-[10px] text-slate-400 block leading-tight mt-1">
                  Legges til nederst i teksten du kopierer selv (sendes ikke til AI eller leverandør automatisk). Ikke skriv inn diagnoser, helseopplysninger eller private forhold.
                </span>
              </div>

              {/* Trigger Generation */}
              <div className="flex gap-2">
                <button
                  onClick={generateCakeOrder}
                  disabled={loading}
                  className="flex-1 py-2.5 px-4 bg-pink-600 text-white rounded-xl text-xs font-medium hover:bg-pink-700 active:bg-pink-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  id="btn-generate-cake-ai"
                >
                  <Sparkles className="w-4 h-4" /> Lag forespørselstekst
                </button>
              </div>

              {/* Result Area */}
              {loading && (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
                  <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs text-slate-500">{loadingMsg}</p>
                </div>
              )}

              {generatedText && !loading && (
                <div className="space-y-2 animate-fade-in">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Utkast til forespørsel ({formatAiSource(aiSource)}):</span>
                    <button
                      onClick={copyToClipboard}
                      className="text-indigo-600 hover:underline flex items-center gap-1"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Kopiert!" : "Kopier tekst"}
                    </button>
                  </div>
                  <textarea
                    value={generatedText}
                    onChange={(e) => setGeneratedText(e.target.value)}
                    className="w-full p-3.5 text-sm font-sans bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 h-44 leading-relaxed"
                  />
                  {renderVendorInquiryControls("cake", "btn-send-cake-inquiry")}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-1 border-t border-slate-100/50 mt-1">
                    <span className="text-[10px] text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100 flex items-center gap-1 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Se gjennom teksten. Du kan kopiere den, eller sende en trygg forespørsel etter tydelig bekreftelse.
                    </span>
                    <button
                      onClick={() => handleFinish(vendorInquiryStatus === "sent" ? "Kakeforespørsel sendt" : vendorInquiryStatus === "simulated" ? "Simulert kakeforespørsel" : "Kakeforespørsel håndtert")}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 shrink-0"
                      id="btn-complete-cake"
                    >
                      <Check className="w-4 h-4" /> Marker som håndtert
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BLOMSTERFORESPØRSEL */}
          {currentTab === "blomster" && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-slate-800 flex items-center gap-2">
                  <Flower className="w-5 h-5 text-emerald-500" /> Blomsterforespørsel
                </h4>
                <button onClick={() => setCurrentTab("select")} className="text-xs text-indigo-600 hover:underline">
                  Tilbake til valg
                </button>
              </div>

              {/* Local Florists suggestions */}
              <div>
                <div className="flex justify-between items-center mb-2.5">
                  <span className="text-xs font-semibold text-slate-500">Blomsterbutikker (eksempler)</span>
                </div>
                <div className="space-y-2.5">
                  {florists.map((florist) => (
                    <div key={florist.id} className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 text-xs transition-all flex justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          {florist.name}
                          <span className="px-1.5 py-0.5 bg-yellow-50 text-yellow-700 rounded-md font-mono text-[10px]">★ {florist.rating}</span>
                        </div>
                        <div className="text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {florist.address} ({florist.distance} unna)
                        </div>
                        <div className="text-slate-600 italic mt-1 font-sans">{florist.note}</div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col justify-between text-[11px] text-slate-400">
                        <span><Clock className="w-3 h-3 inline mr-1" />{florist.openingHours}</span>
                        <span className="text-indigo-600 hover:underline cursor-pointer"><Globe className="w-3 h-3 inline mr-1" />{florist.website}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Budget slider */}
              <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center text-xs text-slate-600 font-semibold">
                  <span>Anslått budsjett:</span>
                  <span className="text-emerald-700 text-sm font-bold">{flowerBudget} kr</span>
                </div>
                <input
                  type="range"
                  min="300"
                  max="1200"
                  step="50"
                  value={flowerBudget}
                  onChange={(e) => setFlowerBudget(e.target.value)}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>300 kr (Enkel)</span>
                  <span>600 kr (Mellomstor)</span>
                  <span>1200 kr (Luksus)</span>
                </div>
              </div>

              {/* Input for flower notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Egne innspill til blomsterbutikken (farge, anledning, leveringsinfo):</label>
                <textarea
                  value={flowerNotes}
                  onChange={(e) => setFlowerNotes(e.target.value)}
                  placeholder="F.eks. Ønsker lyse, fargerike blomster. Må leveres i resepsjonen innen torsdag morgen."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                  rows={2}
                />
                <span className="text-[10px] text-slate-400 block leading-tight mt-1">
                  Legges til nederst i teksten du kopierer selv (sendes ikke til AI eller leverandør automatisk). Ikke skriv inn diagnoser, helseopplysninger eller private forhold.
                </span>
              </div>

              {/* Trigger Generation */}
              <button
                onClick={generateFlowerOrder}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-emerald-600 text-white rounded-xl text-xs font-medium hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                id="btn-generate-flowers-ai"
              >
                <Sparkles className="w-4 h-4" /> Lag forespørselstekst
              </button>

              {/* Result Area */}
              {loading && (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
                  <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs text-slate-500">{loadingMsg}</p>
                </div>
              )}

              {generatedText && !loading && (
                <div className="space-y-2 animate-fade-in">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Utkast til forespørsel ({formatAiSource(aiSource)}):</span>
                    <button
                      onClick={copyToClipboard}
                      className="text-indigo-600 hover:underline flex items-center gap-1"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Kopiert!" : "Kopier tekst"}
                    </button>
                  </div>
                  <textarea
                    value={generatedText}
                    onChange={(e) => setGeneratedText(e.target.value)}
                    className="w-full p-3.5 text-sm font-sans bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 h-44 leading-relaxed"
                  />
                  {renderVendorInquiryControls("flower", "btn-send-flower-inquiry")}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-1 border-t border-slate-100/50 mt-1">
                    <span className="text-[10px] text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100 flex items-center gap-1 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Se gjennom teksten. Du kan kopiere den, eller sende en trygg forespørsel etter tydelig bekreftelse.
                    </span>
                    <button
                      onClick={() => handleFinish(vendorInquiryStatus === "sent" ? "Blomsterforespørsel sendt" : vendorInquiryStatus === "simulated" ? "Simulert blomsterforespørsel" : "Blomsterforespørsel håndtert")}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 shrink-0"
                      id="btn-complete-flowers"
                    >
                      <Check className="w-4 h-4" /> Marker som håndtert
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HILSEN */}
          {currentTab === "hilsen" && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-slate-800 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-indigo-500" /> Skriv en varm hilsen med AI
                </h4>
                <button onClick={() => setCurrentTab("select")} className="text-xs text-indigo-600 hover:underline">
                  Tilbake til valg
                </button>
              </div>

              {/* Tone settings */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 block">Velg tonefall for hilsenen</span>
                <div className="grid grid-cols-3 gap-2">
                  {GREETING_TONES.map((tone) => (
                    <button
                      key={tone}
                      onClick={() => setGreetingTone(tone)}
                      className={`px-3 py-2 text-xs font-medium rounded-xl border text-center transition-all ${
                        greetingTone === tone
                          ? "bg-indigo-50 border-indigo-300 text-indigo-700 ring-indigo-200"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ferdige maler (uten AI) */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 block">Eller bruk en ferdig mal – uten AI</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {greetingTemplates.map((template) => (
                    <button
                      key={template.label}
                      onClick={() => { setGeneratedText(template.text); setAiSource("mal"); }}
                      className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-center transition-all"
                    >
                      {template.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trigger Generation */}
              <button
                onClick={generateGreeting}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-indigo-600 text-white rounded-xl text-xs font-medium hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                id="btn-generate-greeting-ai"
              >
                <Sparkles className="w-4 h-4" /> Generer gratulasjonstekst
              </button>

              {/* Result Area */}
              {loading && (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
                  <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs text-slate-500">{loadingMsg}</p>
                </div>
              )}

              {generatedText && !loading && (
                <div className="space-y-2 animate-fade-in">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Utkast til hilsen ({formatAiSource(aiSource)}):</span>
                    <button
                      onClick={copyToClipboard}
                      className="text-indigo-600 hover:underline flex items-center gap-1"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Kopiert!" : "Kopier tekst"}
                    </button>
                  </div>
                  <textarea
                    value={generatedText}
                    onChange={(e) => setGeneratedText(e.target.value)}
                    className="w-full p-3.5 text-sm font-sans bg-indigo-50/20 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 h-32 leading-relaxed"
                  />
                  <p className="text-[10px] text-slate-400">
                    Kopier hilsenen og send den på Teams, Slack, e-post eller skriv den i et fysisk kort.
                  </p>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-1 border-t border-slate-100/50 mt-1">
                    <span className="text-[10px] text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 flex items-center gap-1 font-medium">
                      <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                      E-post sendes ikke. Kopier teksten og send manuelt.
                    </span>
                    <button
                      onClick={() => handleFinish("Personlig hilsen")}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 shrink-0"
                      id="btn-complete-greeting"
                    >
                      <Check className="w-4 h-4" /> Marker hilsen som sendt
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentTab === "ferdig" && (
            <div className="space-y-5 animate-fade-in text-center py-6">
              <div className="mx-auto w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
                <CheckCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h4 className="font-display text-lg font-bold text-slate-800">Markeringen er ivaretatt</h4>
                <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Fint jobbet! Husk å sende teksten du kopierte. Du kan lukke dette vinduet.
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
                id="btn-close-after-finish"
              >
                Lukk
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
