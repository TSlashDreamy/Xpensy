"use client";

import { cn } from "@/lib/utils";

import { useSwipeReveal } from "./hooks/use-swipe-reveal";

import type { ReactNode } from "react";

export default function LastExpensesPanel({
  children,
  expanded = false,
  className: classNameProp,
}: {
  children: ReactNode;
  expanded?: boolean;
  className?: string;
}) {
  const { panelRef, offset, isDragging, handlers } = useSwipeReveal();

  const touchEngaged = offset !== null;
  const className = cn(
    "flex flex-col gap-3.5 shrink-0",
    expanded
      ? "items-stretch"
      : "items-center overflow-clip touch-pan-x select-none",
    classNameProp,
    "transition-[translate,transform] duration-280 ease-[cubic-bezier(0.65, 0.05, 0.36, 1)]",
    // translate-y-7/12 corresponds to HIDDEN_RATIO in snap-offset.ts.
    // Collapsed cards sit below the viewport edge until hover/swipe reveals them.
    !expanded && !touchEngaged && "translate-y-7/12 hover:translate-y-0",
    !expanded && isDragging && "duration-0",
  );

  if (expanded) {
    return (
      <div data-testid="last-expenses-panel" className={className}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={panelRef}
      data-testid="last-expenses-panel"
      className={className}
      style={
        touchEngaged ? { transform: `translateY(${offset}px)` } : undefined
      }
      {...handlers}
    >
      {children}
    </div>
  );
}
