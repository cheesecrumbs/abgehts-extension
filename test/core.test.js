import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEmojifier } from "../src/core/index.js";
import { compileMatcher, keyToPattern } from "../src/core/compile-matcher.js";

const mappings = JSON.parse(
  readFileSync(new URL("../src/core/mappings.json", import.meta.url), "utf8")
);
const TIER_IDS = Object.keys(mappings.tiers);
const ZWNJ = "‌";

/** @param {string} id */
function onlyTier(id) {
  return Object.fromEntries(TIER_IDS.map((t) => [t, t === id]));
}

/** @param {Partial<Record<string, boolean>>} tiers */
function make(tiers = {}, wholeWords = false) {
  return createEmojifier(mappings, { tiers, wholeWords });
}

const defaults = make();
const withChaos = make({ chaos: true });

test("every entry of every tier maps when that tier is the only one enabled", () => {
  for (const id of TIER_IDS) {
    const tier = mappings.tiers[id];
    const emojify = make(onlyTier(id));
    const all = { ...tier.entries, ...(tier.caseSensitiveEntries ?? {}) };
    for (const [key, emoji] of Object.entries(all)) {
      assert.equal(emojify(key), emoji, `${id}: ${key}`);
    }
  }
});

test("case-insensitive entries match any case", () => {
  for (const id of TIER_IDS.filter((t) => !mappings.tiers[t].caseSensitive)) {
    const emojify = make(onlyTier(id));
    for (const [key, emoji] of Object.entries(mappings.tiers[id].entries)) {
      assert.equal(emojify(key.toLowerCase()), emoji, `${id}: ${key}`);
    }
  }
});

test("longest overlapping key wins", () => {
  const cases = {
    SOS: "🆘",
    COOL: "🆒",
    OK: "🆗",
    ok: "🆗",
    Ok: "🆗",
    100: "💯",
    10: "🔟",
    1: "1️⃣",
    ABCD: "🔠",
    abcd: "🔡",
    abc: "🔤",
    "!!": "‼️",
    "!?": "⁉️",
    "UP!": "🆙",
    1234: "🔢"
  };
  for (const [text, emoji] of Object.entries(cases)) {
    assert.equal(defaults(text), emoji, text);
  }
});

test("case-sensitive keys beat case-insensitive ones only for their exact case", () => {
  assert.equal(defaults("abc"), "🔤");
  assert.equal(defaults("ABC"), "🆎C");
  assert.equal(defaults("Abcd"), "🆎cd");
});

test("keycaps keep their full sequence", () => {
  assert.equal(defaults("1"), "1️⃣");
  assert.equal(defaults("#"), "#️⃣");
});

test("replaces inside words", () => {
  assert.equal(defaults("clever"), "🆑ever");
  assert.equal(defaults("Abspann"), "🆎s🅿️🅰️nn");
  assert.equal(make(onlyTier("letters"))("Abspann"), "🅰️🅱️s🅿️🅰️nn");
});

test("output is never matched again", () => {
  assert.equal(defaults("10!"), "🔟❗");
  assert.equal(defaults(defaults("OK")), "🆗");
});

test("disabled tiers leave text alone", () => {
  const nothing = make(Object.fromEntries(TIER_IDS.map((t) => [t, false])));
  const text = "OK SOS 100 !! 月 ABC";
  assert.equal(nothing(text), text);
  assert.equal(make({ letters: false, sequences: false })("OK abc"), "OK abc");
  assert.equal(make({ digits: false })("10"), "10");
  assert.equal(make({ punctuation: false })("!?"), "!?");
  assert.equal(make({ cjk: false })("月"), "月");
});

test("missing tier flags fall back to defaultEnabled", () => {
  assert.equal(defaults("X"), "X");
  assert.equal(make({ letters: true })("A"), "🅰️");
});

test("chaos overrides letters with its own entries only", () => {
  assert.equal(withChaos("O"), "⭕");
  assert.equal(withChaos("o"), "⭕");
  assert.equal(withChaos("x"), "❌");
  assert.equal(withChaos("zzz"), "💤");
  assert.equal(withChaos("18"), "🔞");
  assert.equal(withChaos("A"), "🅰️");
  assert.equal(withChaos("i"), "ℹ️");
  assert.equal(withChaos("C"), "🇨");
});

test("regional indicators only fill letters no enabled tier maps", () => {
  assert.equal(withChaos("Lizzy"), `🇱ℹ️💤🇾`);
  assert.equal(withChaos("ATHENS"), `🅰️🇹${ZWNJ}🇭${ZWNJ}🇪${ZWNJ}🇳${ZWNJ}🇸`);
});

test("emojifying twice gives the same result as once", () => {
  const samples = ["Score 7 pts", "1 # * 10 100", "(c) © (r) ®", "ok!! sos?! 1234", "Chapter 2", "x=1+2-3"];
  for (const emojify of [defaults, withChaos]) {
    for (const text of samples) {
      const once = emojify(text);
      assert.equal(emojify(once), once, text);
    }
  }
});

test("existing keycaps and FE0F glyphs in the page are left alone", () => {
  assert.equal(defaults("1\uFE0F\u20E3"), "1\uFE0F\u20E3");
  assert.equal(defaults("#\u20E3"), "#\u20E3");
  assert.equal(defaults("\u00A9\uFE0F 2024"), "\u00A9\uFE0F 2️⃣0️⃣2️⃣4️⃣");
});

test("chaos keeps longer sequences from earlier tiers", () => {
  assert.equal(withChaos("OK"), "🆗");
  assert.equal(withChaos("SOS"), "🆘");
});

test("adjacent regional indicators are separated by ZWNJ", () => {
  assert.equal(withChaos("de"), `🇩${ZWNJ}🇪`);
  assert.equal(withChaos("hey"), `🇭${ZWNJ}🇪${ZWNJ}🇾`);
});

test("no ZWNJ across a space or next to non-indicator emojis", () => {
  assert.equal(withChaos("d e"), "🇩 🇪");
  assert.equal(withChaos("dO"), "🇩⭕");
  assert.equal(withChaos("Od"), "⭕🇩");
});

test("ZWNJ state resets between calls", () => {
  assert.equal(withChaos("d"), "🇩");
  assert.equal(withChaos("e"), "🇪");
});

test("whole-words mode only replaces standalone tokens", () => {
  const whole = make({}, true);
  assert.equal(whole("clever"), "clever");
  assert.equal(whole("OK, cool!"), "🆗, 🆒!");
  assert.equal(whole("wow ! ok"), "wow ❗ 🆗");
  assert.equal(whole("A team"), "🅰️ team");
  assert.equal(whole("Über100"), "Über100");
  assert.equal(whole("Ök"), "Ök");
  assert.equal(whole("10 + 1 = 11"), "🔟 ➕ 1️⃣ 🟰 11");
});

test("empty string", () => {
  assert.equal(defaults(""), "");
});

test("text with no matches is returned unchanged", () => {
  const text = "Schnell, wer jetzt ruft. Grüße";
  assert.equal(defaults(text), text);
});

test("no enabled tier returns an identity function", () => {
  const nothing = make(Object.fromEntries(TIER_IDS.map((t) => [t, false])));
  assert.equal(compileMatcher(mappings, { tiers: onlyTier("none") }), null);
  assert.equal(nothing("A"), "A");
});

test("regex specials in keys are escaped", () => {
  assert.equal(keyToPattern("(C)", true), "\\(C\\)");
  assert.equal(defaults("(c) (R) a*b"), "©️ ®️ 🅰️*️⃣🅱️");
});

test("emojifies ~1 MB of mixed text quickly", () => {
  const sample =
    "Das ist OK, aber SOS! 100 Leute kamen um 10 Uhr. Abspann: cool, clever, 月曜日?! ";
  const text = sample.repeat(Math.ceil(1_000_000 / sample.length));
  defaults(text.slice(0, 10_000)); // w🅰️rⓂ️ 🆙
  const start = performance.now();
  const result = defaults(text);
  const elapsed = performance.now() - start;
  console.log(`emojified ${text.length} chars in ${elapsed.toFixed(1)} ms`);
  assert.ok(result.length > 0);
  assert.ok(elapsed < 200, `took ${elapsed} ms`);
});
