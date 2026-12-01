'use strict';

(function (root) {
  const I18n = root.YTI18n;

  const statusPill = document.getElementById('status-pill');
  const notYoutubeEl = document.getElementById('not-youtube');
  const youtubePanelEl = document.getElementById('youtube-panel');
  const videoTitleEl = document.getElementById('video-title');
  const metricTsEl = document.getElementById('metric-ts');
  const metricFrameEl = document.getElementById('metric-frame');
  const metricFpsEl = document.getElementById('metric-fps');
  const toggleBtn = document.getElementById('btn-toggle-viewer');
  const scanBtn = document.getElementById('btn-scan-strip');
  const autoScanCheckbox = document.getElementById('opt-auto-scan');
  const autoMaxQualityCheckbox = document.getElementById('opt-auto-max-quality');
  const langSelect = document.getElementById('opt-language');
  const stepButtons = Array.from(document.querySelectorAll('.btn-step'));

  let activeTabId = null;
  let pollTimer = null;
  let isYouTubePage = false;
  let lastStatusRes = null;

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

    if (!isYouTubePage && activeTabId === null && !notYoutubeEl.classList.contains('hidden')) {
      statusPill.textContent = I18n.t('popup.status.notYoutube');
      statusPill.className = 'pill pill-muted';
    } else if (isYouTubePage) {
      renderStatus(lastStatusRes);
    }
  }

  function setDisabledAll(disabled) {
    toggleBtn.disabled = disabled;
    scanBtn.disabled = disabled;
    stepButtons.forEach((b) => {
      b.disabled = disabled;
    });
  }

  function renderStatus(res) {
    lastStatusRes = res;
    if (!res || !res.hasVideo) {
      statusPill.textContent = I18n.t('popup.status.waiting');
      statusPill.className = 'pill pill-muted';
      videoTitleEl.textContent = I18n.t('popup.noVideo');
      metricTsEl.textContent = '--:--.---';
      metricFrameEl.textContent = '--';
      metricFpsEl.textContent = '--';
      setDisabledAll(true);
      return;
    }

    setDisabledAll(false);
    videoTitleEl.textContent = res.title || res.videoId || 'YouTube Video';
    metricTsEl.textContent = res.formattedTime || '--:--.---';
    metricFrameEl.textContent = `#${res.frameIndex ?? 0}`;
    metricFpsEl.textContent = `${res.fpsLabel || '30'}${res.fpsSource === 'auto' ? '' : ' ' + (res.fpsSource || '')}`;

    if (res.isOpen) {
      statusPill.textContent = I18n.t('popup.status.open');
      statusPill.className = 'pill pill-active';
      toggleBtn.textContent = I18n.t('popup.closeViewer');
    } else {
      statusPill.textContent = I18n.t('popup.status.ready');
      statusPill.className = 'pill pill-ready';
      toggleBtn.textContent = I18n.t('popup.openViewer');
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

  async function init() {
    const stored = await chrome.storage.local.get({
      autoScanOnOpen: false,
      autoMaxQuality: true,
      language: 'auto',
    });

    if (I18n) {
      I18n.setLanguagePref(stored.language || 'auto');
      I18n.onChange(() => {
        applyTranslations();
      });
      applyTranslations();
    }

    autoScanCheckbox.checked = Boolean(stored.autoScanOnOpen);
    autoMaxQualityCheckbox.checked = stored.autoMaxQuality !== false;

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

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab && tab.url ? tab.url : '';
    const isYouTube = /^https:\/\/(www\.|m\.)?youtube\.com\//i.test(url);

    if (!tab || !tab.id || !isYouTube) {
      isYouTubePage = false;
      statusPill.textContent = I18n.t('popup.status.notYoutube');
      statusPill.className = 'pill pill-muted';
      notYoutubeEl.classList.remove('hidden');
      return;
    }

    isYouTubePage = true;
    activeTabId = tab.id;
    youtubePanelEl.classList.remove('hidden');

    await refreshStatus();
    pollTimer = setInterval(refreshStatus, 400);

    toggleBtn.addEventListener('click', async () => {
      const res = await sendToActiveTab({ type: 'YTFB_TOGGLE' });
      if (res) renderStatus(res);
    });

    scanBtn.addEventListener('click', async () => {
      await sendToActiveTab({ type: 'YTFB_SCAN_STRIP' });
      window.close();
    });

    stepButtons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const delta = Number(btn.dataset.delta);
        const res = await sendToActiveTab({ type: 'YTFB_STEP', delta });
        if (res) renderStatus(res);
      });
    });
  }

  window.addEventListener('unload', () => {
    if (pollTimer) clearInterval(pollTimer);
  });

  init();
})(typeof globalThis !== 'undefined' ? globalThis : this);
