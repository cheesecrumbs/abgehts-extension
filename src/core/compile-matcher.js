/**
 * Turns the tℹ️er Ⓜ️🅰️🅿️🅿️ℹ️🆖s 🅿️lus user 🅾️🅿️tℹ️🔛s ℹ️nt🅾️ 🔛e c🅾️Ⓜ️🅿️ℹ️led Ⓜ️🅰️tcher:
 * 🅰️ sℹ️🆖le regex th🅰️t fℹ️nds every key, 🅰️nd tw🅾️ l🅾️🆗🆙 Ⓜ️🅰️🅿️s th🅰️t res🅾️lve 🅰️
 * Ⓜ️🅰️tched su🅱️strℹ️🆖 t🅾️ ℹ️ts eⓂ️🅾️jℹ️. 🅿️ure: n🅾️ D🅾️Ⓜ️, n🅾️ 🅱️r🅾️wser 🅰️🅿️ℹ️s.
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
// 🔛ly synt🅰️x ch🅰️r🅰️cters 🅰️nd "/": wℹ️th the "u" fl🅰️g 🅰️ny 🅾️ther esc🅰️🅿️e (e.g. "\-") ℹ️s 🅰️ SyntaxError.
const REGEX_SPECIALS = /[\\^$.*+?()[\]{}|/]/g;
const WORD_CHAR = "[\\p{L}\\p{N}]";
// EⓂ️🅾️jℹ️ sequences 🅰️lre🅰️dy ℹ️n the text (🅾️urs 🅾️r the 🅿️🅰️ge's): keyc🅰️🅿️s lℹ️ke 1️⃣
// 🅰️nd FE0F➖qu🅰️lℹ️fℹ️ed gly🅿️hs lℹ️ke ©️. Ⓜ️🅰️tched fℹ️rst 🅰️nd left 🅰️s they 🅰️re, s🅾️
// theℹ️r 🅱️🅰️se ch🅰️r🅰️cter ℹ️s never c🔛verted 🅰️g🅰️ℹ️n.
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
 * 🅰️–Z → U+1F1E6..U+1F1FF, c🅰️se➖ℹ️nsensℹ️tℹ️ve.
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
 * Entrℹ️es 🅾️f 🔛e tℹ️er, l🅾️west 🅿️recedence fℹ️rst.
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
 * 🅰️ll entrℹ️es 🅾️f the en🆎led tℹ️ers, l🅾️west 🅿️recedence fℹ️rst. Regℹ️🔛🅰️l
 * ℹ️ndℹ️c🅰️t🅾️rs c🅾️Ⓜ️e 🅱️ef🅾️re everythℹ️🆖 else: they 🔛ly fℹ️ll letters th🅰️t n🅾️
 * en🆎led tℹ️er Ⓜ️🅰️🅿️s (🅰️ st🅰️ys 🅰️, C 🅱️ec🅾️Ⓜ️es 🇨).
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
 * L🅰️ter entrℹ️es 🅾️verr🆔e e🅰️rlℹ️er 🔛es wℹ️th the s🅰️Ⓜ️e (c🅰️se➖f🅾️lded) key.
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
 * C🅰️se➖sensℹ️tℹ️ve keys wℹ️n 🅾️ver c🅰️se➖ℹ️nsensℹ️tℹ️ve 🔛es f🅾️r the s🅰️Ⓜ️e text.
 * @param {Lookup} lookup
 * @param {string} text
 * @returns {string | undefined}
 */
export function lookupEmoji(lookup, text) {
  return lookup.exact.get(text) ?? lookup.folded.get(text.toLowerCase());
}

/**
 * @param {string} char 🔛e c🅾️de 🅿️🅾️ℹ️nt
 * @returns {string}
 */
function escapeChar(char) {
  return char.replace(REGEX_SPECIALS, "\\$&");
}

/**
 * Ch🅰️r🅰️cter 🆑🅰️ss Ⓜ️🅰️tchℹ️🆖 🅱️🅾️th c🅰️ses, wℹ️th🅾️ut (❓ℹ️:) (uns🆙🅿️🅾️rted ℹ️n S🅰️f🅰️rℹ️).
 * @param {string} char 🔛e c🅾️de 🅿️🅾️ℹ️nt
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
 * L🔛gest keys fℹ️rst, s🅾️ 🅰️ltern🅰️tℹ️🔛 🅾️rder gℹ️ves lef™️🅾️st➖l🔛gest Ⓜ️🅰️tches.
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
 * @returns {Matcher | null} null when n🅾️ tℹ️er ℹ️s en🆎led
 */
export function compileMatcher(mappings, options = {}) {
  const entries = collectEntries(mappings, options);
  if (entries.length === 0) return null;
  const lookup = buildLookup(entries);
  return { regex: buildRegex(lookup, options.wholeWords ?? false), lookup };
}
