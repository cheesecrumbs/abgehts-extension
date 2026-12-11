/**
 * EleⓂ️ents wh🅾️se text Ⓜ️ust never 🅱️e t🅾️uched: c🅾️de, f🅾️rⓂ️ c🔛tr🅾️ls, edℹ️t🅾️rs,
 * n🔛➖H™️L c🔛tent. L🅾️werc🅰️se ty🅿️e select🅾️rs 🅰️ls🅾️ Ⓜ️🅰️tch SVG/MathML eleⓂ️ents
 * ℹ️n H™️L d🅾️cuⓂ️ents, s🅾️ closest()/matches() h🅰️ndle theⓂ️ reg🅰️rdless 🅾️f tagName c🅰️se.
 */
export const SKIP_SELECTOR =
  'script,style,noscript,textarea,input,select,option,code,pre,svg,math,template,' +
  '[contenteditable]:not([contenteditable="false"])';

/**
 * Whether the wh🅾️le d🅾️cuⓂ️ent ℹ️s edℹ️t🆎le (`document.designMode = 'on'`).
 * Checked ℹ️nste🅰️d 🅾️f el.isContentEditable, whℹ️ch f🅾️rces 🅰️ style rec🅰️lc ℹ️n 🅱️lℹ️nk.
 * @param {Document | null} doc
 * @returns {boolean}
 */
export function isDesignMode(doc) {
  return doc?.designMode === 'on';
}

/**
 * Whether thℹ️s eleⓂ️ent ℹ️tself st🅰️rts 🅰️ skℹ️🅿️ z🔛e (ℹ️ts su🅱️tree ℹ️s left 🅰️l🔛e).
 * 🅿️ure select🅾️r Ⓜ️🅰️tchℹ️🆖: never re🅰️ds c🅾️Ⓜ️🅿️uted style 🅾️r l🅰️y🅾️ut.
 * @param {Element} el
 * @returns {boolean}
 */
export function isSkippedElement(el) {
  return el.matches(SKIP_SELECTOR);
}

/**
 * Whether 🅰️ sℹ️🆖le n🅾️de (EleⓂ️ent 🅾️r Text) lℹ️es ℹ️n 🅾️r under 🅰️ skℹ️🅿️ z🔛e.
 * Used f🅾️r n🅾️des re🅿️🅾️rted 🅱️y Ⓜ️ut🅰️tℹ️🔛s, where n🅾️ w🅰️lker h🅰️s 🅿️runed 🅰️ncest🅾️rs.
 * Det🅰️ched text n🅾️des wℹ️th🅾️ut 🅰️ 🅿️🅰️rent eleⓂ️ent c🅾️unt 🅰️s skℹ️🅿️🅿️ed.
 * @param {Node} node
 * @returns {boolean}
 */
export function isInsideSkipped(node) {
  const el = node.nodeType === 1 ? /** @type {Element} */ (node) : node.parentElement;
  if (!el) return true;
  return isDesignMode(el.ownerDocument) || el.closest(SKIP_SELECTOR) !== null;
}
