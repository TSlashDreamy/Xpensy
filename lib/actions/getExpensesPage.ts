"use server";

import { SUPABASE_TABLES } from "@/lib/supabase/constants";
import { createClient } from "@/lib/supabase/server";
import type { ExpenseRow } from "@/lib/types";

export type ExpenseSortBy = "date" | "amount" | "category";
export type SortDirection = "asc" | "desc";

export interface ExpensesPage {
  rows: ExpenseRow[];
  hasMore: boolean;
}

interface GetExpensesPageOptions {
  limit?: number;
  offset?: number;
  query?: string;
  sortBy?: ExpenseSortBy;
  sortDir?: SortDirection;
}

const SORT_COLUMNS: Record<ExpenseSortBy, string> = {
  date: "expense_date",
  amount: "amount",
  category: "category",
};

function sanitizeQuery(query: string) {
  return query.replace(/[^\p{L}\p{N} -]/gu, "").trim();
}

export async function getExpensesPage({
  limit = 25,
  offset = 0,
  query = "",
  sortBy = "date",
  sortDir = "desc",
}: GetExpensesPageOptions = {}): Promise<ExpensesPage> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { rows: [], hasMore: false };
  }

  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);
  const safeQuery = sanitizeQuery(query);

  let expensesQuery = supabase
    .from(SUPABASE_TABLES.EXPENSES)
    .select(
      "id, amount, currency, description, category, expense_date, user_id, created_at",
    )
    .eq("user_id", user.id)
    .filter("collection_id", "is", "null");

  if (safeQuery) {
    expensesQuery = expensesQuery.or(
      `description.ilike.%${safeQuery}%,category.ilike.%${safeQuery}%`,
    );
  }

  const { data, error } = (await expensesQuery
    .order(SORT_COLUMNS[sortBy], { ascending: sortDir === "asc" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(safeOffset, safeOffset + safeLimit)) as {
    data: ExpenseRow[] | null;
    error: { message?: string; details?: string } | null;
  };

  if (error) {
    throw new Error(
      error.details ?? error.message ?? "Failed to load expenses",
    );
  }

  const rows = data ?? [];

  return {
    rows: rows.slice(0, safeLimit),
    hasMore: rows.length > safeLimit,
  };
}
