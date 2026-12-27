import { afterEach, describe, expect, it, vi } from "vitest";

import { getLatestGroupedExpenses } from "@/lib/actions/getLatestGroupedExpenses";
import { cleanup, render, screen } from "@/test-utils";

import LastExpenses from "../last-expenses";

vi.mock("@/lib/actions/getLatestGroupedExpenses", () => ({
  getLatestGroupedExpenses: vi.fn(),
}));

const getLatestGroupedExpensesMock = vi.mocked(getLatestGroupedExpenses);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("LastExpenses", () => {
  it("returns null when there are no personal expenses", async () => {
    getLatestGroupedExpensesMock.mockResolvedValue([]);

    expect(await LastExpenses({ symbolByCode: { USD: "$" } })).toBeNull();
  });

  it("renders only amount-safe preview cards when expenses exist", async () => {
    getLatestGroupedExpensesMock.mockResolvedValue([
      {
        user: null,
        expenses: [
          {
            id: "expense-1",
            amount: 4.5,
            currency: "USD",
            description: "Coffee",
            category: "Coffee",
            expense_date: "2026-11-19",
            user_id: "user-1",
          },
        ],
      },
    ]);

    const node = await LastExpenses({ symbolByCode: { USD: "$" } });
    render(<>{node}</>);

    expect(screen.getByText("Coffee")).toBeInTheDocument();
    expect(screen.getByText("$ 4,50")).toBeInTheDocument();
    expect(screen.queryByTestId("last-expenses-panel")).not.toBeInTheDocument();
  });
});
