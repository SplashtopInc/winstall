import { useEffect, useRef } from "react";
import { trackAdImpression } from "../utils/gtm";

/**
 * Push one ws_ad_impression as soon as an ad is rendered (served impression):
 * no viewport or tab-visibility check. Once per mount for each adId and
 * visit, so re-renders and dev double effects do not repeat it, while a new
 * visit of the same mounted page (another app on the detail page) counts
 * again even when it shows the same ad.
 * @param {{ adId?: string, adPlacement?: string, adProduct?: string, visit?: unknown, enabled?: boolean }} ad
 */
export default function useAdImpression({ adId, adPlacement, adProduct, visit, enabled = true }) {
  const reported = useRef(null);

  useEffect(() => {
    if (!enabled || !adId) return;
    const key = `${adId}\u0000${visit ?? ""}`;
    if (reported.current === key) return;
    reported.current = key;
    trackAdImpression({ adId, adPlacement, adProduct });
  }, [enabled, adId, adPlacement, adProduct, visit]);
}
