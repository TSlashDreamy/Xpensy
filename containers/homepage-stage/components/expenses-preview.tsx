import { RiArrowUpSLine as SwipeUpArrowIcon } from "@remixicon/react";
import { RiExpandVerticalLine as ExpandIcon } from "@remixicon/react";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

import ExpensesPill from "./expenses-pill";

import type { ReactNode, RefObject } from "react";

export default function ExpensesPreview({
  previewFallback,
  previewCards,
  hasExpenses,
  expandButtonRef,
  onExpand,
}: {
  previewFallback: ReactNode;
  previewCards: ReactNode;
  hasExpenses: boolean;
  expandButtonRef: RefObject<HTMLButtonElement | null>;
  onExpand: () => void;
}) {
  return (
    <Suspense fallback={previewFallback}>
      <ExpensesPill />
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
            onClick={onExpand}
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
  );
}
