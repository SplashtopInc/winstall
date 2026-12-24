// Fixed illustration text for the one-off layouts. Kept out of JSX so the
// Node tests can check it against each ad's copy (see test/homeBannerAd.test.js).

/** hereThere: where "you" are (night side) and where "your PC" is (day side). */
export const HERE_THERE_PLACES = {
  here: { city: "Tokyo", time: "23:40" },
  there: { city: "Austin", time: "08:40" },
};

/** fpsHud: stats listed beside the streamed desktop. */
export const FPS_HUD_STATS = [
  { value: "4K", label: "resolution" },
  { value: "60fps", label: "up to" },
  { value: "4:4:4", label: "color" },
];

/** billCut: text on the stamp that lands on the cut bill. */
export const BILL_CUT_STAMP = { top: "Guaranteed", value: "50%", bottom: "cheaper" };

/**
 * Split a title on "\n" into lines; the layouts that use it highlight the
 * last line when there is more than one.
 */
export function titleLines(title) {
  return typeof title === "string" ? title.split("\n") : [];
}
