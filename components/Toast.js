import { useEffect, useLayoutEffect, useRef } from "react";
import styles from "../styles/toast.module.scss";

export default function Toast({ message, type = "success", onDismiss, duration = 3000 }) {
  const ref = useRef(null);

  // Top layer keeps the toast above dialogs and clear of clipping ancestors.
  // Showing it again for a new message moves it above any later dialog.
  useLayoutEffect(() => {
    const toast = ref.current;
    if (!toast?.showPopover) return undefined;

    toast.showPopover();
    return () => {
      if (toast.matches(":popover-open")) toast.hidePopover();
    };
  }, [message]);

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      onDismiss?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration, onDismiss]);

  if (!message) return null;

  return (
    <div
      ref={ref}
      popover="manual"
      className={`${styles.toast} ${type === "error" ? styles.error : styles.success}`}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
