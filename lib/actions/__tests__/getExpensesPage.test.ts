import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getExpensesPage } from "@/lib/actions/getExpensesPage";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

type Row = {
  id: string;
  amount: number;
  currency: string;
  description: string;
  category: string;
  expense_date: string;
  user_id: string;
  created_at: string;
};

let queryResult: { data: Row[] | null; error: { details: string } | null };

const builder = {
  select: vi.fn(),
  eq: vi.fn(),
  filter: vi.fn(),
  or: vi.fn(),
  order: vi.fn(),
  range: vi.fn(),
};

const from = vi.fn(() => builder);
const mockFrom = from;
const createClientMock = vi.mocked(createClient);

function mockUser(user: { id: string } | null) {
  createClientMock.mockResolvedValue({
    auth: {
      getUser: vi.fn(async () => ({ data: { user } })),
    },
    from,
  } as unknown as Awaited<ReturnType<typeof createClient>>);
}

function row(n: number): Row {
  return {
    id: `expense-${n}`,
    amount: n * 10,
    currency: "USD",
    description: `Expense ${n}`,
    category: "Food",
    expense_date: "2026-11-19",
    user_id: "user-1",
    created_at: `2026-11-19T0${n}:00:00Z`,
  };
}

beforeEach(() => {
  queryResult = { data: [], error: null };

  builder.select.mockReturnValue(builder);
  builder.eq.mockReturnValue(builder);
  builder.filter.mockReturnValue(builder);
  builder.or.mockReturnValue(builder);
  builder.order.mockReturnValue(builder);
  builder.range.mockImplementation(async () => queryResult);

  mockUser({ id: "user-1" });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getExpensesPage", () => {
  it("returns empty without querying when unauthenticated", async () => {
    mockUser(null);
    await expect(getExpensesPage()).resolves.toEqual({
      rows: [],
      hasMore: false,
    });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("scopes, filters, sorts, ranges, and reports hasMore", async () => {
    queryResult = { data: [row(1), row(2), row(3)], error: null }; // limit 2 -> 3 fetched
    await expect(
      getExpensesPage({
        limit: 2,
        offset: 4,
        query: "Food (pizza), 50%",
        sortBy: "amount",
        sortDir: "asc",
      }),
    ).resolves.toEqual({ rows: [row(1), row(2)], hasMore: true });

    expect(builder.eq).toHaveBeenCalledWith("user_id", "user-1");
    expect(builder.filter).toHaveBeenCalledWith("collection_id", "is", "null");
    expect(builder.or).toHaveBeenCalledWith(
      "description.ilike.%Food pizza 50%,category.ilike.%Food pizza 50%",
    );
    expect(builder.order).toHaveBeenCalledWith("amount", { ascending: true });
    expect(builder.order).toHaveBeenCalledWith("created_at", {
      ascending: false,
    });
    expect(builder.order).toHaveBeenCalledWith("id", { ascending: false });
    expect(builder.range).toHaveBeenCalledWith(4, 6);
  });

  it("throws when Supabase returns a query error", async () => {
    queryResult = { data: null, error: { details: "permission denied" } };

    await expect(getExpensesPage()).rejects.toThrow("permission denied");
  });

  it("maps the date sort key to expense_date and reports the final page", async () => {
    queryResult = { data: [row(1)], error: null }; // limit 2 -> no extra row
    await expect(getExpensesPage({ limit: 2 })).resolves.toEqual({
      rows: [row(1)],
      hasMore: false,
    });
    expect(builder.order).toHaveBeenCalledWith("expense_date", {
      ascending: false,
    });
  });

  it("clamps limit to 100 and offset to zero", async () => {
    queryResult = { data: [], error: null };
    await getExpensesPage({ limit: 500, offset: -10 });
    expect(builder.range).toHaveBeenCalledWith(0, 100);
  });
});
