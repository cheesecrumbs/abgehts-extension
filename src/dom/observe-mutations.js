import { hasNonWhitespace, iterateTextNodes } from './collect-text-nodes.js';
import { runInChunks, yieldToMain } from './run-in-chunks.js';
import { isInsideSkipped } from './skip-rules.js';

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

/**
 * Yℹ️elds the text n🅾️des t🅾️ wrℹ️te f🅾️r 🔛e 🅿️🔚ℹ️🆖 n🅾️de (Text 🅾️r EleⓂ️ent), 🅰️nd
 * null f🅾️r vℹ️sℹ️ted n🅾️des wℹ️th n🅾️thℹ️🆖 t🅾️ wrℹ️te (see iterateTextNodes).
 * @param {Node} node
 * @returns {Iterable<Text | null>}
 */
function* textNodesOf(node) {
  if (!node.isConnected) return;
  if (node.nodeType === TEXT_NODE) {
    const writable = hasNonWhitespace(node.nodeValue) && !isInsideSkipped(node);
    yield writable ? /** @type {Text} */ (node) : null;
  } else if (node.nodeType === ELEMENT_NODE) {
    yield* iterateTextNodes(/** @type {Element} */ (node));
  }
}

/**
 * Ex🅿️🅰️nds 🅿️🔚ℹ️🆖 n🅾️des ℹ️nt🅾️ unℹ️que text n🅾️des (🅰️n eleⓂ️ent 🅰️nd ℹ️ts chℹ️ld Ⓜ️🅰️y
 * 🅱️🅾️th h🅰️ve 🅱️een 🅰️dded); d🆙lℹ️c🅰️tes 🅱️ec🅾️Ⓜ️e null.
 * @param {Iterable<Node>} nodes
 * @returns {Generator<Text | null>}
 */
function* uniqueTextNodes(nodes) {
  const seen = new Set();
  for (const node of nodes) {
    for (const text of textNodesOf(node)) {
      const isNew = text !== null && !seen.has(text);
      if (isNew) seen.add(text);
      yield isNew ? text : null;
    }
  }
}

/**
 * 🅰️dds the n🅾️des 🅰️ 🅱️🅰️tch 🅾️f Ⓜ️ut🅰️tℹ️🔛 rec🅾️rds t🅾️uched t🅾️ 🅿️🔚ℹ️🆖. O(records).
 * @param {MutationRecord[]} records
 * @param {Set<Node>} pending
 */
function collectRecords(records, pending) {
  for (const record of records) {
    if (record.type === 'characterData') pending.add(record.target);
    else for (const node of record.addedNodes) pending.add(node);
  }
}

/**
 * W🅰️tches r🅾️🅾️t f🅾️r added/changed text 🅰️nd 🅿️🅰️sses ℹ️t t🅾️ wrℹ️te, 🅱️🅰️tched ℹ️nt🅾️
 * 🔛e chunked flush 🅰️t 🅰️ tℹ️Ⓜ️e. Dℹ️sc🔛nects when sℹ️gn🅰️l 🆎🅾️rts.
 * @param {Element} root
 * @param {(node: Text) => void} write
 * @param {{ budgetMs?: number, signal: AbortSignal }} options
 */
export function observeMutations(root, write, { budgetMs, signal }) {
  /** @type {Set<Node>} */
  let pending = new Set();
  let flushing = false;

  // The fℹ️rst 🅱️🅰️tch runs 🅰️s 🅰️ Ⓜ️ℹ️cr🅾️t🅰️sk, 🅱️ef🅾️re the next 🅿️🅰️ℹ️nt, s🅾️ 🆕 text
  // never fl🅰️shes unc🔛verted. L🅰️ter 🅱️🅰️tches (🅾️ften c🅰️used 🅱️y the 🅿️🅰️ge re🅰️ctℹ️🆖
  // t🅾️ 🅾️ur wrℹ️tes) w🅰️ℹ️t f🅾️r 🅰️ t🅰️sk, s🅾️ 🅰️ wrℹ️te w🅰️r wℹ️th the 🅿️🅰️ge c🅰️n't st🅰️rve
  // ℹ️n🅿️ut 🅰️nd r🔚erℹ️🆖.
  async function flush() {
    for (let first = true; pending.size > 0 && !signal.aborted; first = false) {
      if (!first) await yieldToMain();
      const batch = pending;
      pending = new Set();
      await runInChunks(uniqueTextNodes(batch), write, { budgetMs, signal });
    }
    flushing = false;
  }

  function scheduleFlush() {
    if (flushing || pending.size === 0) return;
    flushing = true;
    queueMicrotask(flush);
  }

  const observer = new globalThis.MutationObserver((records) => {
    collectRecords(records, pending);
    scheduleFlush();
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    pending.clear();
  }, { once: true });
}
