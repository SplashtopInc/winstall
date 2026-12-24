/** Placement sent to winstall-api `GET /ads`. */
export const HOME_BANNER_PLACEMENT = "home";

/** Give up on `GET /ads` after this long and show the fallback ad. */
export const HOME_BANNER_TIMEOUT_MS = 1500;

export const HOME_BANNER_ADS_PATH = `/ads?placement=${HOME_BANNER_PLACEMENT}`;

/**
 * Pick the home banner ad for the ids returned by `GET /ads`.
 * Takes the first id, in response order, that exists in `list`; otherwise the
 * first ad of `list` is the fallback. Does not read window or storage.
 * @param {object[]} list banner-only ad list; order matters
 * @param {unknown} adIds `adIds` from the API response (anything non-array counts as empty)
 * @returns {object|null} null only when `list` is empty
 */
export function selectHomeBannerAd(list, adIds) {
  const ads = Array.isArray(list) ? list.filter(Boolean) : [];
  if (ads.length === 0) return null;

  if (Array.isArray(adIds)) {
    const byId = new Map(ads.map((ad) => [ad.id, ad]));
    for (const id of adIds) {
      if (typeof id !== "string") continue;
      const found = byId.get(id);
      if (found) return found;
    }
  }

  return ads[0];
}

/**
 * Read `adIds` from a `fetchWinstallAPI` result; failures count as empty.
 * @returns {string[]}
 */
export function adIdsFromApiResult(result) {
  if (!result || result.error) return [];
  const adIds = result.response?.adIds;
  return Array.isArray(adIds) ? adIds : [];
}

/**
 * Outbound link for a home banner ad, with fixed source/medium and the ad's
 * own campaign and content values.
 */
export function buildHomeBannerHref(ad) {
  if (!ad?.targetUrl) return "#";

  let url;
  try {
    url = new URL(ad.targetUrl);
  } catch {
    return "#";
  }

  url.searchParams.set("utm_source", "winstall.app");
  url.searchParams.set("utm_medium", "referral");
  if (ad.utmCampaign) url.searchParams.set("utm_campaign", ad.utmCampaign);
  if (ad.utmContent) url.searchParams.set("utm_content", ad.utmContent);
  return url.toString();
}
