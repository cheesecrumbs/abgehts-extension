import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emojifyComments, emojifyMarkdown, loadEmojifier, modeForPath } from '../scripts/lib/emojify-text.mjs';

const CLI = fileURLToPath(new URL('../scripts/emojify.mjs', import.meta.url));
const emojify = loadEmojifier();

/** @param {string[]} args @param {string} [input] */
const run = (args, input) => spawnSync(process.execPath, [CLI, ...args], { input, encoding: 'utf8' });

test('uses the extension defaults', () => {
  assert.equal(emojify('OK, ab 10!'), '🆗, 🆎 🔟❗');
});

test('emojifies arguments and stdin', () => {
  assert.equal(execFileSync(process.execPath, [CLI, 'Add OK'], { encoding: 'utf8' }), '🅰️dd 🆗\n');
  assert.equal(run([], 'Add OK\n').stdout, '🅰️dd 🆗\n');
});

test('--check fails on plain text and passes on emojified text', () => {
  const failed = run(['--check'], 'Add OK\n');
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /input:1/);
  assert.equal(run(['--check'], emojify('Add OK\n')).status, 0);
});

test('markdown keeps code, links, paths and block syntax', () => {
  const md = [
    '# Title A',
    '- item **bold** see `npm test` and src/core/index.js',
    '1. [link](https://example.com/a-b) ![img](a.png)',
    '| a | b |',
    '|---|---|',
    '```sh',
    'npm install # a',
    '```',
  ].join('\n');
  assert.equal(emojifyMarkdown(md, emojify), [
    '# Tℹ️tle 🅰️',
    '- ℹ️teⓂ️ **🅱️🅾️ld** see `npm test` 🅰️nd src/core/index.js',
    '1. [lℹ️nk](https://example.com/a-b) ![ℹ️Ⓜ️g](a.png)',
    '| 🅰️ | 🅱️ |',
    '|---|---|',
    '```sh',
    'npm install # a',
    '```',
  ].join('\n'));
});

test('js mode changes only comment prose', () => {
  const source = [
    '/**',
    ' * Adds a map.',
    ' * - a note',
    ' * 1. a step',
    ' * @param {{ a: { b: string } }} options the map',
    ' * @returns {string}',
    ' */',
    'const a = "a // b"; // a note',
    'const re = /a\\/b/g; /* a */',
    'const t = `a ${b /* c */} a`;',
  ].join('\n');
  assert.equal(emojifyComments(source, emojify), [
    '/**',
    ' * 🅰️dds 🅰️ Ⓜ️🅰️🅿️.',
    ' * - 🅰️ n🅾️te',
    ' * 1. 🅰️ ste🅿️',
    ' * @param {{ a: { b: string } }} options the Ⓜ️🅰️🅿️',
    ' * @returns {string}',
    ' */',
    'const a = "a // b"; // 🅰️ n🅾️te',
    'const re = /a\\/b/g; /* 🅰️ */',
    'const t = `a ${b /* c */} a`;',
  ].join('\n'));
});

test('--file --write changes the file and --check then passes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'emojify-'));
  const file = join(dir, 'note.md');
  writeFileSync(file, 'An `OK` note\n');
  assert.equal(run(['--check', '--file', file]).status, 1);
  assert.equal(run(['--write', '--file', file]).status, 0);
  assert.equal(readFileSync(file, 'utf8'), '🅰️n `OK` n🅾️te\n');
  assert.equal(run(['--check', '--file', file]).status, 0);
});

test('mode follows the file extension', () => {
  assert.equal(modeForPath('README.md'), 'markdown');
  assert.equal(modeForPath('a/b.mjs'), 'js');
  assert.equal(modeForPath('x.css'), 'css');
  assert.equal(modeForPath('COMMIT_EDITMSG'), 'plain');
});
