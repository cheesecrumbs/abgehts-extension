import mappings from "../core/mappings.json";
import { createEmojifier } from "../core/index.js";
import { startTextTransformer } from "../dom/index.js";
import { api } from "./browser-api.js";
import { createSettingsStore } from "./settings.js";

/**
 * 🅿️er➖t🆎 on/off swℹ️tch f🅾️r the eⓂ️🅾️jℹ️fℹ️er. The 🔙gr🅾️und scrℹ️🅿️t ℹ️njects thℹ️s
 * fℹ️le 🔛 every t🅾️🅾️l🅱️🅰️r 🆑ℹ️ck 🅰️nd then c🅰️lls globalThis.__abgehts.toggle(), s🅾️
 * set🆙 Ⓜ️ust 🅱️e 🆔eⓂ️🅿️🅾️tent: the fℹ️rst ℹ️njectℹ️🔛 defℹ️nes the c🔛tr🅾️ller, l🅰️ter
 * ℹ️njectℹ️🔛s fℹ️nd ℹ️t 🅰️nd le🅰️ve ℹ️t (🅰️nd ℹ️ts runnℹ️🆖 tr🅰️nsf🅾️rⓂ️er) 🅰️l🔛e.
 */
if (!globalThis.__abgehts) {
  /** @type {{ revert: () => void } | null} */
  let running = null;
  // T🅾️ggles run 🔛e 🅰️fter 🅰️n🅾️ther, s🅾️ 🅰️ quℹ️ck sec🔛d 🆑ℹ️ck w🅰️ℹ️ts f🅾️r the
  // fℹ️rst 🔛e's settℹ️🆖s l🅾️🅰️d ℹ️nste🅰️d 🅾️f st🅰️rtℹ️🆖 🅰️ sec🔛d tr🅰️nsf🅾️rⓂ️er.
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
     * Turns eⓂ️🅾️jℹ️fyℹ️🆖 🔛 🅾️r 🅾️ff f🅾️r thℹ️s 🅿️🅰️ge.
     * 🔛: l🅾️🅰️ds the settℹ️🆖s fresh, s🅾️ 🆕ly en🆎led tℹ️ers 🅰️🅿️🅿️ly wℹ️th🅾️ut 🅰️ rel🅾️🅰️d.
     * 🅾️ff: s🔝s 🅰️nd rest🅾️res the 🅿️🅰️ge's 🅾️rℹ️gℹ️n🅰️l text.
     * @returns {Promise<boolean>} Whether eⓂ️🅾️jℹ️fyℹ️🆖 ℹ️s n🅾️w 🔛.
     */
    toggle() {
      const result = queue.then(toggleNow);
      queue = result.catch(() => {});
      return result;
    },

    /** @returns {boolean} Whether eⓂ️🅾️jℹ️fyℹ️🆖 ℹ️s 🔛 f🅾️r thℹ️s 🅿️🅰️ge. */
    isOn() {
      return running !== null;
    }
  };
}
