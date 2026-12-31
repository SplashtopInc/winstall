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

/** List card: title and CTA on the left, the ad's own art on the right. */
function ClassicCard({ ad, Cta, gradient }) {
  return (
    <div
      className={`${styles.card} ${ad.trademarkNote ? styles.hasNote : ""}`}
      style={gradient}
    >
      <FromSplashtopTag tone="light" size="card" />
      <div className={styles.cardArt} aria-hidden="true">
        <AdArt image={ad.image} imageStatic={ad.imageStatic} />
      </div>
      <div className={styles.cardCopy}>
        <h2 className={styles.cardTitle}>{ad.title}</h2>
        <Cta className={`${styles.adCta} ${styles.cardCta}`} />
      </div>
      {ad.trademarkNote ? <p className={styles.cardNote}>{ad.trademarkNote}</p> : null}
    </div>
  );
}

/**
 * Classic layout: title, subtitle, CTA and trademark note on the left; art
 * image on the right; gradient from the ad's start/end colors. The corner tag
 * carries "From Splashtop", so there is no eyebrow line.
 * size: "banner" (home), "strip" (detail, same DOM) or "card" (list cell).
 */
export default function ClassicAd({ ad, Cta, size = "banner" }) {
  const gradient = {
    "--ad-start-color": ad.startColor,
    "--ad-end-color": ad.endColor,
  };

  if (size === "card") return <ClassicCard ad={ad} Cta={Cta} gradient={gradient} />;

  return (
    <div className={`${styles.adSlide} ${styles[size] || ""}`} style={gradient}>
      <FromSplashtopTag tone="light" size={size} />
      <div className={styles.adMedia} aria-hidden="true">
        <AdArt image={ad.image} imageStatic={ad.imageStatic} />
      </div>
      <div className={styles.adCopy}>
        <div className={styles.adTop}>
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
