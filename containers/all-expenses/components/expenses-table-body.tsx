import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import type { ExpenseRow } from "@/lib/types";

import ExpenseRowItem from "./expense-row";
import ExpensesTableSkeleton from "./expenses-table-skeleton";

import type { useExpensesViewport } from "../hooks/use-expenses-viewport";

interface BodyProps {
  rows: ExpenseRow[];
  initialRowCount: number;
  showInitialLoading: boolean;
  symbolByCode: Record<string, string>;
  viewport: ReturnType<typeof useExpensesViewport>;
}

function Spacer({ height }: { height: number }) {
  if (height <= 0) return null;
  return (
    <TableRow aria-hidden="true">
      <TableCell colSpan={4} style={{ height, padding: 0, border: 0 }} />
    </TableRow>
  );
}

export default function ExpensesTableBody({
  rows,
  initialRowCount,
  showInitialLoading,
  symbolByCode,
  viewport,
}: BodyProps) {
  const { paddingTop, paddingBottom, virtualItems, measureElement } = viewport;
  if (showInitialLoading)
    return (
      <TableBody key="loading">
        <ExpensesTableSkeleton count={initialRowCount} />
      </TableBody>
    );
  return (
    <TableBody
      key="loaded"
      className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
    >
      <Spacer height={paddingTop} />
      {rows.length === 0 && (
        <TableRow data-testid="all-expenses-empty-row">
          <TableCell
            colSpan={4}
            className="py-10 text-center text-muted-foreground"
          >
            No expenses found.
          </TableCell>
        </TableRow>
      )}
      {virtualItems.map((virtualItem) => {
        const expense = rows[virtualItem.index];
        if (!expense) return null;

        return (
          <ExpenseRowItem
            key={expense.id}
            index={virtualItem.index}
            measureElement={measureElement}
            expense={expense}
            symbolByCode={symbolByCode}
          />
        );
      })}
      <Spacer height={paddingBottom} />
    </TableBody>
  );
}
