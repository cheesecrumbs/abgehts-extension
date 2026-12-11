/**
 * Elements whose text must never be touched: code, form controls, editors,
 * non-HTML content. Lowercase type selectors also match SVG/MathML elements
 * in HTML documents, so closest()/matches() handle them regardless of tagName case.
 */
export const SKIP_SELECTOR =
  'script,style,noscript,textarea,input,select,option,code,pre,svg,math,template,' +
  '[contenteditable]:not([contenteditable="false"])';

/**
 * Whether the whole document is editable (document.designMode = 'on').
 * Checked instead of el.isContentEditable, which forces a style recalc in Blink.
 * @param {Document | null} doc
 * @returns {boolean}
 */
export function isDesignMode(doc) {
  return doc?.designMode === 'on';
}

/**
 * Whether this element itself starts a skip zone (its subtree is left alone).
 * Pure selector matching: never reads computed style or layout.
 * @param {Element} el
 * @returns {boolean}
 */
export function isSkippedElement(el) {
  return el.matches(SKIP_SELECTOR);
}

/**
 * Whether a single node (Element or Text) lies in or under a skip zone.
 * Used for nodes reported by mutations, where no walker has pruned ancestors.
 * Detached text nodes without a parent element count as skipped.
 * @param {Node} node
 * @returns {boolean}
 */
export function isInsideSkipped(node) {
  const el = node.nodeType === 1 ? /** @type {Element} */ (node) : node.parentElement;
  if (!el) return true;
  return isDesignMode(el.ownerDocument) || el.closest(SKIP_SELECTOR) !== null;
}
