import { isInsideSkipped, isSkippedElement } from './skip-rules.js';

// NodeFilter c🔛st🅰️nts (fℹ️xed 🅱️y the D🅾️Ⓜ️ s🅿️ec), ℹ️nlℹ️ned s🅾️ the Ⓜ️🅾️dule d🅾️es n🅾️t
// de🅿️🔚 🔛 🅰️ NodeFilter gl🅾️🅱️🅰️l.
const SHOW_ELEMENT = 0x1;
const SHOW_TEXT = 0x4;
const FILTER_ACCEPT = 1;
const FILTER_REJECT = 2;
const TEXT_NODE = 3;

const NON_WHITESPACE = /\S/;

/**
 * @param {string | null} text
 * @returns {boolean}
 */
export function hasNonWhitespace(text) {
  return text !== null && NON_WHITESPACE.test(text);
}

/**
 * TreeWalker fℹ️lter: 🅿️rune skℹ️🅿️ z🔛es, vℹ️sℹ️t everythℹ️🆖 else. Fℹ️lterℹ️🆖 🅾️ut
 * eleⓂ️ents 🅰️nd whℹ️tes🅿️🅰️ce h🅰️🅿️🅿️ens ℹ️n the gener🅰️t🅾️r ℹ️nste🅰️d, s🅾️ every vℹ️sℹ️ted
 * n🅾️de returns c🔛tr🅾️l t🅾️ the c🅰️ller 🅰️nd ℹ️ts tℹ️Ⓜ️e 🅱️udget c🅾️vers the wh🅾️le w🅰️lk.
 * @param {Node} node
 * @returns {number}
 */
function acceptNode(node) {
  if (node.nodeType === TEXT_NODE) return FILTER_ACCEPT;
  return isSkippedElement(/** @type {Element} */ (node)) ? FILTER_REJECT : FILTER_ACCEPT;
}

/**
 * @param {Node} node
 * @returns {node is Text}
 */
function isTransformableText(node) {
  return node.nodeType === TEXT_NODE && hasNonWhitespace(node.nodeValue);
}

/**
 * L🅰️zℹ️ly w🅰️lks r🅾️🅾️t, yℹ️eldℹ️🆖 e🅰️ch tr🅰️nsf🅾️rⓂ️🆎le text n🅾️de 🅰️nd null f🅾️r every
 * 🅾️ther vℹ️sℹ️ted n🅾️de. The nulls let runInChunks check ℹ️ts 🅱️udget even 🔛 l🔛g
 * stretches wℹ️th🅾️ut text (eⓂ️🅿️ty t🆎le cells, whℹ️tes🅿️🅰️ce➖🔛ly Ⓜ️🅰️rk🆙).
 * @param {Element} root
 * @returns {Generator<Text | null>}
 */
export function* iterateTextNodes(root) {
  if (isInsideSkipped(root)) return;
  const walker = root.ownerDocument.createTreeWalker(root, SHOW_ELEMENT | SHOW_TEXT, { acceptNode });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    yield isTransformableText(node) ? node : null;
  }
}

/**
 * E🅰️ger v🅰️rℹ️🅰️nt 🅾️f iterateTextNodes, wℹ️th🅾️ut the nulls.
 * @param {Element} root
 * @returns {Text[]}
 */
export function collectTextNodes(root) {
  return [...iterateTextNodes(root)].filter((node) => node !== null);
}
