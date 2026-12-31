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

test("selectHomeBannerAd fallback to a non-experiment ad has no arm", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abList, [], { storedArms: { ab1: "c" } });
  assert.equal(result.ad.id, "fallback");
  assert.equal(result.arm, null);
});

const abFirstList = [
  { id: "e", layout: "hereThere", experiment: "ab1" },
  { id: "c", layout: "fpsHud", experiment: "ab1" },
  { id: "a", experiment: "ab2" },
  { id: "g", layout: "billCut", experiment: "ab2" },
];

test("selectHomeBannerAd fallback splits the first ad's experiment", async () => {
  const { selectHomeBannerAd } = await load();
  for (const ids of [[], null, ["unknown_ad"]]) {
    const low = selectHomeBannerAd(abFirstList, ids, { random: () => 0 });
    const high = selectHomeBannerAd(abFirstList, ids, { random: () => 0.99 });
    assert.equal(low.ad.id, "e");
    assert.equal(high.ad.id, "c");
    assert.deepEqual(high.arm, { experiment: "ab1", adId: "c" });
  }
});

test("selectHomeBannerAd fallback keeps the stored arm", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abFirstList, [], {
    storedArms: { ab1: "c", ab2: "a" },
    random: () => 0,
  });
  assert.equal(result.ad.id, "c");
  assert.deepEqual(result.arm, { experiment: "ab1", adId: "c" });
});

test("selectHomeBannerAd fallback never draws from another experiment", async () => {
  const { selectHomeBannerAd } = await load();
  const result = selectHomeBannerAd(abFirstList, [], { storedArms: { ab1: "g" }, random: () => 0.99 });
  assert.equal(result.ad.id, "c");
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
      utmVariant: "a",
    })
  );
  assert.equal(href.origin + href.pathname, "https://www.splashtop.com/products/remote-access");
  assert.equal(href.searchParams.get("utm_source"), "winstall.app");
  assert.equal(href.searchParams.get("utm_medium"), "referral");
  assert.equal(href.searchParams.get("utm_campaign"), "camp_x");
  assert.equal(href.searchParams.get("utm_content"), "home-a");
});

test("buildHomeBannerHref prefixes utm_content with the slot", async () => {
  const { buildHomeBannerHref, AD_SLOTS } = await load();
  const ad = { targetUrl: "https://www.splashtop.com/x", utmCampaign: "c", utmVariant: "3" };
  const content = (slot) => new URL(buildHomeBannerHref(ad, slot)).searchParams.get("utm_content");
  assert.equal(content(AD_SLOTS.home), "home-3");
  assert.equal(content(AD_SLOTS.appsList), "apps-list-3");
  assert.equal(content(AD_SLOTS.appDetail), "app-detail-3");
  assert.equal(content(), "home-3");
  const noVariant = new URL(buildHomeBannerHref({ targetUrl: "https://www.splashtop.com/x" }));
  assert.equal(noVariant.searchParams.has("utm_content"), false);
});

test("AD_SLOTS names each slot's API placement, GTM placement and size", async () => {
  const { AD_SLOTS, adsPathForSlot, HOME_BANNER_ADS_PATH } = await load();
  assert.deepEqual(
    Object.values(AD_SLOTS).map(({ api, gtm, size }) => [api, gtm, size]),
    [
      ["home", "home-carousel", "banner"],
      ["apps-list", "apps-list", "card"],
      ["app-detail", "app-detail", "strip"],
    ]
  );
  for (const [key, slot] of Object.entries(AD_SLOTS)) assert.equal(slot.key, key);
  assert.equal(adsPathForSlot(AD_SLOTS.appsList), "/ads?placement=apps-list");
  assert.equal(adsPathForSlot(AD_SLOTS.appDetail), "/ads?placement=app-detail");
  assert.equal(HOME_BANNER_ADS_PATH, "/ads?placement=home");
});

test("resolveSlotAd shares A/B assignments across slots", async () => {
  const { resolveSlotAd, AD_SLOTS } = await load();
  // First visit: no assignment yet, the list slot draws one and must store it.
  const first = resolveSlotAd(abFirstList, ["e", "c"], AD_SLOTS.appsList, {
    storedArms: {},
    random: () => 0.99,
  });
  assert.equal(first.ad.id, "c");
  assert.deepEqual(first.armToStore, { experiment: "ab1", adId: "c" });
  assert.match(first.ad.href, /^#$|utm_content=apps-list-/);

  // Any other slot reading that assignment shows the same ad and stores nothing.
  const storedArms = { ab1: "c" };
  for (const slot of Object.values(AD_SLOTS)) {
    const result = resolveSlotAd(abFirstList, ["e", "c"], slot, { storedArms, random: () => 0 });
    assert.equal(result.ad.id, "c", slot.key);
    assert.equal(result.armToStore, null, slot.key);
  }
});

test("resolveSlotAd builds the slot's link and returns null for an empty list", async () => {
  const { resolveSlotAd, AD_SLOTS } = await load();
  const result = resolveSlotAd(homeBannerAds, ["sba_bill_cut"], AD_SLOTS.appDetail, {
    storedArms: { sba_home_ab_2: "sba_bill_cut" },
  });
  assert.equal(result.ad.id, "sba_bill_cut");
  assert.equal(new URL(result.ad.href).searchParams.get("utm_content"), "app-detail-4");
  assert.equal(resolveSlotAd([], ["a"], AD_SLOTS.home), null);
});

const MINUTE = 60 * 1000;
const T0 = Date.UTC(2026, 11, 29, 8, 0, 0);

test("cached ad ids stay valid for 5 minutes after they were written", async () => {
  const { readCachedAdIds, serializeCachedAdIds, AD_IDS_CACHE_TTL_MS } = await load();
  assert.equal(AD_IDS_CACHE_TTL_MS, 5 * MINUTE);
  const raw = serializeCachedAdIds(["sba_fps_hud", "sba_here_there"], "home", T0);
  assert.deepEqual(readCachedAdIds(raw, T0), ["sba_fps_hud", "sba_here_there"]);
  assert.deepEqual(readCachedAdIds(raw, T0 + 4 * MINUTE + 59 * 1000), ["sba_fps_hud", "sba_here_there"]);
  assert.equal(readCachedAdIds(raw, T0 + 5 * MINUTE), null);
  assert.equal(readCachedAdIds(raw, T0 + 6 * MINUTE), null);
});

test("one cached result serves every slot, whichever slot wrote it", async () => {
  const { readCachedAdIds, serializeCachedAdIds, AD_SLOTS } = await load();
  for (const writer of Object.values(AD_SLOTS)) {
    const raw = serializeCachedAdIds(["a"], writer.api, T0);
    assert.equal(JSON.parse(raw).placement, writer.api);
    // readCachedAdIds takes no slot: the entry is the same for all of them.
    assert.deepEqual(readCachedAdIds(raw, T0 + MINUTE), ["a"]);
  }
});

test("a newer cached result replaces the older one", async () => {
  const { readCachedAdIds, serializeCachedAdIds } = await load();
  // Writes replace the single stored value; the newest write decides.
  let stored = serializeCachedAdIds(["old"], "home", T0);
  stored = serializeCachedAdIds(["new"], "apps-list", T0 + 4 * MINUTE);
  assert.deepEqual(readCachedAdIds(stored, T0 + 8 * MINUTE), ["new"]);
  assert.equal(readCachedAdIds(stored, T0 + 9 * MINUTE), null);
});

test("an empty adIds result is cached too", async () => {
  const { readCachedAdIds, serializeCachedAdIds } = await load();
  assert.deepEqual(readCachedAdIds(serializeCachedAdIds([], "app-detail", T0), T0 + MINUTE), []);
});

test("unusable or future cache entries count as no cache", async () => {
  const { readCachedAdIds, serializeCachedAdIds } = await load();
  for (const raw of [
    null,
    undefined,
    "",
    "not json",
    "[]",
    "null",
    "42",
    JSON.stringify({ adIds: "a", at: T0 }),
    JSON.stringify({ adIds: ["a"] }),
    JSON.stringify({ adIds: ["a"], at: "yesterday" }),
  ]) {
    assert.equal(readCachedAdIds(raw, T0), null, String(raw));
  }
  // Written "in the future": the visitor moved the clock back.
  assert.equal(readCachedAdIds(serializeCachedAdIds(["a"], "home", T0 + MINUTE), T0), null);
  assert.deepEqual(
    readCachedAdIds(JSON.stringify({ adIds: ["a", 3, null], at: T0 }), T0),
    ["a"]
  );
});

test("only successful API results are cacheable", async () => {
  const { cacheableAdIds } = await load();
  assert.deepEqual(cacheableAdIds({ response: { adIds: ["a"] }, error: null, status: 200 }), ["a"]);
  assert.deepEqual(cacheableAdIds({ response: { adIds: [] }, error: null, status: 200 }), []);
  assert.equal(cacheableAdIds({ response: null, error: "Internal Server Error", status: 500 }), null);
  assert.equal(cacheableAdIds({ response: { ids: ["a"] } }), null);
  assert.equal(cacheableAdIds({ response: null, error: null, status: null }), null);
  assert.equal(cacheableAdIds(undefined), null);
});

test("buildHomeBannerHref returns # without a usable target", async () => {
  const { buildHomeBannerHref } = await load();
  assert.equal(buildHomeBannerHref({}), "#");
  assert.equal(buildHomeBannerHref({ targetUrl: "not a url" }), "#");
  assert.equal(buildHomeBannerHref(null), "#");
});

const COMMON_KEYS = ["id", "product", "title", "cta", "targetUrl", "utmCampaign", "utmVariant"];
const LAYOUT_KEYS = {
  classic: ["subtitle", "image", "startColor", "endColor"],
  hereThere: [],
  fpsHud: ["subtitle"],
  billCut: ["subtitle"],
};
// Illustration text lives in components/homeAds/creativeContent.js, not in the
// data; eyebrow lines were dropped (the corner tag says "From Splashtop").
// utm_content is built per slot from utmVariant, so no ad stores it.
const MOVED_KEYS = ["titleAccent", "here", "there", "stats", "stamp", "eyebrow", "eyebrowIcon", "utmContent"];

function assertText(ad, key) {
  assert.equal(typeof ad[key], "string", `${ad.id} missing ${key}`);
  assert.ok(ad[key].trim(), `${ad.id} has blank ${key}`);
}

const byId = (id) => homeBannerAds.find((ad) => ad.id === id);
const flat = (text) => (text || "").replace(/\s+/g, " ").trim();

async function loadCreative() {
  return import("../components/homeAds/creativeContent.js");
}

test("home banner ad list is non-empty with unique ids and complete entries", async () => {
  const { HOME_AD_LAYOUTS, homeAdLayout } = await load();
  assert.ok(Array.isArray(homeBannerAds));
  assert.ok(homeBannerAds.length >= 1);

  const ids = homeBannerAds.map((ad) => ad.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const ad of homeBannerAds) {
    const layout = homeAdLayout(ad);
    assert.ok(HOME_AD_LAYOUTS.includes(layout), `${ad.id} has unknown layout ${layout}`);
    for (const key of [...COMMON_KEYS, ...LAYOUT_KEYS[layout]]) assertText(ad, key);
    for (const key of MOVED_KEYS) {
      assert.equal(ad[key], undefined, `${ad.id} still sets ${key}; no layout reads it from the data`);
    }
  }
});

test("each ad has its own utmVariant, so every slot's utm_content is unique", async () => {
  const { buildHomeBannerHref, AD_SLOTS } = await load();
  const variants = homeBannerAds.map((ad) => String(ad.utmVariant));
  assert.equal(new Set(variants).size, variants.length);
  for (const slot of Object.values(AD_SLOTS)) {
    const contents = homeBannerAds.map((ad) =>
      new URL(buildHomeBannerHref(ad, slot)).searchParams.get("utm_content")
    );
    assert.deepEqual(contents, variants.map((variant) => `${slot.utm}-${variant}`));
  }
  // Existing home reports keep their values.
  assert.deepEqual(
    homeBannerAds.map((ad) => new URL(buildHomeBannerHref(ad)).searchParams.get("utm_content")),
    ["home-1", "home-2", "home-3", "home-4"]
  );
});

// The list card shows no subtitle, so the title alone has to fit a 186px cell.
test("ad titles fit the list card: at most 3 lines and 60 characters", () => {
  for (const ad of homeBannerAds) {
    assert.ok(ad.title.split("\n").length <= 3, `${ad.id} title has more than 3 lines`);
    assert.ok(ad.title.replace(/\n/g, " ").length <= 60, `${ad.id} title is longer than 60 characters`);
  }
});

test("the AnyDesk A/B arms share the same copy and differ only in layout", () => {
  const classic = byId("sba_anydesk_alt");
  const billCut = byId("sba_bill_cut");
  assert.ok(classic && billCut);
  assert.equal(classic.experiment, billCut.experiment);
  for (const key of ["title", "subtitle", "cta", "trademarkNote", "targetUrl"]) {
    assert.equal(flat(billCut[key]), flat(classic[key]), `${key} differs between the arms`);
  }
  assert.notEqual(classic.layout || "classic", billCut.layout);
});

test("illustration text matches the claims in each ad's title", async () => {
  const { HERE_THERE_PLACES, BILL_CUT_STAMP, FPS_HUD_STATS } = await loadCreative();
  const hereThere = byId("sba_here_there");
  assert.ok(hereThere.title.includes(HERE_THERE_PLACES.here.city));
  assert.ok(hereThere.title.includes(HERE_THERE_PLACES.there.city));
  assert.ok(byId("sba_bill_cut").title.includes(BILL_CUT_STAMP.value));
  assert.match(byId("sba_bill_cut").title, new RegExp(BILL_CUT_STAMP.top, "i"));
  const fpsSubtitle = byId("sba_fps_hud").subtitle;
  for (const value of ["4K", "60fps", "4:4:4"]) {
    assert.ok(FPS_HUD_STATS.some((stat) => stat.value === value));
    assert.ok(fpsSubtitle.includes(value), `fpsHud subtitle should back the ${value} stat`);
  }
});

test("titleLines splits on line breaks only", async () => {
  const { titleLines } = await loadCreative();
  assert.deepEqual(titleLines("a.\nb.\nc."), ["a.", "b.", "c."]);
  assert.deepEqual(titleLines("one line"), ["one line"]);
  assert.deepEqual(titleLines(undefined), []);
});

test("home banner utmCampaign follows YYMMDD_WW_WW_EN_Winstall_{Product}_{Angle}", () => {
  const pattern = /^\d{6}_WW_WW_EN_Winstall_([A-Z]+)_[A-Za-z0-9]+(?:_[A-Za-z0-9]+)*$/;
  const campaigns = new Set();
  for (const ad of homeBannerAds) {
    const match = pattern.exec(ad.utmCampaign);
    assert.ok(match, `${ad.id} utmCampaign ${ad.utmCampaign} breaks the naming rule`);
    assert.equal(match[1], ad.product, `${ad.id} utmCampaign product code`);
    campaigns.add(ad.utmCampaign);
  }
  assert.equal(campaigns.size, homeBannerAds.length, "each ad needs its own utmCampaign");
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
    for (const key of ["image", "imageStatic"]) {
      if (ad[key]) assert.doesNotMatch(ad[key], /banner/i, `${ad.id} ${key}`);
    }
  }
});

test("home banner assets exist under public", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  for (const ad of homeBannerAds) {
    for (const key of ["image", "imageStatic"]) {
      if (!ad[key]) continue;
      const file = path.join(__dirname, "..", "public", ad[key]);
      assert.ok(fs.existsSync(file), `${ad.id} ${key} -> ${ad[key]}`);
    }
  }
});
