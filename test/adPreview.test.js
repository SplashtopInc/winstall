const test = require("node:test");
const assert = require("node:assert/strict");

const homeBannerAds = require("../data/homeBannerAds.json");

test("readAdPreviewId reads a trimmed ?ad= value", async () => {
  const { readAdPreviewId } = await import("../utils/adPreview.js");
  assert.equal(readAdPreviewId("?ad=sba_bill_cut"), "sba_bill_cut");
  assert.equal(readAdPreviewId("?x=1&ad=%20sba_fps_hud%20"), "sba_fps_hud");
  for (const search of ["", "?ad=", "?ad=%20", "?other=1", null, undefined, 42]) {
    assert.equal(readAdPreviewId(search), null);
  }
});

test("currentAdPreviewId is null on the server", async () => {
  const { currentAdPreviewId } = await import("../utils/adPreview.js");
  assert.equal(currentAdPreviewId(), null);
});

test("findHomeBannerPreviewAd finds any banner ad, across experiments", async () => {
  const { findHomeBannerPreviewAd } = await import("../utils/homeBannerAd.js");
  for (const ad of homeBannerAds) {
    assert.equal(findHomeBannerPreviewAd(homeBannerAds, ad.id), ad);
  }
});

test("findHomeBannerPreviewAd ignores unknown ids and unknown layouts", async () => {
  const { findHomeBannerPreviewAd } = await import("../utils/homeBannerAd.js");
  const list = [{ id: "odd", layout: "neon" }, { id: "plain" }];
  assert.equal(findHomeBannerPreviewAd(list, "odd"), null);
  assert.equal(findHomeBannerPreviewAd(list, "missing"), null);
  assert.equal(findHomeBannerPreviewAd(list, null), null);
  assert.equal(findHomeBannerPreviewAd(null, "plain"), null);
  assert.equal(findHomeBannerPreviewAd(list, "plain").id, "plain");
});

test("every banner ad can be previewed in all three slots", async () => {
  const { findHomeBannerPreviewAd, buildHomeBannerHref, AD_SLOTS } = await import("../utils/homeBannerAd.js");
  for (const ad of homeBannerAds) {
    const found = findHomeBannerPreviewAd(homeBannerAds, ad.id);
    assert.equal(found, ad);
    for (const slot of Object.values(AD_SLOTS)) {
      const content = new URL(buildHomeBannerHref(found, slot)).searchParams.get("utm_content");
      assert.equal(content, `${slot.utm}-${ad.utmVariant}`);
    }
  }
});

test("ids outside the banner list are not previewable", async () => {
  const { findHomeBannerPreviewAd } = await import("../utils/homeBannerAd.js");
  // Former shelf ad ids (data/ads.json was removed) fall through to the normal flow.
  for (const id of ["sba-switch-tv", "srs-instant-support", "ssd-guardian-alert"]) {
    assert.equal(findHomeBannerPreviewAd(homeBannerAds, id), null);
  }
});
