import { format, parseISO } from "date-fns";

import ExpenseAmount from "@/components/expenses/expense-amount";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import type {
  LatestExpense,
  ExpenseUser,
} from "@/lib/actions/getLatestGroupedExpenses";

function getInitials(displayName?: string) {
  const name = displayName?.trim();
  if (!name) return "?";

  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

interface LastExpenseCardProps {
  user: ExpenseUser | null;
  expense: LatestExpense;
  symbolByCode: Record<string, string>;
}

export default function LastExpenseCard({
  user,
  expense,
  symbolByCode,
}: LastExpenseCardProps) {
  return (
    <Item className="max-w-lg">
      <ItemMedia>
        <Avatar>
          {user?.avatar_url ? (
            <AvatarImage src={user.avatar_url} alt={user.display_name} />
          ) : null}
          <AvatarFallback>{getInitials(user?.display_name)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent className="flex-row justify-evenly">
        <ItemTitle>{expense.category}</ItemTitle>
        <ItemDescription>
          {format(parseISO(expense.expense_date), "MMM d")}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <ExpenseAmount
          amount={expense.amount}
          currency={expense.currency}
          symbolByCode={symbolByCode}
        />
      </ItemActions>
    </Item>
  );
}
