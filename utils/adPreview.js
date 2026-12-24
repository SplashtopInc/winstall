/** Query parameter that forces one ad onto the page for previewing: `?ad=<id>`. */
export const AD_PREVIEW_PARAM = "ad";

/**
 * Read the previewed ad id from a query string such as `location.search`.
 * @param {unknown} search
 * @returns {string | null} trimmed id, or null when absent or blank
 */
export function readAdPreviewId(search) {
  if (typeof search !== "string" || !search) return null;
  const id = new URLSearchParams(search).get(AD_PREVIEW_PARAM)?.trim();
  return id || null;
}

/** The previewed ad id of the current page; null on the server. */
export function currentAdPreviewId() {
  if (typeof window === "undefined" || !window.location) return null;
  return readAdPreviewId(window.location.search);
}
