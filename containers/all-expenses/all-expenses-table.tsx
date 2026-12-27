"use client";

import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";

import ExpensesTableBody from "./components/expenses-table-body";
import ExpensesTableHeader from "./components/expenses-table-header";
import { useExpensesQuery } from "./hooks/use-expenses-query";
import { useExpensesViewport } from "./hooks/use-expenses-viewport";

import type { RefObject } from "react";

interface AllExpensesTableProps {
  symbolByCode: Record<string, string>;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  initialRowCount?: number;
}

export default function AllExpensesTable({
  symbolByCode,
  searchInputRef,
  initialRowCount = 6,
}: AllExpensesTableProps) {
  const {
    query,
    setQuery,
    sort,
    toggleSort,
    rows,
    showInitialLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useExpensesQuery();
  const viewport = useExpensesViewport({
    count: rows.length,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  return (
    <div
      data-testid="all-expenses-table"
      className="flex min-h-0 w-full flex-col gap-3"
    >
      <Input
        ref={searchInputRef}
        data-testid="all-expenses-search"
        placeholder="Search expenses"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      <div className="sr-only" role="status">
        Sorted by {sort.sortBy},{" "}
        {sort.sortDir === "asc" ? "ascending" : "descending"}
      </div>

      <div
        ref={viewport.scrollRef}
        data-expenses-scroll-region=""
        className="max-h-[71dvh] mb-3 overflow-x-auto overflow-y-auto overscroll-contain rounded-md border [overflow-anchor:none] max-sm:no-scrollbar sm:max-h-[74dvh] sm:[scrollbar-gutter:stable]"
        tabIndex={0}
        role="region"
        aria-label="All expenses"
        aria-busy={showInitialLoading}
      >
        <Table containerClassName="overflow-visible" className="table-fixed">
          <colgroup>
            <col className="w-[22%]" />
            <col className="w-[33%]" />
            <col className="w-[29%]" />
            <col className="w-[16%]" />
          </colgroup>

          <ExpensesTableHeader sort={sort} toggleSort={toggleSort} />
          <ExpensesTableBody
            rows={rows}
            initialRowCount={initialRowCount}
            symbolByCode={symbolByCode}
            showInitialLoading={showInitialLoading}
            viewport={viewport}
          />
        </Table>
        <div
          ref={viewport.sentinelRef}
          data-testid="all-expenses-sentinel"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
