import styles from "../../styles/homeAds/hereThereAd.module.scss";
import AccentTitle from "./accentTitle";
import { HERE_THERE_PLACES } from "./creativeContent";
import FromSplashtopTag from "./fromSplashtopTag";
import { Laptop, Monitor } from "./miniDesktop";

/**
 * hereThere layout: night (you) / day (your PC) split, a dotted arc with a
 * travelling dot between a laptop and a monitor. Title lines come from "\n";
 * the last line is highlighted. Place labels are fixed (creativeContent.js).
 */
export default function HereThereAd({ ad, Cta }) {
  const { here, there } = HERE_THERE_PLACES;

  return (
    <div className={styles.root}>
      <span className={styles.day} aria-hidden="true" />
      <FromSplashtopTag />
      <div className={styles.copy}>
        <AccentTitle
          title={ad.title}
          className={styles.title}
          lineClassName={styles.line}
          accentClassName={`${styles.line} ${styles.accent}`}
        />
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
          You · {here.city} <b>{here.time}</b>
        </span>
        <span className={`${styles.place} ${styles.there}`}>
          <i />
          Your PC · {there.city} <b>{there.time}</b>
        </span>
      </div>
    </div>
  );
}
