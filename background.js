browser.action.onClicked.addListener(async (tab) => {
  if (!tab || typeof tab.id !== "number") return;

  try {
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
  } catch (err) {
    console.error("Failed to inject emoji replacer:", err);
  }
});