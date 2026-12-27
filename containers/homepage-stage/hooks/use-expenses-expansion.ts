import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

interface ViewTransition {
  ready: Promise<void>;
  finished: Promise<void>;
}

type StartViewTransition = (update: () => void) => ViewTransition;

export function useExpensesExpansion() {
  const [expanded, setExpanded] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<boolean | null>(null);
  const swipeCollapsedRef = useRef(false);
  const transitionIdRef = useRef(0);

  function focusAfterToggle(next: boolean) {
    if (window.matchMedia("(max-width: 639px)").matches) return;

    if (next) {
      searchInputRef.current?.focus({ preventScroll: true });
    } else {
      expandButtonRef.current?.focus({ preventScroll: true });
    }
  }

  useEffect(() => {
    const next = pendingFocusRef.current;
    if (next === null) return;

    pendingFocusRef.current = null;
    focusAfterToggle(next);
  }, [expanded]);

  function toggle(next: boolean) {
    if (next) swipeCollapsedRef.current = false;
    const transitionId = ++transitionIdRef.current;

    function update() {
      flushSync(() => setExpanded(next));
    }

    const start = (
      document as Document & {
        startViewTransition?: StartViewTransition;
      }
    ).startViewTransition;

    if (prefersReducedMotion || typeof start !== "function") {
      pendingFocusRef.current = next;
      update();
      return;
    }

    const transition = start.call(document, update);
    void transition.ready.catch(() => {});
    void transition.finished.then(() => {
      if (transitionId !== transitionIdRef.current) return;
      focusAfterToggle(next);
    });
  }

  function collapseFromSwipe() {
    swipeCollapsedRef.current = true;
    toggle(false);
  }

  function collapseFromBackdrop() {
    // A swipe can also produce a click before the transition commits.
    if (swipeCollapsedRef.current) {
      swipeCollapsedRef.current = false;
      return;
    }
    toggle(false);
  }

  return {
    expanded,
    searchInputRef,
    expandButtonRef,
    expand: () => toggle(true),
    collapse: () => toggle(false),
    collapseFromSwipe,
    collapseFromBackdrop,
  };
}
