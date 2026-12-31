import styles from "../../styles/homeAds/fpsHudAd.module.scss";
import { FPS_HUD_STATS } from "./creativeContent";
import FromSplashtopTag from "./fromSplashtopTag";
import { MiniDesktop } from "./miniDesktop";

function Cursor({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        d="M4 2l16 9-7 2-3 7z"
        fill="#fff"
        stroke="#000"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** List card: outlined "60" and a small streamed screen; no subtitle, one stats line. */
function FpsHudCard({ ad, Cta }) {
  return (
    <div className={`${styles.root} ${styles.card}`}>
      <FromSplashtopTag size="card" />
      <div className={styles.cardArt} aria-hidden="true">
        <span className={styles.cardBigNumber}>60</span>
        <div className={styles.cardScreen}>
          <MiniDesktop />
          <span className={styles.cardHud}>
            FPS <span className={styles.fps} />
          </span>
          <Cursor className={`${styles.cursor} ${styles.cardCursor}`} />
        </div>
      </div>
      <div className={styles.copy}>
        <h2 className={styles.title}>{ad.title}</h2>
        <p className={styles.cardStats}>
          {FPS_HUD_STATS.map((stat, index) => (
            <span key={stat.value}>
              {index > 0 ? " · " : null}
              <b>{stat.value}</b>
            </span>
          ))}
        </p>
        <Cta className={styles.cta} />
      </div>
    </div>
  );
}

/**
 * fpsHud layout: a streamed desktop with a game-style FPS counter, the ad's
 * fixed stats (creativeContent.js) beside it and a big outlined "60" behind.
 * size: "banner" (home), "strip" (detail, same DOM) or "card" (list cell).
 */
export default function FpsHudAd({ ad, Cta, size = "banner" }) {
  if (size === "card") return <FpsHudCard ad={ad} Cta={Cta} />;

  return (
    <div className={`${styles.root} ${styles[size] || ""}`}>
      <FromSplashtopTag size={size} />
      <div className={styles.copy}>
        <h2 className={styles.title}>{ad.title}</h2>
        {ad.subtitle ? <p className={styles.subtitle}>{ad.subtitle}</p> : null}
        <Cta className={styles.cta} />
      </div>
      <div className={styles.art} aria-hidden="true">
        <span className={styles.bigNumber}>60</span>
        <div className={styles.screen}>
          <MiniDesktop />
          <span className={styles.hud}>
            FPS <span className={styles.fps} />
            <br />
            <span className={styles.hudDim}>3840×2160 · 4:4:4</span>
          </span>
          <Cursor className={styles.cursor} />
        </div>
        <ul className={styles.stats}>
          {FPS_HUD_STATS.map((stat) => (
            <li key={`${stat.value}-${stat.label}`}>
              <strong>{stat.value}</strong>
              {stat.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
