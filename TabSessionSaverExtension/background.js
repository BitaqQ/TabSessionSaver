browser.tabs.onActivated.addListener((activeInfo) => {
  console.log(`Tab activated: ${activeInfo.tabId}`);
});

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    console.log(`Tab loaded: ${tab.title}`);
  }
});

browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSessionInfo') {
    browser.storage.local.get(['tab_session'], (result) => {
      sendResponse(result.tab_session || null);
    });
    return true;
  }
});

browser.runtime.onInstalled.addListener(() => {
  console.log('Tab Session Saver installed');
});
