import mappings from "../core/mappings.json";
import { createEmojifier } from "../core/index.js";
import { startTextTransformer } from "../dom/index.js";
import { api } from "./browser-api.js";
import { createSettingsStore } from "./settings.js";

/**
 * Per-tab on/off switch for the emojifier. The background script injects this
 * file on every toolbar click and then calls globalThis.__abgehts.toggle(), so
 * setup must be idempotent: the first injection defines the controller, later
 * injections find it and leave it (and its running transformer) alone.
 */
if (!globalThis.__abgehts) {
  /** @type {{ revert: () => void } | null} */
  let running = null;
  // Toggles run one after another, so a quick second click waits for the
  // first one's settings load instead of starting a second transformer.
  /** @type {Promise<unknown>} */
  let queue = Promise.resolve();

  async function toggleNow() {
    if (running) {
      running.revert();
      running = null;
      return false;
    }
    if (!document.body) return false;
    const settings = await createSettingsStore(api.storage.sync, mappings).load();
    running = startTextTransformer(document.body, createEmojifier(mappings, settings));
    return true;
  }

  globalThis.__abgehts = {
    /**
     * Turns emojifying on or off for this page.
     * On: loads the settings fresh, so newly enabled tiers apply without a reload.
     * Off: stops and restores the page's original text.
     * @returns {Promise<boolean>} Whether emojifying is now on.
     */
    toggle() {
      const result = queue.then(toggleNow);
      queue = result.catch(() => {});
      return result;
    },

    /** @returns {boolean} Whether emojifying is on for this page. */
    isOn() {
      return running !== null;
    }
  };
}
