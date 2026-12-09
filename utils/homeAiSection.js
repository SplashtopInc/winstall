/** Apps read from the ai shelf for the homepage section: 1 featured + 6 listed. */
export const AI_SECTION_LIMIT = 7;

/**
 * Split the ai shelf (API order) into the featured app and the listed apps.
 * @param {Array<object>} apps
 * @returns {{ featured: object | null, others: Array<object> }}
 */
export function splitAiShowcase(apps) {
  if (!Array.isArray(apps) || apps.length === 0) {
    return { featured: null, others: [] };
  }

  return {
    featured: apps[0],
    others: apps.slice(1, AI_SECTION_LIMIT),
  };
}

/**
 * Add or remove an app from the install selection, matching Trending Apps.
 * @param {Array<object>} selectedApps
 * @param {object} app
 * @returns {Array<object>}
 */
export function toggleSelectedApp(selectedApps, app) {
  const current = Array.isArray(selectedApps) ? selectedApps : [];
  const isSelected = current.some((item) => item._id === app._id);

  if (isSelected) {
    return current.filter((item) => item._id !== app._id);
  }

  return [
    ...current,
    {
      ...app,
      selectedVersion: app.selectedVersion || app.latestVersion,
    },
  ];
}
