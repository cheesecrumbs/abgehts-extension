// A page that keeps rewriting a node we convert (e.g. reverting it) would
// otherwise fight us forever; after this many writes we leave the node alone.
const MAX_WRITES_PER_NODE = 10;

/**
 * Applies transform to text nodes in place (nodeValue only; nodes are never
 * split or replaced). Remembers the last value seen per node so our own
 * output is never transformed again, and caps how often one node is rewritten.
 * Also remembers what each written node held before our write, so restore()
 * can put the page's text back.
 * @param {(text: string) => string} transform
 * @returns {{ write: (node: Text) => void, restore: () => void }}
 */
export function createTextNodeWriter(transform) {
  /** @type {WeakMap<Text, { value: string, writes: number }>} */
  let settled = new WeakMap();
  // Strong references on purpose: restore() has to visit every node we wrote.
  /** @type {Map<Text, { original: string, written: string }>} */
  let touched = new Map();

  /** @param {Text} node */
  function write(node) {
    const current = node.nodeValue ?? '';
    const state = settled.get(node) ?? { value: null, writes: 0 };
    if (state.value === current || state.writes >= MAX_WRITES_PER_NODE) return;
    const next = transform(current);
    if (next !== current) {
      // The first write keeps the page's original text. If the page changed
      // the node since our last write, its new text becomes the original, so
      // restore() brings back what the page last showed, not stale text.
      const entry = touched.get(node);
      const original = entry && entry.written === current ? entry.original : current;
      touched.set(node, { original, written: next });
      node.nodeValue = next;
      state.writes++;
    }
    state.value = next;
    settled.set(node, state);
  }

  /**
   * Puts the original text back into every node we wrote, unless the page has
   * changed that node since our last write (then its text is left as it is).
   * Clears all state, so the writer starts fresh afterwards.
   */
  function restore() {
    for (const [node, { original, written }] of touched) {
      if (node.nodeValue === written) node.nodeValue = original;
    }
    touched = new Map();
    settled = new WeakMap();
  }

  return { write, restore };
}
