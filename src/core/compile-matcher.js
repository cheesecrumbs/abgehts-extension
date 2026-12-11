/**
 * Turns the tier mappings plus user options into one compiled matcher:
 * a single regex that finds every key, and two lookup maps that resolve a
 * matched substring to its emoji. Pure: no DOM, no browser APIs.
 */

/**
 * @typedef {{ key: string, emoji: string, caseSensitive: boolean }} Entry
 * @typedef {{
 *   label?: string,
 *   defaultEnabled: boolean,
 *   caseSensitive: boolean,
 *   entries: Record<string, string>,
 *   caseSensitiveEntries?: Record<string, string>,
 *   regionalIndicators?: boolean
 * }} Tier
 * @typedef {{ tiers: Record<string, Tier> }} Mappings
 * @typedef {{ tiers?: Partial<Record<string, boolean>>, wholeWords?: boolean }} EmojifyOptions
 * @typedef {{ exact: Map<string, string>, folded: Map<string, string> }} Lookup
 * @typedef {{ regex: RegExp, lookup: Lookup }} Matcher
 */

const REGIONAL_INDICATOR_A = 0x1f1e6;
// Only syntax characters and "/": with the "u" flag any other escape (e.g. "\-") is a SyntaxError.
const REGEX_SPECIALS = /[\\^$.*+?()[\]{}|/]/g;
const WORD_CHAR = "[\\p{L}\\p{N}]";
// Emoji sequences already in the text (ours or the page's): keycaps like 1️⃣
// and FE0F-qualified glyphs like ©️. Matched first and left as they are, so
// their base character is never converted again.
const EXISTING_EMOJI_SEQUENCE = "[^\\uFE0F\\u20E3]\\uFE0F?\\u20E3|[^\\uFE0F\\u20E3]\\uFE0F";

/**
 * @param {Tier} tier
 * @param {string} tierId
 * @param {EmojifyOptions} options
 * @returns {boolean}
 */
function isTierEnabled(tier, tierId, options) {
  return options.tiers?.[tierId] ?? tier.defaultEnabled;
}

/**
 * A–Z → U+1F1E6..U+1F1FF, case-insensitive.
 * @returns {Entry[]}
 */
function regionalIndicatorEntries() {
  const entries = [];
  for (let i = 0; i < 26; i++) {
    const key = String.fromCharCode(65 + i);
    const emoji = String.fromCodePoint(REGIONAL_INDICATOR_A + i);
    entries.push({ key, emoji, caseSensitive: false });
  }
  return entries;
}

/**
 * @param {Record<string, string>} record
 * @param {boolean} caseSensitive
 * @returns {Entry[]}
 */
function toEntries(record, caseSensitive) {
  return Object.entries(record).map(([key, emoji]) => ({ key, emoji, caseSensitive }));
}

/**
 * Entries of one tier, lowest precedence first.
 * @param {Tier} tier
 * @returns {Entry[]}
 */
function tierEntries(tier) {
  return [
    ...toEntries(tier.entries, tier.caseSensitive),
    ...toEntries(tier.caseSensitiveEntries ?? {}, true)
  ];
}

/**
 * All entries of the enabled tiers, lowest precedence first. Regional
 * indicators come before everything else: they only fill letters that no
 * enabled tier maps (A stays 🅰️, C becomes 🇨).
 * @param {Mappings} mappings
 * @param {EmojifyOptions} options
 * @returns {Entry[]}
 */
export function collectEntries(mappings, options = {}) {
  const enabled = Object.entries(mappings.tiers)
    .filter(([id, tier]) => isTierEnabled(tier, id, options))
    .map(([, tier]) => tier);
  const fillers = enabled.some((tier) => tier.regionalIndicators) ? regionalIndicatorEntries() : [];
  return [...fillers, ...enabled.flatMap(tierEntries)];
}

/**
 * Later entries override earlier ones with the same (case-folded) key.
 * @param {Entry[]} entries
 * @returns {Lookup}
 */
export function buildLookup(entries) {
  const exact = new Map();
  const folded = new Map();
  for (const { key, emoji, caseSensitive } of entries) {
    if (caseSensitive) exact.set(key, emoji);
    else folded.set(key.toLowerCase(), emoji);
  }
  return { exact, folded };
}

/**
 * Case-sensitive keys win over case-insensitive ones for the same text.
 * @param {Lookup} lookup
 * @param {string} text
 * @returns {string | undefined}
 */
export function lookupEmoji(lookup, text) {
  return lookup.exact.get(text) ?? lookup.folded.get(text.toLowerCase());
}

/**
 * @param {string} char one code point
 * @returns {string}
 */
function escapeChar(char) {
  return char.replace(REGEX_SPECIALS, "\\$&");
}

/**
 * Character class matching both cases, without (?i:) (unsupported in Safari).
 * @param {string} char one code point
 * @returns {string}
 */
function caseInsensitiveChar(char) {
  const lower = char.toLowerCase();
  const upper = char.toUpperCase();
  const isSimple = lower !== upper && [...lower].length === 1 && [...upper].length === 1;
  return isSimple ? `[${lower}${upper}]` : escapeChar(char);
}

/**
 * @param {string} key
 * @param {boolean} caseSensitive
 * @returns {string}
 */
export function keyToPattern(key, caseSensitive) {
  const toPattern = caseSensitive ? escapeChar : caseInsensitiveChar;
  return [...key].map(toPattern).join("");
}

/**
 * Longest keys first, so alternation order gives leftmost-longest matches.
 * @param {{ key: string }} a
 * @param {{ key: string }} b
 * @returns {number}
 */
function byLengthDesc(a, b) {
  const diff = [...b.key].length - [...a.key].length;
  if (diff !== 0) return diff;
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

/**
 * @param {Lookup} lookup
 * @returns {{ key: string, caseSensitive: boolean }[]}
 */
function patternKeys(lookup) {
  return [
    ...[...lookup.exact.keys()].map((key) => ({ key, caseSensitive: true })),
    ...[...lookup.folded.keys()].map((key) => ({ key, caseSensitive: false }))
  ].sort(byLengthDesc);
}

/**
 * @param {Lookup} lookup
 * @param {boolean} wholeWords
 * @returns {RegExp}
 */
export function buildRegex(lookup, wholeWords) {
  const alternation = patternKeys(lookup)
    .map(({ key, caseSensitive }) => keyToPattern(key, caseSensitive))
    .join("|");
  const keys = wholeWords
    ? `(?<!${WORD_CHAR})(?:${alternation})(?!${WORD_CHAR})`
    : alternation;
  return new RegExp(`${EXISTING_EMOJI_SEQUENCE}|${keys}`, "gu");
}

/**
 * @param {Mappings} mappings
 * @param {EmojifyOptions} [options]
 * @returns {Matcher | null} null when no tier is enabled
 */
export function compileMatcher(mappings, options = {}) {
  const entries = collectEntries(mappings, options);
  if (entries.length === 0) return null;
  const lookup = buildLookup(entries);
  return { regex: buildRegex(lookup, options.wholeWords ?? false), lookup };
}
