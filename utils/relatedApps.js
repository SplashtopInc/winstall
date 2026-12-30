import { isPackageId } from "./appDetailResult.js";

export const RELATED_APPS_LIMIT = 4;

/**
 * Relative API path for an app's related apps.
 * Shared between SSR and browser fallback so both hit the same cache key.
 */
export function relatedAppsPath(id) {
  return `/apps/related/${encodeURIComponent(id)}?limit=${RELATED_APPS_LIMIT}`;
}

function asString(value) {
  return typeof value === "string" ? value : "";
}

/**
 * Normalize and slim a related-apps API payload to the 6 fields needed by
 * RelatedAppCard and its selection completeness check. Returns null when the
 * response shape is unrecognized.
 */
export function readRelatedApps(response) {
  let rawList = null;

  if (Array.isArray(response)) {
    rawList = response;
  } else if (response && typeof response === "object") {
    if (Array.isArray(response.data)) rawList = response.data;
    else if (Array.isArray(response.items)) rawList = response.items;
    else if (Array.isArray(response.apps)) rawList = response.apps;
  }

  if (!rawList) return null;

  const result = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const id = asString(item._id);
    const name = asString(item.name);
    if (!id || !name) continue;

    result.push({
      _id: id,
      name,
      publisher: asString(item.publisher),
      icon: asString(item.icon),
      desc: asString(item.desc),
      latestVersion: asString(item.latestVersion),
    });

    if (result.length >= RELATED_APPS_LIMIT) break;
  }

  return result;
}

/**
 * Load related apps for one package id. Never throws; returns null on invalid
 * ids, timeouts, network/HTTP errors, or malformed payloads.
 */
export async function loadRelatedApps(id, fetchApp, { timeoutMs } = {}) {
  if (!isPackageId(id)) return null;

  try {
    const options = timeoutMs ? { timeoutMs } : undefined;
    const { response, error, status } = await fetchApp(
      relatedAppsPath(id),
      options
    );

    if (error || (typeof status === "number" && status >= 400) || !response) {
      return null;
    }

    return readRelatedApps(response);
  } catch {
    return null;
  }
}
