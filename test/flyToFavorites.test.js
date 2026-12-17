import test from "node:test";
import assert from "node:assert/strict";
import {
  FAVORITES_FALLBACK_ATTR,
  FAVORITES_TARGET_ATTR,
  computeFlightKeyframes,
  prefersReducedMotion,
  rectCenter,
  resolveFlightTarget,
} from "../utils/flyToFavorites.js";

function parseTranslate(transform) {
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(transform);
  return { x: Number(m[1]), y: Number(m[2]) };
}

test("rectCenter returns the middle of a rect", () => {
  assert.deepEqual(rectCenter({ left: 10, top: 20, width: 40, height: 10 }), {
    x: 30,
    y: 25,
  });
});

test("flight starts at the source and ends at the target", () => {
  const frames = computeFlightKeyframes(
    { x: 400, y: 600 },
    { x: 1200, y: 30 },
    { size: 20 }
  );
  const first = parseTranslate(frames[0].transform);
  const last = parseTranslate(frames.at(-1).transform);
  assert.deepEqual(first, { x: 390, y: 590 });
  assert.deepEqual(last, { x: 1190, y: 20 });
  assert.equal(frames[0].offset, 0);
  assert.equal(frames.at(-1).offset, 1);
});

test("flight arcs above both endpoints", () => {
  const frames = computeFlightKeyframes({ x: 0, y: 300 }, { x: 600, y: 300 });
  const minY = Math.min(...frames.map((f) => parseTranslate(f.transform).y));
  assert.ok(minY < 300 - 11 - 20, `expected an upward arc, got min y ${minY}`);
});

test("flight toward the top nav stays inside the viewport", () => {
  const frames = computeFlightKeyframes(
    { x: 470, y: 400 },
    { x: 900, y: 30 },
    { size: 20 }
  );
  for (const f of frames) {
    assert.ok(parseTranslate(f.transform).y + 10 >= 0, f.transform);
  }
});

test("flight shrinks and fades into the target", () => {
  const frames = computeFlightKeyframes({ x: 0, y: 0 }, { x: 100, y: 100 });
  const scaleOf = (f) => Number(/scale\(([\d.]+)\)/.exec(f.transform)[1]);
  assert.equal(scaleOf(frames[0]), 1);
  assert.ok(scaleOf(frames.at(-1)) < 1);
  assert.equal(frames[0].opacity, 1);
  assert.ok(frames.at(-1).opacity < 1);
});

function fakeEl(width, height) {
  return {
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
  };
}

function fakeDoc({ targets = [], fallbacks = [] }) {
  return {
    querySelectorAll(selector) {
      if (selector === `[${FAVORITES_TARGET_ATTR}]`) return targets;
      if (selector === `[${FAVORITES_FALLBACK_ATTR}]`) return fallbacks;
      return [];
    },
  };
}

test("target prefers the visible favorites control", () => {
  const heart = fakeEl(40, 40);
  const menu = fakeEl(40, 40);
  assert.equal(
    resolveFlightTarget(fakeDoc({ targets: [heart], fallbacks: [menu] })),
    heart
  );
});

test("target falls back to the menu toggle when the control is collapsed", () => {
  const hidden = fakeEl(0, 0);
  const menu = fakeEl(40, 40);
  assert.equal(
    resolveFlightTarget(fakeDoc({ targets: [hidden], fallbacks: [menu] })),
    menu
  );
});

test("no target when nothing is rendered", () => {
  assert.equal(
    resolveFlightTarget(fakeDoc({ targets: [fakeEl(0, 0)], fallbacks: [] })),
    null
  );
  assert.equal(resolveFlightTarget(null), null);
});

test("prefersReducedMotion reads the media query", () => {
  const win = (matches) => ({ matchMedia: () => ({ matches }) });
  assert.equal(prefersReducedMotion(win(true)), true);
  assert.equal(prefersReducedMotion(win(false)), false);
  assert.equal(prefersReducedMotion(undefined), false);
});
