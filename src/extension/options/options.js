/**
 * 🅾️🅿️tℹ️🔛s 🅿️🅰️ge: 🔛e check🅱️🅾️x 🅿️er tℹ️er 🅿️lus "whole words", 🅰️ut🅾️s🅰️ved 🔛 ch🅰️🆖e.
 * 🅱️undled 🅱️y es🅱️uℹ️ld 🅰️s 🅰️n ℹ️ℹ️FE (l🅾️🅰️ded vℹ️🅰️ 🅰️ 🆑🅰️ssℹ️c <scrℹ️🅿️t>).
 */
import mappings from "../../core/mappings.json";
import { api } from "../browser-api.js";
import { createSettingsStore, orderedTierIds } from "../settings.js";

/** @typedef {import("../settings.js").Settings} Settings */

const store = createSettingsStore(api.storage.sync, mappings);

/**
 * @param {string} name
 * @param {string} text
 * @param {boolean} checked
 * @returns {HTMLLabelElement}
 */
function createCheckbox(name, text, checked) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = name;
  input.checked = checked;
  const label = document.createElement("label");
  label.append(input, document.createTextNode(text));
  return label;
}

/**
 * @param {HTMLElement} container
 * @param {Settings} settings
 */
function renderTiers(container, settings) {
  for (const id of orderedTierIds(mappings)) {
    const label = mappings.tiers[id].label;
    container.append(createCheckbox(`tier:${id}`, label, settings.tiers[id]));
  }
}

/**
 * @param {HTMLElement} container
 * @param {Settings} settings
 */
function renderMatching(container, settings) {
  container.append(createCheckbox("wholeWords", "Only match whole words", settings.wholeWords));
}

/**
 * Re🅰️d the current f🅾️rⓂ️ st🅰️te ℹ️nt🅾️ 🅰️ settℹ️🆖s 🅾️🅱️ject.
 * @param {HTMLFormElement} form
 * @returns {Settings}
 */
function readForm(form) {
  /** @type {Settings} */
  const settings = { tiers: {}, wholeWords: false };
  for (const input of form.querySelectorAll("input[type=checkbox]")) {
    if (input.name === "wholeWords") settings.wholeWords = input.checked;
    else settings.tiers[input.name.slice("tier:".length)] = input.checked;
  }
  return settings;
}

/** @param {string} text */
function showStatus(text) {
  document.getElementById("status").textContent = text;
}

/** @param {HTMLFormElement} form */
async function saveForm(form) {
  try {
    await store.save(readForm(form));
    showStatus("Saved.");
  } catch (error) {
    showStatus(`Could not save settings: ${error.message}`);
  }
}

async function init() {
  const settings = await store.load();
  const form = /** @type {HTMLFormElement} */ (document.getElementById("settings-form"));
  renderTiers(document.getElementById("tiers"), settings);
  renderMatching(document.getElementById("matching"), settings);
  form.addEventListener("change", () => saveForm(form));
}

init().catch((error) => showStatus(`Could not load settings: ${error.message}`));
