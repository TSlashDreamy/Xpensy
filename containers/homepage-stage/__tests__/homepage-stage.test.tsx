import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createEvent, render } from "@/test-utils";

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

  it("ignores stale transition completions after a rapid expand, collapse and re-expand", async () => {
    const finish: Array<() => void> = [];
    setStartViewTransition((update) => {
      update();
      return {
        ready: Promise.resolve(),
        finished: new Promise<void>((resolve) => finish.push(resolve)),
      };
    });
    renderStage();
    fireEvent.click(screen.getByTestId("expand-expenses"));
    fireEvent.click(screen.getByTestId("collapse-expenses"));
    fireEvent.click(screen.getByTestId("expand-expenses"));

    const search = screen.getByTestId("all-expenses-search");
    await act(async () => finish[2]());
    expect(search).toHaveFocus();
    search.blur();
    await act(async () => {
      finish[1]();
      finish[0]();
    });
    expect(search).not.toHaveFocus();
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
    expect(
      screen.queryByTestId("mobile-preview-swipe-zone"),
    ).not.toBeInTheDocument();
  });

  it("renders a larger mobile swipe zone that reveals the preview cards", async () => {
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

    const zone = screen.getByTestId("mobile-preview-swipe-zone");
    expect(zone.className).toContain("fixed");
    expect(zone.className).toContain("bottom-0");
    expect(zone.className).toContain("sm:hidden");

    nowSpy.mockReturnValue(0);
    fireEvent.pointerDown(zone, {
      pointerType: "touch",
      pointerId: 1,
      clientY: 400,
    });
    nowSpy.mockReturnValue(500);
    fireEvent.pointerMove(zone, {
      pointerType: "touch",
      pointerId: 1,
      clientY: 340,
    });
    fireEvent.pointerUp(zone, {
      pointerType: "touch",
      pointerId: 1,
      clientY: 340,
    });

    expect(screen.getByTestId("last-expenses-panel").style.transform).toBe(
      "translateY(0px)",
    );
    expect(screen.queryByTestId("all-expenses-table")).not.toBeInTheDocument();
  });

  it("removes the mobile swipe zone once the table is expanded", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    expect(screen.getByTestId("mobile-preview-swipe-zone")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(
      screen.queryByTestId("mobile-preview-swipe-zone"),
    ).not.toBeInTheDocument();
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

  it("pins the expanded panel to the top and keeps the collapsed panel at the bottom", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );

    const anchor = screen.getByTestId("expenses-panel-anchor");
    expect(anchor.className).toContain("-bottom-12");
    expect(anchor.className).toContain("overflow-y-clip");
    expect(anchor.className).not.toContain("top-0");

    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(anchor.className).toContain("top-7");
    expect(anchor.className).toContain("-bottom-12");
    expect(anchor.className).toContain("sm:pt-0");
    expect(anchor.className).toContain("flex");
    expect(anchor.className).toContain("flex-col");
    expect(anchor.className).toContain("overflow-y-auto");
    expect(screen.getByTestId("last-expenses-panel").className).toContain(
      "grow",
    );
    expect(screen.getByTestId("collapse-expenses").className).toContain(
      "mt-auto",
    );
  });

  it("renders a fixed top collapse drag bar on mobile alongside the desktop Collapse table button", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    const bar = screen.getByTestId("collapse-drag-bar");
    expect(bar).toHaveTextContent("Swipe down to collapse");
    expect(bar.className).toContain("fixed");
    expect(bar.className).toContain("top-0");
    expect(bar.className).toContain("sm:hidden");
    expect(bar.querySelector("svg")).toHaveClass("animate-swipe-down");
    expect(bar.querySelector("svg")).toHaveClass("motion-reduce:animate-none");
    expect(screen.queryByTestId("swipe-down-hint")).not.toBeInTheDocument();

    const counterSlot = screen.getByTestId("counter-slot");
    expect(counterSlot).not.toHaveAttribute("data-swipe-collapse-handle");
    expect(counterSlot.className).not.toContain("touch-pan-x");
    expect(counterSlot.className).not.toContain("select-none");
    const pill = screen.getByTestId("expenses-pill");
    expect(pill).not.toHaveAttribute("data-swipe-collapse-handle");
    expect(pill.className).not.toContain("touch-pan-x");
    expect(pill.className).not.toContain("select-none");
    expect(pill).toHaveStyle({ viewTransitionName: "xpensy-pill" });

    const button = screen.getByTestId("collapse-expenses");
    expect(button.className).toContain("hidden");
    expect(button.className).toContain("sm:inline-flex");
    expect(button.className).not.toContain("sm:hidden");
  });

  function swipeDown(target: HTMLElement, fromY = 100, toY = 160) {
    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(0);
    fireEvent.pointerDown(target, {
      pointerType: "touch",
      pointerId: 1,
      clientY: fromY,
    });
    nowSpy.mockReturnValue(500);
    fireEvent.pointerMove(target, {
      pointerType: "touch",
      pointerId: 1,
      clientY: toY,
    });
    fireEvent.pointerUp(target, {
      pointerType: "touch",
      pointerId: 1,
      clientY: toY,
    });
  }

  function tableRegion(): HTMLElement {
    const region = screen
      .getByTestId("all-expenses-table")
      .querySelector('[role="region"]');
    if (!(region instanceof HTMLElement)) {
      throw new Error("table scroll region not found");
    }
    return region;
  }

  it("collapses on a downward swipe from the expanded panel", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );

    const origins = [
      () => screen.getByTestId("collapse-drag-bar"),
      () => screen.getByTestId("expenses-pill"),
      () => {
        Object.defineProperty(tableRegion(), "scrollTop", {
          configurable: true,
          value: 0,
        });
        return screen.getByTestId("all-expenses-table");
      },
    ];

    for (const origin of origins) {
      fireEvent.click(screen.getByTestId("expand-expenses"));
      swipeDown(origin());

      expect(
        screen.queryByTestId("all-expenses-table"),
      ).not.toBeInTheDocument();
      expect(screen.getByText("stats")).toBeInTheDocument();
      const panel = screen.getByTestId("last-expenses-panel");
      expect(panel.className).toContain("translate-y-7/12");
      expect(panel.style.transform).toBe("");
    }
  });

  it("ignores a downward swipe starting in the table", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    const region = tableRegion();
    Object.defineProperty(region, "scrollTop", {
      configurable: true,
      value: 120,
    });
    swipeDown(region);

    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
    expect(screen.getByTestId("last-expenses-panel").style.transform).toBe("");
  });

  it("prevents native scrolling once a swipe claims a table at scrollTop 0", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    const region = tableRegion();
    Object.defineProperty(region, "scrollTop", {
      configurable: true,
      value: 0,
    });
    vi.spyOn(Date, "now").mockReturnValue(0);
    fireEvent.pointerDown(region, {
      pointerType: "touch",
      pointerId: 1,
      clientY: 100,
    });
    const move = createEvent.touchMove(document.body, {
      touches: [{ clientY: 160 }],
      changedTouches: [{ clientY: 160 }],
      cancelable: true,
    });
    fireEvent(document.body, move);

    expect(move.defaultPrevented).toBe(true);
  });

  it("allows a downward swipe on the backdrop without double-collapsing", async () => {
    let collapseUpdate: (() => void) | undefined;
    const start = vi.fn((update: () => void) => {
      if (screen.queryByTestId("all-expenses-table")) {
        collapseUpdate = update;
      } else {
        update();
      }
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    setStartViewTransition(start);

    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    expect(start).toHaveBeenCalledTimes(1);

    const backdrop = screen.getByTestId("expenses-backdrop");
    swipeDown(backdrop);
    expect(start).toHaveBeenCalledTimes(2);
    expect(collapseUpdate).toBeTypeOf("function");

    // A touch drag on a button can still synthesize a click on the backdrop.
    fireEvent.click(backdrop);
    expect(start).toHaveBeenCalledTimes(2);

    act(() => collapseUpdate?.());
    expect(screen.queryByTestId("all-expenses-table")).not.toBeInTheDocument();
  });

  it("ignores a mouse drag on the expanded panel", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    const bar = screen.getByTestId("collapse-drag-bar");
    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(0);
    fireEvent.pointerDown(bar, {
      pointerType: "mouse",
      pointerId: 1,
      clientY: 100,
    });
    nowSpy.mockReturnValue(500);
    fireEvent.pointerMove(bar, {
      pointerType: "mouse",
      pointerId: 1,
      clientY: 160,
    });
    fireEvent.pointerUp(bar, {
      pointerType: "mouse",
      pointerId: 1,
      clientY: 160,
    });

    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
    expect(screen.getByTestId("last-expenses-panel").style.transform).toBe("");
  });

  it("does not focus the search input after a mobile expand", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query.includes("max-width: 639px"),
          media: query,
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );

    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));

    await act(async () => {});
    expect(screen.getByTestId("all-expenses-table")).toBeInTheDocument();
    expect(screen.getByTestId("all-expenses-search")).not.toHaveFocus();
    expect(screen.getByTestId("collapse-drag-bar")).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it("does not focus the swipe-up hint after a mobile collapse", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query.includes("max-width: 639px"),
          media: query,
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );

    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    swipeDown(screen.getByTestId("collapse-drag-bar"));

    await act(async () => {});
    expect(document.body).toHaveFocus();
    expect(screen.getByTestId("swipe-up-hint")).not.toHaveFocus();
    expect(screen.getByTestId("expand-expenses")).not.toHaveFocus();
  });

  it("focuses the hidden desktop expand button after a desktop collapse", async () => {
    renderStage();
    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId("expand-expenses"));
    fireEvent.click(screen.getByTestId("collapse-expenses"));

    await waitFor(() =>
      expect(screen.getByTestId("expand-expenses")).toHaveFocus(),
    );
  });
});
