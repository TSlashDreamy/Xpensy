import { format, parseISO } from "date-fns";

import ExpenseAmount from "@/components/expenses/expense-amount";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { ExpenseRow as Expense } from "@/lib/types";

import { CELL_CLASS } from "../constants";

import type { Ref } from "react";

interface ExpenseRowProps {
  expense: Expense;
  symbolByCode: Record<string, string>;
  index: number;
  measureElement: Ref<HTMLTableRowElement>;
}

export default function ExpenseRow({
  expense,
  symbolByCode,
  index,
  measureElement,
}: ExpenseRowProps) {
  return (
    <TableRow
      data-index={index}
      data-testid="all-expenses-row"
      ref={measureElement}
    >
      <TableCell className={CELL_CLASS}>
        {format(parseISO(expense.expense_date), "MMM d")}
      </TableCell>
      <TableCell className={CELL_CLASS}>{expense.category}</TableCell>
      <TableCell className={CELL_CLASS}>
        <ExpenseAmount
          amount={expense.amount}
          currency={expense.currency}
          symbolByCode={symbolByCode}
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
}
