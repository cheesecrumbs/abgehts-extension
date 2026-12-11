/**
 * 🅰️🅿️🅿️lℹ️es 🅰️ c🅾️Ⓜ️🅿️ℹ️led Ⓜ️🅰️tcher t🅾️ 🅰️ strℹ️🆖 ℹ️n 🅰️ sℹ️🆖le 🅿️🅰️ss, s🅾️ eⓂ️ℹ️tted
 * eⓂ️🅾️jℹ️s 🅰️re never Ⓜ️🅰️tched 🅰️g🅰️ℹ️n. 🅿️ure: n🅾️ D🅾️Ⓜ️, n🅾️ 🅱️r🅾️wser 🅰️🅿️ℹ️s.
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
 * Re🅿️l🅰️cer th🅰️t se🅿️🅰️r🅰️tes 🅰️dj🅰️cent regℹ️🔛🅰️l ℹ️ndℹ️c🅰️t🅾️rs wℹ️th ZWNJ s🅾️ tw🅾️
 * letters never fuse ℹ️nt🅾️ 🅰️ fl🅰️g. H🅾️lds 🅿️er➖c🅰️ll st🅰️te; Ⓜ️🅰️ke 🔛e 🅿️er strℹ️🆖.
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
 * @returns {string} the ℹ️n🅿️ut ℹ️tself when n🅾️thℹ️🆖 Ⓜ️🅰️tches
 */
export function emojify(text, matcher) {
  if (text === "") return text;
  return text.replace(matcher.regex, createReplacer(matcher));
}
