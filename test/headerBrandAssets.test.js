const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const assetsDir = path.join(__dirname, "..", "public", "assets");

// Header brand logos are split from the official stacked logo and must keep
// its exact path data and colors (light asset for light theme, dark for dark).
const CASES = [
  {
    source: "winstall_logo.svg",
    derived: ["winstallLogoHorizontal.svg", "splashtopLogo.svg"],
  },
  {
    source: "winstall_logo_dark.svg",
    derived: ["winstallLogoHorizontalDark.svg", "splashtopLogoDark.svg"],
  },
];

function readAsset(name) {
  return fs.readFileSync(path.join(assetsDir, name), "utf8");
}

function pathData(svg) {
  return [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
}

function colors(svg) {
  const values = [
    ...svg.matchAll(/\s(?:fill|stop-color)="([^"]+)"/g),
  ].map((m) => m[1].toLowerCase());
  // Gradient references and "none" are not colors
  return values.filter((v) => v !== "none" && !v.startsWith("url("));
}

for (const { source, derived } of CASES) {
  const sourceSvg = readAsset(source);
  const sourcePaths = new Set(pathData(sourceSvg));
  const sourceColors = new Set(colors(sourceSvg));

  for (const name of derived) {
    test(`${name} reuses path data from ${source}`, () => {
      const paths = pathData(readAsset(name));
      assert.ok(paths.length > 0, "expected at least one path");
      for (const d of paths) {
        assert.ok(sourcePaths.has(d), `path not found in ${source}: ${d.slice(0, 40)}…`);
      }
    });

    test(`${name} only uses colors from ${source}`, () => {
      const used = colors(readAsset(name));
      assert.ok(used.length > 0, "expected at least one color");
      for (const c of used) {
        assert.ok(sourceColors.has(c), `color ${c} not found in ${source}`);
      }
    });
  }
}

test("horizontal winstall logo keeps all official gradient stops", () => {
  for (const { source, derived } of CASES) {
    const stops = (svg) =>
      [...svg.matchAll(/stop-color="([^"]+)"/g)].map((m) => m[1].toLowerCase());
    assert.deepEqual(stops(readAsset(derived[0])), stops(readAsset(source)));
  }
});
