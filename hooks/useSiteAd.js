import { useEffect, useRef, useState } from "react";
import homeBannerAds from "../data/homeBannerAds.json";
import { currentAdPreviewId } from "../utils/adPreview";
import fetchWinstallAPI from "../utils/fetchWinstallAPI";
import {
  AD_IDS_CACHE_KEY,
  AD_SLOTS,
  HOME_AD_ARMS_KEY,
  HOME_BANNER_TIMEOUT_MS,
  adsPathForSlot,
  buildHomeBannerHref,
  cacheableAdIds,
  findHomeBannerPreviewAd,
  parseStoredArms,
  readCachedAdIds,
  resolveSlotAd,
  serializeCachedAdIds,
} from "../utils/homeBannerAd";

const EMPTY = { status: "empty", ad: null, visit: 0 };
const PENDING = { status: "pending", ad: null, visit: 0 };

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Storage blocked: behave as if nothing was stored.
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked or full: this visit still works, the next one asks again.
  }
}

/**
 * Client-only ad for one slot of AD_SLOTS (home, appsList, appDetail).
 *
 * Every slot uses data/homeBannerAds.json, the same A/B assignments and one
 * shared 5-minute cache of `GET /ads`: while the cache is valid no request
 * is made; otherwise the slot asks with its own placement and caches a
 * successful answer (even one that arrives after the timeout). `?ad=<id>`
 * previews skip the API, the cache and the assignments.
 *
 * Call it at page level, not inside a grid cell, so re-rendering or
 * remounting the cell never picks a new ad. The ad is chosen once per mount
 * and again whenever `visitKey` changes (the app id on the detail page).
 *
 * status: "pending" until the ad is chosen, then "resolved"; "empty" when
 * the list has no ads. `visit` grows with every choice, so impressions can
 * count each visit even when the same ad comes back.
 * @param {"home" | "appsList" | "appDetail"} slotKey
 * @param {unknown} [visitKey]
 * @returns {{ status: "pending" | "resolved" | "empty", ad: object | null, visit: number }}
 */
export default function useSiteAd(slotKey, visitKey) {
  const [state, setState] = useState(() =>
    homeBannerAds.length > 0 && AD_SLOTS[slotKey] ? PENDING : EMPTY
  );
  const visitCount = useRef(0);

  useEffect(() => {
    const slot = AD_SLOTS[slotKey];
    if (!slot || homeBannerAds.length === 0) {
      setState(EMPTY);
      return undefined;
    }

    visitCount.current += 1;
    const visit = visitCount.current;

    // `?ad=<id>` preview: show that ad at once, with no API call, no cache
    // and no A/B assignment read or written. An unknown id falls through.
    const previewAd = findHomeBannerPreviewAd(homeBannerAds, currentAdPreviewId());
    if (previewAd) {
      setState({
        status: "resolved",
        ad: { ...previewAd, href: buildHomeBannerHref(previewAd, slot), preview: true },
        visit,
      });
      return undefined;
    }

    const choose = (adIds) => {
      // Fallbacks (timeout, error, no hit) also land in an A/B arm when the
      // list's first ad is in an experiment, so read assignments every time.
      const storedArms = parseStoredArms(readStorage(HOME_AD_ARMS_KEY));
      const result = resolveSlotAd(homeBannerAds, adIds, slot, { storedArms });
      if (result?.armToStore) {
        writeStorage(
          HOME_AD_ARMS_KEY,
          JSON.stringify({ ...storedArms, [result.armToStore.experiment]: result.armToStore.adId })
        );
      }
      setState(result ? { status: "resolved", ad: result.ad, visit } : EMPTY);
    };

    const cachedAdIds = readCachedAdIds(readStorage(AD_IDS_CACHE_KEY), Date.now());
    if (cachedAdIds) {
      choose(cachedAdIds);
      return undefined;
    }

    // A new visit of the same mounted page (another app) waits again.
    setState((current) => (current.status === "pending" ? current : PENDING));

    let settled = false;
    let mounted = true;

    const settle = (adIds) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (mounted) choose(adIds);
    };

    // The request keeps running after the timeout: a late success is still
    // cached for the next page, but this visit keeps the fallback it showed.
    const timer = window.setTimeout(() => settle([]), HOME_BANNER_TIMEOUT_MS);

    fetchWinstallAPI(adsPathForSlot(slot))
      .then((result) => {
        const adIds = cacheableAdIds(result);
        if (adIds) {
          writeStorage(AD_IDS_CACHE_KEY, serializeCachedAdIds(adIds, slot.api, Date.now()));
        }
        settle(adIds || []);
      })
      .catch(() => settle([]));

    return () => {
      mounted = false;
      window.clearTimeout(timer);
    };
  }, [slotKey, visitKey]);

  return state;
}
