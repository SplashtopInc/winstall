/** Turn a data-file asset path ("assets/...") into a site-root URL. */
export function publicAssetSrc(path) {
  if (typeof path !== "string") return "";
  const trimmed = path.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}
