import test from "node:test";
import assert from "node:assert/strict";
import {
  TOOLTIP_GAP_PX,
  VIEWPORT_MARGIN_PX,
  computeTooltipPosition,
} from "../utils/iconTooltipPosition.js";

const viewport = { width: 1280, height: 800 };
const tooltip = { width: 100, height: 32 };

test("defaults to below the anchor, centered", () => {
  const anchor = { left: 600, top: 300, width: 40, height: 40 };
  assert.deepEqual(computeTooltipPosition(anchor, tooltip, viewport), {
    top: 340 + TOOLTIP_GAP_PX,
    left: 570,
    placement: "bottom",
  });
});

test("flips above when there is no room below", () => {
  const anchor = { left: 600, top: 740, width: 40, height: 40 };
  assert.deepEqual(computeTooltipPosition(anchor, tooltip, viewport), {
    top: 740 - TOOLTIP_GAP_PX - 32,
    left: 570,
    placement: "top",
  });
});

test("honors a top preference when it fits", () => {
  const anchor = { left: 600, top: 300, width: 40, height: 40 };
  const pos = computeTooltipPosition(anchor, tooltip, viewport, "top");
  assert.equal(pos.placement, "top");
  assert.equal(pos.top, 300 - TOOLTIP_GAP_PX - 32);
});

test("flips a top preference below when there is no room above", () => {
  const anchor = { left: 600, top: 10, width: 40, height: 40 };
  const pos = computeTooltipPosition(anchor, tooltip, viewport, "top");
  assert.equal(pos.placement, "bottom");
  assert.equal(pos.top, 50 + TOOLTIP_GAP_PX);
});

test("keeps the preferred side when neither side fits", () => {
  const tiny = { width: 400, height: 30 };
  const anchor = { left: 100, top: 0, width: 40, height: 30 };
  const pos = computeTooltipPosition(anchor, tooltip, tiny, "top");
  assert.equal(pos.placement, "top");
});

test("clamps inside the right edge of the viewport", () => {
  const anchor = { left: 1240, top: 740, width: 40, height: 40 };
  const pos = computeTooltipPosition(anchor, tooltip, viewport, "top");
  assert.equal(pos.left, 1280 - VIEWPORT_MARGIN_PX - 100);
  assert.equal(pos.placement, "top");
});

test("clamps inside the left edge of the viewport", () => {
  const anchor = { left: 0, top: 300, width: 20, height: 20 };
  const pos = computeTooltipPosition(anchor, tooltip, viewport);
  assert.equal(pos.left, VIEWPORT_MARGIN_PX);
});

test("pins an over-wide tooltip to the left margin", () => {
  const narrow = { width: 80, height: 800 };
  const anchor = { left: 20, top: 300, width: 40, height: 40 };
  const pos = computeTooltipPosition(anchor, tooltip, narrow);
  assert.equal(pos.left, VIEWPORT_MARGIN_PX);
});
