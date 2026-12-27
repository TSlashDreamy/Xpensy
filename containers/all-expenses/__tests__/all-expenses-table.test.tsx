import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getExpensesPage } from "@/lib/actions/getExpensesPage";
import { render } from "@/test-utils";

import AllExpensesTable from "../all-expenses-table";

vi.mock("@/lib/actions/getExpensesPage", () => ({
  getExpensesPage: vi.fn(),
}));

vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({
        key: index,
        index,
        start: index * 40,
        size: 40,
        end: (index + 1) * 40,
      })).slice(virtualWindow.start, virtualWindow.end),
    getTotalSize: () => count * 40,
    measureElement: () => {},
  }),
}));

const getExpensesPageMock = vi.mocked(getExpensesPage);

const virtualWindow: { start: number; end?: number } = { start: 0 };
let onIntersect: IntersectionObserverCallback;

class IntersectionObserverMock implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds = [];

  constructor(callback: IntersectionObserverCallback) {
    onIntersect = callback;
  }

  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function expense(id: string, expense_date = "2026-11-19") {
  return {
    id,
    amount: 10,
    currency: "USD",
    description: "Coffee",
    category: "Food",
    expense_date,
    user_id: "user-1",
    created_at: "2026-11-19T10:00:00Z",
  };
}

function mockExpensesPage(page: {
  rows: ReturnType<typeof expense>[];
  hasMore: boolean;
}) {
  getExpensesPageMock.mockResolvedValue(page);
}

function renderTable(initialRowCount?: number) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <AllExpensesTable
        symbolByCode={{ USD: "$" }}
        initialRowCount={initialRowCount}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  virtualWindow.start = 0;
  virtualWindow.end = undefined;
  onIntersect = () => {};
  globalThis.IntersectionObserver =
    IntersectionObserverMock as unknown as typeof IntersectionObserver;
  getExpensesPageMock.mockReset();
  mockExpensesPage({ rows: [expense("a")], hasMore: false });
});

afterEach(() => {
  cleanup();
});

describe("AllExpensesTable", () => {
  it("shows a loading state before rows appear", async () => {
    getExpensesPageMock.mockReturnValue(new Promise(() => {}));
    renderTable(4);

    expect(
      await screen.findAllByTestId("all-expenses-loading-row"),
    ).toHaveLength(4);
    expect(screen.queryByTestId("all-expenses-row")).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "All expenses" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("shows an empty state when there are no rows", async () => {
    mockExpensesPage({ rows: [], hasMore: false });
    renderTable();

    expect(await screen.findByText("No expenses found.")).toBeInTheDocument();
  });

  it("renders sortable headers with aria-sort only on the active column", async () => {
    renderTable();

    expect(
      await screen.findByRole("columnheader", { name: /date/i }),
    ).toHaveAttribute("aria-sort", "descending");
    expect(
      screen.getByRole("columnheader", { name: /amount/i }),
    ).not.toHaveAttribute("aria-sort");
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("sorts by amount ascending then descending", async () => {
    renderTable();
    await screen.findByTestId("all-expenses-table");

    fireEvent.click(screen.getByRole("button", { name: "Amount" }));
    await waitFor(() =>
      expect(getExpensesPageMock).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: "amount",
          sortDir: "asc",
          offset: 0,
        }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Amount" }));
    await waitFor(() =>
      expect(getExpensesPageMock).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: "amount",
          sortDir: "desc",
          offset: 0,
        }),
      ),
    );
  });

  it("shows the active sort direction icon only on the sorted column", async () => {
    renderTable();
    await screen.findByTestId("all-expenses-row");

    const dateButton = screen.getByRole("button", { name: "Date" });
    expect(
      within(dateButton).getByTestId("sort-desc-icon"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("button", { name: "Category" })).queryByTestId(
        /sort-.*-icon/,
      ),
    ).not.toBeInTheDocument();

    const amountButton = screen.getByRole("button", { name: "Amount" });
    fireEvent.click(amountButton);
    await waitFor(() =>
      expect(
        within(amountButton).getByTestId("sort-asc-icon"),
      ).toBeInTheDocument(),
    );
    expect(
      within(dateButton).queryByTestId(/sort-.*-icon/),
    ).not.toBeInTheDocument();

    fireEvent.click(amountButton);
    await waitFor(() =>
      expect(
        within(amountButton).getByTestId("sort-desc-icon"),
      ).toBeInTheDocument(),
    );
  });

  it("gives sort buttons a pointer cursor and subtle hover background", () => {
    renderTable();

    for (const name of ["Date", "Category", "Amount"]) {
      const button = screen.getByRole("button", { name });
      expect(button.className).toContain("cursor-pointer");
      expect(button.className).toContain("hover:bg-muted");
    }
  });

  it("scrolls the viewport in both axes while keeping the table unwrapped", async () => {
    renderTable();

    const region = await screen.findByRole("region", { name: "All expenses" });
    expect(region.className).toContain("overflow-x-auto");
    expect(region.className).toContain("overflow-y-auto");

    const tableContainer = region.querySelector(
      '[data-slot="table-container"]',
    );
    expect(tableContainer?.className).toContain("overflow-visible");
    expect(tableContainer?.className).not.toContain("overflow-x-auto");
  });

  it("sizes the scroll viewport against the dynamic viewport height", async () => {
    renderTable();

    const region = await screen.findByRole("region", { name: "All expenses" });
    expect(region.className).toContain("max-h-[71dvh]");
    expect(region.className).toContain("sm:max-h-[74dvh]");
    expect(region).toHaveAttribute("data-expenses-scroll-region");
    expect(region.className).not.toMatch(/\bmax-h-\[\d+vh\]/);
  });

  it("hides the scrollbar on mobile while preserving desktop scrollbar gutter", async () => {
    renderTable();

    const region = await screen.findByRole("region", { name: "All expenses" });
    expect(region.className).toContain("max-sm:no-scrollbar");
    expect(region.className).toContain("sm:[scrollbar-gutter:stable]");
    expect(region.className).not.toContain(" [scrollbar-gutter:stable]");
  });

  it("keeps column widths stable between the skeleton and loaded rows", async () => {
    renderTable();

    const region = await screen.findByRole("region", { name: "All expenses" });
    expect(region.className).toContain("sm:[scrollbar-gutter:stable]");

    const table = screen.getByRole("table");
    expect(table.className).toContain("table-fixed");
    const columns = Array.from(table.querySelectorAll("colgroup col"));
    expect(columns.map((column) => column.className)).toEqual([
      "w-[22%]",
      "w-[33%]",
      "w-[29%]",
      "w-[16%]",
    ]);
  });

  it("keeps sort icons next to labels with a small gap in compact header cells", () => {
    renderTable();

    for (const name of ["Date", "Category", "Amount"]) {
      const button = screen.getByRole("button", { name });
      expect(button.className).toContain("gap-1");
      expect(button.className).not.toContain("justify-between");
      expect(button.parentElement?.className).toContain("px-1.5");
    }
  });

  it("debounces search before querying", async () => {
    vi.useFakeTimers();
    try {
      renderTable();

      await act(async () => {
        await Promise.resolve();
      });
      expect(getExpensesPageMock).toHaveBeenCalledWith(
        expect.objectContaining({ query: "" }),
      );

      fireEvent.change(screen.getByTestId("all-expenses-search"), {
        target: { value: "coffee" },
      });

      expect(getExpensesPageMock).not.toHaveBeenCalledWith(
        expect.objectContaining({ query: "coffee" }),
      );

      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      await act(async () => {
        await Promise.resolve();
      });

      expect(getExpensesPageMock).toHaveBeenCalledWith(
        expect.objectContaining({ query: "coffee", offset: 0 }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("loads the next page when the sentinel intersects", async () => {
    mockExpensesPage({ rows: [expense("a")], hasMore: true });
    renderTable();
    await screen.findByTestId("all-expenses-sentinel");
    await screen.findByTestId("all-expenses-row");

    act(() => {
      onIntersect(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    await waitFor(() =>
      expect(getExpensesPageMock).toHaveBeenCalledWith(
        expect.objectContaining({ offset: 1 }),
      ),
    );
  });

  it.each([
    [0, 1],
    [30, 20],
  ])("bounds %i requested skeleton rows to %i", (requested, expected) => {
    getExpensesPageMock.mockReturnValue(new Promise(() => {}));
    renderTable(requested);
    expect(screen.getAllByTestId("all-expenses-loading-row")).toHaveLength(
      expected,
    );
  });

  it("reserves space above and below visible rows", async () => {
    virtualWindow.start = 1;
    virtualWindow.end = 2;
    mockExpensesPage({
      rows: ["a", "b", "c", "d"].map((id) => expense(id)),
      hasMore: false,
    });
    renderTable();
    const row = await screen.findByTestId("all-expenses-row");
    expect(row).toHaveAttribute("data-index", "1");
    expect(row.previousElementSibling?.firstElementChild).toHaveStyle({
      height: "40px",
    });
    expect(row.nextElementSibling?.firstElementChild).toHaveStyle({
      height: "80px",
    });
  });

  it("ignores intersections during pagination and disconnects on unmount", async () => {
    getExpensesPageMock
      .mockResolvedValueOnce({
        rows: [expense("a"), expense("b")],
        hasMore: true,
      })
      .mockReturnValue(new Promise(() => {}));
    const disconnect = vi.spyOn(
      IntersectionObserverMock.prototype,
      "disconnect",
    );
    const { unmount } = renderTable();
    await screen.findAllByTestId("all-expenses-row");
    const intersect = () =>
      onIntersect(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    const firstObserver = onIntersect;
    act(intersect);
    await waitFor(() => expect(onIntersect).not.toBe(firstObserver));
    act(intersect);
    expect(getExpensesPageMock).toHaveBeenCalledTimes(2);
    expect(getExpensesPageMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: 2 }),
    );
    disconnect.mockClear();
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
    disconnect.mockRestore();
  });
});
