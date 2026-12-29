import { FiPlus } from "react-icons/fi";
import usePopoverMenu from "../hooks/usePopoverMenu";
import styles from "../styles/packSelectDropdown.module.scss";

export default function PackSelectDropdown({
  isOpen,
  onClose,
  packs = [],
  loading = false,
  adding = false,
  error = "",
  onSelectPack,
  onCreateNew,
  menuId,
}) {
  const menuProps = usePopoverMenu({
    menuId,
    isOpen,
    onClose,
    placement: "top",
  });

  if (!isOpen) return null;

  const disabled = adding;

  return (
    <div {...menuProps} className={styles.menu} role="menu">
      <button
        type="button"
        className={styles.createItem}
        onClick={onCreateNew}
        disabled={disabled}
        role="menuitem"
      >
        <FiPlus aria-hidden="true" className={styles.createIcon} />
        Create New Pack
      </button>

      <div className={styles.divider} />

      {loading ? (
        <p className={styles.loading}>Loading packs...</p>
      ) : packs.length === 0 ? (
        <p className={styles.empty}>No packs yet</p>
      ) : (
        <ul className={styles.list}>
          {packs.map((pack) => (
            <li key={pack._id}>
              <button
                type="button"
                className={styles.packItem}
                onClick={() => onSelectPack(pack)}
                disabled={disabled}
                role="menuitem"
              >
                {pack.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
