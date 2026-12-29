import { useState } from "react";
import { FiAlertCircle } from "react-icons/fi";

import useNativeDialog from "../hooks/useNativeDialog";
import styles from "../styles/deleteAccountModal.module.scss";

export default function DeleteAccountModal({
  isOpen,
  onClose,
  onConfirm,
  deleting,
}) {
  const [error, setError] = useState("");

  const handleClose = () => {
    if (deleting) return;
    setError("");
    onClose();
  };

  const dialogProps = useNativeDialog({
    isOpen,
    onClose: handleClose,
    busy: deleting,
  });

  const handleConfirm = async () => {
    setError("");
    const result = await onConfirm?.();
    if (result?.error) {
      setError(result.error);
    }
  };

  return (
    <dialog {...dialogProps} className={styles.modal} aria-label="Delete account">
      {isOpen && (
        <>
          <div className={styles.iconWrap}>
            <FiAlertCircle aria-hidden="true" />
          </div>

          <h2 className={styles.title}>Delete account?</h2>
          <p className={styles.description}>
            This will permanently delete your account and all associated data. This
            action cannot be undone.
          </p>

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={handleClose}
              disabled={deleting}
              data-autofocus=""
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.deleteButton}
              onClick={handleConfirm}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
