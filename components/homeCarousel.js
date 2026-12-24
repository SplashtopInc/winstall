import useHomeBannerAd from "../hooks/useHomeBannerAd";
import styles from "../styles/homeCarousel.module.scss";
import { GTM_VALUE, trackAdClick } from "../utils/gtm";

// Fallback intrinsic size; the browser switches to the SVG's own ratio once loaded.
const IMAGE_WIDTH = 280;
const IMAGE_HEIGHT = 158;

function publicAssetSrc(path) {
  if (typeof path !== "string") return "";
  const trimmed = path.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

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
 * Home page sponsored slot: one geo-targeted ad from data/homeBannerAds.json.
 * Shows a same-height placeholder until GET /ads answers or times out.
 */
export default function HomeCarousel() {
  const { status, ad } = useHomeBannerAd();

  if (status === "empty") return null;

  if (status === "pending" || !ad) {
    return (
      <section className={styles.carousel} aria-label="Sponsored" aria-busy="true">
        <div className={`${styles.slide} ${styles.placeholder}`} aria-hidden="true" />
      </section>
    );
  }

  const eyebrowIconSrc = publicAssetSrc(ad.eyebrowIcon);

  return (
    <section className={styles.carousel} aria-label="Sponsored">
      <article
        className={`${styles.slide} ${styles.adSlide}`}
        data-ad-id={ad.id}
        style={{
          "--ad-start-color": ad.startColor,
          "--ad-end-color": ad.endColor,
        }}
      >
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
            <a
              className={styles.adCta}
              href={ad.href}
              rel="sponsored noopener"
              target="_blank"
              onClick={() =>
                trackAdClick({
                  adId: ad.id,
                  adPlacement: GTM_VALUE.adPlacement.homeCarousel,
                  adProduct: ad.product,
                })
              }
            >
              {ad.cta}
            </a>
            {ad.trademarkNote ? (
              <p className={styles.adNote}>{ad.trademarkNote}</p>
            ) : null}
          </div>
        </div>
      </article>
    </section>
  );
}
