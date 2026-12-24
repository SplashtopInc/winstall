const test = require("node:test");
const assert = require("node:assert/strict");

const homeBannerAds = require("../data/homeBannerAds.json");

const list = [
  { id: "setup_a", targetUrl: "https://www.splashtop.com/products/remote-access" },
  { id: "dev_b1", targetUrl: "https://www.splashtop.com/products/remote-access" },
  { id: "anydesk", targetUrl: "https://www.splashtop.com/products/remote-access" },
];

async function load() {
  return import("../utils/homeBannerAd.js");
}

test("selectHomeBannerAd takes the first returned id that exists locally", async () => {
  const { selectHomeBannerAd } = await load();
  assert.equal(selectHomeBannerAd(list, ["dev_b1", "setup_a"]).id, "dev_b1");
});

test("selectHomeBannerAd skips ids missing from the local list", async () => {
  const { selectHomeBannerAd } = await load();
  assert.equal(selectHomeBannerAd(list, ["unknown_ad", "anydesk"]).id, "anydesk");
});

test("selectHomeBannerAd falls back to the first ad", async () => {
  const { selectHomeBannerAd } = await load();
  assert.equal(selectHomeBannerAd(list, []).id, "setup_a");
  assert.equal(selectHomeBannerAd(list, ["unknown_ad", "other"]).id, "setup_a");
  assert.equal(selectHomeBannerAd(list, null).id, "setup_a");
  assert.equal(selectHomeBannerAd(list, undefined).id, "setup_a");
  assert.equal(selectHomeBannerAd(list, "dev_b1").id, "setup_a");
  assert.equal(selectHomeBannerAd(list, [42, { id: "dev_b1" }]).id, "setup_a");
});

test("selectHomeBannerAd returns null for an empty list", async () => {
  const { selectHomeBannerAd } = await load();
  assert.equal(selectHomeBannerAd([], ["setup_a"]), null);
  assert.equal(selectHomeBannerAd(undefined, ["setup_a"]), null);
});

test("adIdsFromApiResult treats errors and bad payloads as empty", async () => {
  const { adIdsFromApiResult } = await load();
  assert.deepEqual(
    adIdsFromApiResult({ response: { adIds: ["dev_b1"], placement: "home" } }),
    ["dev_b1"]
  );
  assert.deepEqual(adIdsFromApiResult({ response: { adIds: [] } }), []);
  assert.deepEqual(adIdsFromApiResult({ response: null, error: "Internal Server Error", status: 500 }), []);
  assert.deepEqual(adIdsFromApiResult({ response: { adIds: ["x"] }, error: "boom" }), []);
  assert.deepEqual(adIdsFromApiResult({ response: { ids: ["x"] } }), []);
  assert.deepEqual(adIdsFromApiResult({ response: null, error: null, status: null }), []);
  assert.deepEqual(adIdsFromApiResult(undefined), []);
});

test("buildHomeBannerHref sets fixed source/medium and the ad's own campaign", async () => {
  const { buildHomeBannerHref } = await load();
  const href = new URL(
    buildHomeBannerHref({
      targetUrl: "https://www.splashtop.com/products/remote-access",
      utmCampaign: "camp_x",
      utmContent: "home-a",
    })
  );
  assert.equal(href.origin + href.pathname, "https://www.splashtop.com/products/remote-access");
  assert.equal(href.searchParams.get("utm_source"), "winstall.app");
  assert.equal(href.searchParams.get("utm_medium"), "referral");
  assert.equal(href.searchParams.get("utm_campaign"), "camp_x");
  assert.equal(href.searchParams.get("utm_content"), "home-a");
});

test("buildHomeBannerHref returns # without a usable target", async () => {
  const { buildHomeBannerHref } = await load();
  assert.equal(buildHomeBannerHref({}), "#");
  assert.equal(buildHomeBannerHref({ targetUrl: "not a url" }), "#");
  assert.equal(buildHomeBannerHref(null), "#");
});

test("home banner ad list is non-empty with unique ids and complete entries", () => {
  assert.ok(Array.isArray(homeBannerAds));
  assert.ok(homeBannerAds.length >= 1);

  const ids = homeBannerAds.map((ad) => ad.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const ad of homeBannerAds) {
    for (const key of [
      "id",
      "product",
      "title",
      "subtitle",
      "cta",
      "targetUrl",
      "utmCampaign",
      "utmContent",
      "image",
      "startColor",
      "endColor",
    ]) {
      assert.equal(typeof ad[key], "string", `${ad.id} missing ${key}`);
      assert.ok(ad[key].trim(), `${ad.id} has blank ${key}`);
    }
  }
});

test("home banner UTM values and asset names never contain banner", async () => {
  const { buildHomeBannerHref } = await load();
  for (const ad of homeBannerAds) {
    const href = new URL(buildHomeBannerHref(ad));
    for (const [key, value] of href.searchParams) {
      if (key.startsWith("utm_")) {
        assert.doesNotMatch(value, /banner/i, `${ad.id} ${key}=${value}`);
      }
    }
    for (const key of ["image", "imageStatic", "eyebrowIcon"]) {
      if (ad[key]) assert.doesNotMatch(ad[key], /banner/i, `${ad.id} ${key}`);
    }
  }
});

test("home banner assets exist under public", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  for (const ad of homeBannerAds) {
    for (const key of ["image", "imageStatic", "eyebrowIcon"]) {
      if (!ad[key]) continue;
      const file = path.join(__dirname, "..", "public", ad[key]);
      assert.ok(fs.existsSync(file), `${ad.id} ${key} -> ${ad[key]}`);
    }
  }
});
