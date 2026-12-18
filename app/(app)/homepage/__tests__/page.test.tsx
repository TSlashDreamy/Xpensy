import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanup, render, screen } from "@/test-utils";

import Homepage from "../page";

vi.mock("@/lib/currencies", () => ({
  getCurrencies: vi.fn().mockResolvedValue([{ code: "USD", symbol: "$" }]),
}));

vi.mock("@/lib/actions/getPersonalExpensesCount", () => ({
  getPersonalExpensesCount: vi.fn().mockResolvedValue(3),
}));

vi.mock("@/components/home-actions/home-actions", () => ({
  default: () => <span>home actions</span>,
}));

vi.mock("@/containers/expense-counter/expense-counter", () => ({
  default: () => <span>counter</span>,
}));

vi.mock("@/containers/expense-limit/expense-limit-stats", () => ({
  default: () => <span>stats</span>,
}));

vi.mock("@/containers/last-expenses/last-expenses", () => {
  const pending = new Promise<void>(() => {});

  return {
    default: () => {
      throw pending;
    },
  };
});

vi.mock("@/containers/last-expenses/last-expenses-skeleton", () => ({
  default: () => <div data-testid="last-expenses-skeleton" />,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Homepage", () => {
  it("renders the last-expenses skeleton while preview cards are suspended", async () => {
    const page = await Homepage();

    render(page);

    expect(screen.getByTestId("last-expenses-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("expenses-pill")).not.toBeInTheDocument();
    expect(screen.queryByTestId("expand-expenses")).not.toBeInTheDocument();
  });
});
