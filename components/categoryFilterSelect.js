import { useId } from "react";
import { FiChevronDown } from "react-icons/fi";

import styles from "../styles/categoryFilterSelect.module.scss";

/**
 * @param {{
 *   categories: Array<{ slug: string, label: string }>,
 *   activeSlug: string,
 *   onSelect: (slug: string) => void,
 *   label?: string,
 *   resettable?: boolean,
 * }} props
 * `resettable`: picking the category already shown must still call `onSelect`
 * (a search is covering it). A native select reports changes only, so the
 * shown value then comes from a hidden placeholder option.
 */
export default function CategoryFilterSelect({
  categories,
  activeSlug,
  onSelect,
  label = "Filter by",
  resettable = false,
}) {
  const id = useId();
  const selected =
    categories.find((category) => category.slug === activeSlug) || categories[0];

  return (
    <div className={styles.wrap}>
      <label className={styles.floatingLabel} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        name="category"
        className={styles.select}
        value={resettable ? "" : selected?.slug}
        onChange={(event) => onSelect?.(event.target.value)}
      >
        {resettable ? (
          <option value="" hidden>
            {selected?.label}
          </option>
        ) : null}
        {categories.map((category) => (
          <option key={category.slug} value={category.slug}>
            {category.label}
          </option>
        ))}
      </select>
      <FiChevronDown className={styles.chevron} aria-hidden="true" />
    </div>
  );
}
