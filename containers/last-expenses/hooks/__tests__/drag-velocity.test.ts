import { describe, expect, it } from "vitest";

import { recentVelocity } from "../drag-velocity";

describe("recentVelocity", () => {
  it("returns 0 with fewer than two samples", () => {
    expect(recentVelocity([], 100)).toBe(0);
    expect(recentVelocity([{ y: 100, time: 0 }], 100)).toBe(0);
  });

  it("measures downward velocity in px/ms", () => {
    expect(
      recentVelocity(
        [
          { y: 100, time: 0 },
          { y: 150, time: 100 },
        ],
        100,
      ),
    ).toBe(0.5);
  });

  it("measures upward velocity as negative", () => {
    expect(
      recentVelocity(
        [
          { y: 150, time: 0 },
          { y: 100, time: 100 },
        ],
        100,
      ),
    ).toBe(-0.5);
  });

  it("ignores samples older than the trailing window", () => {
    expect(
      recentVelocity(
        [
          { y: 100, time: 0 },
          { y: 140, time: 100 },
          { y: 170, time: 150 },
        ],
        150,
      ),
    ).toBe(0.6);
  });

  it("spans at least 50 ms so trailing jitter cannot masquerade as a flick", () => {
    const samples = [
      { y: 100, time: 0 },
      { y: 140, time: 1000 },
      { y: 143, time: 1003 },
    ];
    // A 3 ms jitter alone would be 1 px/ms; measuring across >= 50 ms is ~0.04.
    expect(recentVelocity(samples, 1003)).toBeCloseTo(43 / 1003, 5);
    expect(recentVelocity(samples, 1003)).toBeLessThan(0.4);
  });

  it("returns 0 for identical timestamps", () => {
    expect(
      recentVelocity(
        [
          { y: 100, time: 100 },
          { y: 150, time: 100 },
        ],
        100,
      ),
    ).toBe(0);
  });
});
