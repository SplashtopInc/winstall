/**
 * The site's ad slots. Every slot shows an ad from data/homeBannerAds.json;
 * they differ only in what they send and how big they render:
 * - api: `placement` sent to winstall-api `GET /ads`
 * - gtm: `ad_placement` of ws_ad_click / ws_ad_impression
 * - utm: `utm_content` prefix (`<utm>-<ad.utmVariant>`)
 * - size: "banner" (home), "card" (one list grid cell), "strip" (app detail)
 */
export const AD_SLOTS = {
  home: { key: "home", api: "home", gtm: "home-carousel", utm: "home", size: "banner" },
  appsList: { key: "appsList", api: "apps-list", gtm: "apps-list", utm: "apps-list", size: "card" },
  appDetail: { key: "appDetail", api: "app-detail", gtm: "app-detail", utm: "app-detail", size: "strip" },
};

/** Request path of `GET /ads` for a slot of AD_SLOTS. */
export function adsPathForSlot(slot) {
  return `/ads?placement=${encodeURIComponent(slot.api)}`;
}

/** Placement sent to winstall-api `GET /ads` by the home slot. */
export const HOME_BANNER_PLACEMENT = AD_SLOTS.home.api;

/** Give up on `GET /ads` after this long and show the fallback ad. */
export const HOME_BANNER_TIMEOUT_MS = 1500;

export const HOME_BANNER_ADS_PATH = adsPathForSlot(AD_SLOTS.home);

/** localStorage key holding `{ [experiment]: adId }` A/B assignments, shared by every slot. */
export const HOME_AD_ARMS_KEY = "winstall_home_ad_arms";

/**
 * localStorage key holding the last successful `GET /ads` result,
 * `{ adIds, at, placement }`. One entry shared by every slot: the backend
 * returns the same ids for every placement while each group only has a
 * `default` list. `placement` only records which slot wrote it.
 */
export const AD_IDS_CACHE_KEY = "winstall_ad_ids";

/** How long a cached `GET /ads` result stays valid, from when it was written. */
export const AD_IDS_CACHE_TTL_MS = 5 * 60 * 1000;

/** Layouts the home slot can render; an ad without `layout` is `classic`. */
export const HOME_AD_LAYOUTS = ["classic", "hereThere", "fpsHud", "billCut"];

export function homeAdLayout(ad) {
  return ad?.layout == null ? "classic" : ad.layout;
}

function isKnownLayout(ad) {
  return HOME_AD_LAYOUTS.includes(homeAdLayout(ad));
}

function experimentOf(ad) {
  return typeof ad?.experiment === "string" && ad.experiment.trim()
    ? ad.experiment
    : null;
}

function pickArm(candidates, experiment, storedArms, random) {
  const storedId =
    storedArms && typeof storedArms === "object" ? storedArms[experiment] : null;
  let ad = candidates.find((candidate) => candidate.id === storedId);
  if (!ad) {
    const index = Math.min(
      candidates.length - 1,
      Math.max(0, Math.floor(random() * candidates.length))
    );
    ad = candidates[index];
  }
  return { ad, arm: { experiment, adId: ad.id } };
}

/**
 * Pick the home banner ad for the ids returned by `GET /ads`.
 * Hits are returned ids that exist in `list` with a known layout, in response
 * order. The first hit wins unless it belongs to an A/B experiment: then the
 * stored arm (if still a hit) or a uniformly random hit of that experiment
 * wins. No hit falls back to the first ad of `list`; when that ad belongs to
 * an experiment, the same arm rule runs over every ad of that experiment in
 * `list`, so fallback visitors stay split and sticky too.
 * Does not read window or storage.
 * @param {object[]} list banner-only ad list; order matters
 * @param {unknown} adIds `adIds` from the API response (anything non-array counts as empty)
 * @param {{ storedArms?: Record<string,string>, random?: () => number }} [options]
 * @returns {{ ad: object, arm: { experiment: string, adId: string } | null } | null}
 *   null only when `list` is empty
 */
export function selectHomeBannerAd(list, adIds, options = {}) {
  const ads = Array.isArray(list) ? list.filter(Boolean) : [];
  if (ads.length === 0) return null;

  const { storedArms, random = Math.random } = options;
  const hits = [];
  if (Array.isArray(adIds)) {
    const byId = new Map(ads.map((ad) => [ad.id, ad]));
    const seen = new Set();
    for (const id of adIds) {
      if (typeof id !== "string" || seen.has(id)) continue;
      seen.add(id);
      const found = byId.get(id);
      if (found && isKnownLayout(found)) hits.push(found);
    }
  }

  // Fallback: the first ad of the list, or an arm of its experiment.
  const pool = hits.length > 0 ? hits : ads.filter(isKnownLayout);
  const first = hits.length > 0 ? hits[0] : ads[0];
  const experiment = experimentOf(first);
  if (!experiment) return { ad: first, arm: null };

  const candidates = pool.filter((ad) => experimentOf(ad) === experiment);
  if (candidates.length === 0) return { ad: first, arm: null };
  return pickArm(candidates, experiment, storedArms, random);
}

/**
 * The ad a slot shows for the ids returned by `GET /ads` (or read from the
 * shared cache), with its slot-specific outbound link. Every slot reads and
 * writes the same A/B assignments, so `armToStore` is the assignment the
 * caller must save under HOME_AD_ARMS_KEY when it differs from what is
 * stored. Does not read window or storage.
 * @returns {{ ad: object, armToStore: { experiment: string, adId: string } | null } | null}
 *   null only when `list` is empty
 */
export function resolveSlotAd(list, adIds, slot, options = {}) {
  const storedArms = options.storedArms || {};
  const result = selectHomeBannerAd(list, adIds, { ...options, storedArms });
  if (!result) return null;
  const { ad, arm } = result;
  const armToStore = arm && storedArms[arm.experiment] !== arm.adId ? arm : null;
  return { ad: { ...ad, href: buildHomeBannerHref(ad, slot) }, armToStore };
}

/**
 * The ad a `?ad=<id>` preview asks for: any ad of `list` with that id and a
 * known layout, whatever its experiment. Does not read window or storage.
 * @returns {object | null}
 */
export function findHomeBannerPreviewAd(list, id) {
  if (!Array.isArray(list) || typeof id !== "string" || !id) return null;
  const ad = list.find((candidate) => candidate?.id === id);
  return ad && isKnownLayout(ad) ? ad : null;
}

/**
 * Parse the stored A/B assignments; anything unusable counts as empty.
 * @returns {Record<string,string>}
 */
export function parseStoredArms(raw) {
  if (typeof raw !== "string" || !raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const arms = {};
    for (const [key, adId] of Object.entries(value)) {
      if (typeof adId === "string") arms[key] = adId;
    }
    return arms;
  } catch {
    return {};
  }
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
 * The cached `adIds` when the stored value is still valid at `now`, else
 * null. Valid means: written by any slot less than AD_IDS_CACHE_TTL_MS ago,
 * with an array of `adIds` (empty counts). Unparsable values, a missing or
 * future `at` and anything else unusable count as no cache. Reading never
 * extends the lifetime. Does not read window or storage.
 * @param {unknown} raw localStorage value
 * @param {number} now ms timestamp
 * @returns {string[] | null}
 */
export function readCachedAdIds(raw, now) {
  if (typeof raw !== "string" || !raw || !Number.isFinite(now)) return null;
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { adIds, at } = value;
  if (!Array.isArray(adIds) || !Number.isFinite(at)) return null;
  if (at > now || now - at >= AD_IDS_CACHE_TTL_MS) return null;
  return adIds.filter((id) => typeof id === "string");
}

/**
 * The localStorage value for a successful `GET /ads` result written at `now`
 * by `placement`.
 * @returns {string}
 */
export function serializeCachedAdIds(adIds, placement, now) {
  return JSON.stringify({
    adIds: Array.isArray(adIds) ? adIds.filter((id) => typeof id === "string") : [],
    at: now,
    placement: typeof placement === "string" ? placement : null,
  });
}

/**
 * `adIds` of a successful `fetchWinstallAPI` result (2xx with an `adIds`
 * array, empty included), or null for anything that must not be cached.
 * @returns {string[] | null}
 */
export function cacheableAdIds(result) {
  if (!result || result.error) return null;
  const adIds = result.response?.adIds;
  return Array.isArray(adIds) ? adIds : null;
}

/**
 * Outbound link for an ad shown in `slot` (default: the home slot), with
 * fixed source/medium, the ad's own campaign, and `utm_content` built from
 * the slot prefix and the ad's number: `home-1`, `apps-list-1`, `app-detail-1`.
 */
export function buildHomeBannerHref(ad, slot = AD_SLOTS.home) {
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
  const variant = ad.utmVariant == null ? "" : String(ad.utmVariant).trim();
  if (variant && slot?.utm) url.searchParams.set("utm_content", `${slot.utm}-${variant}`);
  return url.toString();
}
