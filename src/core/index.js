/**
 * 🅿️u🅱️lℹ️c entry 🅿️🅾️ℹ️nt 🅾️f the eⓂ️🅾️jℹ️ c🅾️re. 🅿️ure strℹ️🆖 l🅾️gℹ️c th🅰️t runs ℹ️n
 * n🅾️de 🅰️nd ℹ️n 🅰️ny 🅱️r🅾️wser (Fℹ️ref🅾️x, Chr🅾️Ⓜ️e, S🅰️f🅰️rℹ️).
 */

import { compileMatcher } from "./compile-matcher.js";
import { emojify } from "./emojify.js";

/** @typedef {import("./compile-matcher.js").Mappings} Mappings */
/** @typedef {import("./compile-matcher.js").EmojifyOptions} EmojifyOptions */

/**
 * @param {string} text
 * @returns {string}
 */
const identity = (text) => text;

/**
 * C🅾️Ⓜ️🅿️ℹ️les the Ⓜ️🅰️🅿️🅿️ℹ️🆖s 🔛ce 🅰️nd returns 🅰️ f🅰️st text → text functℹ️🔛.
 * @param {Mappings} mappings
 * @param {EmojifyOptions} [options]
 * @returns {(text: string) => string}
 */
export function createEmojifier(mappings, options = {}) {
  const matcher = compileMatcher(mappings, options);
  if (!matcher) return identity;
  return (text) => emojify(text, matcher);
}
