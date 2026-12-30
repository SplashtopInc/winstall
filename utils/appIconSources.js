/**
 * Image candidate for an app icon from the API or an absolute URL.
 * Returns at most one candidate (`{ src }` or `{ webp, png }`), or an empty
 * list when the icon cannot be resolved without a configured icon base.
 */
export function resolveAppIconSources({ icon } = {}, { iconBase } = {}) {
  const value = typeof icon === "string" ? icon.trim() : "";
  const base = String(iconBase || "").trim().replace(/\/+$/, "");

  if (value.startsWith("http")) {
    return [{ src: value }];
  }

  if (value && base) {
    const name = value.replace(/\.png$/i, "");
    return [
      {
        webp: `${base}/icons/next/${name}.webp`,
        png: `${base}/icons/${name}.png`,
      },
    ];
  }

  return [];
}
