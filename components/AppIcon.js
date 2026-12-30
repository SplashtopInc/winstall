import { useState } from "react";
import { getIconBase } from "../utils/runtimeConfig";
import { resolveAppIconSources } from "../utils/appIconSources";
import {
  getAppLetter,
  getAppLetterBackground,
} from "../utils/appLetterIcon";
import styles from "../styles/appIcon.module.scss";

function GenericAppIcon() {
  return (
    <img
      className={styles.iconImg}
      src="/generic-app-icon.svg"
      alt=""
      aria-hidden="true"
      width="25"
      height="25"
    />
  );
}

function LetterAppIcon({ letter, background }) {
  return (
    <span
      className={styles.letterIcon}
      style={{ backgroundColor: background }}
      aria-hidden="true"
    >
      <span className={styles.letter}>{letter}</span>
    </span>
  );
}

const AppIcon = ({ id, name, icon }) => {
  const sources = resolveAppIconSources(
    { icon },
    { iconBase: getIconBase() }
  );

  if (sources.length === 0) {
    // A letter means the catalog has no icon; a box means it could not be drawn.
    const hasIcon = typeof icon === "string" && icon.trim();
    const letter = hasIcon ? "" : getAppLetter({ name, id });
    if (letter) {
      return (
        <LetterAppIcon letter={letter} background={getAppLetterBackground(id)} />
      );
    }
    return <GenericAppIcon />;
  }

  // Remount when the app or its candidate changes so failures do not carry over.
  return (
    <IconChain
      key={`${id}|${sources[0].src || sources[0].webp}`}
      sources={sources}
    />
  );
};

const IconChain = ({ sources }) => {
  const [failed, setFailed] = useState(0);
  const source = sources[failed];

  if (!source) {
    return <GenericAppIcon />;
  }

  const img = (
    <img
      key={failed}
      className={styles.iconImg}
      src={source.src || source.png}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      decoding="async"
      width="25"
      height="25"
      onError={() => setFailed(failed + 1)}
    />
  );

  if (source.src) {
    return img;
  }

  return (
    <picture key={failed} className={styles.picture}>
      <source srcSet={source.webp} type="image/webp" />
      <source srcSet={source.png} type="image/png" />
      {img}
    </picture>
  );
};

export default AppIcon;
