(function (root) {
  'use strict';

  const I18n = root.YTI18n;
  const ShortcutConfig = root.YTShortcutConfig;
  const controller = root.YTFramePlayerController.createPlayerController();
  const transformController = root.YTVideoTransformController.createVideoTransformController(
    root.YTFramePlayerController.findActiveVideo
  );
  transformController.attach();
  const viewer = root.YTFrameViewerUI.createViewerUI(controller, transformController);
  let lastVideoId = null;

  const defaultShortcut = ShortcutConfig ? ShortcutConfig.DEFAULT_SHORTCUT : 'Alt+Shift+F';
  let activeShortcut = defaultShortcut;
  let lastChordToggleAt = 0;

  let prefs = {
    autoScanOnOpen: false,
    autoMaxQuality: true,
    viewerOpen: false,
  };
  let prefsLoaded = false;
  let autoRestoreDone = false;

  function getOpenOptions() {
    return {
      autoScan: prefs.autoScanOnOpen,
      autoMaxQuality: prefs.autoMaxQuality,
      persist: true,
    };
  }

  function formatCurrentShortcutText() {
    return ShortcutConfig
      ? ShortcutConfig.formatShortcutText(activeShortcut)
      : activeShortcut;
  }

  function formatCurrentShortcutParts() {
    return ShortcutConfig
      ? ShortcutConfig.formatShortcutParts(activeShortcut)
      : activeShortcut.split('+');
  }

  function setActiveShortcut(nextRaw) {
    const normalized = ShortcutConfig
      ? ShortcutConfig.normalizeShortcut(nextRaw, defaultShortcut)
      : nextRaw || defaultShortcut;
    if (normalized === activeShortcut) return;
    activeShortcut = normalized;
    if (typeof viewer.setToggleShortcut === 'function') {
      viewer.setToggleShortcut(activeShortcut);
    }
    applyLauncherTranslations();
  }

  function requestBrowserShortcutSync() {
    if (typeof chrome === 'undefined' || !chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') {
      return;
    }
    try {
      chrome.runtime.sendMessage({ type: 'YTFB_SYNC_SHORTCUT' }, (res) => {
        // Read runtime.lastError to silence unchecked error when worker is waking
        void (chrome.runtime && chrome.runtime.lastError);
        if (res && res.shortcut) {
          setActiveShortcut(res.shortcut);
        }
      });
    } catch (_) {}
  }

  function toggleViewerFromChord() {
    const now = Date.now();
    if (now - lastChordToggleAt < 250) {
      return Promise.resolve(false);
    }
    lastChordToggleAt = now;
    return Promise.resolve(viewer.toggle(getOpenOptions()));
  }

  function isVideoRoute() {
    const p = location.pathname || '';
    return p.startsWith('/watch') || p.startsWith('/shorts/') || p.startsWith('/live/');
  }

  function maybeAutoRestoreViewer() {
    if (!prefsLoaded || !prefs.viewerOpen || autoRestoreDone || viewer.isOpen() || !isVideoRoute()) {
      return;
    }
    const video = root.YTFramePlayerController.findActiveVideo();
    if (!video) return;
    if (video.readyState >= 1) {
      autoRestoreDone = true;
      viewer.open({
        autoScan: prefs.autoScanOnOpen,
        autoMaxQuality: prefs.autoMaxQuality,
        persist: false,
      });
      return;
    }
    video.addEventListener('loadedmetadata', maybeAutoRestoreViewer, { once: true });
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(
      {
        autoScanOnOpen: false,
        autoMaxQuality: true,
        viewerOpen: false,
        language: 'auto',
        toggleShortcut: defaultShortcut,
      },
      (res) => {
        prefs.autoScanOnOpen = Boolean(res && res.autoScanOnOpen);
        prefs.autoMaxQuality =
          res && res.autoMaxQuality !== undefined ? Boolean(res.autoMaxQuality) : true;
        prefs.viewerOpen = Boolean(res && res.viewerOpen);
        if (res && res.toggleShortcut) {
          activeShortcut = ShortcutConfig
            ? ShortcutConfig.normalizeShortcut(res.toggleShortcut, defaultShortcut)
            : res.toggleShortcut;
        }
        if (typeof viewer.setToggleShortcut === 'function') {
          viewer.setToggleShortcut(activeShortcut);
        }
        if (I18n) {
          I18n.setLanguagePref(res && res.language ? res.language : 'auto');
        }
        applyLauncherTranslations();
        requestBrowserShortcutSync();
        prefsLoaded = true;
        maybeAutoRestoreViewer();
      }
    );

    if (chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes.language && I18n) {
          I18n.setLanguagePref(changes.language.newValue || 'auto');
        }
        if (changes.toggleShortcut && changes.toggleShortcut.newValue) {
          setActiveShortcut(changes.toggleShortcut.newValue);
        }
      });
    }
  } else {
    prefsLoaded = true;
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      requestBrowserShortcutSync();
    }
  });

  function isEditableTarget(target) {
    if (!target) return false;
    const tag = (target.tagName || '').toLowerCase();
    return (
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'select' ||
      Boolean(target.isContentEditable)
    );
  }

  function updatePlayerButtonTooltip(btn) {
    if (!btn) return;
    const shortcut = formatCurrentShortcutText();
    btn.title = I18n
      ? I18n.t('launcher.playerTitle', { shortcut })
      : `View frame by frame at current ts (${shortcut})`;
    btn.setAttribute(
      'aria-label',
      I18n ? I18n.t('launcher.playerAria', { shortcut }) : `Frame-by-Frame Viewer (${shortcut})`
    );
  }

  function injectPlayerControlButton() {
    const rightControls = document.querySelector('#movie_player .ytp-right-controls');
    if (!rightControls) return;
    const existingBtn = rightControls.querySelector('#ytfb-player-btn');
    if (existingBtn) {
      updatePlayerButtonTooltip(existingBtn);
      return;
    }

    const btn = document.createElement('button');
    btn.id = 'ytfb-player-btn';
    btn.className = 'ytp-button';
    btn.type = 'button';
    updatePlayerButtonTooltip(btn);
    btn.style.display = 'inline-flex';
    btn.style.alignItems = 'center';
    btn.style.justifyContent = 'center';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2.5" y="4.5" width="19" height="15" rx="2.5"></rect>
        <path d="M6.5 4.5v15M17.5 4.5v15"></path>
        <polygon points="10.5,9.2 14.8,12 10.5,14.8" fill="currentColor" stroke="none"></polygon>
      </svg>
    `;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      viewer.toggle(getOpenOptions());
    });

    rightControls.insertBefore(btn, rightControls.firstChild);
  }

  let belowLauncherHost = null;
  let belowLauncherBtn = null;
  let belowLauncherKeycaps = null;

  function syncBelowLauncherTheme() {
    if (!belowLauncherHost) return;
    const isDark = document.documentElement.hasAttribute('dark');
    belowLauncherHost.classList.toggle('ytfb-light', !isDark);
  }

  function updateBelowLauncherState() {
    if (!belowLauncherBtn) return;
    const open = viewer.isOpen();
    const floating = typeof viewer.isFloating === 'function' ? viewer.isFloating() : false;
    if (belowLauncherHost) {
      belowLauncherHost.classList.toggle('ytfb-docked-hidden', open && !floating);
    }

    const shortcut = formatCurrentShortcutText();
    const parts = formatCurrentShortcutParts();

    belowLauncherBtn.classList.toggle('is-open', open);
    belowLauncherBtn.title = I18n
      ? I18n.t('launcher.belowTitle', { shortcut })
      : `Open / close Frame-by-Frame Viewer at current ts (${shortcut})`;

    const labelEl = belowLauncherBtn.querySelector('.ytfb-label');
    if (labelEl) {
      labelEl.textContent = open
        ? I18n
          ? I18n.t('launcher.close')
          : 'Close Frame Viewer'
        : I18n
          ? I18n.t('launcher.open')
          : 'View Frame at current ts';
    }

    if (belowLauncherKeycaps) {
      belowLauncherKeycaps.innerHTML = '';
      parts.forEach((part) => {
        const cap = document.createElement('kbd');
        cap.className = 'ytfb-cap';
        cap.textContent = part;
        belowLauncherKeycaps.appendChild(cap);
      });
    }
  }

  function applyLauncherTranslations() {
    const playerBtn = document.querySelector('#ytfb-player-btn');
    if (playerBtn) {
      updatePlayerButtonTooltip(playerBtn);
    }
    updateBelowLauncherState();
  }

  if (I18n) {
    I18n.onChange(applyLauncherTranslations);
  }

  function injectBelowVideoButton() {
    const belowEl = document.querySelector('#below');
    if (!belowEl) return;

    const existing = belowEl.querySelector('#ytfb-below-launcher');
    if (existing) {
      belowLauncherHost = existing;
      syncBelowLauncherTheme();
      updateBelowLauncherState();
      return;
    }

    const host = document.createElement('div');
    host.id = 'ytfb-below-launcher';
    belowLauncherHost = host;
    syncBelowLauncherTheme();

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          display: flex;
          align-items: center;
          margin: 10px 0 8px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Yu Gothic UI", "Malgun Gothic", "Microsoft YaHei", "PingFang SC", sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        :host(.ytfb-docked-hidden) {
          display: none !important;
        }
        .launch-btn {
          appearance: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 34px;
          padding: 0 9px 0 7px;
          border-radius: 8px;
          border: 1px solid #2a2e3b;
          background: #14161d;
          color: #f4f6fa;
          font-family: inherit;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        .launch-btn:hover {
          background: #1d202b;
          border-color: #3a4052;
        }
        .launch-btn:focus-visible {
          outline: 2px solid #38bdf8;
          outline-offset: 2px;
        }
        .brand-mark {
          width: 20px;
          height: 20px;
          border-radius: 5px;
          background: #ef4444;
          color: #ffffff;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .ytfb-label {
          line-height: 1;
          white-space: nowrap;
        }
        .ytfb-keycaps {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          margin-left: 2px;
        }
        .ytfb-cap {
          display: inline-block;
          padding: 1px 5px;
          min-width: 18px;
          text-align: center;
          border-radius: 4px;
          background: #090a0e;
          border: 1px solid #2b3040;
          color: #cbd2df;
          font-size: 10.5px;
          font-weight: 600;
          line-height: 1.35;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        }
        .launch-btn.is-open {
          background: #1f1417;
          border-color: rgba(239, 68, 68, 0.55);
          color: #fecaca;
        }
        .launch-btn.is-open:hover {
          background: #2a191e;
          border-color: rgba(239, 68, 68, 0.8);
        }
        .launch-btn.is-open .ytfb-cap {
          background: rgba(9, 10, 14, 0.72);
          border-color: rgba(239, 68, 68, 0.35);
          color: #fecaca;
        }

        /* Adaptive Light Theme for YouTube Light Mode */
        :host(.ytfb-light) .launch-btn {
          background: #f3f5f8;
          border-color: #d5dae3;
          color: #0f172a;
        }
        :host(.ytfb-light) .launch-btn:hover {
          background: #e8ecf2;
          border-color: #bcc4d2;
        }
        :host(.ytfb-light) .ytfb-cap {
          background: #ffffff;
          border-color: #cbd2df;
          color: #334155;
        }
        :host(.ytfb-light) .launch-btn.is-open {
          background: #fef2f2;
          border-color: rgba(220, 38, 38, 0.45);
          color: #b91c1c;
        }
        :host(.ytfb-light) .launch-btn.is-open:hover {
          background: #fee2e2;
        }
        :host(.ytfb-light) .launch-btn.is-open .ytfb-cap {
          background: #ffffff;
          border-color: rgba(220, 38, 38, 0.35);
          color: #b91c1c;
        }
      </style>
      <button type="button" class="launch-btn">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2.5" y="4.5" width="19" height="15" rx="2.5"></rect>
            <path d="M6.5 4.5v15M17.5 4.5v15"></path>
            <polygon points="10.5,9.2 14.8,12 10.5,14.8" fill="currentColor" stroke="none"></polygon>
          </svg>
        </span>
        <span class="ytfb-label"></span>
        <span class="ytfb-keycaps"></span>
      </button>
    `;

    belowLauncherBtn = shadow.querySelector('.launch-btn');
    belowLauncherKeycaps = shadow.querySelector('.ytfb-keycaps');

    belowLauncherBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      viewer.toggle(getOpenOptions());
    });

    const firstChild = belowEl.firstElementChild;
    if (firstChild) {
      belowEl.insertBefore(host, firstChild);
    } else {
      belowEl.appendChild(host);
    }
    updateBelowLauncherState();
  }

  viewer.onVisibilityChange((isOpen, meta) => {
    updateBelowLauncherState();
    if (!meta || meta.persist !== false) {
      prefs.viewerOpen = isOpen;
      autoRestoreDone = true;
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ viewerOpen: isOpen });
      }
    }
  });

  function onKeyDown(e) {
    const actualTarget =
      typeof e.composedPath === 'function' && e.composedPath().length > 0
        ? e.composedPath()[0]
        : e.target;
    if (isEditableTarget(actualTarget)) return;

    if (ShortcutConfig && ShortcutConfig.matchesKeyboardEvent(e, activeShortcut)) {
      e.preventDefault();
      e.stopPropagation();
      toggleViewerFromChord();
      return;
    }

    if (!viewer.isOpen()) return;

    const noMod = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (e.key === 'Escape' && noMod) {
      e.preventDefault();
      e.stopPropagation();
      if (
        typeof viewer.closeShortcutsDialogIfOpen === 'function' &&
        viewer.closeShortcutsDialogIfOpen()
      ) {
        return;
      }
      viewer.close();
      return;
    }

    if (noMod && (e.key === 'ArrowLeft' || e.key === ',')) {
      e.preventDefault();
      e.stopPropagation();
      controller.stepFrames(-1).then(() => viewer.refreshZoomCanvasIfOpen());
      return;
    }

    if (noMod && (e.key === 'ArrowRight' || e.key === '.')) {
      e.preventDefault();
      e.stopPropagation();
      controller.stepFrames(1).then(() => viewer.refreshZoomCanvasIfOpen());
      return;
    }

    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      controller.stepFrames(-5).then(() => viewer.refreshZoomCanvasIfOpen());
      return;
    }

    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      controller.stepFrames(5).then(() => viewer.refreshZoomCanvasIfOpen());
      return;
    }

    if (noMod && e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      controller.togglePlayPause();
      return;
    }

    if (noMod && e.code === 'KeyA') {
      e.preventDefault();
      e.stopPropagation();
      controller.pinAnchor();
      return;
    }

    if (noMod && e.code === 'KeyR') {
      e.preventDefault();
      e.stopPropagation();
      controller.jumpToAnchor().then(() => viewer.refreshZoomCanvasIfOpen());
      return;
    }

    if (noMod && e.code === 'KeyC') {
      e.preventDefault();
      e.stopPropagation();
      viewer.triggerFilmstripScan();
      return;
    }

    if (noMod && !e.shiftKey && e.code === 'KeyH') {
      e.preventDefault();
      e.stopPropagation();
      transformController.toggleFlipX();
      return;
    }

    if (noMod && !e.shiftKey && e.code === 'KeyV') {
      e.preventDefault();
      e.stopPropagation();
      transformController.toggleFlipY();
      return;
    }

    if (noMod && e.code === 'KeyS') {
      e.preventDefault();
      e.stopPropagation();
      const res = controller.downloadCurrentFramePng();
      if (!res.ok) {
        viewer.showBanner(res.error, 'error');
      } else {
        viewer.showBanner(
          I18n ? I18n.t('banner.savedPng', { filename: res.filename }) : `Saved ${res.filename}`,
          'info',
          2500
        );
      }
    }
  }

  window.addEventListener('keydown', onKeyDown, true);

  document.addEventListener('fullscreenchange', () => {
    if (viewer.isOpen()) {
      viewer.mountHost();
    }
  });

  function syncYouTubePage() {
    controller.refreshVideoAndMeta().then((video) => {
      const state = controller.getState();
      const videoChanged = Boolean(state.videoId && lastVideoId && state.videoId !== lastVideoId);
      if (videoChanged) {
        transformController.reset();
      }
      if (state.videoId) {
        lastVideoId = state.videoId;
      }
      if (video) {
        transformController.bindVideo(video);
      }
      if (viewer.isOpen() && videoChanged && prefs.autoMaxQuality) {
        controller.ensureHighestQuality();
      }
      maybeAutoRestoreViewer();
    });
    injectPlayerControlButton();
    injectBelowVideoButton();
    if (viewer.isOpen()) {
      viewer.mountHost();
    }
  }

  window.addEventListener('yt-navigate-finish', syncYouTubePage);
  window.addEventListener('yt-page-data-updated', syncYouTubePage);

  const themeObserver = new MutationObserver(() => {
    syncBelowLauncherTheme();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['dark'],
  });

  let domSyncTimer = null;
  const observer = new MutationObserver(() => {
    if (domSyncTimer) return;
    domSyncTimer = setTimeout(() => {
      domSyncTimer = null;
      injectPlayerControlButton();
      injectBelowVideoButton();
      maybeAutoRestoreViewer();
    }, 350);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || !message.type) return;

      if (message.type === 'YTFB_GET_STATUS') {
        controller.refreshVideoAndMeta().then(() => {
          sendResponse({
            ...controller.getState(),
            isOpen: viewer.isOpen(),
          });
        });
        return true;
      }

      if (message.type === 'YTFB_COMMAND_TOGGLE') {
        toggleViewerFromChord().then(() => {
          sendResponse({
            ...controller.getState(),
            isOpen: viewer.isOpen(),
          });
        });
        return true;
      }

      if (message.type === 'YTFB_TOGGLE') {
        Promise.resolve(viewer.toggle(getOpenOptions())).then(() => {
          sendResponse({
            ...controller.getState(),
            isOpen: viewer.isOpen(),
          });
        });
        return true;
      }

      if (message.type === 'YTFB_PLAY_PAUSE') {
        const state = controller.togglePlayPause() || controller.getState();
        sendResponse({
          ...state,
          isOpen: viewer.isOpen(),
        });
        return false;
      }

      if (message.type === 'YTFB_STEP') {
        const delta = Number(message.delta) || 0;
        controller.stepFrames(delta).then((state) => {
          viewer.refreshZoomCanvasIfOpen();
          sendResponse({
            ...state,
            isOpen: viewer.isOpen(),
          });
        });
        return true;
      }

      if (message.type === 'YTFB_SAVE_PNG') {
        const res = controller.downloadCurrentFramePng();
        if (viewer.isOpen()) {
          if (!res.ok) {
            viewer.showBanner(res.error, 'error');
          } else {
            viewer.showBanner(
              I18n ? I18n.t('banner.savedPng', { filename: res.filename }) : `Saved ${res.filename}`,
              'info',
              2500
            );
          }
        }
        sendResponse({
          ...res,
          state: {
            ...controller.getState(),
            isOpen: viewer.isOpen(),
          },
        });
        return false;
      }

      if (message.type === 'YTFB_SCAN_STRIP') {
        viewer.triggerFilmstripScan().then((scanRes) => {
          sendResponse({
            ...(scanRes || { ok: true }),
            state: {
              ...controller.getState(),
              isOpen: viewer.isOpen(),
            },
          });
        });
        return true;
      }

      if (message.type === 'YTFB_SET_PREFS' && message.prefs) {
        const wasAutoMax = prefs.autoMaxQuality;
        if (message.prefs.toggleShortcut) {
          setActiveShortcut(message.prefs.toggleShortcut);
        }
        prefs = { ...prefs, ...message.prefs };
        if (!wasAutoMax && prefs.autoMaxQuality && viewer.isOpen()) {
          controller.ensureHighestQuality();
        }
        sendResponse({ ok: true });
      }
    });
  }

  syncYouTubePage();
})(typeof globalThis !== 'undefined' ? globalThis : this);
