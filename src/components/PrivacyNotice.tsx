/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ShieldCheck } from "lucide-react";

interface PrivacyNoticeProps {
  children: React.ReactNode;
  className?: string;
}

// Diskret, gjenbrukbar personvern-melding. Forløper til designsystemet.
// Erstatter spredte GDPR-merker og -bokser med én rolig linje.
export function PrivacyNotice({ children, className = "" }: PrivacyNoticeProps) {
  return (
    <div className={`flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 ${className}`}>
      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
