import styles from "../../styles/homeAds/classicAd.module.scss";
import FromSplashtopTag from "./fromSplashtopTag";
import { publicAssetSrc } from "./publicAssetSrc";

// Fallback intrinsic size; the browser switches to the SVG's own ratio once loaded.
const IMAGE_WIDTH = 280;
const IMAGE_HEIGHT = 158;

function AdArt({ image, imageStatic }) {
  const src = publicAssetSrc(image);
  const staticSrc = publicAssetSrc(imageStatic);
  if (!src) return null;

  return (
    <picture>
      {staticSrc ? (
        <source media="(prefers-reduced-motion: reduce)" srcSet={staticSrc} />
      ) : null}
      <img
        className={styles.adImage}
        src={src}
        alt=""
        width={IMAGE_WIDTH}
        height={IMAGE_HEIGHT}
        decoding="async"
      />
    </picture>
  );
}

/**
 * Classic layout: eyebrow, title, subtitle, CTA and trademark note on the
 * left; art image on the right; gradient from the ad's start/end colors.
 */
export default function ClassicAd({ ad, Cta }) {
  const eyebrowIconSrc = publicAssetSrc(ad.eyebrowIcon);

  return (
    <div
      className={styles.adSlide}
      style={{
        "--ad-start-color": ad.startColor,
        "--ad-end-color": ad.endColor,
      }}
    >
      <FromSplashtopTag tone="light" />
      <div className={styles.adMedia} aria-hidden="true">
        <AdArt image={ad.image} imageStatic={ad.imageStatic} />
      </div>
      <div className={styles.adCopy}>
        <div className={styles.adTop}>
          {ad.eyebrow ? (
            <p className={styles.adEyebrow}>
              {eyebrowIconSrc ? (
                <img src={eyebrowIconSrc} alt="" width={14} height={14} />
              ) : null}
              {ad.eyebrow}
            </p>
          ) : null}
          <h2 className={styles.adName}>{ad.title}</h2>
          <p className={styles.adHeadline}>{ad.subtitle}</p>
        </div>
        <div className={styles.adBottom}>
          <Cta className={styles.adCta} />
          {ad.trademarkNote ? (
            <p className={styles.adNote}>{ad.trademarkNote}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
