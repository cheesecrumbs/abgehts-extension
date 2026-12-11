import { isInsideSkipped, isSkippedElement } from './skip-rules.js';

// NodeFilter constants (fixed by the DOM spec), inlined so the module does not
// depend on a NodeFilter global.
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
 * TreeWalker filter: prune skip zones, visit everything else. Filtering out
 * elements and whitespace happens in the generator instead, so every visited
 * node returns control to the caller and its time budget covers the whole walk.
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
 * Lazily walks root, yielding each transformable text node and null for every
 * other visited node. The nulls let runInChunks check its budget even on long
 * stretches without text (empty table cells, whitespace-only markup).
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
 * Eager variant of iterateTextNodes, without the nulls.
 * @param {Element} root
 * @returns {Text[]}
 */
export function collectTextNodes(root) {
  return [...iterateTextNodes(root)].filter((node) => node !== null);
}
