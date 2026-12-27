import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

import { CELL_CLASS } from "../constants";

const MAX_SKELETON_ROWS = 20;

export default function ExpensesTableSkeleton({ count }: { count: number }) {
  const skeletonCount = Math.max(1, Math.min(count, MAX_SKELETON_ROWS));
  return Array.from({ length: skeletonCount }, (_, index) => (
    <TableRow key={`loading-${index}`} data-testid="all-expenses-loading-row">
      <TableCell className={CELL_CLASS}>
        <Skeleton className="h-3.5 w-10" />
      </TableCell>
      <TableCell className={CELL_CLASS}>
        <Skeleton className="h-3.5 w-20" />
      </TableCell>
      <TableCell className={CELL_CLASS}>
        <Skeleton className="h-3.5 w-16" />
      </TableCell>
      <TableCell className={CELL_CLASS}>
        <Skeleton className="h-7 w-7" />
      </TableCell>
    </TableRow>
  ));
}
