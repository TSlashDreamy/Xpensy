"use client";

import { RiSortAsc, RiSortDesc } from "@remixicon/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";

import PrivateAmount from "@/components/privacy/private-amount";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getExpensesPage } from "@/lib/actions/getExpensesPage";
import type { ExpenseSortBy } from "@/lib/types";
import { amountFormatter } from "@/shared/utils";

import type { RefObject } from "react";

type SortDirection = "asc" | "desc";

interface AllExpensesTableProps {
  symbolByCode: Record<string, string>;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  initialRowCount?: number;
}

const PAGE_SIZE = 25;
const MAX_SKELETON_ROWS = 20;
const SEARCH_DEBOUNCE_MS = 300;
const SORT_BUTTON_CLASS =
  "inline-flex max-w-full cursor-pointer items-center gap-1 rounded-sm py-1 text-left transition-colors hover:bg-muted/60";
const CELL_CLASS = "px-1.5 truncate";

function sortLabel(sortBy: ExpenseSortBy, sortDir: SortDirection) {
  const column =
    sortBy === "date" ? "date" : sortBy === "amount" ? "amount" : "category";
  return `Sorted by ${column}, ${sortDir === "asc" ? "ascending" : "descending"}`;
}

export default function AllExpensesTable({
  symbolByCode,
  searchInputRef,
  initialRowCount = 6,
}: AllExpensesTableProps) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const [sort, setSort] = useState<{
    sortBy: ExpenseSortBy;
    sortDir: SortDirection;
  }>({ sortBy: "date", sortDir: "desc" });
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useInfiniteQuery({
      queryKey: ["expenses", debouncedQuery, sort.sortBy, sort.sortDir],
      initialPageParam: 0,
      queryFn: ({ pageParam }) =>
        getExpensesPage({
          limit: PAGE_SIZE,
          offset: pageParam as number,
          query: debouncedQuery,
          sortBy: sort.sortBy,
          sortDir: sort.sortDir,
        }),
      getNextPageParam: (lastPage, allPages) =>
        lastPage.hasMore
          ? allPages.reduce((total, page) => total + page.rows.length, 0)
          : undefined,
    });

  const rows = useMemo(
    () => data?.pages.flatMap((page) => page.rows) ?? [],
    [data],
  );
  const showInitialLoading = isPending && rows.length === 0;
  const showEmptyState = !isPending && rows.length === 0;
  const skeletonCount = Math.max(
    1,
    Math.min(initialRowCount, MAX_SKELETON_ROWS),
  );

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 40,
    overscan: 8,
  });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        void fetchNextPage();
      }
    });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  function toggleSort(column: ExpenseSortBy) {
    setSort((current) => {
      if (current.sortBy !== column) {
        return { sortBy: column, sortDir: "asc" };
      }

      return {
        sortBy: column,
        sortDir: current.sortDir === "asc" ? "desc" : "asc",
      };
    });
  }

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

  const virtualItems = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();
  const paddingTop = virtualItems[0]?.start ?? 0;
  const paddingBottom =
    virtualItems.length > 0
      ? totalSize - (virtualItems[virtualItems.length - 1]?.end ?? 0)
      : 0;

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
        {sortLabel(sort.sortBy, sort.sortDir)}
      </div>

      <div
        ref={scrollRef}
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
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              <TableHead
                scope="col"
                aria-sort={ariaSort("date")}
                className={CELL_CLASS}
              >
                <button
                  type="button"
                  onClick={() => toggleSort("date")}
                  className={SORT_BUTTON_CLASS}
                >
                  <span className="truncate">Date</span>
                  {sortIcon("date")}
                </button>
              </TableHead>
              <TableHead
                scope="col"
                aria-sort={ariaSort("category")}
                className={CELL_CLASS}
              >
                <button
                  type="button"
                  onClick={() => toggleSort("category")}
                  className={SORT_BUTTON_CLASS}
                >
                  <span className="truncate">Category</span>
                  {sortIcon("category")}
                </button>
              </TableHead>
              <TableHead
                scope="col"
                aria-sort={ariaSort("amount")}
                className={CELL_CLASS}
              >
                <button
                  type="button"
                  onClick={() => toggleSort("amount")}
                  className={SORT_BUTTON_CLASS}
                >
                  <span className="truncate">Amount</span>
                  {sortIcon("amount")}
                </button>
              </TableHead>
              <TableHead scope="col" className={CELL_CLASS}>
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody
            key={showInitialLoading ? "loading" : "loaded"}
            className={
              showInitialLoading
                ? undefined
                : "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
            }
          >
            {showInitialLoading
              ? Array.from({ length: skeletonCount }, (_, index) => (
                  <TableRow
                    key={`loading-${index}`}
                    data-testid="all-expenses-loading-row"
                  >
                    <TableCell className={CELL_CLASS}>
                      <Skeleton className="h-3.5 w-10" />
                    </TableCell>
                    <TableCell className={CELL_CLASS}>
                      <Skeleton className="h-3.5 w-20" />
                    </TableCell>
                    <TableCell className={CELL_CLASS}>
                      <Skeleton className="h-3.5 w-16" />
                    </TableCell>
                    <TableCell className={CELL_CLASS}>
                      <Skeleton className="h-7 w-7" />
                    </TableCell>
                  </TableRow>
                ))
              : null}
            {!showInitialLoading && paddingTop > 0 ? (
              <TableRow aria-hidden="true">
                <TableCell
                  colSpan={4}
                  style={{ height: paddingTop, padding: 0, border: 0 }}
                />
              </TableRow>
            ) : null}
            {showEmptyState ? (
              <TableRow data-testid="all-expenses-empty-row">
                <TableCell
                  colSpan={4}
                  className="py-10 text-center text-muted-foreground"
                >
                  No expenses found.
                </TableCell>
              </TableRow>
            ) : null}
            {!showInitialLoading &&
              virtualItems.map((virtualItem) => {
                const expense = rows[virtualItem.index];
                if (!expense) return null;

                return (
                  <TableRow
                    key={expense.id}
                    data-index={virtualItem.index}
                    data-testid="all-expenses-row"
                    ref={virtualizer.measureElement}
                  >
                    <TableCell className={CELL_CLASS}>
                      {format(parseISO(expense.expense_date), "MMM d")}
                    </TableCell>
                    <TableCell className={CELL_CLASS}>
                      {expense.category}
                    </TableCell>
                    <TableCell className={CELL_CLASS}>
                      <PrivateAmount
                        value={`${symbolByCode[expense.currency] ?? expense.currency} ${amountFormatter.format(expense.amount)}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete expense"
                        title="Not implemented yet"
                        disabled
                      >
                        ×
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            {paddingBottom > 0 ? (
              <TableRow aria-hidden="true">
                <TableCell
                  colSpan={4}
                  style={{ height: paddingBottom, padding: 0, border: 0 }}
                />
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
        <div
          ref={sentinelRef}
          data-testid="all-expenses-sentinel"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
