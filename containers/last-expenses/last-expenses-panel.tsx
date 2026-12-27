"use client";

import { cn } from "@/lib/utils";

import { useSwipeCollapse } from "./hooks/use-swipe-collapse";
import { useSwipeReveal } from "./hooks/use-swipe-reveal";
import { getPanelStyle } from "./panel-styles";

import type { ReactNode, RefObject } from "react";

export default function LastExpensesPanel({
  children,
  expanded = false,
  onSwipeExpand,
  onSwipeCollapse,
  swipeTriggerRef,
  className: classNameProp,
}: {
  children: ReactNode;
  expanded?: boolean;
  onSwipeExpand?: () => void;
  onSwipeCollapse?: () => void;
  swipeTriggerRef?: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const { panelRef, offset, expandPull, isDragging, handlers } = useSwipeReveal(
    {
      onSwipeExpand,
      disabled: expanded,
      extraTriggerRef: swipeTriggerRef,
    },
  );
  const { collapsePull, isDragging: collapseDragging } = useSwipeCollapse({
    onSwipeCollapse,
    disabled: !expanded || !onSwipeCollapse,
  });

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
    (isDragging || collapseDragging) && "duration-0",
  );

  return (
    <div
      ref={expanded ? undefined : panelRef}
      data-testid="last-expenses-panel"
      className={className}
      style={getPanelStyle({ expanded, offset, expandPull, collapsePull })}
      {...(expanded ? undefined : handlers)}
    >
      {children}
    </div>
  );
}
