import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mappings = JSON.parse(
  readFileSync(new URL("../src/core/mappings.json", import.meta.url), "utf8")
);
const tiers = Object.entries(mappings.tiers);
const allEntries = tiers.flatMap(([, tier]) => [
  ...Object.entries(tier.entries),
  ...Object.entries(tier.caseSensitiveEntries ?? {})
]);

// Gly🅿️hs th🅰️t r🔚er 🅰️s 🅿️l🅰️ℹ️n text unless f🅾️ll🅾️wed 🅱️y U+FE0F (ℹ️ssue #️⃣1️⃣, rule 4️⃣)
const NEEDS_VARIATION_SELECTOR = new Set(
  [0x2139, 0x24c2, 0xa9, 0xae, 0x2122, 0x203c, 0x2049, 0x1f170, 0x1f171, 0x1f17e,
   0x1f17f, 0x1f202, 0x1f237, 0x3297, 0x3299, 0x3030, 0x2716]
);

test("every tier has a label, a default and at least one entry", () => {
  for (const [name, tier] of tiers) {
    assert.equal(typeof tier.label, "string", name);
    assert.equal(typeof tier.defaultEnabled, "boolean", name);
    assert.ok(Object.keys(tier.entries).length > 0, name);
  }
});

test("only chaos mode is off by default", () => {
  const off = tiers.filter(([, t]) => !t.defaultEnabled).map(([n]) => n);
  assert.deepEqual(off, ["chaos"]);
});

test("text-presentation glyphs carry U+FE0F", () => {
  for (const [key, emoji] of allEntries) {
    if (!NEEDS_VARIATION_SELECTOR.has(emoji.codePointAt(0))) continue;
    assert.equal(emoji.at(-1), "️", `${key} → ${emoji}`);
  }
});

test("keycaps are exactly base + U+FE0F + U+20E3", () => {
  for (const key of ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "#", "*"]) {
    assert.equal(mappings.tiers.digits.entries[key], `${key}️⃣`, key);
  }
});

test("case-insensitive tiers have no keys that collide when case-folded", () => {
  for (const [name, tier] of tiers.filter(([, t]) => !t.caseSensitive)) {
    const folded = Object.keys(tier.entries).map((k) => k.toLowerCase());
    assert.equal(new Set(folded).size, folded.length, name);
  }
});
