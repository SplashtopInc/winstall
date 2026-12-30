import test from "node:test";
import assert from "node:assert/strict";
import {
  RELATED_APPS_LIMIT,
  relatedAppsPath,
  readRelatedApps,
  loadRelatedApps,
} from "../utils/relatedApps.js";

test("relatedAppsPath encodes id and includes limit=4", () => {
  assert.equal(RELATED_APPS_LIMIT, 4);
  assert.equal(relatedAppsPath("VideoLAN.VLC"), "/apps/related/VideoLAN.VLC?limit=4");
  assert.equal(relatedAppsPath("Notepad++.Notepad++"), "/apps/related/Notepad%2B%2B.Notepad%2B%2B?limit=4");
});

test("readRelatedApps accepts data, items, apps, and bare array shapes", () => {
  const sample = [{ _id: "A.B", name: "App B" }];
  assert.equal(readRelatedApps({ data: sample }).length, 1);
  assert.equal(readRelatedApps({ items: sample }).length, 1);
  assert.equal(readRelatedApps({ apps: sample }).length, 1);
  assert.equal(readRelatedApps(sample).length, 1);
  assert.deepEqual(readRelatedApps({ data: [] }), []);
  assert.equal(readRelatedApps({ unexpected: [] }), null);
  assert.equal(readRelatedApps(null), null);
});

test("readRelatedApps truncates to 4, drops invalid entries, and keeps 6 fields", () => {
  const items = [
    { _id: "Missing.Name" },
    { name: "MissingId" },
    {
      _id: "One.App",
      name: "One",
      publisher: "Pub1",
      icon: "One.png",
      desc: "Desc1",
      latestVersion: "1.0",
      fullDesc: "Should be dropped",
      tags: ["a"],
    },
    { _id: "Two.App", name: "Two" },
    { _id: "Three.App", name: "Three" },
    { _id: "Four.App", name: "Four" },
    { _id: "Five.App", name: "Five" },
  ];

  const parsed = readRelatedApps({ data: items });
  assert.equal(parsed.length, 4);
  assert.deepEqual(parsed[0], {
    _id: "One.App",
    name: "One",
    publisher: "Pub1",
    icon: "One.png",
    desc: "Desc1",
    latestVersion: "1.0",
  });
  assert.deepEqual(parsed[1], {
    _id: "Two.App",
    name: "Two",
    publisher: "",
    icon: "",
    desc: "",
    latestVersion: "",
  });
  assert.equal(parsed[3]._id, "Four.App");
});

test("loadRelatedApps skips non-package ids without calling fetchApp", async () => {
  let called = false;
  const result = await loadRelatedApps("trending", async () => {
    called = true;
    return { response: [] };
  });
  assert.equal(called, false);
  assert.equal(result, null);
});

test("loadRelatedApps forwards timeoutMs and returns null on failure or throw", async () => {
  let captured = null;
  const ok = await loadRelatedApps(
    "VideoLAN.VLC",
    async (path, options) => {
      captured = { path, options };
      return { response: { data: [{ _id: "A.B", name: "B" }] }, status: 200 };
    },
    { timeoutMs: 1500 }
  );
  assert.equal(captured.path, "/apps/related/VideoLAN.VLC?limit=4");
  assert.deepEqual(captured.options, { timeoutMs: 1500 });
  assert.equal(ok.length, 1);

  assert.equal(
    await loadRelatedApps("VideoLAN.VLC", async () => ({ response: null, error: "timeout", status: null })),
    null
  );
  assert.equal(
    await loadRelatedApps("VideoLAN.VLC", async () => ({ response: { error: "bad" }, status: 400 })),
    null
  );
  assert.equal(
    await loadRelatedApps("VideoLAN.VLC", async () => ({ response: { nope: 1 }, status: 200 })),
    null
  );
  assert.equal(
    await loadRelatedApps("VideoLAN.VLC", async () => {
      throw new Error("boom");
    }),
    null
  );
});
