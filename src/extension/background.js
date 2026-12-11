import { api } from "./browser-api.js";

/** Inject the content script into the tab whose toolbar button was clicked. */
async function injectContentScript(tab) {
  if (typeof tab?.id !== "number") return;
  try {
    await api.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
  } catch (err) {
    console.error("abgehts: failed to inject content script", err);
  }
}

api.action.onClicked.addListener(injectContentScript);
