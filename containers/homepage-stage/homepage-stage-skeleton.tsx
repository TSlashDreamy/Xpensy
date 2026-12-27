import HomeActionsSkeleton from "@/components/home-actions/home-actions-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import ExpenseCounterSkeleton from "@/containers/expense-counter/expense-counter-skeleton";
import ExpenseLimitStatsSkeleton from "@/containers/expense-limit/expense-limit-stats-skeleton";
import LastExpensesSkeleton from "@/containers/last-expenses/last-expenses-skeleton";

// Mirror HomepageStage's collapsed loading state so the last-expenses skeleton
// is present in the static shell without popping in when the boundary resolves.
export default function HomepageStageSkeleton() {
  return (
    <div className="relative min-h-screen bg-background p-12">
      <Skeleton className="absolute top-12 right-12 h-7 w-36" />
      <div className="flex h-[calc(100vh-6rem)] flex-col items-center justify-center gap-3 sm:gap-4">
        <ExpenseLimitStatsSkeleton />
        <ExpenseCounterSkeleton />
        <HomeActionsSkeleton />
      </div>
      <div className="absolute inset-x-12 bottom-0 translate-y-7/12 z-10 overflow-y-clip">
        <LastExpensesSkeleton />
      </div>
    </div>
  );
}
