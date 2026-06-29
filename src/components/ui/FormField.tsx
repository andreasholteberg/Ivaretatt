/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

// Label + felt (children) + valgfri hjelpetekst, med konsistent avstand.
export function FormField({ label, htmlFor, hint, children, className = "" }: FormFieldProps) {
  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={htmlFor} className="font-semibold text-slate-600">{label}</label>
      {children}
      {hint ? <p className="text-[10px] text-slate-400">{hint}</p> : null}
    </div>
  );
}
