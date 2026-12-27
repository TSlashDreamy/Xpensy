import { describe, expect, it } from "vitest";

import {
  clampOffset,
  POSITION_RATIO,
  snapOffset,
  VELOCITY_THRESHOLD,
} from "../snap-offset";

describe("clampOffset", () => {
  it("clamps below 0 and above max", () => {
    expect(clampOffset(-30, 70)).toBe(0);
    expect(clampOffset(200, 70)).toBe(70);
  });

  it("passes through in-range values", () => {
    expect(clampOffset(25, 70)).toBe(25);
  });

  it("returns 0 when max is zero or negative", () => {
    expect(clampOffset(25, 0)).toBe(0);
    expect(clampOffset(25, -10)).toBe(0);
  });
});

describe("snapOffset", () => {
  it("reveals when closer to revealed than hidden", () => {
    expect(snapOffset(70 * (POSITION_RATIO - 0.1), 70, 0)).toBe(0);
  });

  it("stays hidden when closer to hidden", () => {
    expect(snapOffset(70 * (POSITION_RATIO + 0.1), 70, 0)).toBe(70);
  });

  it("reveals on a fast upward flick even from a short drag", () => {
    expect(snapOffset(60, 70, -VELOCITY_THRESHOLD - 0.1)).toBe(0);
  });

  it("stays hidden on a fast downward flick", () => {
    expect(snapOffset(10, 70, VELOCITY_THRESHOLD + 0.1)).toBe(70);
  });

  it("returns 0 when max is zero", () => {
    expect(snapOffset(0, 0, 0)).toBe(0);
    expect(snapOffset(10, 0, -1)).toBe(0);
  });

  it("returns 0 when max is negative", () => {
    expect(snapOffset(10, -10, 0)).toBe(0);
  });
});
