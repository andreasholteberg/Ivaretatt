/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { X } from "lucide-react";

interface ModalShellProps {
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
}

// Felles modalramme: overlay, kort, valgfri sticky header med lukkeknapp og scroll.
export function ModalShell({ onClose, children, title, subtitle, maxWidthClass = "max-w-2xl" }: ModalShellProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className={`max-h-[92vh] w-full ${maxWidthClass} overflow-y-auto rounded-2xl bg-white shadow-xl`} role="dialog" aria-modal="true">
        {title ? (
          <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-800">{title}</h2>
              {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
            </div>
            <button type="button" onClick={onClose} aria-label="Lukk" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
