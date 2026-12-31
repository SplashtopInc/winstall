import styles from "../../styles/homeAds/hereThereAd.module.scss";
import AccentTitle from "./accentTitle";
import { HERE_THERE_PLACES } from "./creativeContent";
import FromSplashtopTag from "./fromSplashtopTag";
import { Laptop, Monitor } from "./miniDesktop";

function Title({ ad }) {
  return (
    <AccentTitle
      title={ad.title}
      className={styles.title}
      lineClassName={styles.line}
      accentClassName={`${styles.line} ${styles.accent}`}
    />
  );
}

/** List card: night/day split with the two place labels and one monitor. */
function HereThereCard({ ad, Cta }) {
  const { here, there } = HERE_THERE_PLACES;

  return (
    <div className={`${styles.root} ${styles.card}`}>
      <span className={styles.cardDay} aria-hidden="true" />
      <FromSplashtopTag size="card" />
      <div className={styles.cardArt} aria-hidden="true">
        <span className={`${styles.cardPlace} ${styles.cardHere}`}>
          <i />
          {here.city} <b>{here.time}</b>
        </span>
        <svg className={styles.cardArc} viewBox="0 0 80 36" preserveAspectRatio="none">
          <path className={styles.arcPath} d="M 6 2 Q 60 -6 70 34" vectorEffect="non-scaling-stroke" />
          <path className={styles.arcDot} d="M 6 2 Q 60 -6 70 34" pathLength="100" />
        </svg>
        <Monitor className={styles.cardMonitor} compact />
        <span className={`${styles.cardPlace} ${styles.cardThere}`}>
          <i />
          {there.city} <b>{there.time}</b>
        </span>
      </div>
      <div className={styles.copy}>
        <Title ad={ad} />
        <Cta className={styles.cta} />
      </div>
    </div>
  );
}

/**
 * hereThere layout: night (you) / day (your PC) split, a dotted arc with a
 * travelling dot between a laptop and a monitor. Title lines come from "\n";
 * the last line is highlighted. Place labels are fixed (creativeContent.js).
 * size: "banner" (home), "strip" (detail, same DOM) or "card" (list cell).
 */
export default function HereThereAd({ ad, Cta, size = "banner" }) {
  if (size === "card") return <HereThereCard ad={ad} Cta={Cta} />;

  const { here, there } = HERE_THERE_PLACES;

  return (
    <div className={`${styles.root} ${styles[size] || ""}`}>
      <span className={styles.day} aria-hidden="true" />
      <FromSplashtopTag size={size} />
      <div className={styles.copy}>
        <Title ad={ad} />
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
