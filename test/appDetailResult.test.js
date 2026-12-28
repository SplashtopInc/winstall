const test = require("node:test");
const assert = require("node:assert/strict");

async function load() {
  return import("../utils/appDetailResult.js");
}

function stubFetch(result) {
  const paths = [];
  const fetchApp = async (path) => {
    paths.push(path);
    return result;
  };
  return { fetchApp, paths };
}

test("loadAppDetail returns the app, including a soft-deleted one", async () => {
  const { loadAppDetail } = await load();
  const active = { _id: "VideoLAN.VLC", deletedAt: null };
  const removed = { _id: "GitHub.Atom", deletedAt: "2026-03-03T00:00:00.000Z" };

  assert.equal(
    await loadAppDetail("VideoLAN.VLC", stubFetch({ response: active, status: 200 }).fetchApp),
    active
  );
  assert.equal(
    await loadAppDetail("GitHub.Atom", stubFetch({ response: removed, status: 200 }).fetchApp),
    removed
  );
});

test("loadAppDetail treats only an API 404 as missing", async () => {
  const { loadAppDetail } = await load();

  assert.equal(
    await loadAppDetail("Nope.Missing", stubFetch({ status: 404, error: "App not found." }).fetchApp),
    null
  );
});

test("loadAppDetail throws on outages instead of reporting a missing app", async () => {
  const { loadAppDetail } = await load();
  const failures = [
    { status: 500, error: "boom" },
    { status: 503 },
    { status: 429 },
    { status: 401 },
    { status: undefined, error: "Request timed out after 15000ms" },
    { response: null, error: null, status: null },
    { response: null, status: 200 },
    { response: { data: [] }, status: 200 },
  ];

  for (const failure of failures) {
    await assert.rejects(
      loadAppDetail("VideoLAN.VLC", stubFetch(failure).fetchApp),
      /App detail unavailable/,
      JSON.stringify(failure)
    );
  }
});

test("loadAppDetail error omits the upstream message", async () => {
  const { loadAppDetail } = await load();
  const { fetchApp } = stubFetch({ status: 500, error: "https://internal.example secret" });

  await assert.rejects(loadAppDetail("VideoLAN.VLC", fetchApp), (err) => {
    assert.equal(err.message, "App detail unavailable for VideoLAN.VLC (status 500)");
    return true;
  });
});

test("loadAppDetail does not call the API for ids without a dot", async () => {
  const { loadAppDetail } = await load();

  for (const id of ["trending", "suggest", "liked", "", undefined]) {
    const { fetchApp, paths } = stubFetch({ response: { _id: "x" }, status: 200 });
    assert.equal(await loadAppDetail(id, fetchApp), null);
    assert.deepEqual(paths, []);
  }
});

test("loadAppDetail encodes the id so it stays one path segment", async () => {
  const { loadAppDetail } = await load();
  const cases = {
    "Notepad++.Notepad++": "/apps/Notepad%2B%2B.Notepad%2B%2B",
    "Ty&Neal.Wally": "/apps/Ty%26Neal.Wally",
    "a.b/../trending?x#y": "/apps/a.b%2F..%2Ftrending%3Fx%23y",
  };

  for (const [id, expected] of Object.entries(cases)) {
    const { fetchApp, paths } = stubFetch({ response: { _id: id }, status: 200 });
    await loadAppDetail(id, fetchApp);
    assert.deepEqual(paths, [expected]);
  }
});

test("appIdFromPath reads the id from app detail paths only", async () => {
  const { appIdFromPath } = await load();

  assert.equal(appIdFromPath("/apps/VideoLAN.VLC"), "VideoLAN.VLC");
  assert.equal(appIdFromPath("/apps/VideoLAN.VLC/"), "VideoLAN.VLC");
  assert.equal(appIdFromPath("/apps/VideoLAN.VLC?ad=x#top"), "VideoLAN.VLC");
  assert.equal(appIdFromPath("/apps/Ty%26Neal.Wally"), "Ty&Neal.Wally");

  for (const path of ["/apps", "/apps/", "/apps?q=/apps/a.b", "/apps/a.b/c", "/packs/a.b", "/404", "/apps/%E0%A4%A", "", undefined]) {
    assert.equal(appIdFromPath(path), "", String(path));
  }
});
