"use client";

import { RiArrowDownSLine as SwipeDownArrowIcon } from "@remixicon/react";
import { RiArrowUpSLine as SwipeUpArrowIcon } from "@remixicon/react";
import { RiExpandVerticalLine as ExpandIcon } from "@remixicon/react";
import { RiCollapseVerticalLine as CollapseIcon } from "@remixicon/react";
import { RiHistoryLine as HistoryIcon } from "@remixicon/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AllExpensesTable from "@/containers/all-expenses/all-expenses-table";
import LastExpensesPanel from "@/containers/last-expenses/last-expenses-panel";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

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

interface ViewTransition {
  ready: Promise<void>;
  finished: Promise<void>;
}

type StartViewTransition = (update: () => void) => ViewTransition;

export default function HomepageStage({
  stats,
  counter,
  actions,
  previewCards,
  previewFallback,
  symbolByCode,
  expensesCount,
}: HomepageStageProps) {
  const [expanded, setExpanded] = useState(false);
  const [queryClient] = useState(() => new QueryClient());
  const hasExpenses = expensesCount > 0;
  const prefersReducedMotion = usePrefersReducedMotion();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSwipeZoneRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<boolean | null>(null);
  const swipeCollapsedRef = useRef(false);
  const transitionIdRef = useRef(0);

  function focusAfterToggle(next: boolean) {
    if (window.matchMedia("(max-width: 639px)").matches) return;

    if (next) {
      searchInputRef.current?.focus({ preventScroll: true });
    } else {
      expandButtonRef.current?.focus({ preventScroll: true });
    }
  }

  useEffect(() => {
    const next = pendingFocusRef.current;
    if (next === null) return;

    pendingFocusRef.current = null;
    focusAfterToggle(next);
  }, [expanded]);

  function toggle(next: boolean) {
    if (next) swipeCollapsedRef.current = false;
    const transitionId = ++transitionIdRef.current;

    function update() {
      flushSync(() => setExpanded(next));
    }

    const start = (
      document as Document & {
        startViewTransition?: StartViewTransition;
      }
    ).startViewTransition;

    if (prefersReducedMotion || typeof start !== "function") {
      pendingFocusRef.current = next;
      update();
      return;
    }

    const transition = start.call(document, update);
    void transition.ready.catch(() => {});
    void transition.finished.then(() => {
      if (transitionId !== transitionIdRef.current) return;
      focusAfterToggle(next);
    });
  }

  const pill = (
    <Badge
      variant="secondary"
      data-testid="expenses-pill"
      style={{ viewTransitionName: "xpensy-pill" }}
    >
      <HistoryIcon />
      Latest expenses
    </Badge>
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
            {actions}
          </div>
        ) : null}

        {expanded ? (
          <>
            <button
              data-testid="expenses-backdrop"
              type="button"
              aria-label="Collapse latest expenses"
              className="fixed inset-0 z-0 bg-popover/80 backdrop-blur-md"
              onClick={() => {
                if (swipeCollapsedRef.current) {
                  swipeCollapsedRef.current = false;
                  return;
                }
                toggle(false);
              }}
            />
            <div
              data-testid="collapse-drag-bar"
              className="fixed inset-x-12 top-0 z-20 flex flex-col items-center gap-1 pt-2 touch-pan-x select-none sm:hidden"
              style={{ viewTransitionName: "xpensy-swipe-hint" }}
            >
              <div
                className="h-1 w-10 rounded-full bg-muted-foreground/40"
                aria-hidden="true"
              />
              <SwipeDownArrowIcon
                aria-hidden="true"
                className="size-5 animate-swipe-down motion-reduce:animate-none"
              />
              <span className="text-xs text-muted-foreground">
                Swipe down to collapse
              </span>
            </div>
          </>
        ) : null}

        {!expanded && hasExpenses ? (
          <div
            ref={mobileSwipeZoneRef}
            data-testid="mobile-preview-swipe-zone"
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 z-20 h-[30dvh] touch-pan-x select-none sm:hidden"
          />
        ) : null}

        <div
          data-testid="expenses-panel-anchor"
          className={`absolute inset-x-0 -bottom-12 z-10 ${
            expanded
              ? "top-5 flex flex-col overflow-y-auto pt-3 sm:pt-0"
              : "overflow-y-clip"
          }`}
        >
          <div
            style={{ viewTransitionName: "xpensy-expenses-panel" }}
            className="flex grow w-full flex-col"
          >
            {expanded ? (
              <LastExpensesPanel
                expanded
                onSwipeCollapse={
                  hasExpenses
                    ? () => {
                        swipeCollapsedRef.current = true;
                        toggle(false);
                      }
                    : undefined
                }
                className="grow w-full items-stretch"
              >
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
                {pill}
                <div className="w-full">
                  <AllExpensesTable
                    symbolByCode={symbolByCode}
                    searchInputRef={searchInputRef}
                    initialRowCount={expensesCount}
                  />
                </div>
                <Button
                  ref={collapseButtonRef}
                  data-testid="collapse-expenses"
                  type="button"
                  aria-expanded
                  aria-controls="all-expenses-panel"
                  className="mb-3 mt-auto hidden self-center sm:inline-flex"
                  variant="secondary"
                  onClick={() => toggle(false)}
                  style={{
                    viewTransitionName: "xpensy-table-expand",
                  }}
                >
                  <CollapseIcon />
                  Collapse table
                </Button>
              </LastExpensesPanel>
            ) : (
              <LastExpensesPanel
                onSwipeExpand={hasExpenses ? () => toggle(true) : undefined}
                swipeTriggerRef={mobileSwipeZoneRef}
              >
                <Suspense fallback={previewFallback}>
                  {pill}
                  {previewCards}
                  {hasExpenses ? (
                    <>
                      <Button
                        ref={expandButtonRef}
                        data-testid="expand-expenses"
                        type="button"
                        aria-expanded={false}
                        aria-controls="all-expenses-panel"
                        aria-label="Expand latest expenses table"
                        className="mb-3 hidden self-center sm:inline-flex"
                        variant="secondary"
                        onClick={() => toggle(true)}
                        style={{
                          viewTransitionName: "xpensy-table-expand",
                        }}
                      >
                        <ExpandIcon />
                        Show more
                      </Button>
                      <div
                        data-testid="swipe-up-hint"
                        className="mb-3 flex flex-col items-center gap-1 text-xs text-muted-foreground sm:hidden"
                        style={{ viewTransitionName: "xpensy-swipe-hint" }}
                      >
                        <SwipeUpArrowIcon
                          aria-hidden="true"
                          className="size-5 animate-swipe-up motion-reduce:animate-none"
                        />
                        <span>Swipe up to show more</span>
                      </div>
                    </>
                  ) : null}
                </Suspense>
              </LastExpensesPanel>
            )}
          </div>
        </div>
      </div>
    </QueryClientProvider>
  );
}
