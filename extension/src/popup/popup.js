'use strict';

(function (root) {
  const I18n = root.YTI18n;
  const ShortcutConfig = root.YTShortcutConfig;
  const FrameMath = root.YTFrameMath;

  const QUALITY_MAP = {
    highres: '4320p',
    hd2880: '2880p',
    hd2160: '2160p',
    hd1440: '1440p',
    hd1080: '1080p',
    hd720: '720p',
    large: '480p',
    medium: '360p',
    small: '240p',
    tiny: '144p',
  };

  const notYoutubeEl = document.getElementById('not-youtube');
  const openYoutubeBtn = document.getElementById('btn-open-youtube');
  const youtubePanelEl = document.getElementById('youtube-panel');
  const statusPill = document.getElementById('status-pill');
  const statusTextEl = document.getElementById('status-text');
  const hudPlayBadge = document.getElementById('hud-play-badge');
  const hudQualityEl = document.getElementById('hud-quality');
  const metricFpsEl = document.getElementById('metric-fps');
  const videoTitleEl = document.getElementById('video-title');
  const waitingHintEl = document.getElementById('waiting-hint');
  const metricTsEl = document.getElementById('metric-ts');
  const metricDurationEl = document.getElementById('metric-duration');
  const metricFrameEl = document.getElementById('metric-frame');
  const hudAnchorRow = document.getElementById('hud-anchor-row');
  const hudAnchorTs = document.getElementById('hud-anchor-ts');
  const hudAnchorDelta = document.getElementById('hud-anchor-delta');
  const toggleBtn = document.getElementById('btn-toggle-viewer');
  const toggleLabelEl = document.getElementById('toggle-viewer-label');
  const toggleBtnKeycaps = document.getElementById('toggle-btn-keycaps');
  const playPauseBtn = document.getElementById('btn-play-pause');
  const iconPlay = document.getElementById('icon-play');
  const iconPause = document.getElementById('icon-pause');
  const scanBtn = document.getElementById('btn-scan-strip');
  const scanLabelEl = document.getElementById('scan-strip-label');
  const savePngBtn = document.getElementById('btn-save-png');
  const feedbackBar = document.getElementById('action-feedback');
  const feedbackText = document.getElementById('feedback-text');
  const recordShortcutBtn = document.getElementById('btn-record-shortcut');
  const recorderKeycapsEl = document.getElementById('recorder-keycaps');
  const resetShortcutBtn = document.getElementById('btn-reset-shortcut');
  const drawerToggleKeycaps = document.getElementById('drawer-toggle-keycaps');
  const browserShortcutKeycaps = document.getElementById('browser-shortcut-keycaps');
  const autoScanCheckbox = document.getElementById('opt-auto-scan');
  const autoMaxQualityCheckbox = document.getElementById('opt-auto-max-quality');
  const langSelect = document.getElementById('opt-language');
  const openShortcutsBtn = document.getElementById('btn-open-shortcuts');
  const stepButtons = Array.from(document.querySelectorAll('.btn-step'));

  const defaultShortcut = ShortcutConfig ? ShortcutConfig.DEFAULT_SHORTCUT : 'Alt+Shift+F';
  let activeShortcut = defaultShortcut;
  let isRecordingShortcut = false;
  let activeTabId = null;
  let pollTimer = null;
  let feedbackTimer = null;
  let isYouTubePage = false;
  let pendingScan = false;
  let lastStatusRes = null;

  function t(key, vars) {
    return I18n ? I18n.t(key, vars) : key;
  }

  function renderKeycapsInto(container, parts) {
    if (!container) return;
    container.innerHTML = '';
    parts.forEach((part) => {
      const kbd = document.createElement('kbd');
      kbd.textContent = part;
      container.appendChild(kbd);
    });
  }

  function renderAllShortcutBadges() {
    const parts = ShortcutConfig
      ? ShortcutConfig.formatShortcutParts(activeShortcut)
      : activeShortcut.split('+');

    if (!isRecordingShortcut) {
      renderKeycapsInto(recorderKeycapsEl, parts);
    }
    renderKeycapsInto(toggleBtnKeycaps, parts);
    renderKeycapsInto(drawerToggleKeycaps, parts);
    renderKeycapsInto(browserShortcutKeycaps, parts);

    if (resetShortcutBtn) {
      const isDefault =
        (ShortcutConfig
          ? ShortcutConfig.normalizeShortcut(activeShortcut)
          : activeShortcut) === defaultShortcut;
      resetShortcutBtn.classList.toggle('hidden', isDefault);
    }
  }

  function setRecordingMode(recording) {
    isRecordingShortcut = Boolean(recording);
    if (!recordShortcutBtn || !recorderKeycapsEl) return;
    recordShortcutBtn.classList.toggle('is-recording', isRecordingShortcut);
    if (isRecordingShortcut) {
      recorderKeycapsEl.textContent = t('popup.shortcut.recording');
    } else {
      renderAllShortcutBadges();
    }
  }

  async function saveActiveShortcut(nextShortcut) {
    const normalized = ShortcutConfig
      ? ShortcutConfig.normalizeShortcut(nextShortcut, defaultShortcut)
      : nextShortcut || defaultShortcut;
    activeShortcut = normalized;
    setRecordingMode(false);
    await chrome.storage.local.set({ toggleShortcut: normalized });
    await sendToActiveTab({
      type: 'YTFB_SET_PREFS',
      prefs: { toggleShortcut: normalized },
    });
  }

  function formatShortDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return '';
    const totalSec = Math.floor(seconds);
    const s = String(totalSec % 60).padStart(2, '0');
    const totalMin = Math.floor(totalSec / 60);
    const m = String(totalMin % 60).padStart(2, '0');
    const h = Math.floor(totalMin / 60);
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${m}:${s}`;
    }
    return `${m}:${s}`;
  }

  function formatQualitySpec(res) {
    if (!res) return null;
    const mapped = res.currentQuality && QUALITY_MAP[res.currentQuality];
    let base = null;
    if (mapped) {
      const fpsNum = Number(res.fps);
      const hfrSuffix = Number.isFinite(fpsNum) && fpsNum >= 48 ? String(Math.round(fpsNum)) : '';
      base = `${mapped}${hfrSuffix}`;
    } else if (res.videoWidth > 0 && res.videoHeight > 0) {
      base = `${res.videoWidth}×${res.videoHeight}`;
    }
    if (!base) return null;

    const isMax = Boolean(
      res.bestQuality && res.currentQuality && res.currentQuality === res.bestQuality
    );
    const tooltipDims =
      res.videoWidth > 0 && res.videoHeight > 0
        ? `${t('viewer.qualityTitle')}: ${res.videoWidth}×${res.videoHeight}`
        : t('viewer.qualityTitle');

    return {
      label: isMax ? `${base} · MAX` : base,
      isMax,
      tooltip: tooltipDims,
    };
  }

  function showFeedback(text, kind = 'info', ttlMs = 3500) {
    if (!feedbackBar || !feedbackText) return;
    if (feedbackTimer) clearTimeout(feedbackTimer);

    feedbackText.textContent = text;
    feedbackBar.title = text;
    feedbackBar.classList.toggle('is-error', kind === 'error');
    feedbackBar.classList.remove('hidden');

    if (ttlMs > 0) {
      feedbackTimer = setTimeout(() => {
        feedbackBar.classList.add('hidden');
      }, ttlMs);
    }
  }

  function populateLanguageOptions() {
    if (!langSelect || !I18n) return;
    const currentPref = I18n.getLanguagePref();
    langSelect.innerHTML = '';
    I18n.getLanguageOptions().forEach((opt) => {
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      langSelect.appendChild(optionEl);
    });
    langSelect.value = currentPref;
  }

  function applyTranslations() {
    if (!I18n) return;
    document.documentElement.lang = I18n.getLanguage();
    I18n.applyToDom(document);
    populateLanguageOptions();
    if (isRecordingShortcut && recorderKeycapsEl) {
      recorderKeycapsEl.textContent = t('popup.shortcut.recording');
    } else {
      renderAllShortcutBadges();
    }

    if (isYouTubePage) {
      renderStatus(lastStatusRes);
    }
  }

  function setDisabledAll(disabled) {
    toggleBtn.disabled = disabled;
    playPauseBtn.disabled = disabled;
    scanBtn.disabled = disabled;
    savePngBtn.disabled = disabled;
    stepButtons.forEach((b) => {
      b.disabled = disabled;
    });
  }

  function renderPlayPauseIcon(paused) {
    const isPaused = paused !== false;
    playPauseBtn.classList.toggle('is-playing', !isPaused);
    iconPlay.classList.toggle('hidden', !isPaused);
    iconPause.classList.toggle('hidden', isPaused);
  }

  function renderStatus(res) {
    lastStatusRes = res;

    if (!res || !res.hasVideo) {
      statusTextEl.textContent = t('popup.status.waiting');
      statusPill.className = 'status-pill pill-muted';
      hudPlayBadge.classList.add('hidden');
      hudQualityEl.classList.add('hidden');
      metricFpsEl.textContent = '-- FPS';

      videoTitleEl.textContent = t('popup.noVideo');
      videoTitleEl.removeAttribute('title');
      waitingHintEl.classList.remove('hidden');

      metricTsEl.textContent = '--:--.---';
      metricDurationEl.textContent = '';
      metricFrameEl.textContent = '--';
      hudAnchorRow.classList.add('hidden');

      toggleBtn.classList.remove('is-open');
      toggleLabelEl.textContent = t('popup.openViewer');
      scanLabelEl.textContent = t('popup.scanStripShort');
      renderPlayPauseIcon(true);
      setDisabledAll(true);
      return;
    }

    waitingHintEl.classList.add('hidden');
    setDisabledAll(false);

    const isScanningNow = Boolean(res.isScanning) || pendingScan;
    scanBtn.disabled = isScanningNow;
    scanLabelEl.textContent = isScanningNow ? t('popup.scanningStrip') : t('popup.scanStripShort');

    const titleText = res.title || res.videoId || 'YouTube Video';
    videoTitleEl.textContent = titleText;
    videoTitleEl.title = titleText;

    metricTsEl.textContent = res.formattedTime || '--:--.---';
    const shortDur = !res.isLive ? formatShortDuration(res.duration) : '';
    metricDurationEl.textContent = shortDur ? `/ ${shortDur}` : '';
    metricFrameEl.textContent = `#${res.frameIndex ?? 0}`;

    const fpsVal = res.fpsLabel || '30';
    const fpsSuffix =
      res.fpsSource === 'manual' ? ' · M' : res.fpsSource === 'est' ? ' · ~' : '';
    metricFpsEl.textContent = `${fpsVal} FPS${fpsSuffix}`;

    const qualitySpec = formatQualitySpec(res);
    if (qualitySpec) {
      hudQualityEl.textContent = qualitySpec.label;
      hudQualityEl.title = qualitySpec.tooltip;
      hudQualityEl.classList.toggle('is-max', qualitySpec.isMax);
      hudQualityEl.classList.remove('hidden');
    } else {
      hudQualityEl.classList.add('hidden');
    }

    hudPlayBadge.classList.remove('hidden');
    if (res.isLive && !res.paused) {
      hudPlayBadge.textContent = t('popup.state.live');
      hudPlayBadge.className = 'tech-tag is-live';
    } else if (res.paused) {
      hudPlayBadge.textContent = t('popup.state.paused');
      hudPlayBadge.className = 'tech-tag';
    } else {
      hudPlayBadge.textContent = t('popup.state.playing');
      hudPlayBadge.className = 'tech-tag';
    }
    renderPlayPauseIcon(Boolean(res.paused));

    if (res.anchorTime !== null && res.anchorTime !== undefined && res.anchorDelta) {
      hudAnchorRow.classList.remove('hidden');
      hudAnchorTs.textContent =
        res.anchorFormatted ||
        (FrameMath ? FrameMath.formatTimestamp(res.anchorTime) : String(res.anchorTime));
      hudAnchorDelta.textContent = FrameMath
        ? FrameMath.formatSignedDelta(res.anchorDelta.deltaFrames, res.anchorDelta.deltaSeconds)
        : `${res.anchorDelta.deltaFrames}f`;
    } else {
      hudAnchorRow.classList.add('hidden');
    }

    if (res.isOpen) {
      statusTextEl.textContent = t('popup.status.open');
      statusPill.className = 'status-pill pill-active';
      toggleLabelEl.textContent = t('popup.closeViewer');
      toggleBtn.classList.add('is-open');
    } else {
      statusTextEl.textContent = t('popup.status.ready');
      statusPill.className = 'status-pill pill-ready';
      toggleLabelEl.textContent = t('popup.openViewer');
      toggleBtn.classList.remove('is-open');
    }
  }

  async function sendToActiveTab(message) {
    if (!activeTabId) return null;
    try {
      return await chrome.tabs.sendMessage(activeTabId, message);
    } catch (_) {
      return null;
    }
  }

  async function refreshStatus() {
    const res = await sendToActiveTab({ type: 'YTFB_GET_STATUS' });
    renderStatus(res);
  }

  function openExternalTab(url) {
    if (typeof chrome !== 'undefined' && chrome.tabs && typeof chrome.tabs.create === 'function') {
      chrome.tabs.create({ url });
    }
  }

  async function init() {
    const stored = await chrome.storage.local.get({
      autoScanOnOpen: false,
      autoMaxQuality: true,
      language: 'auto',
      toggleShortcut: defaultShortcut,
    });

    activeShortcut = ShortcutConfig
      ? ShortcutConfig.normalizeShortcut(stored.toggleShortcut, defaultShortcut)
      : stored.toggleShortcut || defaultShortcut;

    if (chrome.runtime && typeof chrome.runtime.sendMessage === 'function') {
      try {
        const synced = await chrome.runtime.sendMessage({ type: 'YTFB_SYNC_SHORTCUT' });
        if (synced && synced.shortcut) {
          activeShortcut = ShortcutConfig
            ? ShortcutConfig.normalizeShortcut(synced.shortcut, activeShortcut)
            : synced.shortcut;
        }
      } catch (_) {}
    }

    if (chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes.toggleShortcut && changes.toggleShortcut.newValue) {
          activeShortcut = ShortcutConfig
            ? ShortcutConfig.normalizeShortcut(changes.toggleShortcut.newValue, defaultShortcut)
            : changes.toggleShortcut.newValue;
          renderAllShortcutBadges();
        }
      });
    }

    if (I18n) {
      I18n.setLanguagePref(stored.language || 'auto');
      I18n.onChange(() => {
        applyTranslations();
      });
      applyTranslations();
    } else {
      renderAllShortcutBadges();
    }

    autoScanCheckbox.checked = Boolean(stored.autoScanOnOpen);
    autoMaxQualityCheckbox.checked = stored.autoMaxQuality !== false;

    if (recordShortcutBtn && ShortcutConfig) {
      recordShortcutBtn.addEventListener('click', () => {
        setRecordingMode(!isRecordingShortcut);
      });

      window.addEventListener(
        'keydown',
        async (e) => {
          if (!isRecordingShortcut) return;
          e.preventDefault();
          e.stopPropagation();

          const parsed = ShortcutConfig.fromKeyboardEvent(e);
          if (parsed.status === 'cancel') {
            setRecordingMode(false);
            return;
          }
          if (parsed.status === 'modifier-only') {
            const preview = ShortcutConfig.extractModifierPreview(e);
            if (preview.length > 0) {
              renderKeycapsInto(recorderKeycapsEl, preview);
            }
            return;
          }
          if (parsed.status === 'need-modifier') {
            showFeedback(t('popup.shortcut.needModifier'), 'error', 2400);
            return;
          }
          if (parsed.status === 'valid') {
            await saveActiveShortcut(parsed.shortcut);
          }
        },
        true
      );

      window.addEventListener(
        'keyup',
        (e) => {
          if (!isRecordingShortcut) return;
          const preview = ShortcutConfig.extractModifierPreview(e);
          if (preview.length > 0) {
            renderKeycapsInto(recorderKeycapsEl, preview);
          } else if (recorderKeycapsEl) {
            recorderKeycapsEl.textContent = t('popup.shortcut.recording');
          }
        },
        true
      );
    }

    if (resetShortcutBtn) {
      resetShortcutBtn.addEventListener('click', async () => {
        await saveActiveShortcut(defaultShortcut);
      });
    }

    if (langSelect && I18n) {
      langSelect.addEventListener('change', async () => {
        I18n.setLanguagePref(langSelect.value);
        await chrome.storage.local.set({ language: I18n.getLanguagePref() });
      });
    }

    autoScanCheckbox.addEventListener('change', async () => {
      await chrome.storage.local.set({ autoScanOnOpen: autoScanCheckbox.checked });
      await sendToActiveTab({
        type: 'YTFB_SET_PREFS',
        prefs: { autoScanOnOpen: autoScanCheckbox.checked },
      });
    });

    autoMaxQualityCheckbox.addEventListener('change', async () => {
      await chrome.storage.local.set({ autoMaxQuality: autoMaxQualityCheckbox.checked });
      await sendToActiveTab({
        type: 'YTFB_SET_PREFS',
        prefs: { autoMaxQuality: autoMaxQualityCheckbox.checked },
      });
    });

    if (openYoutubeBtn) {
      openYoutubeBtn.addEventListener('click', () => {
        openExternalTab('https://www.youtube.com');
      });
    }

    if (openShortcutsBtn) {
      openShortcutsBtn.addEventListener('click', () => {
        openExternalTab('chrome://extensions/shortcuts');
      });
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab && tab.url ? tab.url : '';
    const isYouTube = /^https:\/\/(www\.|m\.)?youtube\.com\//i.test(url);

    if (!tab || !tab.id || !isYouTube) {
      isYouTubePage = false;
      notYoutubeEl.classList.remove('hidden');
      youtubePanelEl.classList.add('hidden');
      return;
    }

    isYouTubePage = true;
    activeTabId = tab.id;
    notYoutubeEl.classList.add('hidden');
    youtubePanelEl.classList.remove('hidden');

    await refreshStatus();
    pollTimer = setInterval(refreshStatus, 400);

    toggleBtn.addEventListener('click', async () => {
      const res = await sendToActiveTab({ type: 'YTFB_TOGGLE' });
      if (res) renderStatus(res);
    });

    playPauseBtn.addEventListener('click', async () => {
      const res = await sendToActiveTab({ type: 'YTFB_PLAY_PAUSE' });
      if (res) renderStatus(res);
    });

    stepButtons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const delta = Number(btn.dataset.delta);
        const res = await sendToActiveTab({ type: 'YTFB_STEP', delta });
        if (res) renderStatus(res);
      });
    });

    scanBtn.addEventListener('click', async () => {
      if (pendingScan) return;
      pendingScan = true;
      renderStatus(lastStatusRes);
      const res = await sendToActiveTab({ type: 'YTFB_SCAN_STRIP' });
      pendingScan = false;
      if (res && res.state) {
        renderStatus(res.state);
      } else {
        await refreshStatus();
      }
      if (res && res.ok) {
        showFeedback(t('popup.feedback.stripCaptured', { count: res.count ?? 0 }), 'info');
      } else {
        showFeedback((res && res.error) || t('banner.scanFailed'), 'error');
      }
    });

    savePngBtn.addEventListener('click', async () => {
      const res = await sendToActiveTab({ type: 'YTFB_SAVE_PNG' });
      if (res && res.state) {
        renderStatus(res.state);
      }
      if (res && res.ok) {
        showFeedback(t('banner.savedPng', { filename: res.filename || 'frame.png' }), 'info');
      } else {
        showFeedback((res && res.error) || t('error.videoNotReadyCapture'), 'error');
      }
    });
  }

  window.addEventListener('unload', () => {
    if (pollTimer) clearInterval(pollTimer);
    if (feedbackTimer) clearTimeout(feedbackTimer);
  });

  init();
})(typeof globalThis !== 'undefined' ? globalThis : this);
