(function (root) {
  'use strict';

  const I18n = root.YTI18n;
  const FrameMath = root.YTFrameMath;
  const FpsDetector = root.YTFpsDetector;

  function t(key, vars) {
    return I18n ? I18n.t(key, vars) : key;
  }

  const STYLES = `
    :host {
      all: initial;
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Yu Gothic UI", "Malgun Gothic", "Microsoft YaHei", "PingFang SC", sans-serif;
      color: #f1f5f9;
      margin-bottom: 12px;
      z-index: 99999;
    }

    :host(.ytfb-floating) {
      position: fixed;
      left: 50%;
      bottom: 72px;
      transform: translateX(-50%);
      width: min(920px, calc(100vw - 32px));
      margin-bottom: 0;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.72);
    }

    * {
      box-sizing: border-box;
    }

    .panel {
      background: rgba(15, 17, 23, 0.96);
      border: 1px solid #2b3245;
      border-radius: 12px;
      padding: 10px 12px;
      backdrop-filter: blur(10px);
      display: flex;
      flex-direction: column;
      gap: 9px;
      font-size: 12.5px;
      line-height: 1.35;
    }

    .top-bar, .controls-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }

    .group {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      font-size: 11.5px;
      letter-spacing: 0.04em;
      color: #f8fafc;
      text-transform: uppercase;
    }

    .brand-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #ef4444;
      flex-shrink: 0;
    }

    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-variant-numeric: tabular-nums;
    }

    .ts-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #171b26;
      border: 1px solid #2e374d;
      border-radius: 7px;
      padding: 4px 8px;
      color: #f8fafc;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }

    .ts-chip:hover {
      border-color: #475569;
      background: #1d2331;
    }

    .frame-chip {
      background: #171b26;
      border: 1px solid #283044;
      border-radius: 7px;
      padding: 4px 8px;
      font-size: 12px;
      color: #38bdf8;
      font-weight: 600;
    }

    .jump-form {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .jump-input {
      width: 112px;
      background: #0b0d13;
      border: 1px solid #3b82f6;
      border-radius: 6px;
      color: #f8fafc;
      padding: 4px 7px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      outline: none;
    }

    .fps-select {
      background: #171b26;
      color: #e2e8f0;
      border: 1px solid #2e374d;
      border-radius: 7px;
      padding: 4px 7px;
      font-size: 12px;
      cursor: pointer;
      outline: none;
    }

    .anchor-box {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #131823;
      border: 1px solid #283146;
      border-radius: 7px;
      padding: 3px 6px;
      font-size: 11.5px;
      color: #cbd5e1;
    }

    .anchor-delta {
      color: #fbbf24;
      font-weight: 600;
    }

    .btn {
      appearance: none;
      background: #1a202e;
      color: #e2e8f0;
      border: 1px solid #2e374d;
      border-radius: 7px;
      padding: 5px 9px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }

    .btn:hover:not(:disabled) {
      background: #252d40;
      border-color: #465373;
    }

    .btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .btn-accent {
      background: #ef4444;
      border-color: #ef4444;
      color: #ffffff;
    }

    .btn-accent:hover:not(:disabled) {
      background: #dc2626;
      border-color: #dc2626;
    }

    .btn-active {
      background: rgba(56, 189, 248, 0.18);
      border-color: #38bdf8;
      color: #7dd3fc;
    }

    .btn-icon {
      padding: 4px 8px;
      font-size: 14px;
      line-height: 1;
    }

    .step-group .btn {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      min-width: 40px;
      justify-content: center;
    }

    .speed-group {
      display: inline-flex;
      background: #11151f;
      border: 1px solid #262e40;
      border-radius: 7px;
      padding: 2px;
      gap: 2px;
    }

    .speed-btn {
      border: none;
      background: transparent;
      color: #94a3b8;
      border-radius: 5px;
      padding: 3px 6px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .speed-btn.active {
      background: #273147;
      color: #f8fafc;
    }

    .status-banner {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.35);
      color: #fca5a5;
      border-radius: 7px;
      padding: 6px 9px;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .status-banner.info {
      background: rgba(56, 189, 248, 0.12);
      border-color: rgba(56, 189, 248, 0.35);
      color: #bae6fd;
    }

    .hidden {
      display: none !important;
    }

    /* Filmstrip */
    .filmstrip-drawer {
      border-top: 1px solid #242b3c;
      padding-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .filmstrip-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      color: #94a3b8;
    }

    .filmstrip-track {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding: 4px 2px 6px;
      scrollbar-width: thin;
      scrollbar-color: #334155 transparent;
    }

    .thumb-card {
      flex: 0 0 auto;
      width: 132px;
      background: #10131b;
      border: 2px solid #262e40;
      border-radius: 8px;
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: transform 0.1s ease, border-color 0.12s ease;
    }

    .thumb-card:hover {
      border-color: #64748b;
      transform: translateY(-1px);
    }

    .thumb-card.is-origin {
      border-color: #f59e0b;
    }

    .thumb-card.is-selected {
      border-color: #ef4444;
      box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.4);
    }

    .thumb-card img {
      width: 100%;
      height: 74px;
      object-fit: cover;
      display: block;
      background: #000000;
    }

    .thumb-meta {
      padding: 4px 6px;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .thumb-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 700;
    }

    .offset-zero {
      color: #fbbf24;
    }

    .offset-other {
      color: #e2e8f0;
    }

    .thumb-frame {
      color: #38bdf8;
      font-size: 10.5px;
    }

    .thumb-ts {
      font-size: 10.5px;
      color: #94a3b8;
    }

    /* Zoom Loupe */
    .zoom-drawer {
      border-top: 1px solid #242b3c;
      padding-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .zoom-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
    }

    .zoom-viewport {
      position: relative;
      width: 100%;
      height: 280px;
      background: #07090d;
      border: 1px solid #262e40;
      border-radius: 8px;
      overflow: hidden;
      cursor: grab;
      user-select: none;
    }

    .zoom-viewport:active {
      cursor: grabbing;
    }

    .zoom-viewport canvas {
      position: absolute;
      top: 0;
      left: 0;
      transform-origin: 0 0;
      image-rendering: pixelated;
    }

    .zoom-hud {
      position: absolute;
      right: 8px;
      bottom: 8px;
      background: rgba(15, 17, 23, 0.85);
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 3px 7px;
      font-size: 11px;
      color: #f8fafc;
      pointer-events: none;
    }

    .hint-bar {
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
  `;

  function createViewerUI(controller, transformController) {
    let host = null;
    let shadow = null;
    let isOpen = false;
    const visibilityListeners = new Set();
    let isFloating = false;
    let jumpMode = false;
    let zoomOpen = false;
    let zoomScale = 2;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let capturedFilmstrip = null;
    let scanProgressText = '';
    let selectedRadius = 6;
    let banner = null;
    let bannerTimer = null;

    const els = {};

    function showBanner(text, kind = 'info', ttlMs = 3500) {
      banner = { text, kind };
      if (bannerTimer) clearTimeout(bannerTimer);
      if (ttlMs > 0) {
        bannerTimer = setTimeout(() => {
          banner = null;
          renderBanner();
        }, ttlMs);
      }
      renderBanner();
    }

    function renderBanner() {
      if (!els.banner) return;
      if (!banner) {
        els.banner.classList.add('hidden');
        return;
      }
      els.banner.className = `status-banner ${banner.kind === 'info' ? 'info' : ''}`;
      els.bannerText.textContent = banner.text;
    }

    function buildDom() {
      host = document.createElement('div');
      host.id = 'ytfb-viewer-host';
      shadow = host.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = STYLES;
      shadow.appendChild(styleEl);

      const panel = document.createElement('div');
      panel.className = 'panel';
      panel.innerHTML = `
        <div class="top-bar">
          <div class="group">
            <span class="brand"><span class="brand-dot"></span><span data-i18n="viewer.brand">Frame Viewer</span></span>
            <button id="ts-chip" class="ts-chip mono" data-i18n-title="viewer.tsChipTitle">00:00.000</button>
            <form id="jump-form" class="jump-form hidden">
              <input id="jump-input" class="jump-input" type="text" data-i18n-placeholder="viewer.jumpPlaceholder" />
              <button type="submit" class="btn" data-i18n="viewer.jumpGo">Go</button>
              <button type="button" id="jump-cancel" class="btn" data-i18n="viewer.jumpCancel">Cancel</button>
            </form>
            <span id="frame-chip" class="frame-chip mono">#0</span>
            <span id="quality-chip" class="frame-chip mono hidden" data-i18n-title="viewer.qualityTitle"></span>
            <select id="fps-select" class="fps-select" data-i18n-title="viewer.fpsTitle">
              <option value="auto" data-i18n="viewer.fpsAuto">FPS: Auto</option>
              <option value="23.976">23.976 fps</option>
              <option value="24">24 fps</option>
              <option value="25">25 fps</option>
              <option value="29.97">29.97 fps</option>
              <option value="30">30 fps</option>
              <option value="48">48 fps</option>
              <option value="50">50 fps</option>
              <option value="59.94">59.94 fps</option>
              <option value="60">60 fps</option>
            </select>
          </div>
          <div class="group">
            <div class="anchor-box">
              <button id="btn-pin-anchor" class="btn" data-i18n="viewer.pinAnchor" data-i18n-title="viewer.pinAnchorTitle">Pin ts₀</button>
              <span id="anchor-readout" class="mono hidden"></span>
              <button id="btn-jump-anchor" class="btn hidden" data-i18n="viewer.jumpAnchor" data-i18n-title="viewer.jumpAnchorTitle">To ts₀</button>
              <button id="btn-clear-anchor" class="btn hidden" data-i18n-title="viewer.clearAnchorTitle">×</button>
            </div>
            <button id="btn-toggle-float" class="btn" data-i18n-title="viewer.floatTitle">Float</button>
            <button id="btn-close" class="btn btn-icon" data-i18n-title="viewer.closeTitle">×</button>
          </div>
        </div>

        <div class="controls-bar">
          <div class="group step-group">
            <button class="btn" data-step="-10" data-i18n-title="viewer.stepBack10Title">-10f</button>
            <button class="btn" data-step="-5" data-i18n-title="viewer.stepBack5Title">-5f</button>
            <button class="btn" data-step="-1" data-i18n-title="viewer.stepBack1Title">-1f</button>
            <button id="btn-play-pause" class="btn btn-accent" data-i18n-title="viewer.playPauseTitle">▶ / ⏸</button>
            <button class="btn" data-step="1" data-i18n-title="viewer.stepFwd1Title">+1f</button>
            <button class="btn" data-step="5" data-i18n-title="viewer.stepFwd5Title">+5f</button>
            <button class="btn" data-step="10" data-i18n-title="viewer.stepFwd10Title">+10f</button>
          </div>

          <div class="group">
            <div class="speed-group" data-i18n-title="viewer.speedTitle">
              <button class="speed-btn" data-rate="0.1">0.1x</button>
              <button class="speed-btn" data-rate="0.25">0.25x</button>
              <button class="speed-btn" data-rate="0.5">0.5x</button>
              <button class="speed-btn" data-rate="1">1x</button>
            </div>
            <button id="btn-zoom" class="btn" data-i18n="viewer.zoomBtn" data-i18n-title="viewer.zoomBtnTitle">Zoom Loupe</button>
            <button id="btn-reset-video-transform" class="btn hidden" data-i18n-title="viewer.resetTransformTitle">1x · 0°</button>
            <button id="btn-save-png" class="btn" data-i18n="viewer.savePngBtn" data-i18n-title="viewer.savePngTitle">Save PNG</button>
            <select id="radius-select" class="fps-select" data-i18n-title="viewer.radiusTitle">
              <option value="4">±4f</option>
              <option value="6" selected>±6f</option>
              <option value="10">±10f</option>
            </select>
            <button id="btn-scan-strip" class="btn btn-accent" data-i18n="viewer.scanBtn" data-i18n-title="viewer.scanBtnTitle">Scan Strip</button>
          </div>
        </div>

        <div id="banner" class="status-banner hidden">
          <span id="banner-text"></span>
          <button id="banner-close" class="btn btn-icon">×</button>
        </div>

        <div id="zoom-drawer" class="zoom-drawer hidden">
          <div class="zoom-toolbar">
            <span class="mono" id="zoom-info" data-i18n="viewer.zoomInfoInit">Zoom 2x · Drag to pan</span>
            <div class="group">
              <button class="btn zoom-preset" data-zoom="1">1x</button>
              <button class="btn zoom-preset" data-zoom="2">2x</button>
              <button class="btn zoom-preset" data-zoom="4">4x</button>
              <button class="btn zoom-preset" data-zoom="8">8x</button>
              <button id="btn-zoom-reset" class="btn" data-i18n="viewer.zoomCenter">Center</button>
            </div>
          </div>
          <div id="zoom-viewport" class="zoom-viewport">
            <canvas id="zoom-canvas"></canvas>
            <div id="zoom-hud" class="zoom-hud mono">--</div>
          </div>
        </div>

        <div id="filmstrip-drawer" class="filmstrip-drawer hidden">
          <div class="filmstrip-header">
            <span id="filmstrip-title" data-i18n="viewer.filmstripTitle">Frame strip around ts</span>
            <div class="group">
              <button id="btn-scan-cancel" class="btn hidden" data-i18n="viewer.scanCancel">Cancel scan</button>
              <button id="btn-strip-clear" class="btn" data-i18n="viewer.stripHide">Hide strip</button>
            </div>
          </div>
          <div id="filmstrip-track" class="filmstrip-track"></div>
        </div>

        <div class="hint-bar">
          <span><strong>← / →</strong> <span data-i18n="common.or">or</span> <strong>, / .</strong>: <span data-i18n="viewer.hint.step1">±1 frame</span></span>
          <span><strong>Shift+← / →</strong>: <span data-i18n="viewer.hint.step5">±5 frames</span></span>
          <span><strong>Shift+Wheel</strong> <span data-i18n="viewer.hint.videoZoom">(on video): Zoom at cursor</span></span>
          <span><strong>Shift+Alt+Wheel</strong> <span data-i18n="viewer.hint.videoRotate">(on video): Rotate</span></span>
          <span><strong>A</strong>: <span data-i18n="viewer.hint.pin">Pin ts₀</span> · <strong>R</strong>: <span data-i18n="viewer.hint.jumpAnchor">To ts₀</span></span>
          <span><strong>C</strong>: <span data-i18n="viewer.hint.scan">Scan strip</span> · <strong>S</strong>: <span data-i18n="viewer.hint.savePng">Save PNG</span></span>
          <span><strong>Esc</strong>: <span data-i18n="viewer.hint.close">Close</span></span>
        </div>
      `;

      shadow.appendChild(panel);
      if (I18n) {
        I18n.applyToDom(panel);
      }

      els.tsChip = shadow.getElementById('ts-chip');
      els.jumpForm = shadow.getElementById('jump-form');
      els.jumpInput = shadow.getElementById('jump-input');
      els.jumpCancel = shadow.getElementById('jump-cancel');
      els.frameChip = shadow.getElementById('frame-chip');
      els.qualityChip = shadow.getElementById('quality-chip');
      els.fpsSelect = shadow.getElementById('fps-select');
      els.btnPinAnchor = shadow.getElementById('btn-pin-anchor');
      els.anchorReadout = shadow.getElementById('anchor-readout');
      els.btnJumpAnchor = shadow.getElementById('btn-jump-anchor');
      els.btnClearAnchor = shadow.getElementById('btn-clear-anchor');
      els.btnToggleFloat = shadow.getElementById('btn-toggle-float');
      els.btnClose = shadow.getElementById('btn-close');
      els.btnPlayPause = shadow.getElementById('btn-play-pause');
      els.btnZoom = shadow.getElementById('btn-zoom');
      els.btnResetVideoTransform = shadow.getElementById('btn-reset-video-transform');
      els.btnSavePng = shadow.getElementById('btn-save-png');
      els.radiusSelect = shadow.getElementById('radius-select');
      els.btnScanStrip = shadow.getElementById('btn-scan-strip');
      els.banner = shadow.getElementById('banner');
      els.bannerText = shadow.getElementById('banner-text');
      els.bannerClose = shadow.getElementById('banner-close');
      els.zoomDrawer = shadow.getElementById('zoom-drawer');
      els.zoomInfo = shadow.getElementById('zoom-info');
      els.zoomViewport = shadow.getElementById('zoom-viewport');
      els.zoomCanvas = shadow.getElementById('zoom-canvas');
      els.zoomHud = shadow.getElementById('zoom-hud');
      els.filmstripDrawer = shadow.getElementById('filmstrip-drawer');
      els.filmstripTitle = shadow.getElementById('filmstrip-title');
      els.btnScanCancel = shadow.getElementById('btn-scan-cancel');
      els.btnStripClear = shadow.getElementById('btn-strip-clear');
      els.filmstripTrack = shadow.getElementById('filmstrip-track');

      wireEvents();
    }

    function wireEvents() {
      els.btnClose.addEventListener('click', () => close({ persist: true }));

      els.btnToggleFloat.addEventListener('click', () => {
        isFloating = !isFloating;
        mountHost();
        updateFloatLabel();
      });

      els.tsChip.addEventListener('click', () => {
        jumpMode = true;
        const st = controller.getState();
        els.tsChip.classList.add('hidden');
        els.jumpForm.classList.remove('hidden');
        els.jumpInput.value = st.formattedTime;
        els.jumpInput.focus();
        els.jumpInput.select();
      });

      els.jumpCancel.addEventListener('click', exitJumpMode);
      els.jumpInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          exitJumpMode();
        }
      });

      els.jumpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const st = controller.getState();
        const parsed = FrameMath.parseJumpInput(els.jumpInput.value, st.fps, st.duration);
        if (!parsed) {
          showBanner(t('banner.invalidJump'), 'error');
          return;
        }
        exitJumpMode();
        if (parsed.type === 'frame') {
          await controller.seekToFrame(parsed.frameIndex);
        } else {
          await controller.seekToTime(parsed.time);
        }
        refreshZoomCanvasIfOpen();
      });

      els.fpsSelect.addEventListener('change', () => {
        const val = els.fpsSelect.value;
        if (val === 'auto') {
          controller.setManualFps(null);
        } else {
          const found = FpsDetector.STANDARD_RATES.find((r) => r.label === val);
          controller.setManualFps(found || { label: val, fps: Number(val) });
        }
      });

      els.btnPinAnchor.addEventListener('click', () => controller.pinAnchor());
      els.btnJumpAnchor.addEventListener('click', async () => {
        await controller.jumpToAnchor();
        refreshZoomCanvasIfOpen();
      });
      els.btnClearAnchor.addEventListener('click', () => controller.clearAnchor());

      shadow.querySelectorAll('[data-step]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const delta = Number(btn.getAttribute('data-step'));
          await controller.stepFrames(delta);
          refreshZoomCanvasIfOpen();
        });
      });

      els.btnPlayPause.addEventListener('click', () => controller.togglePlayPause());

      shadow.querySelectorAll('[data-rate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rate = Number(btn.getAttribute('data-rate'));
          controller.setPlaybackRate(rate);
        });
      });

      els.btnZoom.addEventListener('click', () => {
        zoomOpen = !zoomOpen;
        els.btnZoom.classList.toggle('btn-active', zoomOpen);
        els.zoomDrawer.classList.toggle('hidden', !zoomOpen);
        if (zoomOpen) {
          refreshZoomCanvasIfOpen(true);
        }
      });

      els.btnResetVideoTransform.addEventListener('click', () => {
        if (transformController) {
          transformController.reset();
        }
      });

      shadow.querySelectorAll('.zoom-preset').forEach((btn) => {
        btn.addEventListener('click', () => {
          zoomScale = Number(btn.getAttribute('data-zoom'));
          applyZoomTransform();
        });
      });

      shadow.getElementById('btn-zoom-reset').addEventListener('click', () => {
        centerZoomCanvas();
      });

      els.zoomViewport.addEventListener('mousedown', (e) => {
        isDragging = true;
        dragStartX = e.clientX - panX;
        dragStartY = e.clientY - panY;
      });
      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        panX = e.clientX - dragStartX;
        panY = e.clientY - dragStartY;
        applyZoomTransform();
      });
      window.addEventListener('mouseup', () => {
        isDragging = false;
      });
      els.zoomViewport.addEventListener(
        'wheel',
        (e) => {
          if (!zoomOpen) return;
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.25 : 0.8;
          zoomScale = Math.max(0.5, Math.min(12, Math.round(zoomScale * factor * 100) / 100));
          applyZoomTransform();
        },
        { passive: false }
      );

      els.btnSavePng.addEventListener('click', () => {
        const res = controller.downloadCurrentFramePng();
        if (!res.ok) {
          showBanner(res.error, 'error');
        } else {
          showBanner(t('banner.savedPng', { filename: res.filename }), 'info', 2800);
        }
      });

      els.radiusSelect.addEventListener('change', () => {
        selectedRadius = Number(els.radiusSelect.value) || 6;
      });

      els.btnScanStrip.addEventListener('click', () => triggerFilmstripScan());
      els.btnScanCancel.addEventListener('click', () => controller.cancelFilmstripScan());
      els.btnStripClear.addEventListener('click', () => {
        capturedFilmstrip = null;
        els.filmstripDrawer.classList.add('hidden');
      });

      els.bannerClose.addEventListener('click', () => {
        banner = null;
        renderBanner();
      });
    }

    function exitJumpMode() {
      jumpMode = false;
      els.jumpForm.classList.add('hidden');
      els.tsChip.classList.remove('hidden');
    }

    function updateFloatLabel() {
      if (!els.btnToggleFloat) return;
      els.btnToggleFloat.textContent = isFloating ? t('viewer.dock') : t('viewer.float');
    }

    function centerZoomCanvas() {
      if (!els.zoomViewport || !els.zoomCanvas) return;
      const vw = els.zoomViewport.clientWidth || 600;
      const vh = els.zoomViewport.clientHeight || 280;
      const cw = els.zoomCanvas.width || 1;
      const ch = els.zoomCanvas.height || 1;
      const fitScale = Math.min(vw / cw, vh / ch);
      if (zoomScale < 1) {
        zoomScale = Math.max(0.5, Math.round(fitScale * 100) / 100);
      }
      panX = Math.round((vw - cw * zoomScale) / 2);
      panY = Math.round((vh - ch * zoomScale) / 2);
      applyZoomTransform();
    }

    function applyZoomTransform() {
      if (!els.zoomCanvas) return;
      els.zoomCanvas.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
      els.zoomInfo.textContent = t('viewer.zoomInfo', { scale: zoomScale });
    }

    function refreshZoomCanvasIfOpen(shouldCenter = false) {
      if (!zoomOpen || !els.zoomCanvas) return;
      const cap = controller.captureCurrentFrameCanvas(0);
      if (!cap.ok) {
        showBanner(cap.error, 'error');
        return;
      }
      els.zoomCanvas.width = cap.width;
      els.zoomCanvas.height = cap.height;
      const ctx = els.zoomCanvas.getContext('2d');
      ctx.drawImage(cap.canvas, 0, 0);
      if (shouldCenter) {
        const vw = els.zoomViewport.clientWidth || 600;
        const vh = els.zoomViewport.clientHeight || 280;
        const baseFit = Math.min(vw / cap.width, vh / cap.height);
        zoomScale = Math.max(1, Math.round(baseFit * 2 * 100) / 100);
        centerZoomCanvas();
      } else {
        applyZoomTransform();
      }
      const st = controller.getState();
      els.zoomHud.textContent = `${st.formattedTime} · #${st.frameIndex}`;
    }

    async function triggerFilmstripScan(overrideRadius) {
      if (!isOpen) open({ autoScan: false });
      const radius = overrideRadius || selectedRadius;
      els.filmstripDrawer.classList.remove('hidden');
      els.btnScanCancel.classList.remove('hidden');
      els.filmstripTitle.textContent = t('viewer.filmstripScanning');

      const res = await controller.captureFilmstrip({
        radius,
        onProgress: ({ current, total, offset }) => {
          const offsetStr = `${offset >= 0 ? '+' : ''}${offset}`;
          scanProgressText = t('viewer.filmstripProgress', { current, total, offset: offsetStr });
          els.filmstripTitle.textContent = scanProgressText;
        },
      });

      els.btnScanCancel.classList.add('hidden');

      if (!res || !res.ok) {
        showBanner((res && res.error) || t('banner.scanFailed'), 'error');
        if (!capturedFilmstrip) {
          els.filmstripDrawer.classList.add('hidden');
        }
        return;
      }

      capturedFilmstrip = res;
      buildFilmstripCards();
      updateFilmstripSelection(controller.getState());
      refreshZoomCanvasIfOpen();
    }

    function updateFilmstripTitle() {
      if (!els.filmstripTitle || !capturedFilmstrip) return;
      const frames = capturedFilmstrip.frames || [];
      if (!frames.length) return;
      const originLabel = FrameMath.formatTimestamp(capturedFilmstrip.originTime);
      const fpsStr = capturedFilmstrip.fps.toFixed(capturedFilmstrip.fps % 1 === 0 ? 0 : 2);
      els.filmstripTitle.textContent = t('viewer.filmstripSummary', {
        count: frames.length,
        origin: originLabel,
        fps: fpsStr,
      });
    }

    function buildFilmstripCards() {
      if (!els.filmstripDrawer || !capturedFilmstrip) return;
      const frames = capturedFilmstrip.frames || [];
      if (!frames.length) return;

      els.filmstripDrawer.classList.remove('hidden');
      updateFilmstripTitle();

      els.filmstripTrack.innerHTML = '';
      frames.forEach((f) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'thumb-card';
        card.dataset.frameIndex = String(f.frameIndex);
        if (f.isCenter) card.classList.add('is-origin');

        const offsetLabel = f.offset === 0 ? '0f (ts)' : `${f.offset > 0 ? '+' : ''}${f.offset}f`;
        card.innerHTML = `
          <img src="${f.dataUrl}" alt="Frame ${f.frameIndex}" />
          <div class="thumb-meta">
            <div class="thumb-top">
              <span class="${f.isCenter ? 'offset-zero' : 'offset-other'} mono">${offsetLabel}</span>
              <span class="thumb-frame mono">#${f.frameIndex}</span>
            </div>
            <div class="thumb-ts mono">${f.formattedTime}</div>
          </div>
        `;

        card.addEventListener('click', async () => {
          await controller.seekToTime(f.seekTime);
          refreshZoomCanvasIfOpen();
        });

        els.filmstripTrack.appendChild(card);
      });

      const originCard = els.filmstripTrack.querySelector('.is-origin');
      if (originCard) {
        originCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }

    function updateFilmstripSelection(state) {
      if (!els.filmstripTrack || !capturedFilmstrip) return;
      const cards = els.filmstripTrack.querySelectorAll('.thumb-card');
      cards.forEach((card) => {
        const idx = Number(card.dataset.frameIndex);
        card.classList.toggle('is-selected', idx === state.frameIndex);
      });
    }

    function mountHost() {
      if (!host) buildDom();
      const fullscreenEl = document.fullscreenElement;
      const belowEl = document.querySelector('#below');
      const shouldFloat = isFloating || Boolean(fullscreenEl) || !belowEl;

      host.classList.toggle('ytfb-floating', shouldFloat);
      updateFloatLabel();

      if (fullscreenEl) {
        if (host.parentElement !== fullscreenEl) {
          fullscreenEl.appendChild(host);
        }
        return;
      }

      if (!shouldFloat && belowEl) {
        const launcherEl = belowEl.querySelector('#ytfb-below-launcher');
        const anchorTarget = launcherEl ? launcherEl.nextSibling : belowEl.firstElementChild;
        if (host.parentElement !== belowEl || host.previousElementSibling !== launcherEl) {
          belowEl.insertBefore(host, anchorTarget);
        }
        return;
      }

      if (host.parentElement !== document.body) {
        document.body.appendChild(host);
      }
    }

    function render(state) {
      if (!isOpen || !host) return;

      if (!jumpMode) {
        els.tsChip.textContent = state.formattedTime;
      }
      els.frameChip.textContent = `#${state.frameIndex}`;

      if (els.qualityChip) {
        if (state.videoWidth > 0 && state.videoHeight > 0) {
          els.qualityChip.classList.remove('hidden');
          const qualityBadge = state.bestQuality && state.currentQuality === state.bestQuality ? ' Max' : '';
          els.qualityChip.textContent = `${state.videoWidth}×${state.videoHeight}${qualityBadge}`;
        } else {
          els.qualityChip.classList.add('hidden');
        }
      }

      const autoOpt = els.fpsSelect.querySelector('option[value="auto"]');
      if (autoOpt) {
        const suffix = state.fpsSource === 'est' ? ' est' : '';
        autoOpt.textContent = t('viewer.fpsAutoWithVal', {
          value: `${state.fpsLabel}${suffix}`,
        });
      }
      if (state.fpsSource !== 'manual') {
        els.fpsSelect.value = 'auto';
      }

      els.btnPlayPause.textContent = state.paused ? t('viewer.playBtn') : t('viewer.pauseBtn');

      shadow.querySelectorAll('.speed-btn').forEach((btn) => {
        const r = Number(btn.getAttribute('data-rate'));
        btn.classList.toggle('active', Math.abs(state.playbackRate - r) < 0.01);
      });

      if (state.anchorTime !== null && state.anchorDelta) {
        els.anchorReadout.classList.remove('hidden');
        els.btnJumpAnchor.classList.remove('hidden');
        els.btnClearAnchor.classList.remove('hidden');
        const deltaStr = FrameMath.formatSignedDelta(
          state.anchorDelta.deltaFrames,
          state.anchorDelta.deltaSeconds
        );
        els.anchorReadout.innerHTML = `ts₀ ${state.anchorFormatted} <span class="anchor-delta">${deltaStr}</span>`;
      } else {
        els.anchorReadout.classList.add('hidden');
        els.btnJumpAnchor.classList.add('hidden');
        els.btnClearAnchor.classList.add('hidden');
      }

      els.btnScanStrip.disabled = state.isScanning || !state.hasVideo;
      if (zoomOpen) {
        els.zoomHud.textContent = `${state.formattedTime} · #${state.frameIndex}`;
      }
      if (capturedFilmstrip && !state.isScanning) {
        updateFilmstripSelection(state);
      }
      renderVideoTransformStatus();
    }

    function renderVideoTransformStatus() {
      if (!els.btnResetVideoTransform || !transformController) return;
      const t = transformController.getState();
      if (t.isIdentity) {
        els.btnResetVideoTransform.classList.add('hidden');
        return;
      }
      els.btnResetVideoTransform.classList.remove('hidden');
      const sign = t.rotationDeg > 0 ? '+' : '';
      els.btnResetVideoTransform.textContent = `${I18n ? I18n.t('transform.reset') : 'Reset'} ${t.scale.toFixed(2)}x · ${sign}${t.rotationDeg}°`;
    }

    function notifyVisibility(meta = {}) {
      visibilityListeners.forEach((cb) => {
        try {
          cb(isOpen, meta);
        } catch (_) {}
      });
    }

    async function open({ autoScan = false, autoMaxQuality = true, persist = true } = {}) {
      await controller.refreshVideoAndMeta();
      const state = controller.pauseAtCurrentTs();
      if (!state || !state.hasVideo) return false;

      isOpen = true;
      mountHost();
      render(controller.getState());
      notifyVisibility({ persist });

      if (autoMaxQuality) {
        controller.ensureHighestQuality().then((qRes) => {
          if (qRes && qRes.qualitySwitched && isOpen) {
            showBanner(
              t('banner.maxQualitySwitched', { quality: qRes.bestQualityLabel || qRes.quality }),
              'info',
              3000
            );
          }
        });
      }

      if (autoScan) {
        triggerFilmstripScan(4);
      }
      return true;
    }

    function close({ persist = true } = {}) {
      isOpen = false;
      isDragging = false;
      controller.cancelFilmstripScan();
      if (host && host.parentElement) {
        host.parentElement.removeChild(host);
      }
      notifyVisibility({ persist });
    }

    function toggle(options = {}) {
      if (isOpen) {
        close(options);
        return false;
      }
      return open(options);
    }

    function onVisibilityChange(cb) {
      visibilityListeners.add(cb);
      return () => visibilityListeners.delete(cb);
    }

    function applyTranslations() {
      if (!shadow || !I18n) return;
      I18n.applyToDom(shadow);
      updateFloatLabel();
      if (zoomOpen) {
        applyZoomTransform();
      } else if (els.zoomInfo) {
        els.zoomInfo.textContent = t('viewer.zoomInfoInit');
      }
      if (capturedFilmstrip && !controller.getState().isScanning) {
        updateFilmstripTitle();
      }
      if (isOpen) {
        render(controller.getState());
      }
    }

    controller.subscribe(render);
    if (transformController) {
      transformController.subscribe(() => {
        if (isOpen) renderVideoTransformStatus();
      });
    }
    if (I18n) {
      I18n.onChange(applyTranslations);
    }

    return {
      open,
      close,
      toggle,
      isOpen: () => isOpen,
      onVisibilityChange,
      mountHost,
      triggerFilmstripScan,
      refreshZoomCanvasIfOpen,
      showBanner,
    };
  }

  root.YTFrameViewerUI = {
    createViewerUI,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
