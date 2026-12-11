#!/usr/bin/env node
/**
 * EⓂ️🅾️jℹ️fℹ️es text wℹ️th the extensℹ️🔛's 🅾️wn tr🅰️nsf🅾️rⓂ️er, 🅾️r checks th🅰️t text
 * 🅰️lre🅰️dy ℹ️s. 🅿️l🅰️ℹ️n N🅾️de 2️⃣2️⃣➕, n🅾️ n🅿️Ⓜ️ ℹ️nst🅰️ll needed.
 *
 *   `node scripts/emojify.mjs "Some text"`             🅿️rℹ️nt the eⓂ️🅾️jℹ️fℹ️ed text
 *   `echo "Some text" | node scripts/emojify.mjs`      s🅰️Ⓜ️e, fr🅾️Ⓜ️ stdℹ️n
 *   `node scripts/emojify.mjs --file README.md --write`
 *   `node scripts/emojify.mjs --check --file src/core/emojify.js`
 *   `git log -1 --format=%B | node scripts/emojify.mjs --check`
 */

import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diffLines, emojifyText, loadEmojifier, modeForPath } from "./lib/emojify-text.mjs";

const USAGE = `Usage: node scripts/emojify.mjs [options] [text ...]

Emojifies text with the extension's own transformer (default settings).
Reads the text arguments, the --file paths, or stdin.

Options:
  -f, --file <path>   Emojify a file (repeatable). Mode follows the extension:
                      .md → markdown, .js/.mjs/.cjs → comments only, .css → comments only.
  -w, --write         With --file: change the files in place instead of printing.
  -c, --check         Change nothing; exit 1 and list every line that is not emojified yet.
  -m, --mode <mode>   plain | markdown | js | css (overrides the file extension).
      --markdown      Same as --mode markdown.
  -h, --help          Show this help.`;

const MODES = new Set(["plain", "markdown", "js", "css"]);

/** @returns {Promise<string>} */
async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * @param {string} label
 * @param {string} text
 * @param {string} expected
 * @returns {boolean} whether the text w🅰️s 🅰️lre🅰️dy eⓂ️🅾️jℹ️fℹ️ed
 */
function report(label, text, expected) {
  const problems = diffLines(text, expected);
  for (const { line, actual, expected: wanted } of problems) {
    process.stderr.write(`${label}:${line}\n  - ${actual}\n  + ${wanted}\n`);
  }
  return problems.length === 0;
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      file: { type: "string", short: "f", multiple: true, default: [] },
      write: { type: "boolean", short: "w", default: false },
      check: { type: "boolean", short: "c", default: false },
      mode: { type: "string", short: "m" },
      markdown: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) {
    process.stdout.write(USAGE + "\n");
    return 0;
  }
  const forcedMode = values.markdown ? "markdown" : values.mode;
  if (forcedMode && !MODES.has(forcedMode)) throw new Error(`Unknown mode: ${forcedMode}`);
  if (values.write && values.file.length === 0) throw new Error("--write needs --file");

  const transform = loadEmojifier();
  let ok = true;

  for (const path of values.file) {
    const text = readFileSync(path, "utf8");
    const expected = emojifyText(text, forcedMode ?? modeForPath(path), transform);
    if (values.check) ok = report(path, text, expected) && ok;
    else if (values.write) {
      if (expected !== text) writeFileSync(path, expected);
    } else process.stdout.write(expected);
  }

  if (values.file.length === 0) {
    if (positionals.length === 0 && process.stdin.isTTY) {
      process.stderr.write(USAGE + "\n");
      return 2;
    }
    const text = positionals.length > 0 ? positionals.join(" ") : await readStdin();
    const expected = emojifyText(text, forcedMode ?? "plain", transform);
    if (values.check) ok = report("input", text, expected);
    else process.stdout.write(expected.endsWith("\n") || positionals.length === 0 ? expected : expected + "\n");
  }

  return ok ? 0 : 1;
}

main().then(
  (code) => { process.exitCode = code; },
  (err) => {
    process.stderr.write(`emojify: ${err.message}\n\n${USAGE}\n`);
    process.exitCode = 2;
  },
);
