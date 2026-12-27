import { RiSortAsc, RiSortDesc } from "@remixicon/react";

import { TableHeader, TableHead, TableRow } from "@/components/ui/table";
import type { ExpenseSortBy } from "@/lib/types";

import { CELL_CLASS } from "../constants";

import type { ExpenseSort } from "../types";

const SORT_BUTTON_CLASS =
  "inline-flex max-w-full cursor-pointer items-center gap-1 rounded-sm py-1 text-left transition-colors hover:bg-muted/60";

const columns = [
  { key: "date", label: "Date" },
  { key: "category", label: "Category" },
  { key: "amount", label: "Amount" },
] as const;

interface HeaderProps {
  sort: ExpenseSort;
  toggleSort: (column: ExpenseSortBy) => void;
}

export default function ExpensesTableHeader({ sort, toggleSort }: HeaderProps) {
  function ariaSort(column: ExpenseSortBy) {
    if (sort.sortBy !== column) return undefined;
    return sort.sortDir === "asc" ? "ascending" : "descending";
  }

  function sortIcon(column: ExpenseSortBy) {
    if (sort.sortBy !== column) return null;
    const Icon = sort.sortDir === "asc" ? RiSortAsc : RiSortDesc;
    return (
      <Icon
        aria-hidden="true"
        className="size-3 shrink-0"
        data-testid={`sort-${sort.sortDir}-icon`}
      />
    );
  }

  return (
    <TableHeader className="sticky top-0 z-10 bg-card">
      <TableRow>
        {columns.map(({ key, label }) => (
          <TableHead
            key={key}
            scope="col"
            aria-sort={ariaSort(key)}
            className={CELL_CLASS}
          >
            <button
              type="button"
              onClick={() => toggleSort(key)}
              className={SORT_BUTTON_CLASS}
            >
              <span className="truncate">{label}</span>
              {sortIcon(key)}
            </button>
          </TableHead>
        ))}
        <TableHead scope="col" className={CELL_CLASS}>
          Action
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}
