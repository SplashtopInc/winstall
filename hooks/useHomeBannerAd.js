import { useEffect, useState } from "react";
import homeBannerAds from "../data/homeBannerAds.json";
import fetchWinstallAPI from "../utils/fetchWinstallAPI";
import {
  HOME_BANNER_ADS_PATH,
  HOME_BANNER_TIMEOUT_MS,
  adIdsFromApiResult,
  buildHomeBannerHref,
  selectHomeBannerAd,
} from "../utils/homeBannerAd";

const EMPTY = { status: "empty", ad: null };
const PENDING = { status: "pending", ad: null };

/**
 * Client-only geo-targeted home banner ad.
 * status: "pending" until GET /ads answers or times out, then "resolved"
 * (never changes again); "empty" when the banner list has no ads.
 * @returns {{ status: "pending" | "resolved" | "empty", ad: object | null }}
 */
export default function useHomeBannerAd() {
  const [state, setState] = useState(() =>
    homeBannerAds.length > 0 ? PENDING : EMPTY
  );

  useEffect(() => {
    if (homeBannerAds.length === 0) return undefined;

    let settled = false;
    let mounted = true;

    const settle = (adIds) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (!mounted) return;
      const ad = selectHomeBannerAd(homeBannerAds, adIds);
      setState(
        ad
          ? { status: "resolved", ad: { ...ad, href: buildHomeBannerHref(ad) } }
          : EMPTY
      );
    };

    // The underlying request keeps running after the timeout; its result is ignored.
    const timer = window.setTimeout(() => settle([]), HOME_BANNER_TIMEOUT_MS);

    fetchWinstallAPI(HOME_BANNER_ADS_PATH)
      .then((result) => settle(adIdsFromApiResult(result)))
      .catch(() => settle([]));

    return () => {
      mounted = false;
      window.clearTimeout(timer);
    };
  }, []);

  return state;
}
