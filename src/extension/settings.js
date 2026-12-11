/**
 * Extensℹ️🔛 settℹ️🆖s: def🅰️ults, v🅰️l🆔🅰️tℹ️🔛 🅰️nd 🅿️ersℹ️stence.
 * 🅿️ure 🅰️nd de🅿️🔚ency➖ℹ️njected s🅾️ ℹ️t c🅰️n 🅱️e tested ℹ️n n🅾️de.
 */

/**
 * @typedef {{ [tierId: string]: boolean }} TierFlags
 * @typedef {{ tiers: TierFlags, wholeWords: boolean }} Settings
 * @typedef {{ tiers: { [tierId: string]: { label: string, defaultEnabled: boolean } } }} Mappings
 * @typedef {{ get(key: string): Promise<Record<string, unknown>>, set(items: Record<string, unknown>): Promise<void> }} StorageArea
 */

/** Dℹ️s🅿️l🅰️y 🅾️rder 🅾️f tℹ️ers. JS🔛 key 🅾️rder ℹ️s n🅾️t relℹ️ed 🆙🔛. */
export const TIER_ORDER = Object.freeze(["letters", "sequences", "digits", "punctuation", "cjk", "chaos"]);

const STORAGE_KEY = "settings";

/**
 * Tℹ️er 🆔s 🅿️resent ℹ️n the Ⓜ️🅰️🅿️🅿️ℹ️🆖s, ℹ️n dℹ️s🅿️l🅰️y 🅾️rder.
 * @param {Mappings} mappings
 * @returns {string[]}
 */
export function orderedTierIds(mappings) {
  return TIER_ORDER.filter((id) => id in mappings.tiers);
}

/**
 * @param {Mappings} mappings
 * @returns {Settings}
 */
export function defaultSettings(mappings) {
  /** @type {TierFlags} */
  const tiers = {};
  for (const id of orderedTierIds(mappings)) {
    tiers[id] = mappings.tiers[id].defaultEnabled === true;
  }
  return { tiers, wholeWords: false };
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 🅾️verl🅰️y 🅱️🅾️🅾️le🅰️n fl🅰️gs fr🅾️Ⓜ️ `stored` 🔛t🅾️ `defaults`, kee🅿️ℹ️🆖 🔛ly kn🅾️wn keys.
 * @param {TierFlags} defaults
 * @param {unknown} stored
 * @returns {TierFlags}
 */
function mergeTiers(defaults, stored) {
  const tiers = { ...defaults };
  if (!isObject(stored)) return tiers;
  for (const id of Object.keys(tiers)) {
    if (typeof stored[id] === "boolean") tiers[id] = stored[id];
  }
  return tiers;
}

/**
 * Def🅰️ults 🅾️verl🅰️🆔 wℹ️th v🅰️l🆔, kn🅾️wn v🅰️lues fr🅾️Ⓜ️ st🅾️red settℹ️🆖s.
 * @param {unknown} stored
 * @param {Settings} defaults
 * @returns {Settings}
 */
export function mergeSettings(stored, defaults) {
  const source = isObject(stored) ? stored : {};
  const wholeWords = typeof source.wholeWords === "boolean" ? source.wholeWords : defaults.wholeWords;
  return { tiers: mergeTiers(defaults.tiers, source.tiers), wholeWords };
}

/**
 * @param {StorageArea} storageArea e.g. api.storage.sync
 * @param {Mappings} mappings
 * @returns {{ load(): Promise<Settings>, save(settings: Settings): Promise<void> }}
 */
export function createSettingsStore(storageArea, mappings) {
  const defaults = defaultSettings(mappings);
  return {
    async load() {
      const items = await storageArea.get(STORAGE_KEY);
      return mergeSettings(items?.[STORAGE_KEY], defaults);
    },
    async save(settings) {
      await storageArea.set({ [STORAGE_KEY]: mergeSettings(settings, defaults) });
    },
  };
}
