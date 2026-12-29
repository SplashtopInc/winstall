import { useState, useId } from "react";
import { FiMoreVertical, FiLogOut, FiTrash2 } from "react-icons/fi";
import usePopoverMenu, { getAnchorName } from "../hooks/usePopoverMenu";
import styles from "../styles/userMenu.module.scss";

export default function UserMenu({
  user,
  onLogout,
  onDeleteAccount,
  variant = "default",
  open: controlledOpen,
  onClose,
  menuId: navMenuId,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const ownMenuId = useId();
  const isNav = variant === "nav";
  const open = isNav ? controlledOpen : internalOpen;

  const closeMenu = () => {
    if (isNav) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  };

  const menuId = isNav ? navMenuId : ownMenuId;
  const menuProps = usePopoverMenu({ menuId, isOpen: open, onClose: closeMenu });

  const handleLogout = () => {
    closeMenu();
    onLogout?.();
  };

  const handleDeleteAccount = () => {
    closeMenu();
    onDeleteAccount?.();
  };

  const dropdown = (
    <div {...menuProps} className={styles.dropdown}>
      <button
        type="button"
        className={styles.menuItem}
        onClick={handleLogout}
      >
        <FiLogOut />
        Log out
      </button>
      <div className={styles.divider} />
      <button
        type="button"
        className={`${styles.menuItem} ${styles.menuItemDanger}`}
        onClick={handleDeleteAccount}
      >
        <FiTrash2 />
        Delete account
      </button>
    </div>
  );

  if (isNav) {
    return open ? dropdown : null;
  }

  return (
    <div className={styles.userRow}>
      <div className={styles.userPill}>
        {user.image && (
          <img src={user.image} alt="" referrerPolicy="no-referrer" />
        )}
        <span>{user.name || user.email || "User"}</span>
      </div>
      <div className={styles.menuWrapper}>
        <button
          type="button"
          className={styles.menuButton}
          aria-label="User menu"
          aria-expanded={open}
          popoverTarget={menuId}
          style={{ anchorName: getAnchorName(menuId) }}
          onClick={(event) => {
            event.preventDefault();
            setInternalOpen((current) => !current);
          }}
        >
          <FiMoreVertical />
        </button>
        {open && dropdown}
      </div>
    </div>
  );
}
