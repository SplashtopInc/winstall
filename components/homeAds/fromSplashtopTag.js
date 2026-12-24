import styles from "../../styles/homeAds/fromSplashtopTag.module.scss";

/** Top-left "From Splashtop" tag shown on every non-classic layout. */
export default function FromSplashtopTag() {
  return (
    <p className={styles.tag}>
      <img src="/assets/ads/home/splashtopMark.svg" alt="" width={16} height={16} />
      From Splashtop
    </p>
  );
}
