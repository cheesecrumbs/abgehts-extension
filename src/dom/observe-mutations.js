import { hasNonWhitespace, iterateTextNodes } from './collect-text-nodes.js';
import { runInChunks, yieldToMain } from './run-in-chunks.js';
import { isInsideSkipped } from './skip-rules.js';

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

/**
 * Yields the text nodes to write for one pending node (Text or Element), and
 * null for visited nodes with nothing to write (see iterateTextNodes).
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
 * Expands pending nodes into unique text nodes (an element and its child may
 * both have been added); duplicates become null.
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
 * Adds the nodes a batch of mutation records touched to pending. O(records).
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
 * Watches root for added/changed text and passes it to write, batched into
 * one chunked flush at a time. Disconnects when signal aborts.
 * @param {Element} root
 * @param {(node: Text) => void} write
 * @param {{ budgetMs?: number, signal: AbortSignal }} options
 */
export function observeMutations(root, write, { budgetMs, signal }) {
  /** @type {Set<Node>} */
  let pending = new Set();
  let flushing = false;

  // The first batch runs as a microtask, before the next paint, so new text
  // never flashes unconverted. Later batches (often caused by the page reacting
  // to our writes) wait for a task, so a write war with the page can't starve
  // input and rendering.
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
