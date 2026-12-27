import PrivateAmount from "@/components/privacy/private-amount";
import { amountFormatter } from "@/shared/utils";

interface ExpenseAmountProps {
  amount: number;
  currency: string;
  symbolByCode: Record<string, string>;
}

export default function ExpenseAmount({
  amount,
  currency,
  symbolByCode,
}: ExpenseAmountProps) {
  return (
    <PrivateAmount
      value={`${symbolByCode[currency] ?? currency} ${amountFormatter.format(amount)}`}
    />
  );
}
