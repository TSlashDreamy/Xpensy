import {
  RiHistoryLine as HistoryIcon,
  RiSkipUpLine as ExpandTableIcon,
} from "@remixicon/react";
import { format, parseISO } from "date-fns";

import PrivateAmount from "@/components/privacy/private-amount";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import LastExpensesPanel from "@/containers/last-expenses/last-expenses-panel";
import { getLatestGroupedExpenses } from "@/lib/actions/getLatestGroupedExpenses";
import { getCurrencies } from "@/lib/currencies";
import { amountFormatter } from "@/shared/utils";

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

export default async function LastExpenses() {
  const [groupedExpenses, currencies] = await Promise.all([
    getLatestGroupedExpenses({ limit: 3 }),
    getCurrencies(),
  ]);

  if (!groupedExpenses || !groupedExpenses.length) return null;

  const symbols = new Map(
    currencies.map(({ code, symbol }) => [code, symbol ?? code]),
  );

  const expensesCards = groupedExpenses.flatMap(({ user, expenses }) =>
    expenses.map((expense) => (
      <Item key={expense.id} className="max-w-lg">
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
          <PrivateAmount
            value={`${symbols.get(expense.currency) ?? expense.currency} ${amountFormatter.format(
              expense.amount,
            )}`}
          />
        </ItemActions>
      </Item>
    )),
  );

  return (
    <LastExpensesPanel>
      <Badge variant="secondary">
        <HistoryIcon />
        Latest expenses
      </Badge>
      {expensesCards}
      <Button
        aria-label="Expand latest expenses table"
        className="mb-3"
        size="icon-lg"
        variant="secondary"
      >
        <ExpandTableIcon />
      </Button>
    </LastExpensesPanel>
  );
}
