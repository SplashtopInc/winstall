import styles from "../../styles/homeAds/hereThereAd.module.scss";
import FromSplashtopTag from "./fromSplashtopTag";
import { Laptop, Monitor } from "./miniDesktop";

/**
 * hereThere layout: night (you) / day (your PC) split, a dotted arc with a
 * travelling dot between a laptop and a monitor. A "\n" in the title is a
 * line break.
 */
export default function HereThereAd({ ad, Cta }) {
  return (
    <div className={styles.root}>
      <span className={styles.day} aria-hidden="true" />
      <FromSplashtopTag />
      <div className={styles.copy}>
        <h2 className={styles.title}>
          {ad.title}
          {ad.titleAccent ? <em className={styles.accent}>{ad.titleAccent}</em> : null}
        </h2>
        <Cta className={styles.cta} />
      </div>
      <div className={styles.art} aria-hidden="true">
        <span className={styles.artDay} />
        <span className={styles.moon} />
        <span className={styles.desk} />
        <Laptop className={styles.laptop} />
        <Monitor className={styles.monitor} />
        <svg className={styles.arc} viewBox="0 0 200 130">
          <path className={styles.arcPath} d="M 16 122 Q 90 -30 178 80" />
          <path className={styles.arcDot} d="M 16 122 Q 90 -30 178 80" pathLength="100" />
        </svg>
        <span className={`${styles.place} ${styles.here}`}>
          <i />
          You · {ad.here?.city} <b>{ad.here?.time}</b>
        </span>
        <span className={`${styles.place} ${styles.there}`}>
          <i />
          Your PC · {ad.there?.city} <b>{ad.there?.time}</b>
        </span>
      </div>
    </div>
  );
}
