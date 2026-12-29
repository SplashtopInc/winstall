import { useLayoutEffect, useRef } from "react";
import { closeDialogWithExit } from "../utils/closeDialogWithExit";

function isOutside(event, dialog) {
  if (event.target !== dialog) return false;

  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

// Keeps a native modal <dialog> in sync with React state.
// Returns the props to spread on the <dialog>. `busy` blocks every dismissal.
export default function useNativeDialog({ isOpen, onClose, busy = false }) {
  const ref = useRef(null);
  const pressedOutsideRef = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (!isOpen) {
      if (dialog.open) closeDialogWithExit(dialog);
      return;
    }

    dialog.removeAttribute("data-closing");
    if (!dialog.open) {
      dialog.showModal();
      // React's autoFocus runs before the dialog is shown, so focus here
      dialog.querySelector("[data-autofocus]")?.focus();
    }
  }, [isOpen]);

  // close() before removal so the browser can return focus to the invoker
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, []);

  return {
    ref,
    closedby: busy ? "none" : "any",
    onCancel: (event) => {
      if (event.target !== ref.current) return;
      event.preventDefault();
      if (!busy) onClose?.();
    },
    onClose: (event) => {
      const dialog = ref.current;
      if (event.target !== dialog || dialog.open || !isOpen) return;

      // Browsers may close despite preventDefault (e.g. repeated Escape)
      if (busy) {
        dialog.showModal();
      } else {
        onClose?.();
      }
    },
    // Light dismiss fallback for browsers without `closedby`
    onPointerDown: (event) => {
      pressedOutsideRef.current = isOutside(event, ref.current);
    },
    onPointerUp: (event) => {
      const dismiss =
        pressedOutsideRef.current && isOutside(event, ref.current);
      pressedOutsideRef.current = false;

      if (!dismiss || busy || "closedBy" in HTMLDialogElement.prototype) return;
      onClose?.();
    },
  };
}
