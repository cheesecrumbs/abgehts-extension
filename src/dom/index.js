import { iterateTextNodes } from './collect-text-nodes.js';
import { observeMutations } from './observe-mutations.js';
import { runInChunks } from './run-in-chunks.js';
import { createTextNodeWriter } from './text-node-writer.js';

export { SKIP_SELECTOR } from './skip-rules.js';

/**
 * Applies transform to every eligible text node under root, then keeps doing
 * so for text added or changed later. Work is chunked so it never blocks the
 * main thread for more than about chunkBudgetMs at a time.
 *
 * - stop() halts all further work and leaves converted text as it is.
 * - revert() stops the same way, then puts the original text back into every
 *   node we converted, except nodes the page has changed since.
 * @param {Element} root Usually document.body.
 * @param {(text: string) => string} transform Pure function; called only when text changed.
 * @param {{ chunkBudgetMs?: number }} [options]
 * @returns {{ done: Promise<void>, stop: () => void, revert: () => void }}
 */
export function startTextTransformer(root, transform, options = {}) {
  const { chunkBudgetMs = 8 } = options;
  const controller = new AbortController();
  const { write, restore } = createTextNodeWriter(transform);
  const chunkOptions = { budgetMs: chunkBudgetMs, signal: controller.signal };

  // Observe first so nothing added during the initial pass is missed.
  observeMutations(root, write, chunkOptions);
  const done = runInChunks(iterateTextNodes(root), write, chunkOptions);

  const stop = () => controller.abort();
  // Abort first: the observer disconnects and pending chunks stop, so our
  // restoring writes are neither observed nor converted again.
  const revert = () => {
    stop();
    restore();
  };

  return { done, stop, revert };
}
