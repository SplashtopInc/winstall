import styles from "../../styles/homeAds/fromSplashtopTag.module.scss";

/**
 * Top-left "From Splashtop" tag shown on every layout.
 * tone "dark" (default) sits on dark art; "light" on the light classic gradient.
 * size "banner" (default) is the home size; "strip" and "card" use the
 * smaller tag of the detail strip and the list card.
 */
export default function FromSplashtopTag({ tone = "dark", size = "banner" }) {
  const classes = [styles.tag];
  if (tone === "light") classes.push(styles.light);
  if (size !== "banner") classes.push(styles.compact);
  return (
    <p className={classes.join(" ")}>
      <img src="/assets/ads/home/splashtopMark.svg" alt="" width={16} height={16} />
      From Splashtop
    </p>
  );
}
