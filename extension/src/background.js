'use strict';

if (typeof importScripts === 'function') {
  importScripts('core/shortcutConfig.js');
}

(function (root) {
  const ShortcutConfig = root.YTShortcutConfig;
  const COMMAND_NAME = 'toggle-frame-viewer';

  async function syncBrowserCommandShortcut() {
    if (!ShortcutConfig || !chrome.storage || !chrome.storage.local) {
      return ShortcutConfig ? ShortcutConfig.DEFAULT_SHORTCUT : 'Alt+Shift+F';
    }

    let browserRaw = '';
    try {
      if (chrome.commands && typeof chrome.commands.getAll === 'function') {
        const commands = await chrome.commands.getAll();
        const found = Array.isArray(commands)
          ? commands.find((c) => c && c.name === COMMAND_NAME)
          : null;
        if (found && typeof found.shortcut === 'string') {
          browserRaw = found.shortcut.trim();
        }
      }
    } catch (_) {}

    const stored = await chrome.storage.local.get({
      [ShortcutConfig.STORAGE_KEY]: '',
      [ShortcutConfig.LAST_COMMAND_KEY]: '',
    });

    const currentSaved = stored[ShortcutConfig.STORAGE_KEY];
    const lastBrowserCmd = stored[ShortcutConfig.LAST_COMMAND_KEY];
    const parsedBrowser = ShortcutConfig.parseShortcut(browserRaw);

    if (parsedBrowser) {
      const normalizedBrowser = ShortcutConfig.serializeShortcut(parsedBrowser);
      if (normalizedBrowser !== lastBrowserCmd || !currentSaved) {
        await chrome.storage.local.set({
          [ShortcutConfig.STORAGE_KEY]: normalizedBrowser,
          [ShortcutConfig.LAST_COMMAND_KEY]: normalizedBrowser,
        });
        return normalizedBrowser;
      }
      return ShortcutConfig.normalizeShortcut(currentSaved, normalizedBrowser);
    }

    // Browser command is unassigned/cleared (e.g. wiped on refresh in Comet):
    // preserve the user's saved shortcut in storage so it never disappears.
    const resolved = ShortcutConfig.normalizeShortcut(currentSaved, ShortcutConfig.DEFAULT_SHORTCUT);
    const patch = {};
    if (!currentSaved) {
      patch[ShortcutConfig.STORAGE_KEY] = resolved;
    }
    if (lastBrowserCmd !== '') {
      patch[ShortcutConfig.LAST_COMMAND_KEY] = '';
    }
    if (Object.keys(patch).length > 0) {
      await chrome.storage.local.set(patch);
    }
    return resolved;
  }

  if (chrome.runtime && chrome.runtime.onInstalled) {
    chrome.runtime.onInstalled.addListener(() => {
      syncBrowserCommandShortcut();
    });
  }

  if (chrome.tabs && chrome.tabs.onActivated) {
    chrome.tabs.onActivated.addListener(() => {
      syncBrowserCommandShortcut();
    });
  }

  if (chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message && message.type === 'YTFB_SYNC_SHORTCUT') {
        syncBrowserCommandShortcut().then((shortcut) => {
          sendResponse({ shortcut });
        });
        return true;
      }
    });
  }

  if (chrome.commands && chrome.commands.onCommand) {
    chrome.commands.onCommand.addListener(async (command) => {
      if (command !== COMMAND_NAME) return;
      syncBrowserCommandShortcut();

      try {
        const [activeTab] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (!activeTab || !activeTab.id) return;

        await chrome.tabs.sendMessage(activeTab.id, {
          type: 'YTFB_COMMAND_TOGGLE',
        });
      } catch (_) {
        // Ignore when active tab has no content script (e.g. non-YouTube page)
      }
    });
  }

  syncBrowserCommandShortcut();
})(typeof globalThis !== 'undefined' ? globalThis : this);
