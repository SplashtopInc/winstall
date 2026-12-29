import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { getAnchorName } from "../hooks/usePopoverMenu";
import styles from "../styles/iconTooltip.module.scss";
import { computeTooltipPosition } from "../utils/iconTooltipPosition";

// useLayoutEffect warns during SSR; the tooltip only opens on the client.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function isFocusVisible(element) {
  try {
    return element.matches(":focus-visible");
  } catch {
    return false;
  }
}

/**
 * Hover / keyboard-focus hint for an icon-only button.
 *
 * Wraps its child in an inline-flex span and shows the hint as a popover in the
 * top layer, so overflow-clipping ancestors cannot cut it off. It is tethered
 * with CSS anchor positioning, or placed by script where that is missing.
 * `popover="manual"` because "hint" light dismisses on a click of the button
 * itself, and the hint has to survive that click.
 * `label` should be the same string as the button's aria-label; the hint itself
 * is hidden from assistive tech to avoid a double read.
 */
export default function IconTooltip({
  label,
  placement = "bottom",
  suppressed = false,
  className,
  children,
}) {
  const anchorRef = useRef(null);
  const tooltipRef = useRef(null);
  const anchorName = getAnchorName(useId());
  const [open, setOpen] = useState(false);
  // Side the hint ended up on; null until it has been placed
  const [side, setSide] = useState(null);
  const visible = open && !suppressed && Boolean(label);

  const hide = () => setOpen(false);

  const handlePointerEnter = (event) => {
    // Touch and pen taps must not leave a hint behind
    if (event.pointerType === "mouse") setOpen(true);
  };

  const handleFocus = (event) => {
    // Only keyboard focus shows the hint, not focus from a click or tap
    if (isFocusVisible(event.target)) setOpen(true);
  };

  const handleBlur = (event) => {
    if (!anchorRef.current?.contains(event.relatedTarget)) hide();
  };

  useIsomorphicLayoutEffect(() => {
    if (!visible) {
      setSide(null);
      return undefined;
    }
    const anchor = anchorRef.current?.firstElementChild || anchorRef.current;
    const tooltip = tooltipRef.current;
    if (!anchor || !tooltip) return undefined;

    tooltip.showPopover?.();

    if (CSS.supports("position-area", "block-end")) {
      const previousName = anchor.style.anchorName;
      anchor.style.anchorName = previousName
        ? `${previousName}, ${anchorName}`
        : anchorName;
      tooltip.style.positionAnchor = anchorName;
      setSide(
        tooltip.getBoundingClientRect().top < anchor.getBoundingClientRect().top
          ? "top"
          : "bottom"
      );
      return () => {
        anchor.style.anchorName = previousName;
      };
    }

    const position = computeTooltipPosition(
      anchor.getBoundingClientRect(),
      { width: tooltip.offsetWidth, height: tooltip.offsetHeight },
      {
        width: document.documentElement.clientWidth,
        height: window.innerHeight,
      },
      placement
    );
    tooltip.style.margin = "0";
    tooltip.style.top = `${position.top}px`;
    tooltip.style.left = `${position.left}px`;
    setSide(position.placement);
    return undefined;
  }, [visible, label, placement, anchorName]);

  useEffect(() => {
    if (!visible) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      // Escape dismisses the hint only, not a dialog around the button
      event.preventDefault();
      hide();
    };
    // Spec: the hint goes away on scroll or resize
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [visible]);

  const tooltipClassName = [
    styles.tooltip,
    placement === "top" ? styles.preferTop : "",
    side ? styles.shown : "",
    side === "top" ? styles.above : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      ref={anchorRef}
      className={className ? `${styles.anchor} ${className}` : styles.anchor}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={hide}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {children}
      {visible && (
        <span
          ref={tooltipRef}
          popover="manual"
          role="tooltip"
          aria-hidden="true"
          className={tooltipClassName}
        >
          {label}
        </span>
      )}
    </span>
  );
}
