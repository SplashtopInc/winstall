// "Fly to favorites" micro-interaction: a heart leaves the like button and
// lands on the nav favorites control, which then bounces.

export const FAVORITES_TARGET_ATTR = "data-favorites-target";
export const FAVORITES_FALLBACK_ATTR = "data-favorites-fallback";

export const FLIGHT_DURATION_MS = 720;
export const LANDING_DURATION_MS = 420;
const FLIGHT_STEPS = 16;
const FLIGHT_SIZE_PX = 22;
const END_SCALE = 0.6;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Center point of a DOMRect-like object. */
export function rectCenter(rect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/**
 * Keyframes for a fixed-position element of `size` px moving from `from` to
 * `to` (viewport centers) along a quadratic curve that bows upward.
 */
export function computeFlightKeyframes(
  from,
  to,
  { steps = FLIGHT_STEPS, size = FLIGHT_SIZE_PX, endScale = END_SCALE } = {}
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const lift = Math.min(160, Math.max(60, distance * 0.35));
  // Clamp to the viewport top: the nav target sits near y=0, and a curve
  // never leaves the hull of its points, so the heart stays on screen.
  const control = {
    x: from.x + dx * 0.5,
    y: Math.max(0, Math.min(from.y, to.y) - lift),
  };
  const half = size / 2;
  const frames = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = easeInOutCubic(i / steps);
    const u = 1 - t;
    const x = u * u * from.x + 2 * u * t * control.x + t * t * to.x;
    const y = u * u * from.y + 2 * u * t * control.y + t * t * to.y;
    // Pop up first, then shrink into the target.
    const progress = i / steps;
    const scale =
      progress < 0.2
        ? 1 + progress * 1.5
        : 1.3 - (1.3 - endScale) * ((progress - 0.2) / 0.8);
    const opacity = progress > 0.85 ? 1 - (progress - 0.85) / 0.15 * 0.6 : 1;

    frames.push({
      offset: progress,
      opacity: Number(opacity.toFixed(3)),
      transform: `translate(${(x - half).toFixed(2)}px, ${(y - half).toFixed(
        2
      )}px) scale(${scale.toFixed(3)})`,
    });
  }

  return frames;
}

function isRendered(el) {
  if (!el || typeof el.getBoundingClientRect !== "function") return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/**
 * The visible nav favorites control, or the mobile menu toggle when the
 * control is collapsed into the closed dropdown. Null when neither shows.
 */
export function resolveFlightTarget(doc) {
  if (!doc) return null;
  const candidates = [
    ...doc.querySelectorAll(`[${FAVORITES_TARGET_ATTR}]`),
    ...doc.querySelectorAll(`[${FAVORITES_FALLBACK_ATTR}]`),
  ];
  return candidates.find(isRendered) || null;
}

export function prefersReducedMotion(win) {
  return Boolean(
    win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
}

function buildHeart(doc, sourceEl) {
  const heart = doc.createElement("div");
  heart.setAttribute("aria-hidden", "true");
  Object.assign(heart.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${FLIGHT_SIZE_PX}px`,
    height: `${FLIGHT_SIZE_PX}px`,
    pointerEvents: "none",
    zIndex: "10000",
    color: "var(--accent, #e11148)",
    willChange: "transform, opacity",
  });

  const icon = sourceEl.querySelector("svg")?.cloneNode(true);
  if (icon) {
    icon.setAttribute("width", "100%");
    icon.setAttribute("height", "100%");
    icon.style.fill = "currentColor";
    icon.style.display = "block";
    heart.appendChild(icon);
  }
  return heart;
}

function bounce(target) {
  const timing = { duration: LANDING_DURATION_MS, easing: "ease-out" };
  target.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.28)" },
      { transform: "scale(0.92)" },
      { transform: "scale(1)" },
    ],
    timing
  );
  // Nav buttons pin `color` with !important, so tint the icon itself.
  const icon = target.querySelector("svg");
  icon?.animate(
    [
      { color: "var(--accent, #e11148)", fill: "var(--accent, #e11148)" },
      { color: "var(--accent, #e11148)", fill: "transparent" },
    ],
    timing
  );
}

/**
 * Animate a heart from `sourceEl` to the nav favorites control.
 * No-op on the server, without Web Animations, under reduced motion, or when
 * no target is visible.
 */
export function flyToFavorites(sourceEl) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!sourceEl || prefersReducedMotion(window)) return;
  if (typeof sourceEl.animate !== "function") return;

  const target = resolveFlightTarget(document);
  if (!target) return;

  const from = rectCenter(sourceEl.getBoundingClientRect());
  const to = rectCenter(target.getBoundingClientRect());
  const heart = buildHeart(document, sourceEl);
  document.body.appendChild(heart);

  const flight = heart.animate(computeFlightKeyframes(from, to), {
    duration: FLIGHT_DURATION_MS,
    easing: "linear",
    fill: "forwards",
  });

  const finish = () => {
    heart.remove();
    if (target.isConnected) bounce(target);
  };
  flight.onfinish = finish;
  flight.oncancel = () => heart.remove();
}
