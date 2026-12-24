import useAdImpression from "../hooks/useAdImpression";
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

// The CTA's ::after covers the whole ad, so `:hover` on the link is true
// anywhere over the ad. Mark when the pointer is over the button itself, and
// style the button's hover state from that mark instead.
const POINTER_ON_CTA = "data-pointer-on-cta";

function trackPointerOnCta(event) {
  const link = event.currentTarget;
  const box = link.getBoundingClientRect();
  const onButton =
    event.clientX >= box.left &&
    event.clientX <= box.right &&
    event.clientY >= box.top &&
    event.clientY <= box.bottom;
  if (link.hasAttribute(POINTER_ON_CTA) !== onButton) {
    link.toggleAttribute(POINTER_ON_CTA, onButton);
  }
}

function clearPointerOnCta(event) {
  event.currentTarget.removeAttribute(POINTER_ON_CTA);
}

/**
 * Home page sponsored slot: one geo-targeted ad from data/homeBannerAds.json,
 * rendered by its layout component. The shell owns the placeholder, the slot
 * size and the only outbound link (href, rel, tracking); layouts only decide
 * where the CTA sits and how it looks.
 */
export default function HomeCarousel() {
  const { status, ad } = useHomeBannerAd();
  // Counts once the ad is chosen and rendered; the placeholder and `?ad=`
  // previews never count.
  useAdImpression({
    adId: ad?.id,
    adPlacement: GTM_VALUE.adPlacement.homeCarousel,
    adProduct: ad?.product,
    enabled: status === "resolved" && Boolean(ad) && !ad.preview,
  });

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
        onMouseMove={trackPointerOnCta}
        onMouseLeave={clearPointerOnCta}
        onClick={() => {
          if (ad.preview) return;
          trackAdClick({
            adId: ad.id,
            adPlacement: GTM_VALUE.adPlacement.homeCarousel,
            adProduct: ad.product,
          });
        }}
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
