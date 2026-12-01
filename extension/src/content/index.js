(function (root) {
  'use strict';

  const I18n = root.YTI18n;
  const controller = root.YTFramePlayerController.createPlayerController();
  const transformController = root.YTVideoTransformController.createVideoTransformController(
    root.YTFramePlayerController.findActiveVideo
  );
  transformController.attach();
  const viewer = root.YTFrameViewerUI.createViewerUI(controller, transformController);
  let lastVideoId = null;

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
      { autoScanOnOpen: false, autoMaxQuality: true, viewerOpen: false, language: 'auto' },
      (res) => {
        prefs.autoScanOnOpen = Boolean(res && res.autoScanOnOpen);
        prefs.autoMaxQuality = res && res.autoMaxQuality !== undefined ? Boolean(res.autoMaxQuality) : true;
        prefs.viewerOpen = Boolean(res && res.viewerOpen);
        if (I18n) {
          I18n.setLanguagePref(res && res.language ? res.language : 'auto');
        }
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
      });
    }
  } else {
    prefsLoaded = true;
  }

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

  function injectPlayerControlButton() {
    const rightControls = document.querySelector('#movie_player .ytp-right-controls');
    if (!rightControls) return;
    if (rightControls.querySelector('#ytfb-player-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'ytfb-player-btn';
    btn.className = 'ytp-button';
    btn.type = 'button';
    btn.title = I18n ? I18n.t('launcher.playerTitle') : 'View frame by frame at current ts (Alt+F)';
    btn.setAttribute(
      'aria-label',
      I18n ? I18n.t('launcher.playerAria') : 'Frame-by-Frame Viewer (Alt+F)'
    );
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

  let belowLauncherBtn = null;
  let belowLauncherHint = null;

  function updateBelowLauncherState() {
    if (!belowLauncherBtn) return;
    const open = viewer.isOpen();
    belowLauncherBtn.classList.toggle('is-open', open);
    belowLauncherBtn.title = I18n
      ? I18n.t('launcher.belowTitle')
      : 'Open / close Frame-by-Frame Viewer at current ts (Alt+F)';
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
    if (belowLauncherHint) {
      belowLauncherHint.textContent = open
        ? I18n
          ? I18n.t('launcher.isOpen')
          : 'Open'
        : 'Alt+F';
    }
  }

  function applyLauncherTranslations() {
    const playerBtn = document.querySelector('#ytfb-player-btn');
    if (playerBtn && I18n) {
      playerBtn.title = I18n.t('launcher.playerTitle');
      playerBtn.setAttribute('aria-label', I18n.t('launcher.playerAria'));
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
      const isDark = document.documentElement.hasAttribute('dark');
      existing.classList.toggle('ytfb-light', !isDark);
      updateBelowLauncherState();
      return;
    }

    const host = document.createElement('div');
    host.id = 'ytfb-below-launcher';
    if (!document.documentElement.hasAttribute('dark')) {
      host.classList.add('ytfb-light');
    }

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 10px 0 8px;
          font-family: "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .launch-btn {
          appearance: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 36px;
          padding: 0 14px;
          border-radius: 18px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.1);
          color: #f1f5f9;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.14s ease, border-color 0.14s ease;
        }
        .launch-btn:hover {
          background: rgba(255, 255, 255, 0.18);
          border-color: rgba(255, 255, 255, 0.28);
        }
        .launch-btn.is-open {
          background: rgba(239, 68, 68, 0.22);
          border-color: rgba(239, 68, 68, 0.65);
          color: #fecaca;
        }
        .launch-btn.is-open:hover {
          background: rgba(239, 68, 68, 0.32);
        }
        .ytfb-kbd {
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.28);
          color: #cbd5e1;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        }
        :host(.ytfb-light) .launch-btn {
          background: rgba(0, 0, 0, 0.05);
          border-color: rgba(0, 0, 0, 0.12);
          color: #0f0f0f;
        }
        :host(.ytfb-light) .launch-btn:hover {
          background: rgba(0, 0, 0, 0.1);
        }
        :host(.ytfb-light) .launch-btn.is-open {
          background: rgba(239, 68, 68, 0.12);
          border-color: rgba(220, 38, 38, 0.55);
          color: #b91c1c;
        }
        :host(.ytfb-light) .ytfb-kbd {
          background: rgba(0, 0, 0, 0.08);
          color: #475569;
        }
      </style>
      <button type="button" class="launch-btn" title="Frame-by-Frame Viewer (Alt+F)">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.5"></rect>
          <path d="M6.5 4.5v15M17.5 4.5v15"></path>
          <polygon points="10.5,9.2 14.8,12 10.5,14.8" fill="currentColor" stroke="none"></polygon>
        </svg>
        <span class="ytfb-label"></span>
        <span class="ytfb-kbd">Alt+F</span>
      </button>
    `;

    belowLauncherBtn = shadow.querySelector('.launch-btn');
    belowLauncherHint = shadow.querySelector('.ytfb-kbd');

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

    // Alt+F toggles the Frame-by-Frame Viewer at current ts
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyF') {
      e.preventDefault();
      e.stopPropagation();
      viewer.toggle(getOpenOptions());
      return;
    }

    if (!viewer.isOpen()) return;

    const noMod = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (e.key === 'Escape' && noMod) {
      e.preventDefault();
      e.stopPropagation();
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

      if (message.type === 'YTFB_TOGGLE') {
        Promise.resolve(viewer.toggle(getOpenOptions())).then(() => {
          sendResponse({
            ...controller.getState(),
            isOpen: viewer.isOpen(),
          });
        });
        return true;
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

      if (message.type === 'YTFB_SCAN_STRIP') {
        viewer.triggerFilmstripScan().then(() => {
          sendResponse({ ok: true });
        });
        return true;
      }

      if (message.type === 'YTFB_SET_PREFS' && message.prefs) {
        const wasAutoMax = prefs.autoMaxQuality;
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
