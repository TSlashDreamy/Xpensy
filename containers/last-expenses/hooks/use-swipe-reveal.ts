"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";

import { clampOffset, HIDDEN_RATIO, snapOffset } from "../snap-offset";
import { recentVelocity, type DragSample } from "./drag-velocity";

const EXPAND_SWIPE_THRESHOLD_PX = 32;
const EXPAND_PREVIEW_MAX_PX = EXPAND_SWIPE_THRESHOLD_PX;

type SwipePointerEvent = PointerEvent<HTMLDivElement> | globalThis.PointerEvent;

interface UseSwipeRevealOptions {
  onSwipeExpand?: () => void;
  disabled?: boolean;
  extraTriggerRef?: RefObject<HTMLElement | null>;
}

export function useSwipeReveal({
  onSwipeExpand,
  disabled = false,
  extraTriggerRef,
}: UseSwipeRevealOptions = {}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  const startOffsetRef = useRef(0);
  const maxOffsetRef = useRef(0);
  const currentOffsetRef = useRef(0);
  const samplesRef = useRef<DragSample[]>([]);

  const [touchOffset, setTouchOffset] = useState<number | null>(null);
  const [expandPull, setExpandPull] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const reset = useCallback(() => {
    setTouchOffset(null);
    setExpandPull(0);
    setIsDragging(false);
    samplesRef.current = [];
  }, []);

  useEffect(() => {
    if (disabled) reset();
  }, [disabled, reset]);

  function handlePointerEnter(event: SwipePointerEvent) {
    // A mouse taking over from touch must fall back to the hover CSS path.
    if (event.pointerType === "mouse") reset();
  }

  function handlePointerDown(event: SwipePointerEvent) {
    if (event.pointerType === "mouse") {
      reset();
      return;
    }
    if (!panelRef.current) return;

    const max = panelRef.current.getBoundingClientRect().height * HIDDEN_RATIO;
    const startOffset = touchOffset ?? max;

    maxOffsetRef.current = max;
    startYRef.current = event.clientY;
    startOffsetRef.current = startOffset;
    currentOffsetRef.current = startOffset;
    samplesRef.current = [{ y: event.clientY, time: Date.now() }];

    const target = event.currentTarget;
    if (
      target instanceof Element &&
      typeof target.setPointerCapture === "function"
    ) {
      target.setPointerCapture(event.pointerId);
    }

    setTouchOffset(startOffset);
    setExpandPull(0);
    setIsDragging(true);
  }

  function handlePointerMove(event: SwipePointerEvent) {
    if (!isDragging) return;

    samplesRef.current.push({ y: event.clientY, time: Date.now() });

    const offset = clampOffset(
      startOffsetRef.current + (event.clientY - startYRef.current),
      maxOffsetRef.current,
    );
    currentOffsetRef.current = offset;
    setTouchOffset(offset);

    // Once revealed, a second upward swipe slides the panel slightly up to
    // preview the expand transition before it commits.
    setExpandPull(
      startOffsetRef.current === 0 && onSwipeExpand
        ? Math.min(
            EXPAND_PREVIEW_MAX_PX,
            Math.max(0, startYRef.current - event.clientY),
          )
        : 0,
    );
  }

  function finishDrag(event: SwipePointerEvent) {
    if (!isDragging) return;

    setIsDragging(false);

    const target = event.currentTarget;
    if (
      target instanceof Element &&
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

    const shouldExpand =
      event.type === "pointerup" &&
      startOffsetRef.current === 0 &&
      startYRef.current - event.clientY >= EXPAND_SWIPE_THRESHOLD_PX;

    // Keep the pull while expanding so the view transition captures the
    // lifted position; otherwise spring back to the revealed position.
    if (!shouldExpand) setExpandPull(0);

    setTouchOffset(
      snapOffset(
        currentOffsetRef.current,
        maxOffsetRef.current,
        recentVelocity(samplesRef.current, now),
      ),
    );

    // Run last: onSwipeExpand can synchronously switch to the expanded panel,
    // whose reset must not be followed by a stale touch offset.
    if (shouldExpand) onSwipeExpand?.();
  }

  const handlers = {
    onPointerEnter: handlePointerEnter,
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
  };

  useEffect(() => {
    const target = extraTriggerRef?.current;
    if (!target) return;

    const entries = Object.entries(handlers).map(
      ([name, handler]) =>
        [name.slice(2).toLowerCase(), handler as EventListener] as const,
    );
    for (const [type, handler] of entries) {
      target.addEventListener(type, handler);
    }
    return () => {
      for (const [type, handler] of entries) {
        target.removeEventListener(type, handler);
      }
    };
  });

  return {
    panelRef,
    offset: touchOffset,
    expandPull,
    isDragging,
    handlers,
  };
}
