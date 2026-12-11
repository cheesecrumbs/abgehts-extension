/**
 * Public entry point of the emoji core. Pure string logic that runs in
 * node and in any browser (Firefox, Chrome, Safari).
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
 * Compiles the mappings once and returns a fast text → text function.
 * @param {Mappings} mappings
 * @param {EmojifyOptions} [options]
 * @returns {(text: string) => string}
 */
export function createEmojifier(mappings, options = {}) {
  const matcher = compileMatcher(mappings, options);
  if (!matcher) return identity;
  return (text) => emojify(text, matcher);
}
