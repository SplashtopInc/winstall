/**
 * Winget package ids always have at least two dot-separated parts.
 * Anything else would hit another winstall-api route, such as /apps/trending.
 */
export function isPackageId(id) {
  return typeof id === "string" && id.includes(".");
}

/**
 * Load one catalog app for the detail page.
 * Only a definite "missing" resolves to null. Everything else throws, so ISR
 * keeps the last good page instead of caching an outage as "not found".
 * @param {string} id
 * @param {(path: string) => Promise<{ response?: any, status?: number | null }>} fetchApp
 * @returns {Promise<object | null>}
 */
export async function loadAppDetail(id, fetchApp) {
  if (!isPackageId(id)) return null;

  const { response, status } = await fetchApp(`/apps/${encodeURIComponent(id)}`);

  if (status === 404) return null;
  if (response?._id) return response;

  throw new Error(`App detail unavailable for ${id} (status ${status ?? "none"})`);
}

/**
 * App id from a browser path such as `/apps/VideoLAN.VLC?x=1`, or "" for other paths.
 * @param {string} asPath
 */
export function appIdFromPath(asPath) {
  const pathname = String(asPath ?? "").split(/[?#]/, 1)[0];
  const match = pathname.match(/^\/apps\/([^/]+)\/?$/);
  if (!match) return "";

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
}
