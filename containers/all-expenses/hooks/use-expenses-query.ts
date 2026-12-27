import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getExpensesPage } from "@/lib/actions/getExpensesPage";
import type { ExpenseSortBy } from "@/lib/types";

import type { ExpenseSort } from "../types";

const PAGE_SIZE = 25;

const SEARCH_DEBOUNCE_MS = 300;

export function useExpensesQuery() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const [sort, setSort] = useState<ExpenseSort>({
    sortBy: "date",
    sortDir: "desc",
  });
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

  return {
    query,
    setQuery,
    sort,
    toggleSort,
    rows,
    showInitialLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  };
}
