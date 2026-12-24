import styles from "../../styles/homeAds/fpsHudAd.module.scss";
import { FPS_HUD_STATS } from "./creativeContent";
import FromSplashtopTag from "./fromSplashtopTag";
import { MiniDesktop } from "./miniDesktop";

/**
 * fpsHud layout: a streamed desktop with a game-style FPS counter, the ad's
 * fixed stats (creativeContent.js) beside it and a big outlined "60" behind.
 */
export default function FpsHudAd({ ad, Cta }) {
  return (
    <div className={styles.root}>
      <FromSplashtopTag />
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
          <svg className={styles.cursor} viewBox="0 0 24 24">
            <path
              d="M4 2l16 9-7 2-3 7z"
              fill="#fff"
              stroke="#000"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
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
