import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@/test-utils";

import { useSwipeCollapse } from "../use-swipe-collapse";

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function setup(options?: Parameters<typeof useSwipeCollapse>[0]) {
  const hook = renderHook(() => useSwipeCollapse(options));

  render(
    <>
      <div data-testid="plain" />
      <button data-testid="interactive-button" type="button" />
      <input data-testid="search" />
      <div role="button" data-testid="interactive-role" />
      <button
        data-expenses-backdrop=""
        data-testid="expenses-backdrop"
        type="button"
      />
      <div data-testid="all-expenses-table">
        <div
          role="region"
          data-expenses-scroll-region=""
          data-testid="table-region"
        />
      </div>
    </>,
  );

  return {
    hook,
    plain: screen.getByTestId("plain"),
    button: screen.getByTestId("interactive-button"),
    search: screen.getByTestId("search"),
    interactiveRole: screen.getByTestId("interactive-role"),
    backdrop: screen.getByTestId("expenses-backdrop"),
    tableRegion: screen.getByTestId("table-region"),
  };
}

function setScrollTop(region: HTMLElement, value: number) {
  Object.defineProperty(region, "scrollTop", {
    configurable: true,
    value,
  });
}

type Point = {
  type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel";
  clientY: number;
  now: number;
  pointerType?: string;
};

function swipe(target: HTMLElement, points: Point[]) {
  const nowSpy = vi.spyOn(Date, "now");
  for (const { type, clientY, now, pointerType = "touch" } of points) {
    nowSpy.mockReturnValue(now);
    act(() => {
      fireEvent[type](target, {
        pointerType,
        pointerId: 1,
        clientY,
      });
    });
  }
}

function touchMove(target: HTMLElement, clientY: number) {
  const event = createEvent.touchMove(target, {
    touches: [{ clientY }],
    changedTouches: [{ clientY }],
    cancelable: true,
  });
  act(() => {
    fireEvent(target, event);
  });
  return event.defaultPrevented;
}

const fullDownDrag: Point[] = [
  { type: "pointerDown", clientY: 100, now: 0 },
  { type: "pointerMove", clientY: 160, now: 500 },
  { type: "pointerUp", clientY: 160, now: 500 },
];

describe("useSwipeCollapse", () => {
  it("collapses on a downward drag past 32 px from any plain element", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    swipe(plain, fullDownDrag);

    expect(onSwipeCollapse).toHaveBeenCalledTimes(1);
    expect(hook.result.current.collapsePull).toBe(60);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("collapses on a quick downward flick past slop", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    swipe(plain, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 112, now: 10 },
      { type: "pointerUp", clientY: 112, now: 10 },
    ]);

    expect(onSwipeCollapse).toHaveBeenCalledTimes(1);
    expect(hook.result.current.collapsePull).toBe(12);
  });

  it("springs back on a short slow drag", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    swipe(plain, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 120, now: 500 },
      { type: "pointerUp", clientY: 120, now: 500 },
    ]);

    expect(onSwipeCollapse).not.toHaveBeenCalled();
    expect(hook.result.current.collapsePull).toBe(0);
  });

  it("abandons an upward drag past slop", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    swipe(plain, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 80, now: 500 },
      { type: "pointerUp", clientY: 80, now: 500 },
    ]);

    expect(onSwipeCollapse).not.toHaveBeenCalled();
    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("springs back on pointercancel mid-drag", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    swipe(plain, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 160, now: 500 },
      { type: "pointerCancel", clientY: 160, now: 500 },
    ]);

    expect(onSwipeCollapse).not.toHaveBeenCalled();
    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("ignores gestures starting on interactive elements", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, button, search, interactiveRole } = setup({
      onSwipeCollapse,
    });

    for (const target of [button, search, interactiveRole]) {
      swipe(target, fullDownDrag);
      expect(onSwipeCollapse).not.toHaveBeenCalled();
      expect(hook.result.current.collapsePull).toBe(0);
      expect(hook.result.current.isDragging).toBe(false);
    }
  });

  it("allows a downward drag starting on the backdrop", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, backdrop } = setup({ onSwipeCollapse });

    swipe(backdrop, fullDownDrag);

    expect(onSwipeCollapse).toHaveBeenCalledTimes(1);
    expect(hook.result.current.collapsePull).toBe(60);
  });

  it("lets a scrolled virtualized table scroll without collapsing", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, tableRegion } = setup({ onSwipeCollapse });
    setScrollTop(tableRegion, 120);

    swipe(tableRegion, fullDownDrag);

    expect(onSwipeCollapse).not.toHaveBeenCalled();
    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("leaves scrolling to the region that began scrolling during a drag", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, tableRegion } = setup({ onSwipeCollapse });
    render(<div data-expenses-scroll-region="" data-testid="second-region" />);
    const secondRegion = screen.getByTestId("second-region");
    setScrollTop(tableRegion, 0);

    swipe(secondRegion, fullDownDrag.slice(0, 1));
    setScrollTop(secondRegion, 20);

    expect(touchMove(document.body, 160)).toBe(false);
    swipe(secondRegion, fullDownDrag.slice(1));
    expect(hook.result.current.isDragging).toBe(false);
    expect(hook.result.current.collapsePull).toBe(0);
    expect(onSwipeCollapse).not.toHaveBeenCalled();
  });

  it("collapses on a downward drag inside a table at scrollTop 0", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, tableRegion } = setup({ onSwipeCollapse });
    setScrollTop(tableRegion, 0);

    swipe(tableRegion, fullDownDrag);

    expect(onSwipeCollapse).toHaveBeenCalledTimes(1);
    expect(hook.result.current.collapsePull).toBe(60);
  });

  it("prevents native scroll via non-passive touchmove once claimed", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    vi.spyOn(Date, "now").mockReturnValue(0);
    act(() => {
      fireEvent.pointerDown(plain, {
        pointerType: "touch",
        pointerId: 1,
        clientY: 100,
      });
    });

    expect(touchMove(document.body, 160)).toBe(true);
    expect(hook.result.current.isDragging).toBe(true);

    expect(touchMove(document.body, 80)).toBe(false);
    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
    expect(onSwipeCollapse).not.toHaveBeenCalled();
  });

  it("ignores mouse pointers", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse });

    swipe(plain, [
      { type: "pointerDown", clientY: 100, now: 0, pointerType: "mouse" },
      { type: "pointerMove", clientY: 160, now: 500, pointerType: "mouse" },
      { type: "pointerUp", clientY: 160, now: 500, pointerType: "mouse" },
    ]);

    expect(onSwipeCollapse).not.toHaveBeenCalled();
    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("ignores a full downward drag when disabled", () => {
    const onSwipeCollapse = vi.fn();
    const { hook, plain } = setup({ onSwipeCollapse, disabled: true });

    swipe(plain, fullDownDrag);

    expect(onSwipeCollapse).not.toHaveBeenCalled();
    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("ignores gestures when onSwipeCollapse is absent", () => {
    const { hook, plain } = setup();

    swipe(plain, fullDownDrag);

    expect(hook.result.current.collapsePull).toBe(0);
    expect(hook.result.current.isDragging).toBe(false);
  });

  it("removes document listeners on unmount", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");
    const gestureEvents = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "touchmove",
    ];
    const { hook } = setup({ onSwipeCollapse: vi.fn() });

    const added = addSpy.mock.calls.filter(([type]) =>
      gestureEvents.includes(type as string),
    );
    expect(added).toHaveLength(5);
    expect(added.find(([type]) => type === "touchmove")?.[2]).toEqual({
      passive: false,
    });

    hook.unmount();

    const removed = removeSpy.mock.calls.filter(([type]) =>
      gestureEvents.includes(type as string),
    );
    expect(removed).toHaveLength(5);
  });
});
