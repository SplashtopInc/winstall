import { FiChevronDown } from "react-icons/fi";

import styles from "../styles/versionSelect.module.scss";

/**
 * Native version select. The label for an empty value is "{latest}(latest)".
 * Browsers with `appearance: base-select` get the styled picker, others keep
 * their own dropdown.
 *
 * @param {{
 *   id?: string,
 *   labelId?: string,
 *   value: string,
 *   latestVersion?: string,
 *   versions: Array<{ version: string }>,
 *   onChange: (value: string) => void,
 *   disabled?: boolean,
 * }} props
 */
export default function VersionSelect({
  id = "app-version-select",
  labelId,
  value,
  latestVersion,
  versions,
  onChange,
  disabled = false,
}) {
  return (
    <div className={styles.wrap}>
      <select
        id={id}
        name="appVersion"
        className={styles.select}
        value={value}
        aria-labelledby={labelId}
        aria-label={labelId ? undefined : "Select app version"}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.value)}
      >
        {latestVersion ? (
          <option value="">{`${latestVersion}(latest)`}</option>
        ) : null}
        {versions.map((entry) => (
          <option key={entry.version} value={entry.version}>
            {entry.version}
          </option>
        ))}
      </select>
      <FiChevronDown className={styles.chevron} aria-hidden="true" />
    </div>
  );
}
