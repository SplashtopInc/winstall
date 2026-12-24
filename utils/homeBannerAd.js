/** Placement sent to winstall-api `GET /ads`. */
export const HOME_BANNER_PLACEMENT = "home";

/** Give up on `GET /ads` after this long and show the fallback ad. */
export const HOME_BANNER_TIMEOUT_MS = 1500;

export const HOME_BANNER_ADS_PATH = `/ads?placement=${HOME_BANNER_PLACEMENT}`;

/** localStorage key holding `{ [experiment]: adId }` A/B assignments. */
export const HOME_AD_ARMS_KEY = "winstall_home_ad_arms";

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
