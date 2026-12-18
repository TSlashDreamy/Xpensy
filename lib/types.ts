export interface ExpenseLimits {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  start_date: string;
  end_date: string;
  collection_id: string | null;
}

export interface ExpenseRow {
  id: string;
  amount: number;
  currency: string;
  description: string;
  category: string;
  expense_date: string;
  user_id: string;
  created_at: string;
}

export interface ExpenseRow {
  id: string;
  amount: number;
  currency: string;
  description: string;
  category: string;
  expense_date: string;
  user_id: string;
  created_at: string;
}

export type ExpenseSortBy = "date" | "amount" | "category";
