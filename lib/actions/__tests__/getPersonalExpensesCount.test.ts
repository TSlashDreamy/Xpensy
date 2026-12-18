import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getPersonalExpensesCount } from "@/lib/actions/getPersonalExpensesCount";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const builder = {
  select: vi.fn(),
  eq: vi.fn(),
  filter: vi.fn(),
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

beforeEach(() => {
  builder.select.mockReturnValue(builder);
  builder.eq.mockReturnValue(builder);
  builder.filter.mockResolvedValue({ count: 0, error: null });
  mockUser({ id: "user-1" });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getPersonalExpensesCount", () => {
  it("returns 0 without querying when unauthenticated", async () => {
    mockUser(null);
    await expect(getPersonalExpensesCount()).resolves.toBe(0);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("counts personal expenses for the current user", async () => {
    builder.filter.mockResolvedValue({ count: 42, error: null });

    await expect(getPersonalExpensesCount()).resolves.toBe(42);

    expect(mockFrom).toHaveBeenCalledWith("expenses");
    expect(builder.select).toHaveBeenCalledWith("id", {
      count: "exact",
      head: true,
    });
    expect(builder.eq).toHaveBeenCalledWith("user_id", "user-1");
    expect(builder.filter).toHaveBeenCalledWith("collection_id", "is", "null");
  });

  it("throws when Supabase returns an error", async () => {
    builder.filter.mockResolvedValue({
      count: null,
      error: { details: "permission denied" },
    });

    await expect(getPersonalExpensesCount()).rejects.toThrow(
      "permission denied",
    );
  });
});
