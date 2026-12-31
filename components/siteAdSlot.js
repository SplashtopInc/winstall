import { useEffect, useRef } from "react";
import useAdImpression from "../hooks/useAdImpression";
import carouselStyles from "../styles/homeCarousel.module.scss";
import slotStyles from "../styles/siteAdSlot.module.scss";
import { trackAdClick } from "../utils/gtm";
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

// Layout animations wait for this attribute (set once the ad is first in view).
const IN_VIEW = "data-inview";
const IN_VIEW_THRESHOLD = 0.4;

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
 * Mark `ref` with data-inview the first time it is mostly in the viewport.
 * `token` names the rendered ad (null while there is none); a new token
 * watches the new element.
 */
function useMarkInView(ref, token) {
  useEffect(() => {
    const el = ref.current;
    if (!token || !el) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      el.setAttribute(IN_VIEW, "");
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          el.setAttribute(IN_VIEW, "");
          observer.disconnect();
        }
      },
      { threshold: IN_VIEW_THRESHOLD }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, token]);
}

/**
 * One ad slot of AD_SLOTS: home banner, list card or detail strip. The shell
 * owns the placeholder, the slot size, the only outbound link (href, rel,
 * click tracking) and the impression; layouts only decide where the CTA sits
 * and how the ad looks at `slot.size`.
 * @param {{ slot: object, state: { status: string, ad: object | null, visit?: number }, className?: string }} props
 *   state comes from useSiteAd(slot.key), called by the page
 */
export default function SiteAdSlot({ slot, state, className = "" }) {
  const { status, ad, visit } = state;
  const size = slot.size;
  const banner = size === "banner";
  const styles = banner ? carouselStyles : slotStyles;
  const rootClass = banner
    ? `${styles.carousel} ${className}`
    : `${styles.slot} ${styles[size]} ${className}`;
  const resolved = status === "resolved" && Boolean(ad);
  const slideRef = useRef(null);

  // Counts once the ad is chosen and rendered, once per visit; the
  // placeholder and `?ad=` previews never count.
  useAdImpression({
    adId: ad?.id,
    adPlacement: slot.gtm,
    adProduct: ad?.product,
    visit,
    enabled: resolved && !ad.preview,
  });
  const slideKey = resolved ? `${ad.id}:${visit ?? 0}` : null;
  useMarkInView(slideRef, slideKey);

  if (status === "empty") return null;

  if (!resolved) {
    return (
      <section className={rootClass.trim()} aria-label="Sponsored" aria-busy="true">
        <div className={`${styles.slide} ${styles.placeholder}`} aria-hidden="true" />
      </section>
    );
  }

  const layout = homeAdLayout(ad);
  const Layout = LAYOUT_COMPONENTS[layout] || ClassicAd;

  function Cta({ className: ctaClassName }) {
    return (
      <a
        className={`${carouselStyles.ctaLink} ${ctaClassName || ""}`}
        href={ad.href}
        rel="sponsored noopener"
        target="_blank"
        onMouseMove={trackPointerOnCta}
        onMouseLeave={clearPointerOnCta}
        onClick={() => {
          if (ad.preview) return;
          trackAdClick({ adId: ad.id, adPlacement: slot.gtm, adProduct: ad.product });
        }}
      >
        {ad.cta}
      </a>
    );
  }

  return (
    <section className={rootClass.trim()} aria-label="Sponsored">
      {/* A div, not <article>: base.scss styles every `article a` (purple
          underline, dimmed hover) and `article h2/p`, which leak into the ad.
          Keyed by visit so a new visit starts its animations from scratch. */}
      <div
        key={slideKey}
        ref={slideRef}
        className={styles.slide}
        data-ad-id={ad.id}
        data-ad-layout={layout}
      >
        <Layout ad={ad} Cta={Cta} size={size} />
      </div>
    </section>
  );
}
