import mappings from "../core/mappings.json";
import { createEmojifier } from "../core/index.js";
import { startTextTransformer } from "../dom/index.js";
import { api } from "./browser-api.js";
import { createSettingsStore } from "./settings.js";

// Survives repeated injections into the same tab (each click runs this file again).
const RUNNING_KEY = "__abgehtsTransformer";

/**
 * Emojify the page with the current settings. A repeat click restarts with
 * freshly loaded settings, so newly enabled tiers apply without a reload.
 * Emojifying is idempotent, so already converted text is left as it is.
 */
async function main() {
  if (!document.body) return;
  const settings = await createSettingsStore(api.storage.sync, mappings).load();
  globalThis[RUNNING_KEY]?.stop();
  globalThis[RUNNING_KEY] = startTextTransformer(document.body, createEmojifier(mappings, settings));
}

main().catch((err) => console.error("abgehts: failed to start", err));
