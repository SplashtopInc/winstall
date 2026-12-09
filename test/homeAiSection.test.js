const test = require("node:test");
const assert = require("node:assert/strict");

async function load() {
  return import("../utils/homeAiSection.js");
}

function apps(count) {
  return Array.from({ length: count }, (_, index) => ({
    _id: `Example.App${index + 1}`,
    name: `App ${index + 1}`,
  }));
}

test("splitAiShowcase features the first app and lists up to six more", async () => {
  const { AI_SECTION_LIMIT, splitAiShowcase } = await load();
  assert.equal(AI_SECTION_LIMIT, 7);

  const { featured, others } = splitAiShowcase(apps(9));
  assert.equal(featured._id, "Example.App1");
  assert.deepEqual(
    others.map((app) => app._id),
    ["Example.App2", "Example.App3", "Example.App4", "Example.App5", "Example.App6", "Example.App7"]
  );
});

test("splitAiShowcase with one app has an empty list", async () => {
  const { splitAiShowcase } = await load();
  const { featured, others } = splitAiShowcase(apps(1));
  assert.equal(featured._id, "Example.App1");
  assert.deepEqual(others, []);
});

test("splitAiShowcase with no apps has nothing to feature", async () => {
  const { splitAiShowcase } = await load();
  assert.deepEqual(splitAiShowcase([]), { featured: null, others: [] });
  assert.deepEqual(splitAiShowcase(undefined), { featured: null, others: [] });
  assert.deepEqual(splitAiShowcase({ data: [] }), { featured: null, others: [] });
});

test("toggleSelectedApp adds with the latest version and removes when selected", async () => {
  const { toggleSelectedApp } = await load();
  const app = { _id: "Ollama.Ollama", name: "Ollama", latestVersion: "0.5.0" };

  const added = toggleSelectedApp([], app);
  assert.equal(added.length, 1);
  assert.equal(added[0].selectedVersion, "0.5.0");

  const kept = toggleSelectedApp(added, { _id: "OpenAI.ChatGPT", latestVersion: "1.0" });
  assert.deepEqual(kept.map((item) => item._id), ["Ollama.Ollama", "OpenAI.ChatGPT"]);

  const removed = toggleSelectedApp(kept, app);
  assert.deepEqual(removed.map((item) => item._id), ["OpenAI.ChatGPT"]);
});

test("toggleSelectedApp keeps an explicit selected version", async () => {
  const { toggleSelectedApp } = await load();
  const added = toggleSelectedApp(undefined, {
    _id: "Example.App",
    latestVersion: "2.0",
    selectedVersion: "1.5",
  });
  assert.equal(added[0].selectedVersion, "1.5");
});
