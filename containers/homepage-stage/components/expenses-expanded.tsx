import { RiCollapseVerticalLine as CollapseIcon } from "@remixicon/react";

import { Button } from "@/components/ui/button";
import AllExpensesTable from "@/containers/all-expenses/all-expenses-table";

import ExpensesPill from "./expenses-pill";

import type { ReactNode, RefObject } from "react";

export default function ExpensesExpanded({
  counter,
  symbolByCode,
  searchInputRef,
  expensesCount,
  onCollapse,
}: {
  counter: ReactNode;
  symbolByCode: Record<string, string>;
  searchInputRef: RefObject<HTMLInputElement | null>;
  expensesCount: number;
  onCollapse: () => void;
}) {
  return (
    <>
      {counter}
      <ExpensesPill />
      <div className="w-full">
        <AllExpensesTable
          symbolByCode={symbolByCode}
          searchInputRef={searchInputRef}
          initialRowCount={expensesCount}
        />
      </div>
      <Button
        data-testid="collapse-expenses"
        type="button"
        aria-expanded
        aria-controls="all-expenses-panel"
        className="mb-3 mt-auto hidden self-center sm:inline-flex"
        variant="secondary"
        onClick={onCollapse}
        style={{
          viewTransitionName: "xpensy-table-expand",
        }}
      >
        <CollapseIcon />
        Collapse table
      </Button>
    </>
  );
}
