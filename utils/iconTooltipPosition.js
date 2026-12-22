// Placement math for icon button tooltips rendered with position: fixed.

export const TOOLTIP_GAP_PX = 8;
export const VIEWPORT_MARGIN_PX = 8;

/**
 * Compute where a fixed-position tooltip goes next to its anchor.
 *
 * The tooltip is centered horizontally on the anchor and placed on the
 * preferred side ("bottom" or "top"). If it does not fit there but fits on
 * the other side, it flips. Horizontally it is clamped inside the viewport.
 *
 * @param {{left:number, top:number, width:number, height:number}} anchorRect
 * @param {{width:number, height:number}} tooltipSize
 * @param {{width:number, height:number}} viewport
 * @param {"bottom"|"top"} [placement]
 * @returns {{top:number, left:number, placement:"bottom"|"top"}}
 */
export function computeTooltipPosition(
  anchorRect,
  tooltipSize,
  viewport,
  placement = "bottom"
) {
  const gap = TOOLTIP_GAP_PX;
  const margin = VIEWPORT_MARGIN_PX;
  const anchorBottom = anchorRect.top + anchorRect.height;

  const belowTop = anchorBottom + gap;
  const aboveTop = anchorRect.top - gap - tooltipSize.height;
  const fitsBelow = belowTop + tooltipSize.height <= viewport.height - margin;
  const fitsAbove = aboveTop >= margin;

  let side = placement === "top" ? "top" : "bottom";
  if (side === "bottom" && !fitsBelow && fitsAbove) side = "top";
  else if (side === "top" && !fitsAbove && fitsBelow) side = "bottom";

  const centeredLeft =
    anchorRect.left + anchorRect.width / 2 - tooltipSize.width / 2;
  const maxLeft = viewport.width - margin - tooltipSize.width;
  // When the tooltip is wider than the viewport, pin it to the left margin.
  const left = Math.max(margin, Math.min(centeredLeft, maxLeft));

  return {
    top: side === "top" ? aboveTop : belowTop,
    left,
    placement: side,
  };
}
