/**
 * Gℹ️ves the 🅱️r🅾️wser 🅰️ ch🅰️nce t🅾️ h🅰️ndle ℹ️n🅿️ut 🅰️nd 🅿️🅰️ℹ️nt.
 * @returns {Promise<void>}
 */
export function yieldToMain() {
  const scheduler = /** @type {any} */ (globalThis).scheduler;
  if (scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * C🅰️lls fn f🅾️r e🅰️ch ℹ️teⓂ️, yℹ️eldℹ️🆖 t🅾️ the Ⓜ️🅰️ℹ️n thre🅰️d whenever budgetMs 🅾️f
 * c🔛tℹ️nu🅾️us w🅾️rk h🅰️s 🅱️een used. S🔝s e🅰️rly when sℹ️gn🅰️l ℹ️s 🆎🅾️rted.
 * ℹ️teⓂ️s Ⓜ️🅰️y 🅱️e 🅰️ny ℹ️ter🆎le, ℹ️n🆑udℹ️🆖 🅰️ l🅰️zy gener🅰️t🅾️r. null ℹ️teⓂ️s 🅰️re n🅾️t
 * 🅿️🅰️ssed t🅾️ fn 🅱️ut stℹ️ll c🅾️unt t🅾️w🅰️rd the 🅱️udget, s🅾️ 🅰️ gener🅰️t🅾️r c🅰️n h🅰️nd
 * 🔙 c🔛tr🅾️l durℹ️🆖 w🅾️rk th🅰️t 🅿️r🅾️duces n🅾️thℹ️🆖.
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
