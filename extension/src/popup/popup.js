'use strict';

(function () {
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
  const stepButtons = Array.from(document.querySelectorAll('.btn-step'));

  let activeTabId = null;
  let pollTimer = null;

  function setDisabledAll(disabled) {
    toggleBtn.disabled = disabled;
    scanBtn.disabled = disabled;
    stepButtons.forEach((b) => {
      b.disabled = disabled;
    });
  }

  function renderStatus(res) {
    if (!res || !res.hasVideo) {
      statusPill.textContent = 'Chờ video';
      statusPill.className = 'pill pill-muted';
      videoTitleEl.textContent = 'Chưa phát hiện video đang phát trên trang này';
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
      statusPill.textContent = 'Đang mở';
      statusPill.className = 'pill pill-active';
      toggleBtn.textContent = 'Đóng Frame Viewer';
    } else {
      statusPill.textContent = 'Sẵn sàng';
      statusPill.className = 'pill pill-ready';
      toggleBtn.textContent = 'Mở Frame Viewer tại ts hiện tại';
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
    });
    autoScanCheckbox.checked = Boolean(stored.autoScanOnOpen);
    autoMaxQualityCheckbox.checked = stored.autoMaxQuality !== false;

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
      statusPill.textContent = 'Ngoài YouTube';
      statusPill.className = 'pill pill-muted';
      notYoutubeEl.classList.remove('hidden');
      return;
    }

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
})();
