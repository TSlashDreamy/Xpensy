"use client";

import { cn } from "@/lib/utils";

import { useSwipeCollapse } from "./hooks/use-swipe-collapse";
import { useSwipeReveal } from "./hooks/use-swipe-reveal";

import type { ReactNode, RefObject } from "react";

// The pill sits at the top of the panel; fade it out as a second swipe lifts
// the panel toward the top clip edge so it dissolves instead of being cut.
const PILL_FADE_PULL_PX = 15;
const PILL_MASK_END_PX = 20;
const MASK_SOFT_END_PX = 74;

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
  const pillMaskAlpha = Math.max(0, 1 - expandPull / PILL_FADE_PULL_PX);
  const topMask =
    !expanded && expandPull > 0
      ? `linear-gradient(to bottom, rgba(0, 0, 0, ${pillMaskAlpha}) 0px, rgba(0, 0, 0, ${pillMaskAlpha}) ${PILL_MASK_END_PX}px, black ${MASK_SOFT_END_PX}px)`
      : undefined;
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

  if (expanded) {
    return (
      <div
        data-testid="last-expenses-panel"
        className={className}
        style={
          collapsePull > 0
            ? { transform: `translateY(${collapsePull}px)` }
            : undefined
        }
      >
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
        touchEngaged
          ? {
              transform: `translateY(${offset - expandPull}px)`,
              ...(topMask
                ? { maskImage: topMask, WebkitMaskImage: topMask }
                : null),
            }
          : undefined
      }
      {...handlers}
    >
      {children}
    </div>
  );
}
