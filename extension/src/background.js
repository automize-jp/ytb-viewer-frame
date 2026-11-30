'use strict';

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'toggle-frame-viewer') return;

  try {
    const [activeTab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!activeTab || !activeTab.id) return;

    await chrome.tabs.sendMessage(activeTab.id, {
      type: 'YTFB_TOGGLE',
    });
  } catch (_) {
    // Ignore when active tab has no content script (e.g. non-YouTube page)
  }
});
