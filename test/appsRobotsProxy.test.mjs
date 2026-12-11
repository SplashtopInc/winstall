/**
 * proxy.js: any non-blank `/apps?q=` carries `X-Robots-Tag: noindex, follow`.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// `next` has no exports map, so bare ESM `next/server` needs the `.js` suffix in plain Node.
register(
  "data:text/javascript," +
    encodeURIComponent(
      'export async function resolve(s, c, n) { return n(s === "next/server" ? "next/server.js" : s, c); }'
    )
);

const { proxy, config } = await import("../proxy.js");
const { NextRequest } = await import("next/server.js");

function run(path) {
  return proxy(new NextRequest(new URL(path, "https://winstall.app")));
}

test("matcher covers /apps and keeps /category", () => {
  assert.deepEqual(config.matcher, ["/category", "/apps"]);
});

test("any non-blank /apps query gets noindex, follow", () => {
  for (const path of [
    "/apps?q=tags: reading-ruler",
    "/apps?q=tags%3A%20reading-ruler",
    "/apps?q=publisher: IRCCloud Ltd.",
    "/apps?q=publisher%3A+IRCCloud+Ltd.",
    "/apps?q=Tags:browser",
    "/apps?q=%20%20PUBLISHER:%20%20%20Mozilla%20%20",
    "/apps?q=chrome",
    "/apps?q=name: chrome",
    "/apps?q=tags:",
    "/apps?q=chrome&page=2",
  ]) {
    assert.equal(run(path).headers.get("x-robots-tag"), "noindex, follow", path);
  }
});

test("catalog, blank query and other paths stay indexable", () => {
  for (const path of [
    "/apps",
    "/apps?page=2",
    "/apps?q=",
    "/apps?q=%20%20",
    "/apps/Microsoft.PowerToys?q=tags: x",
  ]) {
    assert.equal(run(path).headers.get("x-robots-tag"), null, path);
  }
});

test("/category legacy query still redirects with 308", () => {
  const res = run("/category?category=development");
  assert.equal(res.status, 308);
  assert.equal(new URL(res.headers.get("location")).pathname, "/category/development");
  assert.equal(res.headers.get("x-robots-tag"), null);
});
