import { useEffect, useState } from "react";
import homeBannerAds from "../data/homeBannerAds.json";
import { currentAdPreviewId } from "../utils/adPreview";
import fetchWinstallAPI from "../utils/fetchWinstallAPI";
import {
  HOME_AD_ARMS_KEY,
  HOME_BANNER_ADS_PATH,
  HOME_BANNER_TIMEOUT_MS,
  adIdsFromApiResult,
  buildHomeBannerHref,
  findHomeBannerPreviewAd,
  parseStoredArms,
  selectHomeBannerAd,
} from "../utils/homeBannerAd";

const EMPTY = { status: "empty", ad: null };

function readStoredArms() {
  try {
    return parseStoredArms(window.localStorage.getItem(HOME_AD_ARMS_KEY));
  } catch {
    return {};
  }
}

function storeArm(arms, arm) {
  try {
    window.localStorage.setItem(
      HOME_AD_ARMS_KEY,
      JSON.stringify({ ...arms, [arm.experiment]: arm.adId })
    );
  } catch {
    // Storage blocked or full: this visit still shows the drawn arm.
  }
}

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

    // `?ad=<id>` preview: show that ad at once, with no API call and no A/B
    // assignment read or written. An unknown id falls through to the normal flow.
    const previewAd = findHomeBannerPreviewAd(homeBannerAds, currentAdPreviewId());
    if (previewAd) {
      setState({
        status: "resolved",
        ad: { ...previewAd, href: buildHomeBannerHref(previewAd), preview: true },
      });
      return undefined;
    }

    let settled = false;
    let mounted = true;

    const settle = (adIds) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (!mounted) return;
      // Fallbacks (timeout, error, no hit) also land in an A/B arm when the
      // list's first ad is in an experiment, so read assignments every time.
      const storedArms = readStoredArms();
      const result = selectHomeBannerAd(homeBannerAds, adIds, { storedArms });
      if (result?.arm && storedArms[result.arm.experiment] !== result.arm.adId) {
        storeArm(storedArms, result.arm);
      }
      const ad = result?.ad;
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
