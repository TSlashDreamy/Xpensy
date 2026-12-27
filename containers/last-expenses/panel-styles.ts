import type { CSSProperties } from "react";

// The pill sits at the top of the panel; fade it out as a second swipe lifts
// the panel toward the top clip edge so it dissolves instead of being cut.
const PILL_FADE_PULL_PX = 15;
const PILL_MASK_END_PX = 20;
const MASK_SOFT_END_PX = 74;

interface PanelMotion {
  expanded: boolean;
  offset: number | null;
  expandPull: number;
  collapsePull: number;
}

export function getPanelStyle({
  expanded,
  offset,
  expandPull,
  collapsePull,
}: PanelMotion): CSSProperties | undefined {
  if (expanded) {
    return collapsePull > 0
      ? { transform: `translateY(${collapsePull}px)` }
      : undefined;
  }
  if (offset === null) return undefined;

  const transform = `translateY(${offset - expandPull}px)`;
  if (expandPull === 0) return { transform };

  const alpha = Math.max(0, 1 - expandPull / PILL_FADE_PULL_PX);
  const pillColor = `rgba(0, 0, 0, ${alpha})`;
  const maskImage = `linear-gradient(to bottom, ${pillColor} 0px, ${pillColor} ${PILL_MASK_END_PX}px, black ${MASK_SOFT_END_PX}px)`;
  return { transform, maskImage, WebkitMaskImage: maskImage };
}
