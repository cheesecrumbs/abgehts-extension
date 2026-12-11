/**
 * Gives the browser a chance to handle input and paint.
 * @returns {Promise<void>}
 */
export function yieldToMain() {
  const scheduler = /** @type {any} */ (globalThis).scheduler;
  if (scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Calls fn for each item, yielding to the main thread whenever budgetMs of
 * continuous work has been used. Stops early when signal is aborted.
 * Items may be any iterable, including a lazy generator. null items are not
 * passed to fn but still count toward the budget, so a generator can hand
 * back control during work that produces nothing.
 * @template T
 * @param {Iterable<T | null>} items
 * @param {(item: T) => void} fn
 * @param {{ budgetMs?: number, signal?: AbortSignal }} [options]
 * @returns {Promise<void>}
 */
export async function runInChunks(items, fn, { budgetMs = 8, signal } = {}) {
  let deadline = performance.now() + budgetMs;
  for (const item of items) {
    if (signal?.aborted) return;
    if (item !== null) fn(item);
    if (performance.now() >= deadline) {
      await yieldToMain();
      deadline = performance.now() + budgetMs;
    }
  }
}
