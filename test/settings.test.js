import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  TIER_ORDER,
  createSettingsStore,
  defaultSettings,
  mergeSettings,
  orderedTierIds,
} from "../src/extension/settings.js";

const mappings = JSON.parse(readFileSync(new URL("../src/core/mappings.json", import.meta.url), "utf8"));

const DEFAULTS = {
  tiers: { letters: true, sequences: true, digits: true, punctuation: true, cjk: true, chaos: false },
  wholeWords: false,
};

/** ℹ️n➖Ⓜ️eⓂ️🅾️ry st🅰️nd➖ℹ️n f🅾️r browser.storage.sync. */
function createFakeStorage(initial = {}) {
  const data = structuredClone(initial);
  return {
    data,
    async get(key) {
      return key in data ? { [key]: structuredClone(data[key]) } : {};
    },
    async set(items) {
      Object.assign(data, structuredClone(items));
    },
  };
}

test("defaultSettings from real mappings: chaos off, others on", () => {
  assert.deepEqual(defaultSettings(mappings), DEFAULTS);
});

test("orderedTierIds follows TIER_ORDER", () => {
  assert.deepEqual(orderedTierIds(mappings), [...TIER_ORDER]);
});

test("mergeSettings overlays a partial object", () => {
  const merged = mergeSettings({ tiers: { chaos: true } }, DEFAULTS);
  assert.deepEqual(merged, { ...DEFAULTS, tiers: { ...DEFAULTS.tiers, chaos: true } });
});

test("mergeSettings ignores unknown keys", () => {
  const merged = mergeSettings({ tiers: { bogus: true }, extra: 1 }, DEFAULTS);
  assert.deepEqual(merged, DEFAULTS);
});

test("mergeSettings ignores wrong types", () => {
  const stored = { tiers: { letters: "no", digits: 0 }, wholeWords: "yes" };
  assert.deepEqual(mergeSettings(stored, DEFAULTS), DEFAULTS);
  assert.deepEqual(mergeSettings({ tiers: [false] }, DEFAULTS), DEFAULTS);
  assert.deepEqual(mergeSettings("junk", DEFAULTS), DEFAULTS);
});

test("mergeSettings with undefined or null returns defaults", () => {
  assert.deepEqual(mergeSettings(undefined, DEFAULTS), DEFAULTS);
  assert.deepEqual(mergeSettings(null, DEFAULTS), DEFAULTS);
});

test("mergeSettings does not mutate defaults", () => {
  const defaults = structuredClone(DEFAULTS);
  mergeSettings({ tiers: { letters: false }, wholeWords: true }, defaults);
  assert.deepEqual(defaults, DEFAULTS);
});

test("store load with empty storage returns defaults", async () => {
  const store = createSettingsStore(createFakeStorage(), mappings);
  assert.deepEqual(await store.load(), DEFAULTS);
});

test("store save then load round-trips", async () => {
  const storage = createFakeStorage();
  const store = createSettingsStore(storage, mappings);
  const settings = { tiers: { ...DEFAULTS.tiers, letters: false, chaos: true }, wholeWords: true };
  await store.save(settings);
  assert.deepEqual(Object.keys(storage.data), ["settings"]);
  assert.deepEqual(await store.load(), settings);
});

test("store load sanitizes corrupt stored data", async () => {
  const storage = createFakeStorage({ settings: { tiers: { cjk: false, nope: true }, wholeWords: 3 } });
  const store = createSettingsStore(storage, mappings);
  assert.deepEqual(await store.load(), { ...DEFAULTS, tiers: { ...DEFAULTS.tiers, cjk: false } });
});
