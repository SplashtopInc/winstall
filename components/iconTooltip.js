import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
 * Wraps its child in an inline-flex span and renders the hint into
 * document.body with position: fixed so overflow-clipping ancestors cannot
 * cut it off. `label` should be the same string as the button's aria-label;
 * the hint itself is hidden from assistive tech to avoid a double read.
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
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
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
      setPosition(null);
      return;
    }
    const anchor = anchorRef.current?.firstElementChild || anchorRef.current;
    const tooltip = tooltipRef.current;
    if (!anchor || !tooltip) return;
    setPosition(
      computeTooltipPosition(
        anchor.getBoundingClientRect(),
        { width: tooltip.offsetWidth, height: tooltip.offsetHeight },
        {
          width: document.documentElement.clientWidth,
          height: window.innerHeight,
        },
        placement
      )
    );
  }, [visible, label, placement]);

  useEffect(() => {
    if (!visible) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") hide();
    };
    // Fixed coordinates go stale on scroll or resize, so just dismiss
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
    position ? styles.shown : "",
    position?.placement === "top" ? styles.above : "",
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
      {visible &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            aria-hidden="true"
            className={tooltipClassName}
            style={
              position ? { top: position.top, left: position.left } : undefined
            }
          >
            {label}
          </span>,
          document.body
        )}
    </span>
  );
}
