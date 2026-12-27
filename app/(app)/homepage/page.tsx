import { RiFoldersLine as CollectionsIcon } from "@remixicon/react";
import { Suspense } from "react";

import HomeActions from "@/components/home-actions/home-actions";
import HomeActionsSkeleton from "@/components/home-actions/home-actions-skeleton";
import { Button } from "@/components/ui/button";
import ExpenseCounter from "@/containers/expense-counter/expense-counter";
import ExpenseCounterSkeleton from "@/containers/expense-counter/expense-counter-skeleton";
import ExpenseLimitStats from "@/containers/expense-limit/expense-limit-stats";
import ExpenseLimitStatsSkeleton from "@/containers/expense-limit/expense-limit-stats-skeleton";
import HomepageStage from "@/containers/homepage-stage/homepage-stage";
import LastExpenses from "@/containers/last-expenses/last-expenses";
import LastExpensesSkeleton from "@/containers/last-expenses/last-expenses-skeleton";
import { getPersonalExpensesCount } from "@/lib/actions/getPersonalExpensesCount";
import { getCurrencies } from "@/lib/currencies";

export default async function Homepage() {
  const [currencies, expensesCount] = await Promise.all([
    getCurrencies(),
    getPersonalExpensesCount(),
  ]);
  const symbolByCode = Object.fromEntries(
    currencies.map(({ code, symbol }) => [code, symbol ?? code]),
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Button
        data-icon="inline-start"
        variant="secondary"
        className="absolute top-0 right-0"
      >
        <CollectionsIcon /> Personal expenses
      </Button>
      <HomepageStage
        stats={
          <Suspense fallback={<ExpenseLimitStatsSkeleton />}>
            <ExpenseLimitStats />
          </Suspense>
        }
        counter={
          <Suspense fallback={<ExpenseCounterSkeleton />}>
            <ExpenseCounter />
          </Suspense>
        }
        actions={
          <Suspense fallback={<HomeActionsSkeleton />}>
            <HomeActions />
          </Suspense>
        }
        previewCards={<LastExpenses symbolByCode={symbolByCode} />}
        previewFallback={<LastExpensesSkeleton />}
        symbolByCode={symbolByCode}
        expensesCount={expensesCount}
      />
    </div>
  );
}
