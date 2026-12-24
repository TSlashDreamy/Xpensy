import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { render } from "@/test-utils";

import HomepageStage from "../homepage-stage";

import type { ComponentProps, ReactNode } from "react";

const pendingPreview = new Promise<void>(() => {});

function SuspendedPreview(): ReactNode {
  throw pendingPreview;
}

vi.mock("@/lib/actions/getExpensesPage", () => ({
  getExpensesPage: vi.fn().mockResolvedValue({ rows: [], hasMore: false }),
}));

type ViewTransitionStub = {
  ready: Promise<void>;
  finished: Promise<void>;
};

function setStartViewTransition(
  implementation: ((update: () => void) => ViewTransitionStub) | undefined,
) {
  Object.defineProperty(document, "startViewTransition", {
    configurable: true,
    value: implementation,
  });
}

function renderStage(
  overrides: Partial<ComponentProps<typeof HomepageStage>> = {},
) {
  return render(
    <HomepageStage
      stats={<span>stats</span>}
      counter={<span>counter</span>}
      actions={<span>actions</span>}
      previewCards={<span>preview</span>}
      previewFallback={<span>preview fallback</span>}
      symbolByCode={{ USD: "$" }}
      expensesCount={3}
      {...overrides}
    />,
  );
}

beforeEach(() => {
  setStartViewTransition((update) => {
    update();
    return { ready: Promise.resolve(), finished: Promise.resolve() };
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setStartViewTransition(undefined);
});

describe("HomepageStage", () => {
  it("starts collapsed and expands into the counter, pill and table", async () => {
    renderStage();
    expect(screen.getByTestId("homepage-stage")).toBeInTheDocument();
    expect(screen.getByText("stats")).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    expect(screen.queryByText("stats")).not.toBeInTheDocument();
    expect(screen.queryByText("actions")).not.toBeInTheDocument();
    expect(screen.queryByText("preview")).not.toBeInTheDocument();
    expect(screen.getAllByText("counter")).toHaveLength(1);
    expect(screen.getByTestId("expenses-pill")).toHaveTextContent(
      "Latest expenses",
    );
    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
  });

  it("commits the expanded DOM before the view transition captures its new state", async () => {
    let expandedWhenCaptured = false;
    setStartViewTransition((update) => {
      update();
      expandedWhenCaptured = Boolean(
        document.querySelector('[data-testid="all-expenses-table"]'),
      );
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    renderStage();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    expect(expandedWhenCaptured).toBe(true);
  });

  it("commits the collapsed DOM before the view transition captures its new state", async () => {
    let collapsedWhenCaptured = false;
    setStartViewTransition((update) => {
      update();
      collapsedWhenCaptured =
        !document.querySelector('[data-testid="all-expenses-table"]') &&
        Boolean(document.querySelector('[data-testid="expand-expenses"]'));
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    renderStage();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    fireEvent.click(screen.getByTestId("collapse-expenses"));

    expect(collapsedWhenCaptured).toBe(true);
  });

  it("uses and feature-detects View Transitions, then focuses search without scrolling", async () => {
    const finished = Promise.resolve();
    const start = vi.fn((update: () => void) => {
      update();
      return { ready: Promise.resolve(), finished };
    });
    setStartViewTransition(start);
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    renderStage();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(start).toHaveBeenCalledTimes(1);

    await finished;
    await waitFor(() =>
      expect(screen.getByTestId("all-expenses-search")).toHaveFocus(),
    );
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("updates without View Transition support", async () => {
    setStartViewTransition(undefined);
    renderStage();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("all-expenses-search")).toHaveFocus(),
    );
  });

  it("skips the transition but still expands under reduced motion", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          media: query,
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );
    const start = vi.fn();
    setStartViewTransition(
      start as unknown as (update: () => void) => ViewTransitionStub,
    );
    renderStage();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("all-expenses-search")).toHaveFocus(),
    );
  });

  it("does not throw when a transition is skipped", async () => {
    setStartViewTransition((update) => {
      update();
      return {
        ready: Promise.reject(new Error("skipped")),
        finished: Promise.resolve(),
      };
    });
    renderStage();

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
  });

  it("does not render an expand control when there are no expenses", () => {
    renderStage({ expensesCount: 0 });
    expect(screen.queryByTestId("expand-expenses")).not.toBeInTheDocument();
  });

  it("replaces the pill and expand button with the fallback while preview cards load", () => {
    renderStage({ previewCards: <SuspendedPreview /> });

    expect(screen.getByText("preview fallback")).toBeInTheDocument();
    expect(screen.queryByTestId("expenses-pill")).not.toBeInTheDocument();
    expect(screen.queryByTestId("expand-expenses")).not.toBeInTheDocument();
  });

  it("collapses back to the preview", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    act(() => {
      fireEvent.click(screen.getByTestId("collapse-expenses"));
    });

    await waitFor(() => expect(screen.getByText("stats")).toBeInTheDocument());
    expect(screen.getByTestId("expand-expenses")).toBeInTheDocument();
  });

  it("shows a backdrop when expanded and collapses when it is clicked", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );

    expect(screen.queryByTestId("expenses-backdrop")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("expand-expenses"));
    const backdrop = screen.getByTestId("expenses-backdrop");
    expect(backdrop).toBeInTheDocument();

    fireEvent.click(backdrop);

    await waitFor(() =>
      expect(screen.queryByTestId("expenses-backdrop")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("stats")).toBeInTheDocument();
  });

  it("renders a non-button mobile swipe hint alongside the desktop Show more button", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );

    const hint = screen.getByTestId("swipe-up-hint");
    expect(hint).toHaveTextContent("Swipe up to show more");
    expect(hint.tagName).not.toBe("BUTTON");
    expect(hint.className).toContain("sm:hidden");
    expect(hint.querySelector("svg")).toHaveClass("animate-swipe-up");

    const button = screen.getByTestId("expand-expenses");
    expect(button.className).toContain("hidden");
    expect(button.className).toContain("sm:inline-flex");
  });

  it("does not render the swipe hint when there are no expenses", () => {
    renderStage({ expensesCount: 0 });
    expect(screen.queryByTestId("swipe-up-hint")).not.toBeInTheDocument();
  });

  it("expands on a second swipe up and restores the hidden peek on collapse", async () => {
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      height: 120,
    } as DOMRect);
    const nowSpy = vi.spyOn(Date, "now");

    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    const panel = screen.getByTestId("last-expenses-panel");

    function swipe(
      fromY: number,
      toY: number,
      fromTime: number,
      toTime: number,
    ) {
      nowSpy.mockReturnValue(fromTime);
      fireEvent.pointerDown(panel, {
        pointerType: "touch",
        pointerId: 1,
        clientY: fromY,
      });
      nowSpy.mockReturnValue(toTime);
      fireEvent.pointerMove(panel, {
        pointerType: "touch",
        pointerId: 1,
        clientY: toY,
      });
      fireEvent.pointerUp(panel, {
        pointerType: "touch",
        pointerId: 1,
        clientY: toY,
      });
    }

    swipe(100, 20, 0, 500);
    expect(panel.style.transform).toBe("translateY(0px)");
    expect(screen.queryByTestId("all-expenses-table")).not.toBeInTheDocument();

    swipe(20, -20, 1000, 1500);
    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("collapse-expenses"));
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    const collapsedPanel = screen.getByTestId("last-expenses-panel");
    expect(collapsedPanel.className).toContain("translate-y-7/12");
    expect(collapsedPanel.style.transform).toBe("");
  });
});
