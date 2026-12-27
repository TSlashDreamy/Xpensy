export const VELOCITY_WINDOW_MS = 120;
export const MIN_VELOCITY_SPAN_MS = 50;

export type DragSample = { y: number; time: number };

// Velocity comes from a trailing window with a minimum time span, so a
// pause before release or a last-frame jitter cannot override position.
export function recentVelocity(samples: DragSample[], now: number): number {
  if (samples.length < 2) return 0; // A tap has no direction to measure.

  // Oldest sample from the last 120 ms; if all are older, use only the last.
  let firstIndex = samples.findIndex(
    ({ time }) => now - time <= VELOCITY_WINDOW_MS,
  );
  if (firstIndex < 0) firstIndex = samples.length - 1;

  // A 3 px move over 3 ms is noise — measure across at least 50 ms.
  while (
    firstIndex > 0 &&
    now - samples[firstIndex].time < MIN_VELOCITY_SPAN_MS
  ) {
    firstIndex -= 1;
  }

  const first = samples[firstIndex];
  const last = samples[samples.length - 1];
  const elapsed = last.time - first.time;
  // Negative = moving up (reveal), positive = moving down (hide), 0 = unclear.
  return elapsed > 0 ? (last.y - first.y) / elapsed : 0;
}
