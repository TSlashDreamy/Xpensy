export const HIDDEN_RATIO = 7 / 12;
export const VELOCITY_THRESHOLD = 0.4;
export const POSITION_RATIO = 0.5;

export function snapOffset(
  current: number,
  max: number,
  velocity: number,
): number {
  if (max <= 0) return 0;

  // Quick swipe up
  if (velocity <= -VELOCITY_THRESHOLD) {
    return 0;
  }

  // Quick swipe down
  if (velocity >= VELOCITY_THRESHOLD) {
    return max;
  }

  // If half way visible and released — show fully
  return current <= max * POSITION_RATIO ? 0 : max;
}

export function clampOffset(value: number, max: number): number {
  return Math.max(Math.min(value, max), 0);
}
