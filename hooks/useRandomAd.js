import { useEffect, useState } from "react";
import ads from "../data/ads.json";
import { currentAdPreviewId } from "../utils/adPreview";
import { buildAdHref, findPreviewAd, pickAd } from "../utils/pickAd";

export default function useRandomAd(placement = "unknown") {
  const [ad, setAd] = useState(null);

  useEffect(() => {
    // `?ad=<id>` preview wins and leaves the session choice untouched.
    const previewAd = findPreviewAd(ads, currentAdPreviewId());
    const selected = previewAd || pickAd(ads);
    if (!selected) {
      setAd(null);
      return;
    }
    setAd({
      ...selected,
      href: buildAdHref(selected, placement),
      ...(previewAd ? { preview: true } : {}),
    });
  }, [placement]);

  return ad;
}
