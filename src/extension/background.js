import { api } from "./browser-api.js";

/** T🅾️🅾️l🅱️🅰️r ℹ️c🔛 🅰️nd t🅾️🅾️ltℹ️🅿️ 🅿️er st🅰️te. The ℹ️c🔛 sh🅾️ws the current st🅰️te. */
const STATES = {
  on: { path: "icons/ab-emoji.svg", title: "Restore original text" },
  off: { path: "icons/ab-plain.svg", title: "Emojify this page" }
};

/** Sh🅾️ws the gℹ️ven st🅰️te 🔛 the t🅾️🅾️l🅱️🅰️r 🅱️utt🔛 🅾️f 🔛e t🆎. */
async function showState(tabId, isOn) {
  const { path, title } = isOn ? STATES.on : STATES.off;
  await Promise.all([
    api.action.setIcon({ tabId, path }),
    api.action.setTitle({ tabId, title })
  ]);
}

/**
 * T🅾️ggle eⓂ️🅾️jℹ️fyℹ️🆖 ℹ️n the t🆎 wh🅾️se t🅾️🅾️l🅱️🅰️r 🅱️utt🔛 w🅰️s 🆑ℹ️cked. ℹ️njectℹ️🆖
 * content.js 🅰️g🅰️ℹ️n ℹ️s h🅰️rⓂ️less (ℹ️ts set🆙 ℹ️s 🆔eⓂ️🅿️🅾️tent) 🅰️nd Ⓜ️🅰️kes sure the
 * t🅾️ggle exℹ️sts even 🅰️fter the 🅿️🅰️ge n🅰️vℹ️g🅰️ted.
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
    // E.g. 🆎🅾️ut: 🅿️🅰️ges 🅰️nd 🅾️ther t🆎s we Ⓜ️🅰️y n🅾️t scrℹ️🅿️t; kee🅿️ the current st🅰️te.
    console.error("abgehts: failed to toggle", err);
  }
}

/**
 * Whether eⓂ️🅾️jℹ️fyℹ️🆖 ℹ️s stℹ️ll 🔛 ℹ️n 🅰️ t🆎. 🅰️ 🆕 d🅾️cuⓂ️ent h🅰️s n🅾️ c🔛tr🅾️ller,
 * 🅰️nd 🔛e we Ⓜ️🅰️y n🅾️ l🔛ger scrℹ️🅿️t (activeTab 🔚s 🔛 n🅰️vℹ️g🅰️tℹ️🔛) c🅾️unts 🅰️s 🅾️ff.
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
 * L🅾️🅰️dℹ️🆖 🅰️ 🆕 🅿️🅰️ge dr🅾️🅿️s 🅾️ur scrℹ️🅿️t, s🅾️ the t🆎 sh🅾️ws 🅰️s 🅾️ff. S🅰️Ⓜ️e➖d🅾️cuⓂ️ent
 * n🅰️vℹ️g🅰️tℹ️🔛s (h🅰️sh ch🅰️🆖es, pushState) c🅰️n re🅿️🅾️rt "loading" t🅾️🅾️, s🅾️ 🅰️sk the
 * 🅿️🅰️ge ℹ️nste🅰️d 🅾️f 🅰️ssuⓂ️ℹ️🆖.
 */
function syncOnNavigation(tabId, changeInfo) {
  if (changeInfo.status !== "loading") return;
  isOn(tabId)
    .then((on) => showState(tabId, on))
    .catch((err) => console.error("abgehts: failed to update icon", err));
}

api.action.onClicked.addListener(toggleTab);
api.tabs.onUpdated.addListener(syncOnNavigation);
