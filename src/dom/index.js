import { iterateTextNodes } from './collect-text-nodes.js';
import { observeMutations } from './observe-mutations.js';
import { runInChunks } from './run-in-chunks.js';
import { createTextNodeWriter } from './text-node-writer.js';

export { SKIP_SELECTOR } from './skip-rules.js';

/**
 * 🅰️🅿️🅿️lℹ️es tr🅰️nsf🅾️rⓂ️ t🅾️ every elℹ️gℹ️🅱️le text n🅾️de under r🅾️🅾️t, then kee🅿️s d🅾️ℹ️🆖
 * s🅾️ f🅾️r text 🅰️dded 🅾️r ch🅰️🆖ed l🅰️ter. W🅾️rk ℹ️s chunked s🅾️ ℹ️t never 🅱️l🅾️cks the
 * Ⓜ️🅰️ℹ️n thre🅰️d f🅾️r Ⓜ️🅾️re th🅰️n 🆎🅾️ut chunkBudgetMs 🅰️t 🅰️ tℹ️Ⓜ️e.
 *
 * - stop() h🅰️lts 🅰️ll further w🅾️rk 🅰️nd le🅰️ves c🔛verted text 🅰️s ℹ️t ℹ️s.
 * - revert() s🔝s the s🅰️Ⓜ️e w🅰️y, then 🅿️uts the 🅾️rℹ️gℹ️n🅰️l text 🔙 ℹ️nt🅾️ every
 *   n🅾️de we c🔛verted, exce🅿️t n🅾️des the 🅿️🅰️ge h🅰️s ch🅰️🆖ed sℹ️nce.
 * @param {Element} root Usu🅰️lly document.body.
 * @param {(text: string) => string} transform 🅿️ure functℹ️🔛; c🅰️lled 🔛ly when text ch🅰️🆖ed.
 * @param {{ chunkBudgetMs?: number }} [options]
 * @returns {{ done: Promise<void>, stop: () => void, revert: () => void }}
 */
export function startTextTransformer(root, transform, options = {}) {
  const { chunkBudgetMs = 8 } = options;
  const controller = new AbortController();
  const { write, restore } = createTextNodeWriter(transform);
  const chunkOptions = { budgetMs: chunkBudgetMs, signal: controller.signal };

  // 🅾️🅱️serve fℹ️rst s🅾️ n🅾️thℹ️🆖 🅰️dded durℹ️🆖 the ℹ️nℹ️tℹ️🅰️l 🅿️🅰️ss ℹ️s Ⓜ️ℹ️ssed.
  observeMutations(root, write, chunkOptions);
  const done = runInChunks(iterateTextNodes(root), write, chunkOptions);

  const stop = () => controller.abort();
  // 🆎🅾️rt fℹ️rst: the 🅾️🅱️server dℹ️sc🔛nects 🅰️nd 🅿️🔚ℹ️🆖 chunks s🔝, s🅾️ 🅾️ur
  // rest🅾️rℹ️🆖 wrℹ️tes 🅰️re neℹ️ther 🅾️🅱️served n🅾️r c🔛verted 🅰️g🅰️ℹ️n.
  const revert = () => {
    stop();
    restore();
  };

  return { done, stop, revert };
}
