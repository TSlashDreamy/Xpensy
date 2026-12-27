import { getLatestGroupedExpenses } from "@/lib/actions/getLatestGroupedExpenses";

import LastExpenseCard from "./components/last-expense-card";

export default async function LastExpenses({
  symbolByCode,
}: {
  symbolByCode: Record<string, string>;
}) {
  const groupedExpenses = await getLatestGroupedExpenses({ limit: 3 });

  if (!groupedExpenses || !groupedExpenses.length) return null;

  return (
    <>
      {groupedExpenses.flatMap(({ user, expenses }) =>
        expenses.map((expense) => (
          <LastExpenseCard
            key={expense.id}
            expense={expense}
            user={user}
            symbolByCode={symbolByCode}
          />
        )),
      )}
    </>
  );
}
