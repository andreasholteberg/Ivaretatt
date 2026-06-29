/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Plus,
  Trash,
  Upload,
  UserPlus,
  X,
  AlertCircle,
  Check,
  Edit2,
  Users,
  Search,
  EyeOff,
  Activity,
  FileText
} from "lucide-react";
import { Employee, FoodPreferenceType, FoodPreferenceLabels } from "../types";
import { Button } from "./ui/Button";
import { EmptyState } from "./ui/EmptyState";

interface EmployeeListProps {
  employees: Employee[];
  onAddEmployee: (employee: Omit<Employee, "id">) => void;
  onUpdateEmployee: (updated: Employee) => void;
  onDeleteEmployee: (id: string) => void;
  onImportCSV: (csvText: string) => { success: number; errors: string[] } | null;
}

export default function EmployeeList({
  employees,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onImportCSV,
}: EmployeeListProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  
  // CSV Import State
  const [showImport, setShowImport] = useState<boolean>(false);
  const [csvText, setCsvText] = useState<string>("");
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);

  // New Employee Form State
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [birthDay, setBirthDay] = useState<string>("15");
  const [birthMonth, setBirthMonth] = useState<string>("6");
  const [birthYear, setBirthYear] = useState<string>("");
  const [ageDisplayEnabled, setAgeDisplayEnabled] = useState<boolean>(false);
  const [birthdayPriority, setBirthdayPriority] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>("");
  const [wantsMarking, setWantsMarking] = useState<boolean>(true);
  const [selectedPrefs, setSelectedPrefs] = useState<FoodPreferenceType[]>([]);

  const togglePreference = (pref: FoodPreferenceType) => {
    if (pref === FoodPreferenceType.NO_FOOD_CELEBRATION) {
      // If "no food marking" is selected, clear other preferences
      if (selectedPrefs.includes(FoodPreferenceType.NO_FOOD_CELEBRATION)) {
        setSelectedPrefs([]);
      } else {
        setSelectedPrefs([FoodPreferenceType.NO_FOOD_CELEBRATION]);
      }
      return;
    }

    // Filter out "no food marking" if selecting anything else
    let newList = selectedPrefs.filter((p) => p !== FoodPreferenceType.NO_FOOD_CELEBRATION);
    if (newList.includes(pref)) {
      newList = newList.filter((p) => p !== pref);
    } else {
      newList.push(pref);
    }
    setSelectedPrefs(newList);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName) {
      alert("Fornavn og etternavn er påkrevd.");
      return;
    }

    onAddEmployee({
      firstName,
      lastName,
      email: email || undefined,
      birthDay: parseInt(birthDay),
      birthMonth: parseInt(birthMonth),
      birthYear: birthYear ? parseInt(birthYear) : undefined,
      ageDisplayEnabled,
      birthdayPriority: birthdayPriority ? "important" : "normal",
      startDate: startDate || undefined,
      isActive: true,
      wantsMarking,
      foodPreferences: selectedPrefs,
    });

    // Reset Form
    setFirstName("");
    setLastName("");
    setEmail("");
    setBirthDay("15");
    setBirthMonth("6");
    setBirthYear("");
    setAgeDisplayEnabled(false);
    setBirthdayPriority(false);
    setStartDate("");
    setWantsMarking(true);
    setSelectedPrefs([]);
    setShowAddForm(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    onUpdateEmployee(editingEmployee);
    setEditingEmployee(null);
  };

  const handleCSVImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    const res = onImportCSV(csvText);
    setImportResult(res);
    if (res && res.success > 0) {
      setCsvText("");
      setTimeout(() => {
        setShowImport(false);
        setImportResult(null);
      }, 3000);
    }
  };

  const loadExampleCSV = () => {
    setCsvText([
      "Fornavn,Etternavn,Epost,BursdagDag,BursdagMåned,Fødselsår,Startdato,Kosthensyn",
      "Ole,Nordmann,ole.nordmann@innovaconsult.no,18,11,,2020-08-01,Glutenfritt",
      "Kari,Svensen,kari.svensen@innovaconsult.no,4,9,1986,2022-02-15,Vegetar;Melkefritt",
      "Astrid,Lind,astrid.lind@innovaconsult.no,12,7,,2024-05-01,Ønsker ikke matmarkering",
      "Sven,Larson,sven.larson@innovaconsult.no,30,6,1996,2015-06-30,Nøttefritt",
    ].join("\n"));
  };

  // Filter employees based on search
  const filteredEmployees = employees.filter((emp) => {
    const full = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    return full.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6 animate-fade-in" id="employee-list-panel">
      
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-2xs">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Søk etter ansatte..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            id="employee-search-input"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <Button
            variant="secondary"
            className="flex-1 sm:flex-none"
            onClick={() => {
              setShowImport(true);
              setShowAddForm(false);
              setImportResult(null);
            }}
            id="btn-open-csv"
          >
            <Upload className="w-4 h-4" /> Importer CSV
          </Button>
          
          <Button
            className="flex-1 sm:flex-none shadow-2xs"
            onClick={() => {
              setShowAddForm(true);
              setShowImport(false);
            }}
            id="btn-open-add"
          >
            <UserPlus className="w-4 h-4" /> Ny ansatt
          </Button>
        </div>
      </div>

      {/* CSV IMPORT FORM */}
      {showImport && (
        <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-xs space-y-4 animate-fade-in">
          <div className="flex justify-between items-center">
            <h4 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <Upload className="w-4.5 h-4.5 text-indigo-500" /> Importer ansatte fra CSV-tekst
            </h4>
            <button onClick={() => setShowImport(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Lim inn kommadelte eller semikolon-delte rader direkte inn her for å masseimportere teamet ditt. 
            Det gjør det superenkelt å flytte listen fra Excel eller Google Sheets.
          </p>

          <form onSubmit={handleCSVImportSubmit} className="space-y-3">
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Fornavn,Etternavn,Epost,BursdagDag,BursdagMåned,Startdato,Kosthensyn&#10;Ola,Svensen,ola@firma.no,15,6,2019-08-01,Glutenfritt"
              className="w-full h-40 p-3 font-mono text-xs border border-slate-200 rounded-xl focus:outline-hidden"
              id="csv-textarea"
            />
            
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={loadExampleCSV}
                className="text-xs text-indigo-600 hover:underline flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" /> Sett inn eksempeldata
              </button>
              
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowImport(false)}
                >
                  Avbryt
                </Button>
                <Button
                  type="submit"
                  id="btn-import-submit"
                >
                  Utfør import
                </Button>
              </div>
            </div>
          </form>

          {importResult && (
            <div className={`p-3 rounded-xl border text-xs space-y-1 ${
              importResult.errors.length > 0 ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}>
              <div className="font-semibold flex items-center gap-1.5">
                {importResult.errors.length > 0 ? <AlertCircle className="w-4 h-4 text-amber-600" /> : <Check className="w-4 h-4 text-emerald-600" />}
                <span>Importert {importResult.success} ansatte suksessfullt.</span>
              </div>
              {importResult.errors.map((err, i) => (
                <p key={i} className="text-[11px] opacity-90">{err}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD EMPLOYEE FORM */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 animate-fade-in" id="add-employee-form">
          <div className="flex justify-between items-center">
            <h4 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <UserPlus className="w-4.5 h-4.5 text-indigo-600" /> Legg til ny ansatt
            </h4>
            <button type="button" onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Navn */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Fornavn *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="F.eks. Lise"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                id="input-add-firstname"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Etternavn *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="F.eks. Berg"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                id="input-add-lastname"
              />
            </div>

            {/* Epost */}
            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-slate-600">E-postadresse (Valgfritt)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="lise.berg@innovaconsult.no"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
              />
            </div>

            {/* Bursdag */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Fødselsdag (Dag) *</label>
              <select
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
              >
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}.
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Fødselsmåned *</label>
              <select
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
              >
                {[
                  "Januar", "Februar", "Mars", "April", "Mai", "Juni",
                  "Juli", "August", "September", "Oktober", "November", "Desember"
                ].map((month, i) => (
                  <option key={i + 1} value={i + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Fødselsår (valgfritt)</label>
              <input
                type="number"
                min="1900"
                max={new Date().getFullYear()}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="F.eks. 1986"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
              />
              <p className="text-[10px] text-slate-400">Brukes bare til beregnet alder når dette er tillatt.</p>
            </div>

            {/* Startdato */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Ansettelsesdato / Startdato</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden font-mono"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:col-span-2">
              <span className="block text-[10px] font-bold text-slate-500">Bursdag og personvern</span>
              <label className="flex items-start gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={ageDisplayEnabled}
                  onChange={(e) => setAgeDisplayEnabled(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  Ansatt har samtykket/ønsker at beregnet alder kan vises i ledervarsler når virksomhetsinnstillingen tillater det.
                </span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={birthdayPriority}
                  onChange={(e) => setBirthdayPriority(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Marker bursdagen som viktig, for eksempel ved rund dag eller ønsket ekstra oppfølging.</span>
              </label>
            </div>

            {/* Wishes markings toggle */}
            <div className="flex items-center gap-2 pt-5 sm:pl-2">
              <input
                type="checkbox"
                id="wants-marking-checkbox"
                checked={wantsMarking}
                onChange={(e) => setWantsMarking(e.target.checked)}
                className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="wants-marking-checkbox" className="font-medium text-slate-700">
                Aktivér feiringer/merkedager på tavlen
              </label>
            </div>


            {/* Food preferences */}
            <div className="sm:col-span-2 space-y-2 pt-1">
              <span className="font-semibold text-slate-600 block">Kosthensyn (Velg alle som gjelder)</span>
              <p className="text-[10px] text-slate-400">Kun til bruk for kake- og fellesmatbestilling. Ingen sensitive diagnoser.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(FoodPreferenceType).map((pref) => {
                  const isChecked = selectedPrefs.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => togglePreference(pref)}
                      className={`p-2.5 text-left border rounded-xl text-xs font-medium transition-all ${
                        isChecked
                          ? "bg-amber-50 border-amber-300 text-amber-800 ring-amber-200"
                          : "border-slate-100 hover:bg-slate-50 text-slate-600 bg-white"
                      }`}
                    >
                      {FoodPreferenceLabels[pref]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="secondary"
              onClick={() => setShowAddForm(false)}
            >
              Avbryt
            </Button>
            <Button
              type="submit"
              className="shadow-2xs"
              id="btn-add-submit"
            >
              Lagre ansatt
            </Button>
          </div>
        </form>
      )}

      {/* EDITING EMPLOYEE MODAL OVERLAY */}
      {editingEmployee && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 transition-all">
          <form onSubmit={handleEditSubmit} className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="font-display font-bold text-slate-800 text-sm">
                Rediger: {editingEmployee.firstName} {editingEmployee.lastName}
              </h4>
              <button type="button" onClick={() => setEditingEmployee(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Fornavn</label>
                <input
                  type="text"
                  required
                  value={editingEmployee.firstName}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, firstName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Etternavn</label>
                <input
                  type="text"
                  required
                  value={editingEmployee.lastName}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, lastName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-semibold text-slate-600">E-post</label>
                <input
                  type="email"
                  value={editingEmployee.email || ""}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Fødselsdag (Dag)</label>
                <select
                  value={editingEmployee.birthDay}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, birthDay: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                >
                  {Array.from({ length: 31 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}.
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Fødselsmåned</label>
                <select
                  value={editingEmployee.birthMonth}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, birthMonth: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                >
                  {[
                    "Januar", "Februar", "Mars", "April", "Mai", "Juni",
                    "Juli", "August", "September", "Oktober", "November", "Desember"
                  ].map((month, i) => (
                    <option key={i + 1} value={i + 1}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Fødselsår (valgfritt)</label>
                <input
                  type="number"
                  min="1900"
                  max={new Date().getFullYear()}
                  value={editingEmployee.birthYear ?? ""}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, birthYear: e.target.value ? parseInt(e.target.value) : undefined })}
                  placeholder="F.eks. 1986"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden"
                />
                <p className="text-[10px] text-slate-400">Alder beregnes ved behov og lagres ikke som eget tall.</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Startdato</label>
                <input
                  type="date"
                  value={editingEmployee.startDate || ""}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, startDate: e.target.value || undefined })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden font-mono"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:col-span-2">
                <span className="block text-[10px] font-bold text-slate-500">Bursdag og personvern</span>
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={editingEmployee.ageDisplayEnabled === true}
                    onChange={(e) => setEditingEmployee({ ...editingEmployee, ageDisplayEnabled: e.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Beregnet alder kan vises i ledervarsler når virksomhetsinnstillingen tillater det.</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={editingEmployee.birthdayPriority === "important"}
                    onChange={(e) => setEditingEmployee({ ...editingEmployee, birthdayPriority: e.target.checked ? "important" : "normal" })}
                    className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Marker bursdagen som viktig for ekstra oppfølging.</span>
                </label>
              </div>

              <div className="flex items-center gap-2 pt-5 sm:pl-2">
                <input
                  type="checkbox"
                  id="edit-wants-marking"
                  checked={editingEmployee.wantsMarking}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, wantsMarking: e.target.checked })}
                  className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="edit-wants-marking" className="font-medium text-slate-700">
                  Aktivér feiringer/merkedager
                </label>
              </div>

              {/* Status active/inactive */}
              <div className="flex items-center gap-2 pt-2 sm:pl-2">
                <input
                  type="checkbox"
                  id="edit-is-active"
                  checked={editingEmployee.isActive}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, isActive: e.target.checked })}
                  className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="edit-is-active" className="font-medium text-slate-700">
                  Ansatt er aktiv på kontoret
                </label>
              </div>

              <div className="flex items-center gap-2 pt-2 sm:pl-2">
                <input
                  type="checkbox"
                  id="edit-food-celebration"
                  checked={editingEmployee.foodCelebrationEnabled !== false}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, foodCelebrationEnabled: e.target.checked })}
                  className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="edit-food-celebration" className="font-medium text-slate-700">
                  Aktivér matmarkering
                </label>
              </div>


              {/* Food Preferences edit */}
              <div className="sm:col-span-2 space-y-2 pt-1">
                <span className="font-semibold text-slate-600 block">Kosthensyn</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.values(FoodPreferenceType).map((pref) => {
                    const isChecked = editingEmployee.foodPreferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => {
                          let newList = [...editingEmployee.foodPreferences];
                          if (pref === FoodPreferenceType.NO_FOOD_CELEBRATION) {
                            if (newList.includes(FoodPreferenceType.NO_FOOD_CELEBRATION)) {
                              newList = [];
                            } else {
                              newList = [FoodPreferenceType.NO_FOOD_CELEBRATION];
                            }
                          } else {
                            newList = newList.filter((p) => p !== FoodPreferenceType.NO_FOOD_CELEBRATION);
                            if (newList.includes(pref)) {
                              newList = newList.filter((p) => p !== pref);
                            } else {
                              newList.push(pref);
                            }
                          }
                          setEditingEmployee({ ...editingEmployee, foodPreferences: newList });
                        }}
                        className={`p-2.5 text-left border rounded-xl text-xs font-medium transition-all ${
                          isChecked
                            ? "bg-amber-50 border-amber-300 text-amber-800 ring-amber-200"
                            : "border-slate-100 hover:bg-slate-50 text-slate-600 bg-white"
                        }`}
                      >
                        {FoodPreferenceLabels[pref]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <Button
                variant="danger"
                onClick={() => {
                  if (confirm(`Er du helt sikker på at du vil slette ${editingEmployee.firstName}?`)) {
                    onDeleteEmployee(editingEmployee.id);
                    setEditingEmployee(null);
                  }
                }}
              >
                <Trash className="w-4 h-4" /> Slett ansatt
              </Button>
              
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setEditingEmployee(null)}
                >
                  Avbryt
                </Button>
                <Button
                  type="submit"
                >
                  Oppdater detaljer
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* DIRECTORY LIST DISPLAY */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/40">
          <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <Users className="w-4.5 h-4.5 text-slate-400" />
            Ansattliste ({filteredEmployees.length} ansatte)
          </h3>
          <span className="text-[10px] text-slate-400">Klikk på en ansatt for å redigere detaljer</span>
        </div>

        {filteredEmployees.length === 0 ? (
          <EmptyState
            className="p-12"
            title="Fant ingen ansatte."
            description="Prøv et annet søk eller legg til en ny ansatt over."
          />
        ) : (
          <div className="divide-y divide-slate-100" id="employees-grid">
            {filteredEmployees.map((emp) => {
              const activeAnniversary = emp.startDate ? "Ja" : "Nei";
              return (
                <div
                  key={emp.id}
                  onClick={() => setEditingEmployee(emp)}
                  className={`p-4 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row justify-between sm:items-center gap-3 cursor-pointer ${
                    !emp.isActive ? "opacity-50" : ""
                  }`}
                  id={`employee-row-${emp.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-display font-bold text-xs flex items-center justify-center">
                      {emp.firstName[0]}{emp.lastName[0]}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 text-sm flex items-center gap-2">
                        {emp.firstName} {emp.lastName}
                        {!emp.isActive && (
                          <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 font-semibold rounded-md text-[9px]">
                            Inaktiv
                          </span>
                        )}
                        {!emp.wantsMarking && emp.isActive && (
                          <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 font-semibold rounded-md text-[9px] flex items-center gap-0.5" title="Ønsker ikke oppmerksomhet">
                            <EyeOff className="w-3 h-3" /> Deaktivert feiring
                          </span>
                        )}
                        {emp.foodCelebrationEnabled === false && emp.isActive && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">
                            Matmarkering av
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{emp.email || "Ingen e-post lagret"}</div>
                    </div>
                  </div>

                  {/* Dates & preferences summary badges */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 text-xs">
                    {emp.birthDay && emp.birthMonth && (
                      <div className="px-2.5 py-1 bg-indigo-50/70 text-indigo-700 rounded-lg" title="Fødselsdag">
                        🎂 {emp.birthDay}. {["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"][emp.birthMonth - 1]}
                      </div>
                    )}
                    {emp.birthYear && emp.ageDisplayEnabled === true && (
                      <div className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg" title="Beregnet alder kan vises når virksomheten tillater det">
                        Alder OK
                      </div>
                    )}
                    {emp.birthdayPriority === "important" && (
                      <div className="px-2.5 py-1 bg-rose-50 text-rose-700 rounded-lg" title="Viktig bursdagsmarkering">
                        Viktig bursdag
                      </div>
                    )}
                    {emp.startDate && (
                      <div className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg" title="Ansettelsesdato">
                        💼 {new Date(emp.startDate).getFullYear()}
                      </div>
                    )}

                    {/* Preferences bullet summarizes */}
                    <div className="flex gap-1">
                      {emp.foodPreferences.length > 0 ? (
                        emp.foodPreferences.map((pref) => (
                          <span
                            key={pref}
                            className={`px-2 py-0.5 text-[9px] font-bold rounded-md ${
                              pref === FoodPreferenceType.NO_FOOD_CELEBRATION
                                ? "bg-slate-100 text-slate-500 border border-slate-200"
                                : "bg-amber-100 text-amber-800 border border-amber-200"
                            }`}
                          >
                            {FoodPreferenceLabels[pref]}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-300 italic">Ingen kosthensyn registrert</span>
                      )}
                    </div>

                    <button
                      type="button"
                      className="p-1 rounded-lg text-slate-300 hover:text-slate-500 hover:bg-slate-50"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
