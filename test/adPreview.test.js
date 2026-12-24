const test = require("node:test");
const assert = require("node:assert/strict");

const homeBannerAds = require("../data/homeBannerAds.json");
const shelfAds = require("../data/ads.json");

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

test("findPreviewAd finds shelf ads, disabled ones included", async () => {
  const { findPreviewAd } = await import("../utils/pickAd.js");
  const ads = [
    { id: "on", enabled: true },
    { id: "off", enabled: false },
  ];
  assert.equal(findPreviewAd(ads, "off").id, "off");
  assert.equal(findPreviewAd(ads, "missing"), null);
  assert.equal(findPreviewAd(ads, ""), null);
  assert.equal(findPreviewAd(shelfAds, shelfAds[0].id), shelfAds[0]);
});

test("banner and shelf ad ids do not overlap, so one ?ad= picks one slot", () => {
  const shelfIds = new Set(shelfAds.map((ad) => ad.id));
  for (const ad of homeBannerAds) assert.equal(shelfIds.has(ad.id), false, ad.id);
});
