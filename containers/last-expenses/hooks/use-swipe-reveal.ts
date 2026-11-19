"use client";

import { useRef, useState, type PointerEvent } from "react";

import { clampOffset, HIDDEN_RATIO, snapOffset } from "../snap-offset";

const VELOCITY_WINDOW_MS = 120;
const MIN_VELOCITY_SPAN_MS = 50;

type DragSample = { y: number; time: number };

export function useSwipeReveal() {
  const panelRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  const startOffsetRef = useRef(0);
  const maxOffsetRef = useRef(0);
  const currentOffsetRef = useRef(0);
  const samplesRef = useRef<DragSample[]>([]);

  const [touchOffset, setTouchOffset] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Velocity comes from a trailing window with a minimum time span, so a
  // pause before release or a last-frame jitter cannot override position.
  function recentVelocity(now: number) {
    const samples = samplesRef.current;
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

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" || !panelRef.current) return;

    const max = panelRef.current.getBoundingClientRect().height * HIDDEN_RATIO;
    const startOffset = touchOffset ?? max;

    maxOffsetRef.current = max;
    startYRef.current = event.clientY;
    startOffsetRef.current = startOffset;
    currentOffsetRef.current = startOffset;
    samplesRef.current = [{ y: event.clientY, time: Date.now() }];

    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    setTouchOffset(startOffset);
    setIsDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;

    samplesRef.current.push({ y: event.clientY, time: Date.now() });

    const offset = clampOffset(
      startOffsetRef.current + (event.clientY - startYRef.current),
      maxOffsetRef.current,
    );
    currentOffsetRef.current = offset;
    setTouchOffset(offset);
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;

    setIsDragging(false);

    const target = event.currentTarget;
    if (
      typeof target.hasPointerCapture === "function" &&
      typeof target.releasePointerCapture === "function" &&
      target.hasPointerCapture(event.pointerId)
    ) {
      target.releasePointerCapture(event.pointerId);
    }

    const now = Date.now();
    if (event.type === "pointerup") {
      samplesRef.current.push({ y: event.clientY, time: now });
    }

    setTouchOffset(
      snapOffset(
        currentOffsetRef.current,
        maxOffsetRef.current,
        recentVelocity(now),
      ),
    );
  }

  return {
    panelRef,
    offset: touchOffset,
    isDragging,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
  };
}
