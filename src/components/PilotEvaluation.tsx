import React, { useState } from "react";
import { ClipboardCheck, Star, ThumbsUp, ThumbsDown, Send, CheckCircle, HelpCircle } from "lucide-react";
import { AuditLog } from "../types";
import { createSafeAuditEntry } from "../utils/db";

interface PilotEvaluationProps {
  onAddAuditLog: (log: AuditLog) => void;
}

export default function PilotEvaluation({ onAddAuditLog }: PilotEvaluationProps) {
  // Guide Checkboxes
  const [completedSteps, setCompletedSteps] = useState<boolean[]>([
    false, false, false, false, false, false, false, false, false
  ]);

  const toggleStep = (index: number) => {
    const updated = [...completedSteps];
    updated[index] = !updated[index];
    setCompletedSteps(updated);
  };

  // Feedback state
  const [q1, setQ1] = useState<string>("");
  const [q2Rating, setQ2Rating] = useState<number>(0);
  const [q2Comment, setQ2Comment] = useState<string>("");
  const [q3, setQ3] = useState<string>("");
  const [q4Rating, setQ4Rating] = useState<number>(0);
  const [q4Comment, setQ4Comment] = useState<string>("");
  const [q5, setQ5] = useState<string>("");
  const [q5Comment, setQ5Comment] = useState<string>("");
  const [q6Text, setQ6Text] = useState<string>("");
  const [q7Text, setQ7Text] = useState<string>("");
  const [q8, setQ8] = useState<string>("");

  const [submitted, setSubmitted] = useState<boolean>(false);

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Save locally
    const feedbackData = {
      q1,
      q2: { rating: q2Rating, comment: q2Comment },
      q3,
      q4: { rating: q4Rating, comment: q4Comment },
      q5: { answer: q5, comment: q5Comment },
      q6: q6Text,
      q7: q7Text,
      q8,
      submittedAt: new Date().toISOString()
    };
    
    // Pilot feedback is session-only and is not mixed into organization data.
    sessionStorage.setItem("ivaretatt_pilot_feedback", JSON.stringify(feedbackData));

    // Add audit log entry
    const logEntry = createSafeAuditEntry(
      "Lederpilot-tilbakemelding",
      "pilot-feedback",
      "System",
      "Evaluering ble lagret lokalt. Ingen sensitive opplysninger lagret."
    );
    onAddAuditLog(logEntry);

    setSubmitted(true);
  };

  const stepsList = [
    "Dette er en prototype — ikke skriv inn ekte navn eller sensitive diagnoser.",
    "Bruk demodataene som allerede ligger inne for å gjøre deg kjent.",
    "Bruk cirka 3 minutter på å utforske løsningen.",
    "Se hvilken merkedag som kommer først under 'Krever oppfølging'.",
    "Trykk på 'Følg opp' og velg 'Bestill kake'.",
    "Kontroller at kosthensyn vises aggregert som antall for å ivareta personvern.",
    "Klikk på 'Generer med AI' for å lage en ferdig bestillingstekst, og marker kaken som bestilt.",
    "Gå til 'Ansatte' og legg til én fiktiv testansatt.",
    "Sjekk at den nye merkedagen dukker opp riktig på oversikten."
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Intro Header */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display font-bold text-slate-800 text-lg">Lederpilot & Evaluering</h2>
            <p className="text-xs text-slate-500">
              Takk for at du hjelper oss med å gjøre Ivaretatt trygg, enkel og verdifull for ledere.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Interactive Test Guide */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/30 rounded-2xl border border-indigo-150 p-5 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-2">
              <CheckCircle className="w-4.5 h-4.5 text-indigo-500" />
              Test Ivaretatt på 3 minutter
            </h3>
            
            <p className="text-xs text-slate-600 leading-relaxed">
              Følg disse stegene for å gjøre en rask og komplett gjennomgang av prototypen:
            </p>

            <div className="space-y-3">
              {stepsList.map((step, idx) => (
                <label 
                  key={idx}
                  className={`flex items-start gap-2.5 p-2 rounded-xl transition-all cursor-pointer text-xs ${
                    completedSteps[idx] 
                      ? "bg-emerald-50/50 border border-emerald-100 text-slate-500" 
                      : "bg-white border border-slate-100 text-slate-700 hover:border-slate-200"
                  }`}
                >
                  <input 
                    type="checkbox"
                    checked={completedSteps[idx]}
                    onChange={() => toggleStep(idx)}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className={completedSteps[idx] ? "line-through text-slate-400" : ""}>
                    {step}
                  </span>
                </label>
              ))}
            </div>

            <div className="pt-2 text-[10px] text-indigo-600/80 leading-relaxed border-t border-indigo-100/50 flex gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Når du har gått gjennom punktene, svar på de 8 enkle spørsmålene til høyre.</span>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Evaluation Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-5">
            <h3 className="font-display font-bold text-slate-800 text-sm border-b border-slate-50 pb-3 flex items-center gap-2">
              <HelpCircle className="w-4.5 h-4.5 text-indigo-500" />
              Tilbakemeldingsskjema for ledere
            </h3>

            {submitted ? (
              <div className="text-center py-10 space-y-4 animate-fade-in">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-slate-800 text-base">Tusen takk for tilbakemeldingen!</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Svarene dine er lagret lokalt i nettleseren. Dette gir oss uvurderlig innsikt til den videre utviklingen av Ivaretatt.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-xl transition-colors"
                  >
                    Send et nytt svar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-5">
                
                {/* Spørsmål 1 */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    1. Forstod du hva appen gjorde innen 30 sekunder?
                  </label>
                  <div className="flex gap-2">
                    {["Ja", "Delvis", "Nei"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQ1(opt)}
                        className={`flex-1 py-2 text-xs font-medium rounded-xl border transition-all ${
                          q1 === opt 
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs" 
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Spørsmål 2 */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    2. Var dashboardet lett å forstå? (1-5 stjerner)
                  </label>
                  <div className="flex gap-1.5 items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setQ2Rating(star)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star 
                          className={`w-6 h-6 ${
                            star <= q2Rating 
                              ? "text-amber-400 fill-amber-400" 
                              : "text-slate-200"
                          }`}
                        />
                      </button>
                    ))}
                    {q2Rating > 0 && (
                      <span className="text-xs font-bold text-slate-500 ml-2">{q2Rating} av 5</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={q2Comment}
                    onChange={(e) => setQ2Comment(e.target.value)}
                    placeholder="Eventuell kommentar til dashboardet..."
                    className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Spørsmål 3 */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    3. Var det nyttig å se merkedager på denne måten?
                  </label>
                  <div className="flex gap-2">
                    {["Ja", "Delvis", "Nei"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQ3(opt)}
                        className={`flex-1 py-2 text-xs font-medium rounded-xl border transition-all ${
                          q3 === opt 
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs" 
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Spørsmål 4 */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    4. Var kake-/blomsterflyten praktisk? (1-5 stjerner)
                  </label>
                  <div className="flex gap-1.5 items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setQ4Rating(star)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star 
                          className={`w-6 h-6 ${
                            star <= q4Rating 
                              ? "text-amber-400 fill-amber-400" 
                              : "text-slate-200"
                          }`}
                        />
                      </button>
                    ))}
                    {q4Rating > 0 && (
                      <span className="text-xs font-bold text-slate-500 ml-2">{q4Rating} av 5</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={q4Comment}
                    onChange={(e) => setQ4Comment(e.target.value)}
                    placeholder="Kommentar til flyten for kake og blomster..."
                    className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Spørsmål 5 */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    5. Var kosthensyn vist på en trygg og nyttig måte?
                  </label>
                  <div className="flex gap-2">
                    {["Ja", "Delvis", "Nei"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQ5(opt)}
                        className={`flex-1 py-2 text-xs font-medium rounded-xl border transition-all ${
                          q5 === opt 
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs" 
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={q5Comment}
                    onChange={(e) => setQ5Comment(e.target.value)}
                    placeholder="Kommentar til personvern eller visning av kosthensyn..."
                    className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Spørsmål 6 */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    6. Hva var unødvendig?
                  </label>
                  <textarea
                    value={q6Text}
                    onChange={(e) => setQ6Text(e.target.value)}
                    placeholder="Skriv inn dine innspill her..."
                    rows={2}
                    className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Spørsmål 7 */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    7. Hva manglet?
                  </label>
                  <textarea
                    value={q7Text}
                    onChange={(e) => setQ7Text(e.target.value)}
                    placeholder="Skriv inn dine innspill her..."
                    rows={2}
                    className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Spørsmål 8 */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    8. Ville du betalt 99–199 kr/mnd for dette i din virksomhet?
                  </label>
                  <div className="flex gap-2">
                    {["Ja, absolutt", "Kanskje", "Nei"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQ8(opt)}
                        className={`flex-1 py-2 text-xs font-medium rounded-xl border transition-all ${
                          q8 === opt 
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs" 
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                  id="btn-submit-feedback"
                >
                  <Send className="w-4 h-4" /> Send evaluering til lokal lagring
                </button>
              </form>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
