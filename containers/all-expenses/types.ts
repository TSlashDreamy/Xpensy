import type { ExpenseSortBy, SortDirection } from "@/lib/types";

export interface ExpenseSort {
  sortBy: ExpenseSortBy;
  sortDir: SortDirection;
}
