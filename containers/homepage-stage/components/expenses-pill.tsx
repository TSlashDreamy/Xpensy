import { RiHistoryLine as HistoryIcon } from "@remixicon/react";

import { Badge } from "@/components/ui/badge";

export default function ExpensesPill() {
  return (
    <Badge
      variant="secondary"
      data-testid="expenses-pill"
      style={{ viewTransitionName: "xpensy-pill" }}
    >
      <HistoryIcon />
      Latest expenses
    </Badge>
  );
}
