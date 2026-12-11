/**
 * Applies a compiled matcher to a string in a single pass, so emitted
 * emojis are never matched again. Pure: no DOM, no browser APIs.
 */

import { lookupEmoji } from "./compile-matcher.js";

/** @typedef {import("./compile-matcher.js").Matcher} Matcher */

const ZWNJ = "\u200C";
const REGIONAL_INDICATOR_FIRST = 0x1f1e6;
const REGIONAL_INDICATOR_LAST = 0x1f1ff;

/**
 * @param {string} emoji
 * @returns {boolean}
 */
function isRegionalIndicator(emoji) {
  const codePoint = emoji.codePointAt(0) ?? 0;
  return (
    emoji.length === 2 &&
    codePoint >= REGIONAL_INDICATOR_FIRST &&
    codePoint <= REGIONAL_INDICATOR_LAST
  );
}

/**
 * Replacer that separates adjacent regional indicators with ZWNJ so two
 * letters never fuse into a flag. Holds per-call state; make one per string.
 * @param {Matcher} matcher
 * @returns {(match: string, offset: number) => string}
 */
function createReplacer(matcher) {
  let previousEnd = -1;
  let previousWasIndicator = false;
  return (match, offset) => {
    const emoji = lookupEmoji(matcher.lookup, match) ?? match;
    const isIndicator = isRegionalIndicator(emoji);
    const needsJoiner = isIndicator && previousWasIndicator && offset === previousEnd;
    previousEnd = offset + match.length;
    previousWasIndicator = isIndicator;
    return needsJoiner ? ZWNJ + emoji : emoji;
  };
}

/**
 * @param {string} text
 * @param {Matcher} matcher
 * @returns {string} the input itself when nothing matches
 */
export function emojify(text, matcher) {
  if (text === "") return text;
  return text.replace(matcher.regex, createReplacer(matcher));
}
