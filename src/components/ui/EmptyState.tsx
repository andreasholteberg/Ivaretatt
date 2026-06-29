/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  iconClassName?: string;
  action?: React.ReactNode;
  className?: string;
}

// Rolig tom-tilstand (kun innhold). Wrappes i <Card> hvis den skal stå som eget kort.
export function EmptyState({
  title,
  description,
  icon,
  iconClassName = "bg-slate-50 text-slate-500",
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div className={`p-8 text-center ${className}`}>
      {icon ? (
        <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${iconClassName}`}>
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description ? <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
