"use client";

import { cn } from "@/lib/utils";

import { useSwipeReveal } from "./hooks/use-swipe-reveal";

import type { ReactNode } from "react";

export default function LastExpensesPanel({
  children,
}: {
  children: ReactNode;
}) {
  const { panelRef, offset, isDragging, handlers } = useSwipeReveal();

  const touchEngaged = offset !== null;

  return (
    <div
      ref={panelRef}
      data-testid="last-expenses-panel"
      className={cn(
        "flex flex-col items-center gap-3.5 shrink-0 overflow-hidden touch-pan-x select-none",
        "transition-[translate,transform] duration-280 ease-[cubic-bezier(0.65, 0.05, 0.36, 1)]",
        // translate-y-7/12 corresponds to HIDDEN_RATIO in snap-offset.ts.
        !touchEngaged && "translate-y-7/12 hover:translate-y-0",
        isDragging && "duration-0",
      )}
      style={
        touchEngaged ? { transform: `translateY(${offset}px)` } : undefined
      }
      {...handlers}
    >
      {children}
    </div>
  );
}
