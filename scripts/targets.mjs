/**
 * Browser targets the extension is built for. Each target shares the same
 * source code and base manifest; only the esbuild target, the manifest
 * overlay and the web-ext run target differ.
 */
export const TARGETS = Object.freeze({
  firefox: Object.freeze({
    esbuildTarget: "firefox140",
    overlay: "manifest.firefox.json",
    webExtTarget: "firefox-desktop"
  }),
  chrome: Object.freeze({
    esbuildTarget: "chrome109",
    overlay: "manifest.chrome.json",
    webExtTarget: "chromium"
  })
});

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {unknown}
 */
function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue);
  if (isPlainObject(value)) return mergeManifest({}, value);
  return value;
}

/**
 * Deep-merges a browser-specific manifest overlay into the shared base.
 * Plain objects merge recursively; arrays and scalars from the overlay
 * replace those in the base. Neither input is mutated.
 *
 * @param {Record<string, unknown>} base
 * @param {Record<string, unknown>} overlay
 * @returns {Record<string, unknown>}
 */
export function mergeManifest(base, overlay) {
  const result = {};
  for (const [key, value] of Object.entries(base)) {
    result[key] = cloneValue(value);
  }
  for (const [key, value] of Object.entries(overlay)) {
    result[key] = isPlainObject(value) && isPlainObject(result[key])
      ? mergeManifest(result[key], value)
      : cloneValue(value);
  }
  return result;
}
