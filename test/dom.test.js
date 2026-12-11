import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { startTextTransformer } from '../src/dom/index.js';
import { collectTextNodes, iterateTextNodes } from '../src/dom/collect-text-nodes.js';
import { createTextNodeWriter } from '../src/dom/text-node-writer.js';
import { runInChunks } from '../src/dom/run-in-chunks.js';
import { isInsideSkipped } from '../src/dom/skip-rules.js';

/** 🅱️uℹ️lds 🅰️ D🅾️Ⓜ️ 🅰️nd ℹ️nst🅰️lls the gl🅾️🅱️🅰️ls 🅿️r🅾️ductℹ️🔛 c🅾️de re🅰️ds fr🅾️Ⓜ️ globalThis. */
function setup(bodyHtml) {
  const dom = new JSDOM(`<!DOCTYPE html><body>${bodyHtml}</body>`);
  globalThis.MutationObserver = dom.window.MutationObserver;
  return dom.window.document;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

function countingTransform(fn) {
  const t = (text) => { t.calls += 1; return fn(text); };
  t.calls = 0;
  return t;
}

const aToX = (t) => t.replace(/a/g, 'X');
const wrapOnes = (t) => t.replace(/1/g, '[1]');

test('replaces text in ordinary elements', async () => {
  const doc = setup('<p>banana <b>bar</b></p>');
  const { done, stop } = startTextTransformer(doc.body, aToX);
  await done;
  assert.equal(doc.body.innerHTML, '<p>bXnXnX <b>bXr</b></p>');
  stop();
});

test('leaves skip zones untouched, including nested content', async () => {
  const doc = setup(`
    <script>var a = 1;</script><style>.a{}</style><noscript>a</noscript>
    <textarea>a</textarea><input value="a"><select><option>a</option></select>
    <code>a<span>a</span></code><pre><i>a</i></pre><template><p>a</p></template>
    <div contenteditable="true">a<div contenteditable="false">a</div></div>
    <div contenteditable="">a</div>
    <svg><text>a</text></svg>
    <div contenteditable="false">a</div>
    <p>a</p>`);
  const { done, stop } = startTextTransformer(doc.body, aToX);
  await done;
  const html = doc.body.innerHTML;
  assert.match(html, /var a = 1;/);
  assert.match(html, /\.a\{\}/);
  assert.match(html, /<textarea>a<\/textarea>/);
  assert.equal(doc.querySelector('input').value, 'a');
  assert.match(html, /<option>a<\/option>/);
  assert.match(html, /<code>a<span>a<\/span><\/code>/);
  assert.match(html, /<pre><i>a<\/i><\/pre>/);
  assert.match(html, /<template><p>a<\/p><\/template>/);
  // Ch🅾️ℹ️ce: `contenteditable="false"` ℹ️ns🆔e 🅰️n edℹ️t🆎le h🅾️st ℹ️s stℹ️ll skℹ️🅿️🅿️ed.
  assert.match(html, /<div contenteditable="true">a<div contenteditable="false">a<\/div><\/div>/);
  assert.match(html, /<div contenteditable="">a<\/div>/);
  assert.match(html, /<text>a<\/text>/);
  // `contenteditable="false"` 🔛 ℹ️ts 🅾️wn ℹ️s 🅾️rdℹ️n🅰️ry c🔛tent.
  assert.match(html, /<div contenteditable="false">X<\/div>/);
  assert.match(html, /<p>X<\/p>/);
  stop();
});

test('skips everything in designMode documents', async () => {
  const doc = setup('<p>a</p>');
  doc.designMode = 'on';
  assert.equal(doc.designMode, 'on');
  assert.deepEqual(collectTextNodes(doc.body), []);
});

test('returns no nodes when root is inside a skip zone', () => {
  const doc = setup('<pre><span>a</span></pre>');
  assert.deepEqual(collectTextNodes(doc.querySelector('span')), []);
  assert.equal(isInsideSkipped(doc.querySelector('span').firstChild), true);
});

test('ignores whitespace-only text nodes', async () => {
  const doc = setup('<p>a</p>\n   \t<p> </p>');
  const nodes = collectTextNodes(doc.body);
  assert.equal(nodes.length, 1);
  const transform = countingTransform(aToX);
  const { done, stop } = startTextTransformer(doc.body, transform);
  await done;
  assert.equal(transform.calls, 1);
  stop();
});

test('processes dynamically appended elements', async () => {
  const doc = setup('<p>a</p>');
  const { done, stop } = startTextTransformer(doc.body, aToX);
  await done;
  const div = doc.createElement('div');
  div.innerHTML = 'cat <span>hat</span><code>a</code>';
  doc.body.append(div);
  doc.body.append(doc.createTextNode('bat'));
  await settle();
  assert.equal(div.innerHTML, 'cXt <span>hXt</span><code>a</code>');
  assert.equal(doc.body.lastChild.nodeValue, 'bXt');
  stop();
});

test('processes text appended into a skip zone not at all', async () => {
  const doc = setup('<pre>x</pre>');
  const { done, stop } = startTextTransformer(doc.body, aToX);
  await done;
  doc.querySelector('pre').append(doc.createTextNode('a'), doc.createElement('b'));
  doc.querySelector('pre b').textContent = 'a';
  await settle();
  assert.equal(doc.querySelector('pre').innerHTML, 'xa<b>a</b>');
  stop();
});

test('processes characterData changes made by page scripts', async () => {
  const doc = setup('<p>start</p>');
  const { done, stop } = startTextTransformer(doc.body, aToX);
  await done;
  const text = doc.querySelector('p').firstChild;
  text.nodeValue = 'banana';
  await settle();
  assert.equal(text.nodeValue, 'bXnXnX');
  text.data = 'again';
  await settle();
  assert.equal(text.nodeValue, 'XgXin');
  stop();
});

test('own writes do not loop', async () => {
  const doc = setup('<p>1</p><p>a1</p>');
  const transform = countingTransform(wrapOnes);
  const { done, stop } = startTextTransformer(doc.body, transform);
  await done;
  await settle();
  await settle();
  assert.equal(doc.body.innerHTML, '<p>[1]</p><p>a[1]</p>');
  assert.equal(transform.calls, 2);
  stop();
});

test('writer only writes when the output differs', () => {
  const doc = setup('<p>b</p>');
  const node = doc.querySelector('p').firstChild;
  let sets = 0;
  const original = node.nodeValue;
  Object.defineProperty(node, 'nodeValue', {
    get: () => original,
    set: () => { sets += 1; },
  });
  createTextNodeWriter(aToX).write(node);
  assert.equal(sets, 0);
});

test('stop() halts the initial pass and further mutations', async () => {
  const doc = setup('<p>a</p>'.repeat(200));
  const { done, stop } = startTextTransformer(doc.body, aToX, { chunkBudgetMs: 0 });
  stop();
  await done;
  const changed = [...doc.querySelectorAll('p')].filter((p) => p.textContent === 'X').length;
  assert.ok(changed < 200, `expected early stop, changed ${changed}`);
  const extra = doc.createElement('p');
  extra.textContent = 'a';
  doc.body.append(extra);
  await settle();
  assert.equal(extra.textContent, 'a');
});

test('budget 0 still completes the whole pass', async () => {
  const doc = setup('<p>a</p>'.repeat(50));
  const { done, stop } = startTextTransformer(doc.body, aToX, { chunkBudgetMs: 0 });
  await done;
  assert.equal(doc.body.textContent, 'X'.repeat(50));
  stop();
});

test('runInChunks yields between chunks when the budget is used up', async () => {
  let otherTaskRan = false;
  setTimeout(() => { otherTaskRan = true; }, 0);
  const seenAfterYield = [];
  await runInChunks([1, 2, 3], (n) => seenAfterYield.push([n, otherTaskRan]), { budgetMs: 0 });
  assert.deepEqual(seenAfterYield.map(([n]) => n), [1, 2, 3]);
  assert.equal(seenAfterYield[0][1], false);
  assert.equal(seenAfterYield.at(-1)[1], true);
});

test('runInChunks respects an already-aborted signal', async () => {
  const controller = new AbortController();
  controller.abort();
  const seen = [];
  await runInChunks([1, 2], (n) => seen.push(n), { signal: controller.signal });
  assert.deepEqual(seen, []);
});

test('a page that keeps reverting our writes cannot starve the event loop', async () => {
  const doc = setup('<p id="p">a</p>');
  const text = doc.getElementById('p').firstChild;
  const revert = new MutationObserver(() => { if (text.nodeValue !== 'a') text.nodeValue = 'a'; });
  revert.observe(doc.body, { subtree: true, characterData: true });
  const transform = countingTransform(aToX);
  const { done, stop } = startTextTransformer(doc.body, transform);
  await done;
  await settle(); // w🅾️uld never res🅾️lve ℹ️f the fℹ️ght r🅰️n ℹ️n Ⓜ️ℹ️cr🅾️t🅰️sks 🔛ly
  assert.ok(transform.calls <= 11, `transform ran ${transform.calls} times`);
  stop();
  revert.disconnect();
});

test('the walk yields to the caller on stretches without text', () => {
  const doc = setup('<span> </span>'.repeat(5) + '<p>a</p>');
  const walkerItems = [...iterateTextNodes(doc.body)];
  assert.ok(walkerItems.filter((n) => n === null).length >= 10);
  assert.equal(collectTextNodes(doc.body).length, 1);
});

test('revert() restores original text, including text converted after a mutation', async () => {
  const doc = setup('<p>banana <b>bar</b></p><p>plain</p>');
  const { done, revert } = startTextTransformer(doc.body, aToX);
  await done;
  const div = doc.createElement('div');
  div.textContent = 'cat';
  doc.body.append(div);
  const text = doc.querySelector('b').firstChild;
  text.nodeValue = 'jam';
  await settle();
  assert.equal(doc.body.innerHTML, '<p>bXnXnX <b>jXm</b></p><p>plXin</p><div>cXt</div>');
  revert();
  assert.equal(doc.body.innerHTML, '<p>banana <b>jam</b></p><p>plain</p><div>cat</div>');
});

test('revert() leaves nodes alone that the page changed after conversion', async () => {
  const doc = setup('<p id="a">a</p><p id="b">a</p>');
  const { done, revert } = startTextTransformer(doc.body, aToX);
  await done;
  // Ch🅰️🆖e 🅰️nd revert ℹ️n 🔛e g🅾️, 🅱️ef🅾️re the 🅾️🅱️server c🅰️n c🔛vert the 🆕 text.
  doc.getElementById('b').firstChild.nodeValue = 'page text';
  revert();
  await settle();
  assert.equal(doc.getElementById('a').textContent, 'a');
  assert.equal(doc.getElementById('b').textContent, 'page text');
});

test('no conversion happens after revert()', async () => {
  const doc = setup('<p>a</p>');
  const transform = countingTransform(aToX);
  const { done, revert } = startTextTransformer(doc.body, transform);
  await done;
  revert();
  const calls = transform.calls;
  const extra = doc.createElement('p');
  extra.textContent = 'banana';
  doc.body.append(extra);
  doc.querySelector('p').firstChild.nodeValue = 'cat';
  await settle();
  assert.equal(extra.textContent, 'banana');
  assert.equal(doc.querySelector('p').textContent, 'cat');
  assert.equal(transform.calls, calls);
});
