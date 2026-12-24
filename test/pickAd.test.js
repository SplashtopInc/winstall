const test = require("node:test");
const assert = require("node:assert/strict");

const shelfAds = [
  { id: "sba-1", product: "SBA", angle: "Switch_TV", targetUrl: "https://www.splashtop.com/a", enabled: true },
  { id: "aem-1", product: "AEM", angle: "FleetDeploy", targetUrl: "https://www.splashtop.com/b", enabled: false },
];

function installSession() {
  const store = new Map();
  globalThis.window = {};
  globalThis.sessionStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
  };
  return store;
}

function clearSession() {
  delete globalThis.window;
  delete globalThis.sessionStorage;
}

test.describe("shelf ad session", { concurrency: false }, () => {
  test("pickAd only draws enabled ads and keeps the session choice", async () => {
    const { pickAd } = await import("../utils/pickAd.js");
    const store = installSession();
    try {
      assert.equal(pickAd(shelfAds).id, "sba-1");
      assert.equal(store.get("winstall_ad_id"), "sba-1");
      assert.equal(pickAd(shelfAds).id, "sba-1");
    } finally {
      clearSession();
    }
  });

  test("pickAd returns null on the server", async () => {
    const { pickAd } = await import("../utils/pickAd.js");
    clearSession();
    assert.equal(pickAd(shelfAds), null);
  });
});

test("buildAdHref keeps the shelf UTM convention", async () => {
  const { buildAdHref } = await import("../utils/pickAd.js");
  const href = new URL(buildAdHref(shelfAds[0], "apps-list"));
  assert.equal(href.searchParams.get("utm_source"), "winstall.app");
  assert.equal(href.searchParams.get("utm_medium"), "referral");
  assert.equal(href.searchParams.get("utm_campaign"), "260731_WW_WW_EN_Winstall_SBA_Switch_TV");
  assert.equal(href.searchParams.get("utm_content"), "apps-list-a");
});
