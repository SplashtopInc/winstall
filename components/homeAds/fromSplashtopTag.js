import styles from "../../styles/homeAds/fromSplashtopTag.module.scss";

/**
 * Top-left "From Splashtop" tag shown on every layout.
 * tone "dark" (default) sits on dark art; "light" on the light classic gradient.
 */
export default function FromSplashtopTag({ tone = "dark" }) {
  return (
    <p className={`${styles.tag} ${tone === "light" ? styles.light : ""}`}>
      <img src="/assets/ads/home/splashtopMark.svg" alt="" width={16} height={16} />
      From Splashtop
    </p>
  );
}
