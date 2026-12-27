import { afterEach, describe, expect, it } from "vitest";

import { PrivacyProvider } from "@/components/privacy/privacy-provider";
import { cleanup, render, screen } from "@/test-utils";

import ExpenseAmount from "../expense-amount";

afterEach(cleanup);

describe("ExpenseAmount", () => {
  it("uses the currency code when the symbol is missing", () => {
    render(<ExpenseAmount amount={4.5} currency="USD" symbolByCode={{}} />);

    expect(screen.getByText("USD 4,50")).toBeInTheDocument();
  });

  it("respects the privacy setting", () => {
    render(
      <PrivacyProvider initialHidden>
        <ExpenseAmount
          amount={4.5}
          currency="USD"
          symbolByCode={{ USD: "$" }}
        />
      </PrivacyProvider>,
    );

    expect(screen.getByText("Amount hidden")).toBeInTheDocument();
    expect(screen.queryByText("$ 4,50")).not.toBeInTheDocument();
  });
});
