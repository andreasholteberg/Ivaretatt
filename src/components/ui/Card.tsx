/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

// Standard kort-flate for designsystemet (Papir + Tåke-kant + myk skygge).
// Padding settes per bruk via className, f.eks. <Card className="p-5">.
export function Card({ children, className = "", id }: CardProps) {
  return (
    <div id={id} className={`bg-white rounded-2xl border border-slate-100 shadow-xs ${className}`}>
      {children}
    </div>
  );
}
