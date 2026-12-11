// A page that keeps rewriting a node we convert (e.g. reverting it) would
// otherwise fight us forever; after this many writes we leave the node alone.
const MAX_WRITES_PER_NODE = 10;

/**
 * Applies transform to text nodes in place (nodeValue only; nodes are never
 * split or replaced). Remembers the last value seen per node so our own
 * output is never transformed again, and caps how often one node is rewritten.
 * @param {(text: string) => string} transform
 * @returns {{ write: (node: Text) => void }}
 */
export function createTextNodeWriter(transform) {
  /** @type {WeakMap<Text, { value: string, writes: number }>} */
  const settled = new WeakMap();

  /** @param {Text} node */
  function write(node) {
    const current = node.nodeValue ?? '';
    const state = settled.get(node) ?? { value: null, writes: 0 };
    if (state.value === current || state.writes >= MAX_WRITES_PER_NODE) return;
    const next = transform(current);
    if (next !== current) {
      node.nodeValue = next;
      state.writes++;
    }
    state.value = next;
    settled.set(node, state);
  }

  return { write };
}
