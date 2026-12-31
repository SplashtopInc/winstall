import useSiteAd from "../hooks/useSiteAd";
import { AD_SLOTS } from "../utils/homeBannerAd";
import SiteAdSlot from "./siteAdSlot";

/**
 * Home page sponsored slot: one geo-targeted ad from data/homeBannerAds.json
 * at banner size. See components/siteAdSlot.js for the shell.
 */
export default function HomeCarousel() {
  const state = useSiteAd("home");
  return <SiteAdSlot slot={AD_SLOTS.home} state={state} />;
}
