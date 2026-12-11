/**
 * Cross-browser WebExtension API handle. Firefox exposes `browser`,
 * Chrome exposes `chrome` (MV3 APIs there return promises too).
 */
export const api = globalThis.browser ?? globalThis.chrome;
