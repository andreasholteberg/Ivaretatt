import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { CalendarPlus } from "lucide-react";
import { Button } from "./ui/Button";
import { ModalShell } from "./ui/ModalShell";
import {
  CustomMilestone,
  CustomMilestoneCategory,
  CustomMilestoneCategoryLabels,
  CustomMilestoneScope,
  DEFAULT_REMINDER_OFFSETS,
  Employee,
} from "../types";

interface CustomMilestoneModalProps {
  organizationId: string;
  employees: Employee[];
  onClose: () => void;
  onSave: (milestone: CustomMilestone) => void;
}

export function CustomMilestoneModal({
  organizationId,
  employees,
  onClose,
  onSave,
}: CustomMilestoneModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<CustomMilestoneCategory>("custom");
  const [scope, setScope] = useState<CustomMilestoneScope>("organization");
  const [employeeId, setEmployeeId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [foodRelevant, setFoodRelevant] = useState(false);
  const [flowerRelevant, setFlowerRelevant] = useState(false);
  const [greetingRelevant, setGreetingRelevant] = useState(true);
  const [reminderOffsets, setReminderOffsets] = useState<number[]>([
    ...DEFAULT_REMINDER_OFFSETS,
  ]);

  const toggleOffset = (offset: number) => {
    setReminderOffsets((current) => current.includes(offset)
      ? current.filter((value) => value !== offset)
      : [...current, offset].sort((a, b) => b - a));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (scope === "employee" && !employeeId) return;
    if (scope === "team" && !teamName.trim()) return;

    const now = new Date().toISOString();
    onSave({
      id: crypto.randomUUID(),
      organizationId,
      title: title.trim(),
      date,
      category,
      scope,
      ...(scope === "employee" ? { employeeId } : {}),
      ...(scope === "team" ? { teamName: teamName.trim() } : {}),
      createdByUserId: "leader-1",
      celebrationEnabled: true,
      foodRelevant,
      flowerRelevant,
      greetingRelevant,
      reminderOffsets: [...reminderOffsets],
      status: "upcoming",
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <ModalShell onClose={onClose} title="Ny merkedag" subtitle="Legg inn viktige datoer du vil huske i god tid.">
        <form onSubmit={handleSubmit} className="space-y-5 p-6 text-sm">
          <p className="rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900">
            Du kan bruke dette til lanseringer, teamdager, interne markeringer eller andre frister.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 sm:col-span-2">
              <span className="font-semibold text-slate-700">Tittel</span>
              <input
                required
                maxLength={160}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="F.eks. Lansering av nytt produkt"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-indigo-500 focus:outline-hidden"
                id="custom-milestone-title"
              />
              <span className="block text-[10px] leading-relaxed text-amber-700">
                Ikke skriv inn sensitive personopplysninger, diagnoser eller private forhold i tittelen.
              </span>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-slate-700">Dato</span>
              <input required type="date" value={date} onChange={(event) => setDate(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-indigo-500 focus:outline-hidden" id="custom-milestone-date" />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-slate-700">Type merkedag</span>
              <select value={category} onChange={(event) => setCategory(event.target.value as CustomMilestoneCategory)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus:border-indigo-500 focus:outline-hidden" id="custom-milestone-category">
                {Object.entries(CustomMilestoneCategoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-slate-700">Gjelder for</span>
              <select value={scope} onChange={(event) => setScope(event.target.value as CustomMilestoneScope)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus:border-indigo-500 focus:outline-hidden" id="custom-milestone-scope">
                <option value="organization">Hele virksomheten</option>
                <option value="team">Team</option>
                <option value="employee">Ansatt</option>
                <option value="custom">Annet</option>
              </select>
            </label>

            {scope === "employee" && (
              <label className="space-y-1.5">
                <span className="font-semibold text-slate-700">Velg ansatt</span>
                <select required value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus:border-indigo-500 focus:outline-hidden" id="custom-milestone-employee">
                  <option value="">Velg ansatt</option>
                  {employees.filter((employee) => employee.isActive).map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>
                  ))}
                </select>
              </label>
            )}

            {scope === "team" && (
              <label className="space-y-1.5">
                <span className="font-semibold text-slate-700">Teamnavn</span>
                <input required value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="F.eks. Produktteamet" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-indigo-500 focus:outline-hidden" id="custom-milestone-team" />
              </label>
            )}
          </div>

          <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-xs font-bold text-slate-500">Aktuelle handlinger</legend>
            {[
              ["Mat eller kake", foodRelevant, setFoodRelevant],
              ["Blomster", flowerRelevant, setFlowerRelevant],
              ["Hilsen eller tekst", greetingRelevant, setGreetingRelevant],
            ].map(([label, checked, setter]) => (
              <label key={label as string} className="flex items-center justify-between gap-3 text-xs text-slate-700">
                <span>{label as string}</span>
                <input type="checkbox" checked={checked as boolean} onChange={(event) => (setter as Dispatch<SetStateAction<boolean>>)(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
              </label>
            ))}
          </fieldset>

          <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-xs font-bold text-slate-500">Varsling</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DEFAULT_REMINDER_OFFSETS.map((offset) => (
                <label key={offset} className="flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={reminderOffsets.includes(offset)} onChange={() => toggleOffset(offset)} className="h-4 w-4 accent-indigo-600" />
                  {offset === 0 ? "Samme dag" : `${offset} ${offset === 1 ? "dag" : "dager"} før`}
                </label>
              ))}
            </div>
            <p className="text-[10px] text-slate-500">
              Varsler sendes til lederens e-post når varslingsmotoren er aktivert.
            </p>
          </fieldset>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="quiet" onClick={onClose}>Avbryt</Button>
            <Button type="submit" disabled={reminderOffsets.length === 0} id="save-custom-milestone">
              <CalendarPlus className="h-4 w-4" /> Lagre
            </Button>
          </div>
        </form>
    </ModalShell>
  );
}
