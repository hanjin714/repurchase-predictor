const DEFAULTS = {
  gatewayUrl: "http://127.0.0.1:8731",
  gatewayToken: ""
};

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(Object.keys(DEFAULTS));
  await chrome.storage.local.set({ ...DEFAULTS, ...existing });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "commerce-claw:get-config") {
    chrome.storage.local.get(Object.keys(DEFAULTS)).then(sendResponse);
    return true;
  }

  if (message.type === "commerce-claw:set-config") {
    chrome.storage.local.set(message.config).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (message.type === "commerce-claw:tab") {
    sendResponse({ tabId: sender.tab?.id, url: sender.tab?.url });
    return false;
  }

  return false;
});
