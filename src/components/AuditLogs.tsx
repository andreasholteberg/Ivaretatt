/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Activity, Search, ShieldCheck, Clock, RefreshCw, EyeOff } from "lucide-react";
import { AuditLog } from "../types";
import { Button } from "./ui/Button";

interface AuditLogsProps {
  logs: AuditLog[];
  onClearLogs: () => void;
}

export default function AuditLogs({ logs, onClearLogs }: AuditLogsProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");

  const filteredLogs = logs
    .filter((log) => {
      const matchText = `${log.action} ${log.details}`.toLowerCase();
      return matchText.includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const formatTimestamp = (isoStr: string) => {
    const date = new Date(isoStr);
    return date.toLocaleString("no-NO", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  };

  return (
    <div className="space-y-6 animate-fade-in" id="audit-logs-panel">
      
      {/* Search and action bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-2xs">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Søk i aktivitetsloggen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <Button
          variant="danger"
          className="w-full sm:w-auto"
          onClick={() => {
            if (confirm("Er du sikker på at du vil tømme aktivitetsloggen?")) {
              onClearLogs();
            }
          }}
        >
          Tøm logg
        </Button>
      </div>

      {/* Audit Log Table Display */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/40">
          <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <Activity className="w-4.5 h-4.5 text-slate-400" />
            Hendelseslogg ({filteredLogs.length} oppføringer)
          </h3>
          <span className="text-[10px] text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Sanntidslogging aktiv
          </span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-sm font-semibold">Ingen hendelser logget ennå.</p>
            <p className="text-xs text-slate-400 mt-1">Nye handlinger vil automatisk logges her.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-mono text-[9px]">
                  <th className="p-3.5 pl-5">Tidspunkt</th>
                  <th className="p-3.5">Handling</th>
                  <th className="p-3.5 pr-5">Detaljer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="p-3.5 pl-5 font-mono text-slate-400 whitespace-nowrap">
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3.5 pr-5 text-slate-600 max-w-xs sm:max-w-md break-words">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* GDPR Assurance block */}
      <div className="p-4 bg-indigo-50 text-indigo-950 border border-indigo-150 rounded-2xl text-xs flex gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold block">Sikkerhet og sporbarhet:</span>
          <p className="opacity-95 leading-relaxed">
            Denne aktivitetsloggen sporer viktige endringer i medlemsregisteret og handlinger gjort av deg som leder. Den sikrer sporbarhet (audit trail) i henhold to personvernstandarder, slik at du har full oversikt over databehandlingen.
          </p>
        </div>
      </div>
    </div>
  );
}
