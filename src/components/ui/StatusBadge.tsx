/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

type BadgeTone = "neutral" | "info" | "success" | "warning" | "accent";

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-600",
  info: "bg-indigo-50 text-indigo-700",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  accent: "bg-rose-50 text-rose-700",
};

// Liten, dempet statusbrikke for designsystemet.
export function StatusBadge({ tone = "neutral", children, className = "" }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold ${toneClasses[tone]} ${className}`}>
      {children}
    </span>
  );
}
