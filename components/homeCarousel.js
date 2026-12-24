import useHomeBannerAd from "../hooks/useHomeBannerAd";
import styles from "../styles/homeCarousel.module.scss";
import { GTM_VALUE, trackAdClick } from "../utils/gtm";
import { homeAdLayout } from "../utils/homeBannerAd";
import BillCutAd from "./homeAds/billCutAd";
import ClassicAd from "./homeAds/classicAd";
import FpsHudAd from "./homeAds/fpsHudAd";
import HereThereAd from "./homeAds/hereThereAd";

const LAYOUT_COMPONENTS = {
  classic: ClassicAd,
  hereThere: HereThereAd,
  fpsHud: FpsHudAd,
  billCut: BillCutAd,
};

/**
 * Home page sponsored slot: one geo-targeted ad from data/homeBannerAds.json,
 * rendered by its layout component. The shell owns the placeholder, the slot
 * size and the only outbound link (href, rel, tracking); layouts only decide
 * where the CTA sits and how it looks.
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

  const layout = homeAdLayout(ad);
  const Layout = LAYOUT_COMPONENTS[layout] || ClassicAd;

  function Cta({ className }) {
    return (
      <a
        className={`${styles.ctaLink} ${className || ""}`}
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
    );
  }

  return (
    <section className={styles.carousel} aria-label="Sponsored">
      {/* A div, not <article>: base.scss styles every `article a` (purple
          underline, dimmed hover) and `article h2/p`, which leak into the ad. */}
      <div className={styles.slide} data-ad-id={ad.id} data-ad-layout={layout}>
        <Layout ad={ad} Cta={Cta} />
      </div>
    </section>
  );
}
