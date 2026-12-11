import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { TARGETS, mergeManifest } from "../scripts/targets.mjs";

const EXTENSION_DIR = new URL("../src/extension/", import.meta.url);

/**
 * Reads and parses a JSON file from src/extension.
 * @param {string} name
 */
function readExtensionJson(name) {
  return JSON.parse(readFileSync(new URL(name, EXTENSION_DIR), "utf8"));
}

/**
 * Merges the real shared base manifest with the overlay of a target.
 * @param {keyof typeof TARGETS} target
 */
function mergedManifestFor(target) {
  return mergeManifest(readExtensionJson("manifest.json"), readExtensionJson(TARGETS[target].overlay));
}

test("mergeManifest deep-merges nested objects", () => {
  const base = { action: { default_title: "Emojify" }, options_ui: { page: "options.html" } };
  const overlay = { action: { default_icon: "icon.png" }, background: { service_worker: "bg.js" } };

  assert.deepEqual(mergeManifest(base, overlay), {
    action: { default_title: "Emojify", default_icon: "icon.png" },
    options_ui: { page: "options.html" },
    background: { service_worker: "bg.js" },
  });
});

test("mergeManifest replaces arrays and scalars from the overlay", () => {
  const base = { version: "1.0.0", permissions: ["activeTab", "storage"], nested: { list: [1, 2, 3], flag: true } };
  const overlay = { version: "2.0.0", permissions: ["scripting"], nested: { list: [4], flag: false } };

  assert.deepEqual(mergeManifest(base, overlay), {
    version: "2.0.0",
    permissions: ["scripting"],
    nested: { list: [4], flag: false },
  });
});

test("mergeManifest does not mutate its inputs", () => {
  const base = { action: { default_title: "Emojify" }, permissions: ["storage"] };
  const overlay = { action: { default_icon: "icon.png" }, permissions: ["scripting"] };
  const baseCopy = structuredClone(base);
  const overlayCopy = structuredClone(overlay);

  const merged = mergeManifest(base, overlay);
  merged.action.extra = "x";
  merged.permissions.push("tabs");

  assert.deepEqual(base, baseCopy);
  assert.deepEqual(overlay, overlayCopy);
  assert.notEqual(merged, base);
  assert.notEqual(merged, overlay);
});

test("every target's overlay file exists in src/extension", () => {
  for (const [name, target] of Object.entries(TARGETS)) {
    assert.ok(existsSync(new URL(target.overlay, EXTENSION_DIR)), `missing overlay for ${name}: ${target.overlay}`);
  }
});

test("chrome manifest uses a service worker and no gecko settings", () => {
  const manifest = mergedManifestFor("chrome");

  assert.equal(manifest.background.service_worker, "background.js");
  assert.equal(manifest.background.scripts, undefined);
  assert.equal(manifest.browser_specific_settings, undefined);
});

test("firefox manifest uses background scripts and keeps the gecko id", () => {
  const manifest = mergedManifestFor("firefox");

  assert.deepEqual(manifest.background.scripts, ["background.js"]);
  assert.equal(manifest.background.service_worker, undefined);
  assert.ok(manifest.browser_specific_settings.gecko.id);
});

test("both targets share the base version, permissions and options_ui", () => {
  const base = readExtensionJson("manifest.json");

  for (const target of Object.keys(TARGETS)) {
    const manifest = mergedManifestFor(target);
    assert.equal(manifest.version, base.version, target);
    assert.deepEqual(manifest.permissions, base.permissions, target);
    assert.deepEqual(manifest.options_ui, base.options_ui, target);
  }
});
