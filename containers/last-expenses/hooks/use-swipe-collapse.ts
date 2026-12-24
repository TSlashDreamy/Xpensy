"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { VELOCITY_THRESHOLD } from "../snap-offset";
import { recentVelocity, type DragSample } from "./drag-velocity";

export const COLLAPSE_SWIPE_THRESHOLD_PX = 32;
export const COLLAPSE_DRAG_SLOP_PX = 8;

const INTERACTIVE_SELECTOR =
  "button, input, a, select, textarea, [role='button']";
const BACKDROP_SELECTOR = '[data-testid="expenses-backdrop"]';
const TABLE_REGION_SELECTOR =
  '[data-testid="all-expenses-table"] [role="region"]';

interface UseSwipeCollapseOptions {
  onSwipeCollapse?: () => void;
  disabled?: boolean;
}

export function useSwipeCollapse({
  onSwipeCollapse,
  disabled = false,
}: UseSwipeCollapseOptions = {}) {
  const startYRef = useRef(0);
  const samplesRef = useRef<DragSample[]>([]);
  const capturedRef = useRef(false);
  const pendingRef = useRef(false);
  const inTableRef = useRef(false);
  const onSwipeCollapseRef = useRef(onSwipeCollapse);
  onSwipeCollapseRef.current = onSwipeCollapse;

  const [collapsePull, setCollapsePull] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const enabled = !disabled && Boolean(onSwipeCollapse);

  const reset = useCallback(() => {
    setCollapsePull(0);
    setIsDragging(false);
    samplesRef.current = [];
    capturedRef.current = false;
    pendingRef.current = false;
    inTableRef.current = false;
  }, []);

  useEffect(() => {
    if (!enabled) {
      reset();
      return;
    }

    function tableRegionAtScroll(): HTMLElement | null {
      const region = document.querySelector<HTMLElement>(TABLE_REGION_SELECTOR);
      return region && region.scrollTop > 0 ? region : null;
    }

    function handlePointerDown(event: globalThis.PointerEvent) {
      if (event.pointerType === "mouse") return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const onBackdrop = Boolean(target.closest(BACKDROP_SELECTOR));
      if (!onBackdrop && target.closest(INTERACTIVE_SELECTOR)) return;

      const tableRegion = target.closest<HTMLElement>(TABLE_REGION_SELECTOR);
      if (tableRegion && tableRegion.scrollTop > 0) return;

      startYRef.current = event.clientY;
      samplesRef.current = [{ y: event.clientY, time: Date.now() }];
      capturedRef.current = false;
      pendingRef.current = true;
      inTableRef.current = Boolean(tableRegion);
      setCollapsePull(0);
      setIsDragging(true);
    }

    function handleTouchMove(event: globalThis.TouchEvent) {
      if (!pendingRef.current) return;

      const touch = event.touches[0] ?? event.changedTouches[0];
      if (!touch) return;

      const distance = touch.clientY - startYRef.current;
      // Upward movement belongs to native scrolling.
      if (-distance > COLLAPSE_DRAG_SLOP_PX) {
        reset();
        return;
      }
      // A table that has begun scrolling always keeps native scrolling.
      if (inTableRef.current && tableRegionAtScroll()) {
        reset();
        return;
      }

      if (capturedRef.current || distance >= COLLAPSE_DRAG_SLOP_PX) {
        capturedRef.current = true;
        event.preventDefault();
      }
    }

    function handlePointerMove(event: globalThis.PointerEvent) {
      if (!pendingRef.current) return;

      samplesRef.current.push({ y: event.clientY, time: Date.now() });
      const distance = event.clientY - startYRef.current;

      if (!capturedRef.current) {
        // Upward movement past slop belongs to native scrolling, not collapse.
        if (-distance > COLLAPSE_DRAG_SLOP_PX) {
          reset();
          return;
        }
        if (distance < COLLAPSE_DRAG_SLOP_PX) return;

        capturedRef.current = true;
      }

      setCollapsePull(Math.max(0, distance));
    }

    function finishDrag(event: globalThis.PointerEvent) {
      if (!pendingRef.current) return;

      const now = Date.now();
      if (event.type === "pointerup") {
        samplesRef.current.push({ y: event.clientY, time: now });
      }

      const distance = Math.max(0, event.clientY - startYRef.current);
      const shouldCollapse =
        capturedRef.current &&
        event.type === "pointerup" &&
        (distance >= COLLAPSE_SWIPE_THRESHOLD_PX ||
          (distance >= COLLAPSE_DRAG_SLOP_PX &&
            recentVelocity(samplesRef.current, now) >= VELOCITY_THRESHOLD));

      // Keep the pull while collapsing so the view transition captures the
      // pressed-down position; otherwise spring back to translateY(0).
      if (!shouldCollapse) setCollapsePull(0);

      setIsDragging(false);
      samplesRef.current = [];
      capturedRef.current = false;
      pendingRef.current = false;
      inTableRef.current = false;

      // Run last: onSwipeCollapse can synchronously switch to the collapsed
      // panel, whose reset must not be followed by a stale pull.
      if (shouldCollapse) onSwipeCollapseRef.current?.();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerup", finishDrag);
    document.addEventListener("pointercancel", finishDrag);
    document.addEventListener("touchmove", handleTouchMove, { passive: false });

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", finishDrag);
      document.removeEventListener("pointercancel", finishDrag);
      document.removeEventListener("touchmove", handleTouchMove);
    };
  }, [enabled, reset]);

  return { collapsePull, isDragging };
}
