import { RiArrowDownSLine as SwipeDownArrowIcon } from "@remixicon/react";

export default function ExpensesBackdrop({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button
        data-testid="expenses-backdrop"
        type="button"
        aria-label="Collapse latest expenses"
        className="fixed inset-0 z-0 bg-popover/80 backdrop-blur-md"
        data-expenses-backdrop=""
        onClick={onClick}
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
  );
}
