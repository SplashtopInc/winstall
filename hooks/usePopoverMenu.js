import { useLayoutEffect, useRef } from "react";

const GAP_PX = 8;
const VIEWPORT_MARGIN_PX = 8;

export function getAnchorName(id) {
  return `--anchor${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

// Right-aligns the menu with its trigger where CSS anchor positioning is missing
function positionByScript(menu, anchor, placement) {
  const rect = anchor.getBoundingClientRect();
  const width = menu.offsetWidth;
  const height = menu.offsetHeight;
  const maxLeft =
    document.documentElement.clientWidth - VIEWPORT_MARGIN_PX - width;

  const above = rect.top - GAP_PX - height;
  const below = rect.bottom + GAP_PX;
  const fitsAbove = above >= VIEWPORT_MARGIN_PX;
  const fitsBelow = below + height <= window.innerHeight - VIEWPORT_MARGIN_PX;
  const useAbove =
    placement === "top" ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove;

  // The stylesheet margin only spaces the menu under anchor positioning
  menu.style.margin = "0";
  menu.style.top = `${useAbove ? above : below}px`;
  menu.style.left = `${Math.max(
    VIEWPORT_MARGIN_PX,
    Math.min(rect.right - width, maxLeft)
  )}px`;
}

// Keeps a popover="auto" menu in sync with React state. The trigger must carry
// popovertarget={menuId} so a click on it does not light dismiss the menu.
// Render the menu only while `isOpen`, and spread the returned props on it.
export default function usePopoverMenu({
  menuId,
  isOpen,
  onClose,
  placement = "bottom",
}) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const menu = ref.current;
    if (!isOpen || !menu) return undefined;

    menu.showPopover?.();

    if (CSS.supports("position-area", "block-end")) return undefined;

    const anchor = document.querySelector(`[popovertarget="${menuId}"]`);
    if (!anchor) return undefined;

    const update = () => positionByScript(menu, anchor, placement);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(menu);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [isOpen, menuId, placement]);

  return {
    ref,
    id: menuId,
    popover: "auto",
    style: { positionAnchor: getAnchorName(menuId) },
    onToggle: (event) => {
      // Escape and light dismiss close the popover without going through React
      if (event.newState === "closed" && !ref.current?.matches(":popover-open")) {
        onClose?.();
      }
    },
  };
}
