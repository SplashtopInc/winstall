import test from "node:test";
import assert from "node:assert/strict";
import { resolveAppIconSources } from "../utils/appIconSources.js";

const iconBase = "https://api.example.com";
const remote = {
  webp: "https://api.example.com/icons/next/Vendor.App.webp",
  png: "https://api.example.com/icons/Vendor.App.png",
};

test("file name icon resolves with configured icon base", () => {
  assert.deepEqual(
    resolveAppIconSources({ icon: "Vendor.App.png" }, { iconBase }),
    [remote]
  );
});

test("trailing slash on the icon base is dropped", () => {
  assert.deepEqual(
    resolveAppIconSources({ icon: "Vendor.App.png" }, { iconBase: `${iconBase}/` }),
    [remote]
  );
});

test("absolute icon URL is used as is even when icon base is empty", () => {
  const icon = "https://cdn.example.com/logo.png";
  assert.deepEqual(resolveAppIconSources({ icon }, { iconBase: "" }), [
    { src: icon },
  ]);
});

test("empty icon yields an empty list", () => {
  for (const icon of ["", "   ", undefined]) {
    assert.deepEqual(resolveAppIconSources({ icon }, { iconBase }), []);
  }
});

test("empty icon base never produces a relative /icons/ path", () => {
  assert.deepEqual(
    resolveAppIconSources({ icon: "Vendor.App.png" }, { iconBase: "" }),
    []
  );
});
