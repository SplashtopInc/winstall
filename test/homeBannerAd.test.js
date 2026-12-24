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

const pick = (ids, options) => (mod) => mod.selectHomeBannerAd(list, ids, options).ad.id;

test("selectHomeBannerAd takes the first returned id that exists locally", async () => {
  const mod = await load();
  assert.equal(pick(["dev_b1", "setup_a"])(mod), "dev_b1");
  assert.equal(mod.selectHomeBannerAd(list, ["dev_b1", "setup_a"]).arm, null);
});

test("selectHomeBannerAd skips ids missing from the local list", async () => {
  const mod = await load();
  assert.equal(pick(["unknown_ad", "anydesk"])(mod), "anydesk");
});

test("selectHomeBannerAd falls back to the first ad", async () => {
  const mod = await load();
  for (const ids of [[], ["unknown_ad", "other"], null, undefined, "dev_b1", [42, { id: "dev_b1" }]]) {
    const result = mod.selectHomeBannerAd(list, ids);
    assert.equal(result.ad.id, "setup_a");
    assert.equal(result.arm, null);
  }
});

test("selectHomeBannerAd returns null for an empty list", async () => {
  const { selectHomeBannerAd } = await load();
  assert.equal(selectHomeBannerAd([], ["setup_a"]), null);
  assert.equal(selectHomeBannerAd(undefined, ["setup_a"]), null);
});

const abList = [
  { id: "fallback" },
  { id: "e", layout: "hereThere", experiment: "ab1" },
  { id: "c", layout: "fpsHud", experiment: "ab1" },
  { id: "g", layout: "billCut" },
  { id: "x", layout: "spaceship" },
  { id: "other_exp", layout: "classic", experiment: "ab2" },
];

test("selectHomeBannerAd skips ids whose layout is unknown", async () => {
  const { selectHomeBannerAd } = await load();
  assert.equal(selectHomeBannerAd(abList, ["x", "g"]).ad.id, "g");
  assert.equal(selectHomeBannerAd(abList, ["x"]).ad.id, "fallback");
});

test("selectHomeBannerAd shows a non-experiment first hit as is", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abList, ["g", "e", "c"], { random: () => 0.99 });
  assert.equal(result.ad.id, "g");
  assert.equal(result.arm, null);
});

test("selectHomeBannerAd splits an experiment uniformly when nothing is stored", async () => {
  const { selectHomeBannerAd } = await load();
  const low = selectHomeBannerAd(abList, ["e", "c"], { random: () => 0 });
  const high = selectHomeBannerAd(abList, ["e", "c"], { random: () => 0.99 });
  assert.equal(low.ad.id, "e");
  assert.equal(high.ad.id, "c");
  assert.deepEqual(high.arm, { experiment: "ab1", adId: "c" });
  // Out-of-range random values stay inside the candidates.
  assert.equal(selectHomeBannerAd(abList, ["e", "c"], { random: () => 1 }).ad.id, "c");
});

test("selectHomeBannerAd keeps the stored arm while it is a candidate", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abList, ["e", "c"], {
    storedArms: { ab1: "c" },
    random: () => 0,
  });
  assert.equal(result.ad.id, "c");
  assert.deepEqual(result.arm, { experiment: "ab1", adId: "c" });
});

test("selectHomeBannerAd re-draws when the stored arm is no longer returned", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abList, ["e"], { storedArms: { ab1: "c" } });
  assert.deepEqual(result.arm, { experiment: "ab1", adId: "e" });
});

test("selectHomeBannerAd only draws among ads of the first hit's experiment", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abList, ["e", "other_exp", "g", "c"], { random: () => 0.99 });
  assert.equal(result.ad.id, "c");
  assert.equal(selectHomeBannerAd(abList, ["e", "e"], { random: () => 0.99 }).ad.id, "e");
});

test("selectHomeBannerAd fallback never touches arms", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abList, [], { storedArms: { ab1: "c" } });
  assert.equal(result.ad.id, "fallback");
  assert.equal(result.arm, null);
});

test("parseStoredArms ignores unusable stored values", async () => {
  const { parseStoredArms } = await load();
  assert.deepEqual(parseStoredArms('{"ab1":"c","bad":3}'), { ab1: "c" });
  for (const raw of [null, "", "not json", "[1]", "null", "42"]) {
    assert.deepEqual(parseStoredArms(raw), {});
  }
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

const COMMON_KEYS = ["id", "product", "title", "cta", "targetUrl", "utmCampaign", "utmContent"];
const LAYOUT_KEYS = {
  classic: ["subtitle", "image", "startColor", "endColor"],
  hereThere: ["titleAccent"],
  fpsHud: ["subtitle"],
  billCut: ["subtitle"],
};

function assertText(ad, key) {
  assert.equal(typeof ad[key], "string", `${ad.id} missing ${key}`);
  assert.ok(ad[key].trim(), `${ad.id} has blank ${key}`);
}

test("home banner ad list is non-empty with unique ids and complete entries", async () => {
  const { HOME_AD_LAYOUTS, homeAdLayout } = await load();
  assert.ok(Array.isArray(homeBannerAds));
  assert.ok(homeBannerAds.length >= 1);

  const ids = homeBannerAds.map((ad) => ad.id);
  assert.equal(new Set(ids).size, ids.length);

  assert.equal(homeBannerAds[0].experiment, undefined, "fallback ad must not be in an experiment");

  for (const ad of homeBannerAds) {
    const layout = homeAdLayout(ad);
    assert.ok(HOME_AD_LAYOUTS.includes(layout), `${ad.id} has unknown layout ${layout}`);
    for (const key of [...COMMON_KEYS, ...LAYOUT_KEYS[layout]]) assertText(ad, key);

    if (layout === "hereThere") {
      for (const side of ["here", "there"]) {
        assertText(ad[side] || {}, "city");
        assertText(ad[side] || {}, "time");
      }
    }
    if (layout === "fpsHud") {
      assert.ok(Array.isArray(ad.stats) && ad.stats.length > 0, `${ad.id} needs stats`);
      for (const stat of ad.stats) {
        assertText(stat, "value");
        assertText(stat, "label");
      }
    }
    if (layout === "billCut") {
      for (const key of ["top", "value", "bottom"]) assertText(ad.stamp || {}, key);
    }
  }
});

test("each A/B experiment in the list has at least two arms", () => {
  const counts = new Map();
  for (const ad of homeBannerAds) {
    if (ad.experiment) counts.set(ad.experiment, (counts.get(ad.experiment) || 0) + 1);
  }
  for (const [experiment, count] of counts) {
    assert.ok(count >= 2, `${experiment} has ${count} arm(s)`);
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
