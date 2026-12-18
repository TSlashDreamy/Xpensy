import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen } from "@/test-utils";

import LastExpensesPanel from "../last-expenses-panel";

const HEIGHT = 120;
const MAX = HEIGHT * (7 / 12); // 70

type DragPoint = {
  type: "pointerDown" | "pointerMove" | "pointerUp";
  clientY: number;
  now: number;
};

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    height: HEIGHT,
  } as DOMRect);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// jsdom ignores `timeStamp` in event init, so control Date.now per event instead.
function drag(panel: HTMLElement, points: DragPoint[]) {
  const nowSpy = vi.spyOn(Date, "now");
  for (const { type, clientY, now } of points) {
    nowSpy.mockReturnValue(now);
    fireEvent[type](panel, { pointerType: "touch", pointerId: 1, clientY });
  }
}

describe("LastExpensesPanel", () => {
  it("renders children and starts on the class-based hidden path", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );

    const panel = screen.getByTestId("last-expenses-panel");
    expect(panel).toHaveTextContent("cards");
    expect(panel.style.transform).toBe("");
    expect(panel.className).toContain("translate-y-7/12");
  });

  it("reveals on a slow swipe past halfway", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 40, now: 500 },
      { type: "pointerUp", clientY: 40, now: 500 },
    ]);

    expect(panel.style.transform).toBe("translateY(0px)");
    expect(panel.className).not.toContain("translate-y-7/12");
  });

  it("stays hidden on a slow short swipe", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 80, now: 500 },
      { type: "pointerUp", clientY: 80, now: 500 },
    ]);

    expect(panel.style.transform).toBe(`translateY(${MAX}px)`);
  });

  it("fast upward flick reveals from a short drag", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 85, now: 10 },
      { type: "pointerUp", clientY: 85, now: 10 },
    ]);

    expect(panel.style.transform).toBe("translateY(0px)");
  });

  it("a short drag that pauses before release stays hidden", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 85, now: 10 },
      { type: "pointerUp", clientY: 85, now: 400 },
    ]);

    expect(panel.style.transform).toBe(`translateY(${MAX}px)`);
  });

  it("a past-halfway drag with a jittery final frame stays revealed", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 30, now: 500 },
      { type: "pointerMove", clientY: 33, now: 503 },
      { type: "pointerUp", clientY: 33, now: 503 },
    ]);

    expect(panel.style.transform).toBe("translateY(0px)");
  });

  it("clamps an oversized drag to the revealed position", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: -500, now: 500 },
      { type: "pointerUp", clientY: -500, now: 500 },
    ]);

    expect(panel.style.transform).toBe("translateY(0px)");
  });

  it("a revealed panel can be swiped back down", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 20, now: 500 },
      { type: "pointerUp", clientY: 20, now: 500 },
    ]);
    expect(panel.style.transform).toBe("translateY(0px)");

    drag(panel, [
      { type: "pointerDown", clientY: 20, now: 1000 },
      { type: "pointerMove", clientY: 90, now: 1500 },
      { type: "pointerUp", clientY: 90, now: 1500 },
    ]);

    expect(panel.style.transform).toBe(`translateY(${MAX}px)`);
  });

  it("mouse pointers never engage the drag path", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");

    fireEvent.pointerDown(panel, {
      pointerType: "mouse",
      pointerId: 1,
      clientY: 100,
    });
    fireEvent.pointerMove(panel, {
      pointerType: "mouse",
      pointerId: 1,
      clientY: 10,
    });
    fireEvent.pointerUp(panel, {
      pointerType: "mouse",
      pointerId: 1,
      clientY: 10,
    });

    expect(panel.style.transform).toBe("");
    expect(panel.className).toContain("translate-y-7/12");
  });

  it("clips collapsed overflow without creating a scroll container", () => {
    render(
      <LastExpensesPanel>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");
    expect(panel.className).toContain("overflow-clip");
    expect(panel.className).not.toContain("overflow-hidden");
    expect(panel.className).toContain("touch-pan-x");
    expect(panel.className).toContain("select-none");
  });

  it("stays fully visible and ignores swipes when expanded", () => {
    render(
      <LastExpensesPanel expanded>
        <span>cards</span>
      </LastExpensesPanel>,
    );
    const panel = screen.getByTestId("last-expenses-panel");
    expect(panel.className).not.toContain("translate-y-7/12");
    expect(panel.className).not.toContain("overflow-hidden");
    expect(panel.className).not.toContain("overflow-clip");
    expect(panel.className).not.toContain("touch-pan-x");
    expect(panel.className).not.toContain("select-none");

    drag(panel, [
      { type: "pointerDown", clientY: 100, now: 0 },
      { type: "pointerMove", clientY: 10, now: 500 },
      { type: "pointerUp", clientY: 10, now: 500 },
    ]);
    expect(panel.style.transform).toBe("");
  });
});
