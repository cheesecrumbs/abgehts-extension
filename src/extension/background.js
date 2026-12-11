import { api } from "./browser-api.js";

/**
 * Toolbar icon sizes, as PNGs: Chrome does not accept SVG action icons.
 * @param {string} name icon file name without size and extension
 */
function iconPaths(name) {
  return { 16: `icons/${name}-16.png`, 32: `icons/${name}-32.png` };
}

/** Toolbar icon and tooltip per state. The icon shows the current state. */
const STATES = {
  on: { path: iconPaths("ab-emoji"), title: "Restore original text" },
  off: { path: iconPaths("ab-plain"), title: "Emojify this page" }
};

/** Shows the given state on the toolbar button of one tab. */
async function showState(tabId, isOn) {
  const { path, title } = isOn ? STATES.on : STATES.off;
  await Promise.all([
    api.action.setIcon({ tabId, path }),
    api.action.setTitle({ tabId, title })
  ]);
}

/**
 * Toggle emojifying in the tab whose toolbar button was clicked. Injecting
 * content.js again is harmless (its setup is idempotent) and makes sure the
 * toggle exists even after the page navigated.
 */
async function toggleTab(tab) {
  if (typeof tab?.id !== "number") return;
  try {
    await api.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    const results = await api.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => globalThis.__abgehts.toggle()
    });
    await showState(tab.id, results?.[0]?.result === true);
  } catch (err) {
    // E.g. about: pages and other tabs we may not script; keep the current state.
    console.error("abgehts: failed to toggle", err);
  }
}

/**
 * Whether emojifying is still on in a tab. A new document has no controller,
 * and one we may no longer script (activeTab ends on navigation) counts as off.
 */
async function isOn(tabId) {
  try {
    const results = await api.scripting.executeScript({
      target: { tabId },
      func: () => globalThis.__abgehts?.isOn() === true
    });
    return results?.[0]?.result === true;
  } catch {
    return false;
  }
}

/**
 * Loading a new page drops our script, so the tab shows as off. Same-document
 * navigations (hash changes, pushState) can report "loading" too, so ask the
 * page instead of assuming.
 */
function syncOnNavigation(tabId, changeInfo) {
  if (changeInfo.status !== "loading") return;
  isOn(tabId)
    .then((on) => showState(tabId, on))
    .catch((err) => console.error("abgehts: failed to update icon", err));
}

api.action.onClicked.addListener(toggleTab);
api.tabs.onUpdated.addListener(syncOnNavigation);
