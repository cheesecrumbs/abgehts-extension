/**
 * EⓂ️🅾️jℹ️fℹ️es re🅿️🅾️sℹ️t🅾️ry text (🅿️r🅾️se, Ⓜ️🅰️rkd🅾️wn, c🅾️de c🅾️Ⓜ️Ⓜ️ents) wℹ️th the s🅰️Ⓜ️e
 * c🅾️re 🅰️nd def🅰️ult settℹ️🆖s 🅰️s the extensℹ️🔛. De🅿️🔚ency➖🆓: runs 🔛 🅿️l🅰️ℹ️n
 * N🅾️de 2️⃣2️⃣➕ rℹ️ght 🅰️fter check🅾️ut, n🅾️ n🅿️Ⓜ️ ℹ️nst🅰️ll needed.
 */

import { readFileSync } from "node:fs";
import { createEmojifier } from "../../src/core/index.js";
import { defaultSettings } from "../../src/extension/settings.js";

/** @typedef {(text: string) => string} Transform */
/** @typedef {"plain" | "markdown" | "js" | "css"} Mode */

const MAPPINGS_URL = new URL("../../src/core/mappings.json", import.meta.url);

/**
 * The extensℹ️🔛's eⓂ️🅾️jℹ️fℹ️er wℹ️th ℹ️ts def🅰️ult settℹ️🆖s.
 * @returns {Transform}
 */
export function loadEmojifier() {
  const mappings = JSON.parse(readFileSync(MAPPINGS_URL, "utf8"));
  return createEmojifier(mappings, defaultSettings(mappings));
}

/**
 * 🅰️🅿️🅿️lℹ️es tr🅰️nsf🅾️rⓂ️ t🅾️ the text 🅱️etween Ⓜ️🅰️tches 🅾️f 🅿️r🅾️tect; Ⓜ️🅰️tches st🅰️y 🅰️s they 🅰️re.
 * @param {string} text
 * @param {RegExp} protect gl🅾️🅱️🅰️l regex
 * @param {Transform} transform
 * @returns {string}
 */
function transformOutside(text, protect, transform) {
  let out = "";
  let last = 0;
  for (const match of text.matchAll(protect)) {
    if (match[0] === "") continue;
    out += transform(text.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return out + transform(text.slice(last));
}

// S🅿️🅰️ns ℹ️ns🆔e 🅿️r🅾️se th🅰️t 🅰️re c🅾️de, n🅾️t w🅾️rds: ℹ️nlℹ️ne c🅾️de, URLs, 🅿️🅰️ths,
// fℹ️le n🅰️Ⓜ️es, 🆔entℹ️fℹ️ers (camelCase, snake_case, d🅾️tted, c🅰️lls) 🅰️nd fl🅰️gs.
const CODE_LIKE = [
  "`[^`\\n]*`",
  "\\bU\\+[0-9A-Fa-f]{4,6}\\b",
  "\\b(?=[\\w$]*\\d)(?=[\\w$]*[A-Za-z])[\\w$]+\\b",
  "\\bhttps?:\\/\\/[^\\s)>\\]]+",
  "\\b[\\w$]*[a-z][A-Z][\\w$]*\\b",
  "\\b[\\w$]+(?:\\.[\\w$]+)+(?:\\(\\))?",
  "\\b\\w*_\\w+\\b",
  "[\\w.@-]*\\/[\\w./@*-]+",
  "\\b[\\w$]+\\([^)\\n]*\\)",
  "(?<![\\w-])--?[a-z][\\w-]*",
  "\\$\\{[^}\\n]*\\}",
];

// Ⓜ️🅰️rkd🅾️wn synt🅰️x: H™️L t🅰️gs, lℹ️nk t🅰️rgets, ℹ️Ⓜ️🅰️ge Ⓜ️🅰️rks, eⓂ️🅿️h🅰️sℹ️s, t🆎le 🅿️ℹ️🅿️es.
const MARKDOWN_SYNTAX = ["<\\/?[a-zA-Z][^>\\n]*>", "\\]\\([^)\\n]*\\)", "!\\[", "\\*+", "\\|"];

const MARKDOWN_PROTECT = new RegExp([...CODE_LIKE, ...MARKDOWN_SYNTAX].join("|"), "g");
const BLOCK_PREFIX = /^\s*(?:(?:#{1,6}|[-*+]|\d+[.)]|>)(?:\s+|$))*/;
const FENCE = /^\s*(```|~~~)/;
const RULE_OR_TABLE_SEPARATOR = /^\s*(?:(?:[-*_]\s*){3,}|\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*)$/;

/**
 * @param {string} text
 * @param {Transform} transform
 * @returns {string}
 */
export function emojifyMarkdown(text, transform) {
  let fence = null;
  return text.split("\n").map((line) => {
    const opening = FENCE.exec(line)?.[1];
    if (fence) {
      if (opening === fence) fence = null;
      return line;
    }
    if (opening) {
      fence = opening;
      return line;
    }
    if (RULE_OR_TABLE_SEPARATOR.test(line)) return line;
    const prefix = BLOCK_PREFIX.exec(line)?.[0] ?? "";
    return prefix + transformOutside(line.slice(prefix.length), MARKDOWN_PROTECT, transform);
  }).join("\n");
}

/**
 * Regex s🅾️urce f🅾️r 🅰️ {…} gr🅾️🆙 nested 🆙 t🅾️ de🅿️th levels.
 * @param {number} depth
 * @returns {string}
 */
function balancedBraces(depth) {
  let inner = "[^{}]*";
  for (let i = 0; i < depth; i++) inner = `(?:[^{}]|\\{${inner}\\})*`;
  return `\\{${inner}\\}`;
}
const BRACES = balancedBraces(5);

// C🅾️Ⓜ️Ⓜ️ent synt🅰️x ke🅿️t 🅰️s ℹ️s: "*" lℹ️ne dec🅾️r🅰️tℹ️🔛, lℹ️st Ⓜ️🅰️rkers, JSD🅾️c t🅰️gs wℹ️th theℹ️r
// {types} 🅰️nd 🅿️🅰️r🅰️Ⓜ️eter n🅰️Ⓜ️es, 🅰️nd qu🅾️ted ex🅰️Ⓜ️🅿️les.
const COMMENT_SYNTAX = [
  "^(?:\\s*\\*+)?\\s*(?:[-+]|\\d+[.)])(?=\\s)",
  "^\\s*\\*+",
  `@(?:param|property|prop|arg|argument|typedef|callback|template)\\b(?:\\s*${BRACES})?\\s*\\[?[\\w$.]+(?:=[^\\]\\s]*)?\\]?`,
  "@[\\w-]+",
  BRACES,
  "\"[^\"\\n]*\"",
  "'[^'\\n]*'",
];
const COMMENT_PROTECT = new RegExp([...COMMENT_SYNTAX, ...CODE_LIKE].join("|"), "gm");
const TOOL_DIRECTIVE = /^\s*(?:eslint|@ts-|global\s|jshint|prettier|#\s*source|istanbul|c8|webpackChunkName)/;

/**
 * EⓂ️🅾️jℹ️fℹ️es the text 🅾️f 🔛e c🅾️Ⓜ️Ⓜ️ent, wℹ️th🅾️ut ℹ️ts delℹ️Ⓜ️ℹ️ters.
 * @param {string} body
 * @param {Transform} transform
 * @returns {string}
 */
function emojifyCommentBody(body, transform) {
  if (TOOL_DIRECTIVE.test(body)) return body;
  return transformOutside(body, COMMENT_PROTECT, transform);
}

/**
 * Ch🅰️r🅰️cter 🅱️ef🅾️re ℹ️ndex th🅰️t ℹ️s n🅾️t whℹ️tes🅿️🅰️ce, 🅾️r "" 🅰️t the st🅰️rt.
 * @param {string} source
 * @param {number} index
 * @returns {{ char: string, word: string }}
 */
function previousToken(source, index) {
  let i = index - 1;
  while (i >= 0 && /\s/.test(source[i])) i--;
  if (i < 0) return { char: "", word: "" };
  let start = i;
  while (start > 0 && /[\w$]/.test(source[start - 1])) start--;
  return { char: source[i], word: source.slice(start, i + 1) };
}

const REGEX_AFTER_CHAR = new Set(["", "(", ",", "=", ":", "[", "!", "&", "|", "?", "{", "}", ";", "+", "-", "*", "%", "<", ">", "~", "^"]);
const REGEX_AFTER_WORD = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await"]);

/**
 * Whether 🅰️ "/" 🅰️t ℹ️ndex st🅰️rts 🅰️ regex lℹ️ter🅰️l r🅰️ther th🅰️n 🅰️ dℹ️vℹ️sℹ️🔛.
 * @param {string} source
 * @param {number} index
 * @returns {boolean}
 */
function startsRegex(source, index) {
  const { char, word } = previousToken(source, index);
  return REGEX_AFTER_CHAR.has(char) || REGEX_AFTER_WORD.has(word);
}

/**
 * ℹ️ndex just 🅿️🅰️st 🅰️ qu🅾️ted strℹ️🆖 st🅰️rtℹ️🆖 🅰️t ℹ️ndex.
 * @param {string} source
 * @param {number} index
 * @returns {number}
 */
function skipString(source, index) {
  const quote = source[index];
  let i = index + 1;
  while (i < source.length && source[i] !== quote && source[i] !== "\n") {
    i += source[i] === "\\" ? 2 : 1;
  }
  return i + 1;
}

/**
 * ℹ️ndex just 🅿️🅰️st 🅰️ regex lℹ️ter🅰️l st🅰️rtℹ️🆖 🅰️t ℹ️ndex.
 * @param {string} source
 * @param {number} index
 * @returns {number}
 */
function skipRegex(source, index) {
  let i = index + 1;
  let inClass = false;
  while (i < source.length && source[i] !== "\n") {
    const char = source[i];
    if (char === "\\") i++;
    else if (char === "[") inClass = true;
    else if (char === "]") inClass = false;
    else if (char === "/" && !inClass) break;
    i++;
  }
  i++;
  while (i < source.length && /[a-z]/.test(source[i])) i++;
  return i;
}

/**
 * EⓂ️🅾️jℹ️fℹ️es the c🅾️Ⓜ️Ⓜ️ents 🅾️f JavaScript (🅾️r CSS) s🅾️urce; c🅾️de, strℹ️🆖s,
 * teⓂ️🅿️l🅰️te lℹ️ter🅰️ls 🅰️nd regex lℹ️ter🅰️ls 🅰️re left unt🅾️uched.
 * @param {string} source
 * @param {Transform} transform
 * @param {{ lineComments?: boolean, strings?: boolean, regexes?: boolean }} [syntax]
 * @returns {string}
 */
export function emojifyComments(source, transform, syntax = {}) {
  const { lineComments = true, strings = true, regexes = true } = syntax;
  let out = "";
  let i = 0;
  /** @type {number[]} 🅱️r🅰️ce de🅿️th 🅾️f e🅰️ch 🅾️🅿️en teⓂ️🅿️l🅰️te lℹ️ter🅰️l's ${ */
  const templates = [];
  let braceDepth = 0;

  /** @param {number} end */
  const copyTo = (end) => {
    out += source.slice(i, end);
    i = end;
  };

  while (i < source.length) {
    const char = source[i];
    const next = source[i + 1];
    if (char === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end;
      const legal = source[i + 2] === "!";
      out += "/*" + (legal ? source.slice(i + 2, stop) : emojifyCommentBody(source.slice(i + 2, stop), transform));
      i = stop;
      copyTo(Math.min(stop + 2, source.length));
    } else if (lineComments && char === "/" && next === "/") {
      let end = source.indexOf("\n", i);
      if (end === -1) end = source.length;
      out += "//" + emojifyCommentBody(source.slice(i + 2, end), transform);
      i = end;
    } else if (i === 0 && char === "#" && next === "!") {
      const end = source.indexOf("\n");
      copyTo(end === -1 ? source.length : end);
    } else if (strings && (char === "'" || char === '"')) {
      copyTo(skipString(source, i));
    } else if (strings && (char === "`" || (char === "}" && templates.at(-1) === braceDepth))) {
      if (char === "}") templates.pop();
      let j = i + 1;
      while (j < source.length && source[j] !== "`") {
        if (source[j] === "\\") j++;
        else if (source[j] === "$" && source[j + 1] === "{") {
          templates.push(braceDepth);
          j += 2;
          break;
        }
        j++;
      }
      if (source[j] === "`") j++;
      copyTo(j);
    } else if (regexes && char === "/" && startsRegex(source, i)) {
      copyTo(skipRegex(source, i));
    } else {
      if (char === "{") braceDepth++;
      else if (char === "}") braceDepth--;
      copyTo(i + 1);
    }
  }
  return out;
}

/**
 * @param {string} text
 * @param {Mode} mode
 * @param {Transform} transform
 * @returns {string}
 */
export function emojifyText(text, mode, transform) {
  switch (mode) {
    case "markdown":
      return emojifyMarkdown(text, transform);
    case "js":
      return emojifyComments(text, transform);
    case "css":
      return emojifyComments(text, transform, { lineComments: false, regexes: false });
    default:
      return transform(text);
  }
}

/**
 * Ⓜ️🅾️de f🅾️r 🅰️ fℹ️le 🅿️🅰️th, fr🅾️Ⓜ️ ℹ️ts extensℹ️🔛.
 * @param {string} path
 * @returns {Mode}
 */
export function modeForPath(path) {
  if (/\.(?:md|markdown)$/i.test(path)) return "markdown";
  if (/\.(?:js|mjs|cjs)$/i.test(path)) return "js";
  if (/\.css$/i.test(path)) return "css";
  return "plain";
}

/**
 * Lℹ️nes 🅾️f text th🅰️t the tr🅰️nsf🅾️rⓂ️ w🅾️uld stℹ️ll ch🅰️🆖e.
 * @param {string} text
 * @param {string} expected emojifyText(text, …)
 * @returns {{ line: number, actual: string, expected: string }[]}
 */
export function diffLines(text, expected) {
  const actual = text.split("\n");
  const wanted = expected.split("\n");
  const problems = [];
  for (let i = 0; i < Math.max(actual.length, wanted.length); i++) {
    if (actual[i] !== wanted[i]) {
      problems.push({ line: i + 1, actual: actual[i] ?? "", expected: wanted[i] ?? "" });
    }
  }
  return problems;
}
