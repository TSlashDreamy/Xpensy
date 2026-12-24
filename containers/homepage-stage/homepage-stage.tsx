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
  const swipeHintRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<"search" | "expand" | null>(null);
  const swipeCollapsedRef = useRef(false);
  const transitionIdRef = useRef(0);

  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;

    pendingFocusRef.current = null;
    if (target === "search") {
      searchInputRef.current?.focus({ preventScroll: true });
    } else if (window.matchMedia("(max-width: 639px)").matches) {
      swipeHintRef.current?.focus({ preventScroll: true });
    } else {
      expandButtonRef.current?.focus({ preventScroll: true });
    }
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
      pendingFocusRef.current = next ? "search" : "expand";
      update();
      return;
    }

    const transition = start.call(document, update);
    void transition.ready.catch(() => {});
    void transition.finished.then(() => {
      if (transitionId !== transitionIdRef.current) return;

      if (next) {
        searchInputRef.current?.focus({ preventScroll: true });
      } else if (window.matchMedia("(max-width: 639px)").matches) {
        swipeHintRef.current?.focus({ preventScroll: true });
      } else {
        expandButtonRef.current?.focus({ preventScroll: true });
      }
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

        <div className="absolute inset-x-0 -bottom-12 z-10 overflow-y-clip">
          <div
            style={{ viewTransitionName: "xpensy-expenses-panel" }}
            className="w-full"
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
                className="w-full items-stretch"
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
                  className="mb-3 hidden self-center sm:inline-flex"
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
                        ref={swipeHintRef}
                        tabIndex={-1}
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
