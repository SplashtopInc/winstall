const test = require("node:test");
const assert = require("node:assert/strict");

function setupWindow({ analytics = true } = {}) {
  global.window = {
    dataLayer: [],
    location: { pathname: "/apps", href: "https://example.test/apps?q=x" },
    Osano: { cm: { analytics } },
  };
  return global.window.dataLayer;
}

function lastEvent(dataLayer) {
  return dataLayer[dataLayer.length - 1];
}

async function load() {
  return import("../utils/gtm.js");
}

test.afterEach(() => {
  delete global.window;
});

test("trackAdImpression pushes ws_ad_impression with the ad fields", async () => {
  const { trackAdImpression } = await load();
  const dataLayer = setupWindow();

  trackAdImpression({ adId: "sba_fps_hud", adPlacement: "home-carousel", adProduct: "SBA" });

  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.event, "ws_ad_impression");
  assert.equal(pushed.ad_id, "sba_fps_hud");
  assert.equal(pushed.ad_placement, "home-carousel");
  assert.equal(pushed.ad_product, "SBA");
  assert.equal(pushed.page_path, "/apps");
});

test("trackAdImpression falls back to ad_id for ad_product", async () => {
  const { trackAdImpression } = await load();
  const dataLayer = setupWindow();

  trackAdImpression({ adId: "sba_here_there", adPlacement: "home-carousel" });

  assert.equal(lastEvent(dataLayer).ad_product, "sba_here_there");
});

test("trackAdImpression reports every ad slot placement", async () => {
  const { trackAdImpression } = await load();
  for (const placement of ["home-carousel", "apps-list", "app-detail"]) {
    const dataLayer = setupWindow();
    trackAdImpression({ adId: "sba_bill_cut", adPlacement: placement, adProduct: "SBA" });
    const pushed = lastEvent(dataLayer);
    assert.equal(pushed.event, "ws_ad_impression", placement);
    assert.equal(pushed.ad_placement, placement);
    assert.equal(pushed.ad_id, "sba_bill_cut");
  }
});

test("pack-list is no longer an ad placement for clicks or impressions", async () => {
  const { trackAdImpression, trackAdClick, GTM_VALUE } = await load();
  assert.equal(Object.values(GTM_VALUE.adPlacement).includes("pack-list"), false);
  const dataLayer = setupWindow();
  trackAdImpression({ adId: "ad", adPlacement: "pack-list", adProduct: "SBA" });
  trackAdClick({ adId: "ad", adPlacement: "pack-list", adProduct: "SBA" });
  assert.equal(dataLayer.length, 0);
});

test("trackAdClick reports the list and detail placements", async () => {
  const { trackAdClick } = await load();
  for (const placement of ["apps-list", "app-detail"]) {
    const dataLayer = setupWindow();
    trackAdClick({ adId: "sba_fps_hud", adPlacement: placement, adProduct: "SBA" });
    const pushed = lastEvent(dataLayer);
    assert.equal(pushed.event, "ws_ad_click");
    assert.equal(pushed.ad_placement, placement);
  }
});

test("trackAdImpression does not push without consent or valid input", async () => {
  const { trackAdImpression } = await load();

  let dataLayer = setupWindow({ analytics: false });
  trackAdImpression({ adId: "ad", adPlacement: "home-carousel" });
  assert.equal(dataLayer.length, 0);

  dataLayer = setupWindow();
  trackAdImpression({ adId: "", adPlacement: "home-carousel" });
  trackAdImpression({ adId: "ad", adPlacement: "sidebar" });
  trackAdImpression();
  assert.equal(dataLayer.length, 0);
});

test("trackAdImpression clears fields from the previous event", async () => {
  const { trackAdImpression, trackLike } = await load();
  const dataLayer = setupWindow();

  trackLike({ likeAction: "like", likeType: "app", targetId: "Mozilla.Firefox" });
  trackAdImpression({ adId: "ad", adPlacement: "home-carousel", adProduct: "SBA" });

  const clear = dataLayer[dataLayer.length - 2];
  assert.ok("app_id" in clear && clear.app_id === undefined);
  assert.ok("like_action" in clear && clear.like_action === undefined);
  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.app_id, undefined);
  assert.equal(pushed.like_action, undefined);
});
