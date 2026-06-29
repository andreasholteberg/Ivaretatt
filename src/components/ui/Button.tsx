/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
type ButtonSize = "sm" | "md";

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  type?: "button" | "submit" | "reset";
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  id?: string;
  title?: string;
  "aria-label"?: string;
  children?: React.ReactNode;
}

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors focus:outline-hidden disabled:opacity-50 disabled:cursor-not-allowed";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800",
  secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  quiet: "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
  danger: "border border-red-200 text-red-700 hover:bg-red-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1.5 text-[11px]",
  md: "px-3 py-2 text-xs",
};

// Gjenbrukbar knapp for designsystemet. className lar deg legge på layout (mt-3, w-full, shrink-0 osv.).
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
