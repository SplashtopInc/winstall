const test = require("node:test");
const assert = require("node:assert/strict");

function setupWindow({ analytics = true } = {}) {
  global.window = {
    dataLayer: [],
    location: { pathname: "/apps/Mozilla.Firefox", href: "https://example.test/apps/Mozilla.Firefox" },
    Osano: { cm: { analytics } },
  };
  return global.window.dataLayer;
}

function lastEvent(dataLayer) {
  return dataLayer[dataLayer.length - 1];
}

test.afterEach(() => {
  delete global.window;
});

test("trackLike pushes ws_like for an app like with app_id only", async () => {
  const { trackLike } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackLike({ likeAction: "like", likeType: "app", targetId: "Mozilla.Firefox" });

  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.event, "ws_like");
  assert.equal(pushed.like_action, "like");
  assert.equal(pushed.like_type, "app");
  assert.equal(pushed.app_id, "Mozilla.Firefox");
  assert.equal(pushed.page_path, "/apps/Mozilla.Firefox");
  assert.equal("pack_id" in pushed, false);
});

test("trackLike pushes ws_like for a pack unlike with pack_id only", async () => {
  const { trackLike } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackLike({ likeAction: "unlike", likeType: "pack", targetId: "abc123" });

  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.event, "ws_like");
  assert.equal(pushed.like_action, "unlike");
  assert.equal(pushed.like_type, "pack");
  assert.equal(pushed.pack_id, "abc123");
  assert.equal("app_id" in pushed, false);
});

test("trackLike does not push without analytics consent", async () => {
  const { trackLike } = await import("../utils/gtm.js");

  // null stands in for "consent not chosen yet"; undefined would hit the default.
  for (const analytics of [false, null]) {
    const dataLayer = setupWindow({ analytics });
    trackLike({ likeAction: "like", likeType: "app", targetId: "Mozilla.Firefox" });
    assert.equal(dataLayer.length, 0);
  }
});

test("trackLike ignores invalid input", async () => {
  const { trackLike } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackLike({ likeAction: "favorite", likeType: "app", targetId: "Mozilla.Firefox" });
  trackLike({ likeAction: "like", likeType: "user", targetId: "Mozilla.Firefox" });
  trackLike({ likeAction: "like", likeType: "app", targetId: "" });
  trackLike();

  assert.equal(dataLayer.length, 0);
});

test("trackLike clears fields left by the previous event", async () => {
  const { trackLike, trackSearch } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackSearch({ searchTerm: "firefox", resultCount: 3 });
  trackLike({ likeAction: "like", likeType: "pack", targetId: "abc123" });

  const reset = dataLayer[dataLayer.length - 2];
  assert.equal("search_term" in reset, true);
  assert.equal(reset.search_term, undefined);
  assert.equal(reset.result_count, undefined);
  assert.equal(reset.like_action, undefined);
  assert.equal("search_term" in lastEvent(dataLayer), false);
});
