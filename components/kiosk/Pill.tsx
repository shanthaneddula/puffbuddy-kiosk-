"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";

/* Unified pill/button design system (Prompt 1, 2026-12-13).
   One radius/height/border language reused on Screen 1, 2 and 3.
   Variants: frosted (attract gate), accent (primary action),
   dark (active tab/dock), outline (tools/filters), ghost (quiet),
   icon (round icon-only). Sizes: sm 44px, md 48px, lg 58px. */
export type PillVariant = "frosted" | "accent" | "dark" | "outline" | "ghost" | "icon";
export type PillSize = "sm" | "md" | "lg";

interface PillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PillVariant;
  size?: PillSize;
  active?: boolean;
  children: ReactNode;
}

export function Pill({ variant = "outline", size = "md", active = false,
  className = "", type = "button", children, ...rest }: PillProps) {
  const cls = ["pill", `pill-${variant}`, `pill-${size}`,
    active ? "pill-active" : "", className].filter(Boolean).join(" ");
  return <button type={type} className={cls} aria-pressed={active || undefined} {...rest}>{children}</button>;
}

/* Non-button pill look (e.g. "View details" inside a tappable card). */
export function PillLabel({ variant = "ghost", size = "sm", active = false,
  className = "", children }: { variant?: PillVariant; size?: PillSize;
  active?: boolean; className?: string; children: ReactNode }) {
  const cls = ["pill", `pill-${variant}`, `pill-${size}`,
    active ? "pill-active" : "", className].filter(Boolean).join(" ");
  return <span className={cls}>{children}</span>;
}
