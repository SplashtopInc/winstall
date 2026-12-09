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

test("trackInstallerBuild pushes a cached build with app_id only", async () => {
  const { trackInstallerBuild } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackInstallerBuild({ installerCached: true, appCount: 1, appId: "Mozilla.Firefox" });

  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.event, "ws_installer_build");
  assert.equal(pushed.installer_cached, true);
  assert.equal(pushed.app_count, 1);
  assert.equal(pushed.app_id, "Mozilla.Firefox");
  assert.equal(pushed.page_path, "/apps/Mozilla.Firefox");
  assert.equal("pack_id" in pushed, false);
});

test("trackInstallerBuild pushes an uncached build with pack_id only", async () => {
  const { trackInstallerBuild } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackInstallerBuild({ installerCached: false, appCount: 6, packId: "generate" });

  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.event, "ws_installer_build");
  assert.equal(pushed.installer_cached, false);
  assert.equal(pushed.app_count, 6);
  assert.equal(pushed.pack_id, "generate");
  assert.equal("app_id" in pushed, false);
});

test("trackInstallerBuild never carries install fields", async () => {
  const { trackInstallerBuild } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackInstallerBuild({ installerCached: true, appCount: 1, appId: "Mozilla.Firefox" });

  const pushed = lastEvent(dataLayer);
  for (const field of ["install_action", "install_format", "command_type", "has_version"]) {
    assert.equal(field in pushed, false);
  }
});

test("trackInstallerBuild does not push without analytics consent", async () => {
  const { trackInstallerBuild } = await import("../utils/gtm.js");

  // null stands in for "consent not chosen yet"; undefined would hit the default.
  for (const analytics of [false, null]) {
    const dataLayer = setupWindow({ analytics });
    trackInstallerBuild({ installerCached: true, appCount: 1, appId: "Mozilla.Firefox" });
    assert.equal(dataLayer.length, 0);
  }
});

test("trackInstallerBuild ignores invalid input", async () => {
  const { trackInstallerBuild } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  // installer_cached must be a real boolean, not a truthy value.
  trackInstallerBuild({ installerCached: "true", appCount: 1, appId: "Mozilla.Firefox" });
  trackInstallerBuild({ installerCached: undefined, appCount: 1, appId: "Mozilla.Firefox" });
  // app_count must be at least 1.
  trackInstallerBuild({ installerCached: true, appCount: 0, appId: "Mozilla.Firefox" });
  // Exactly one of app_id / pack_id.
  trackInstallerBuild({ installerCached: true, appCount: 1 });
  trackInstallerBuild({ installerCached: true, appCount: 1, appId: "  " });
  trackInstallerBuild({ installerCached: true, appCount: 1, appId: "Mozilla.Firefox", packId: "generate" });
  trackInstallerBuild();

  assert.equal(dataLayer.length, 0);
});

test("trackInstallerBuild clears fields left by the previous event", async () => {
  const { trackInstallerBuild, trackSearch } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackSearch({ searchTerm: "firefox", resultCount: 3 });
  trackInstallerBuild({ installerCached: false, appCount: 2, packId: "abc123" });

  const reset = dataLayer[dataLayer.length - 2];
  assert.equal("search_term" in reset, true);
  assert.equal(reset.search_term, undefined);
  assert.equal(reset.installer_cached, undefined);
  assert.equal("search_term" in lastEvent(dataLayer), false);
});

test("installer_cached does not leak into the next event", async () => {
  const { trackInstallerBuild, trackSearch } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackInstallerBuild({ installerCached: true, appCount: 1, appId: "Mozilla.Firefox" });
  trackSearch({ searchTerm: "firefox", resultCount: 3 });

  const pushed = lastEvent(dataLayer);
  assert.equal(pushed.event, "ws_search");
  assert.equal(pushed.search_term, "firefox");
  assert.equal("installer_cached" in pushed, false);
});

test("trackAppInstall and trackPackInstall never carry installer_cached", async () => {
  const { trackAppInstall, trackPackInstall } = await import("../utils/gtm.js");
  const dataLayer = setupWindow();

  trackAppInstall({
    installAction: "download",
    installFormat: "installer",
    commandType: "install",
    appId: "Mozilla.Firefox",
  });
  assert.equal("installer_cached" in lastEvent(dataLayer), false);

  trackPackInstall({
    installAction: "download",
    installFormat: "installer",
    appCount: 3,
    packId: "generate",
  });
  assert.equal("installer_cached" in lastEvent(dataLayer), false);
});
