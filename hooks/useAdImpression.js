import { useEffect, useRef } from "react";
import { trackAdImpression } from "../utils/gtm";

/**
 * Push one ws_ad_impression as soon as an ad is rendered (served impression):
 * no viewport or tab-visibility check. Once per mount for each adId, so
 * re-renders and dev double effects do not repeat it.
 * @param {{ adId?: string, adPlacement?: string, adProduct?: string, enabled?: boolean }} ad
 */
export default function useAdImpression({ adId, adPlacement, adProduct, enabled = true }) {
  const reportedAdId = useRef(null);

  useEffect(() => {
    if (!enabled || !adId || reportedAdId.current === adId) return;
    reportedAdId.current = adId;
    trackAdImpression({ adId, adPlacement, adProduct });
  }, [enabled, adId, adPlacement, adProduct]);
}
