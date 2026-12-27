"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRef, useState } from "react";

import LastExpensesPanel from "@/containers/last-expenses/last-expenses-panel";

import ExpensesBackdrop from "./components/expenses-backdrop";
import ExpensesExpanded from "./components/expenses-expanded";
import ExpensesPreview from "./components/expenses-preview";
import { useExpensesExpansion } from "./hooks/use-expenses-expansion";

import type { ReactNode } from "react";

export interface HomepageStageProps {
  stats: ReactNode;
  counter: ReactNode;
  actions: ReactNode;
  previewCards: ReactNode;
  previewFallback: ReactNode;
  symbolByCode: Record<string, string>;
  expensesCount: number;
}

export default function HomepageStage({
  stats,
  counter,
  actions,
  previewCards,
  previewFallback,
  symbolByCode,
  expensesCount,
}: HomepageStageProps) {
  const [queryClient] = useState(() => new QueryClient());
  const hasExpenses = expensesCount > 0;
  const mobileSwipeZoneRef = useRef<HTMLDivElement>(null);

  const {
    expanded,
    expand,
    collapse,
    collapseFromSwipe,
    collapseFromBackdrop,
    searchInputRef,
    expandButtonRef,
  } = useExpensesExpansion();
  const counterSlot = (
    <div
      data-testid="counter-slot"
      style={{
        viewTransitionName: "xpensy-counter",
        width: "fit-content",
        alignSelf: "center",
      }}
    >
      {counter}
    </div>
  );
  return (
    <QueryClientProvider client={queryClient}>
      <div
        data-testid="homepage-stage"
        className="flex h-full min-h-0 flex-col"
      >
        {!expanded ? (
          <div className="min-h-0 w-full flex flex-1 flex-col justify-center items-center gap-3 sm:gap-4">
            {stats}
            {counterSlot}
            {actions}
          </div>
        ) : null}
        {expanded ? <ExpensesBackdrop onClick={collapseFromBackdrop} /> : null}
        {!expanded && hasExpenses ? (
          <div
            ref={mobileSwipeZoneRef}
            data-testid="mobile-preview-swipe-zone"
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 z-20 h-[30dvh] touch-pan-x select-none sm:hidden"
          />
        ) : null}

        <div
          id="all-expenses-panel"
          data-testid="expenses-panel-anchor"
          className={`absolute inset-x-0 -bottom-12 z-10 ${
            expanded
              ? "top-7 flex flex-col overflow-y-auto sm:pt-0"
              : "overflow-y-clip"
          }`}
        >
          <div
            style={{ viewTransitionName: "xpensy-expenses-panel" }}
            className="flex grow w-full flex-col"
          >
            <LastExpensesPanel
              expanded={expanded}
              onSwipeExpand={!expanded && hasExpenses ? expand : undefined}
              onSwipeCollapse={
                expanded && hasExpenses ? collapseFromSwipe : undefined
              }
              swipeTriggerRef={expanded ? undefined : mobileSwipeZoneRef}
              className={expanded ? "grow w-full items-stretch" : undefined}
            >
              {expanded ? (
                <ExpensesExpanded
                  counter={counterSlot}
                  symbolByCode={symbolByCode}
                  expensesCount={expensesCount}
                  searchInputRef={searchInputRef}
                  onCollapse={collapse}
                />
              ) : (
                <ExpensesPreview
                  previewCards={previewCards}
                  previewFallback={previewFallback}
                  hasExpenses={hasExpenses}
                  onExpand={expand}
                  expandButtonRef={expandButtonRef}
                />
              )}
            </LastExpensesPanel>
          </div>
        </div>
      </div>
    </QueryClientProvider>
  );
}
