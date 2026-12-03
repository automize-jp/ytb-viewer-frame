(function (root) {
  'use strict';

  const I18n = root.YTI18n;
  const ShortcutConfig = root.YTShortcutConfig;
  const FrameMath = root.YTFrameMath;
  const FpsDetector = root.YTFpsDetector;

  const BASE_SPEED_RATES = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const PREMIUM_SPEED_RATES = [2.5, 3, 3.5, 4];

  const CHEVRON_SVG_URI =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='%238790a2' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m3 4.5 3 3 3-3'/%3E%3C/svg%3E\")";

  function t(key, vars) {
    return I18n ? I18n.t(key, vars) : key;
  }

  function buildSpeedRateList(maxPlaybackRate, currentRate) {
    const maxAllowed = Math.max(2, Number(maxPlaybackRate) || 2);
    const list = [
      ...BASE_SPEED_RATES,
      ...PREMIUM_SPEED_RATES.filter((r) => r <= maxAllowed + 0.001),
    ];
    const cur =
      Number.isFinite(currentRate) && currentRate > 0
        ? Math.round(currentRate * 100) / 100
        : 1;
    if (!list.some((r) => Math.abs(r - cur) < 0.005)) {
      list.push(cur);
      list.sort((a, b) => a - b);
    }
    return list;
  }

  function formatRateLabel(rate) {
    const rounded = Math.round(rate * 100) / 100;
    return `${rounded}x`;
  }

  const STYLES = `
    :host {
      all: initial;
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Yu Gothic UI", "Malgun Gothic", "Microsoft YaHei", "PingFang SC", sans-serif;
      color: #f4f6fa;
      margin: 10px 0 12px;
      z-index: 99999;
      -webkit-font-smoothing: antialiased;
    }

    :host(.ytfb-floating) {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 72px;
      width: min(940px, calc(100vw - 24px));
      margin: 0 auto;
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.78);
    }

    * {
      box-sizing: border-box;
    }

    .hidden {
      display: none !important;
    }

    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-variant-numeric: tabular-nums;
    }

    .panel {
      background: #0e0f12;
      border: 1px solid #262a36;
      border-radius: 10px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 12px;
      line-height: 1.35;
    }

    :host(.ytfb-floating) .panel {
      background: rgba(14, 15, 18, 0.96);
      backdrop-filter: blur(10px);
      border-color: #323748;
    }

    .deck-top,
    .deck-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 7px;
    }

    :host(.ytfb-floating) .deck-top {
      cursor: grab;
    }

    :host(.ytfb-floating.is-dragging-panel) .deck-top {
      cursor: grabbing;
    }

    .cluster {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }

    .drag-grip {
      display: none;
      width: 16px;
      height: 24px;
      place-items: center;
      color: #5e6678;
      cursor: grab;
      border-radius: 4px;
      flex-shrink: 0;
    }

    .drag-grip:hover {
      color: #cbd2df;
      background: #171920;
    }

    :host(.ytfb-floating) .drag-grip {
      display: inline-grid;
    }

    .brand-mark {
      width: 22px;
      height: 22px;
      border-radius: 5px;
      background: #ef4444;
      color: #ffffff;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      user-select: none;
    }

    /* Unified Recessed Readout Bay */
    .readout-bay {
      display: inline-flex;
      align-items: center;
      height: 30px;
      background: #08090c;
      border: 1px solid #262a36;
      border-radius: 7px;
      padding: 0 3px;
    }

    .bay-sep {
      width: 1px;
      height: 15px;
      background: #1e222d;
      margin: 0 2px;
      flex-shrink: 0;
    }

    .ts-chip {
      appearance: none;
      border: none;
      background: transparent;
      color: #f4f6fa;
      border-radius: 5px;
      height: 24px;
      padding: 0 7px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .ts-chip:hover {
      background: #171a23;
      color: #ffffff;
    }

    .ts-chip:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: -1px;
    }

    .jump-form {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 0 2px;
    }

    .jump-input {
      width: 98px;
      height: 22px;
      background: #11131a;
      border: 1px solid #38bdf8;
      border-radius: 4px;
      color: #f4f6fa;
      padding: 0 6px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      outline: none;
    }

    .btn-jump-mini {
      appearance: none;
      height: 22px;
      padding: 0 6px;
      border-radius: 4px;
      border: 1px solid #2a2e3b;
      background: #171920;
      color: #cbd2df;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .btn-jump-mini:hover {
      background: #222633;
      color: #f4f6fa;
    }

    .frame-chip {
      padding: 0 7px;
      font-size: 12.5px;
      font-weight: 700;
      color: #38bdf8;
      white-space: nowrap;
    }

    .quality-bay-select {
      appearance: none;
      border: none;
      background-color: transparent;
      background-image: ${CHEVRON_SVG_URI};
      background-repeat: no-repeat;
      background-position: right 4px center;
      background-size: 11px 11px;
      color: #cbd2df;
      font-size: 11.5px;
      font-weight: 700;
      height: 24px;
      padding: 0 18px 0 6px;
      border-radius: 5px;
      cursor: pointer;
      outline: none;
      transition: background-color 0.12s ease, color 0.12s ease;
    }

    .quality-bay-select:hover:not(:disabled) {
      background-color: #151923;
      color: #f4f6fa;
    }

    .quality-bay-select:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: -1px;
    }

    .quality-bay-select.is-max {
      color: #7dd3fc;
    }

    .quality-bay-select:disabled {
      background-image: none;
      padding-right: 7px;
      cursor: default;
      opacity: 0.85;
    }

    .quality-bay-select option {
      background: #13151c;
      color: #f4f6fa;
    }

    .select-dark {
      appearance: none;
      height: 30px;
      background-color: #171920;
      background-image: ${CHEVRON_SVG_URI};
      background-repeat: no-repeat;
      background-position: right 6px center;
      background-size: 11px 11px;
      color: #cbd2df;
      border: 1px solid #2a2e3b;
      border-radius: 7px;
      padding: 0 20px 0 9px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      outline: none;
      transition: border-color 0.12s ease, color 0.12s ease;
    }

    .select-dark:hover {
      border-color: #3a4052;
      color: #f4f6fa;
    }

    .select-dark:focus-visible {
      border-color: #38bdf8;
    }

    .select-dark option {
      background: #13151c;
      color: #f4f6fa;
    }

    /* Anchor Module */
    .anchor-module {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 30px;
      background: #0b0c10;
      border: 1px solid #232734;
      border-radius: 7px;
      padding: 0 3px;
    }

    .anchor-active-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding-left: 3px;
      border-left: 1px solid #1e222d;
    }

    .anchor-readout {
      font-size: 11px;
      color: #8790a2;
      padding: 0 3px;
      white-space: nowrap;
    }

    .anchor-delta {
      color: #f59e0b;
      font-weight: 700;
      margin-left: 4px;
    }

    /* Tactile Buttons */
    .btn {
      appearance: none;
      height: 30px;
      background: #171920;
      color: #cbd2df;
      border: 1px solid #2a2e3b;
      border-radius: 7px;
      padding: 0 9px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      white-space: nowrap;
    }

    .btn:hover:not(:disabled) {
      background: #20232d;
      border-color: #3a4052;
      color: #f4f6fa;
    }

    .btn:active:not(:disabled) {
      background: #272b37;
    }

    .btn:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: 1px;
    }

    .btn:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }

    .btn-ghost {
      height: 24px;
      border-color: transparent;
      background: transparent;
      border-radius: 5px;
      padding: 0 7px;
    }

    .btn-ghost:hover:not(:disabled) {
      background: #1a1d26;
      border-color: #2c3140;
    }

    .btn-icon {
      width: 30px;
      padding: 0;
    }

    .btn-icon-mini {
      width: 22px;
      height: 22px;
      padding: 0;
      border-radius: 5px;
      border-color: transparent;
      background: transparent;
      color: #8790a2;
    }

    .btn-icon-mini:hover:not(:disabled) {
      background: #1f2330;
      color: #f4f6fa;
    }

    /* Single Red Accent for Scan Strip */
    .btn-accent {
      background: #ef4444;
      border-color: #ef4444;
      color: #ffffff;
    }

    .btn-accent:hover:not(:disabled) {
      background: #dc2626;
      border-color: #dc2626;
      color: #ffffff;
    }

    .btn-active {
      background: rgba(56, 189, 248, 0.14);
      border-color: rgba(56, 189, 248, 0.55);
      color: #7dd3fc;
    }

    .btn-active:hover:not(:disabled) {
      background: rgba(56, 189, 248, 0.22);
      border-color: #38bdf8;
      color: #bae6fd;
    }

    /* Tier 2: Transport Strip & Speed Stepper */
    .deck-controls {
      padding-top: 7px;
      border-top: 1px solid #1b1e27;
    }

    .step-track {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      height: 32px;
      padding: 2px;
      background: #08090c;
      border: 1px solid #232734;
      border-radius: 8px;
    }

    .btn-step {
      appearance: none;
      height: 26px;
      min-width: 36px;
      padding: 0 6px;
      border: 1px solid transparent;
      border-radius: 5px;
      background: transparent;
      color: #cbd2df;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.1s ease, color 0.1s ease;
    }

    .btn-step:hover:not(:disabled) {
      background: #191c26;
      color: #f4f6fa;
    }

    .btn-step:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: -1px;
    }

    /* Style A: Studio Ivory (Paused) <-> Sky Cyan (Playing) */
    .btn-play-center {
      appearance: none;
      width: 38px;
      height: 26px;
      margin: 0 2px;
      border-radius: 6px;
      border: 1px solid #ffffff;
      background: #f4f6fa;
      color: #090a0e;
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease;
    }

    .btn-play-center:hover {
      background: #ffffff;
      border-color: #ffffff;
    }

    .btn-play-center:active {
      transform: scale(0.95);
    }

    .btn-play-center.is-playing {
      background: #38bdf8;
      border-color: #7dd3fc;
      color: #06131c;
    }

    .btn-play-center.is-playing:hover {
      background: #7dd3fc;
      border-color: #bae6fd;
    }

    .btn-play-center:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: 1px;
    }

    /* Speed Stepper + Dropdown [- | 1x v | +] */
    .speed-stepper {
      display: inline-flex;
      align-items: center;
      height: 32px;
      background: #08090c;
      border: 1px solid #232734;
      border-radius: 8px;
      padding: 2px;
      gap: 1px;
    }

    .speed-adj {
      appearance: none;
      width: 24px;
      height: 26px;
      border: none;
      border-radius: 5px;
      background: transparent;
      color: #8790a2;
      font-size: 13px;
      font-weight: 700;
      line-height: 1;
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background 0.1s ease, color 0.1s ease;
    }

    .speed-adj:hover:not(:disabled) {
      background: #191c26;
      color: #f4f6fa;
    }

    .speed-adj:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .speed-adj:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: -1px;
    }

    .speed-select {
      appearance: none;
      height: 26px;
      border: none;
      border-radius: 5px;
      background-color: #161922;
      background-image: ${CHEVRON_SVG_URI};
      background-repeat: no-repeat;
      background-position: right 4px center;
      background-size: 10px 10px;
      color: #f4f6fa;
      padding: 0 16px 0 7px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      outline: none;
      transition: background-color 0.12s ease;
    }

    .speed-select:hover {
      background-color: #1e2330;
    }

    .speed-select:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: -1px;
    }

    .speed-select option {
      background: #13151c;
      color: #f4f6fa;
    }

    /* Segmented group used inside Zoom Loupe toolbar */
    .speed-group {
      display: inline-flex;
      align-items: center;
      height: 30px;
      background: #08090c;
      border: 1px solid #232734;
      border-radius: 7px;
      padding: 2px;
      gap: 2px;
    }

    .speed-btn {
      appearance: none;
      height: 24px;
      border: none;
      background: transparent;
      color: #8790a2;
      border-radius: 5px;
      padding: 0 7px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.1s ease, color 0.1s ease;
    }

    .speed-btn:hover {
      color: #cbd2df;
    }

    .speed-btn.active {
      background: #1e2330;
      color: #f4f6fa;
    }

    /* Joined Scan Strip Split-Control */
    .scan-combo {
      display: inline-flex;
      align-items: center;
    }

    .scan-combo .select-dark {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
      border-right: none;
      padding: 0 18px 0 7px;
    }

    .scan-combo .btn-accent {
      border-top-left-radius: 0;
      border-bottom-left-radius: 0;
    }

    .btn-transform-reset {
      border-color: rgba(245, 158, 11, 0.45);
      background: rgba(245, 158, 11, 0.1);
      color: #fcd34d;
    }

    .btn-transform-reset:hover:not(:disabled) {
      background: rgba(245, 158, 11, 0.18);
      border-color: rgba(245, 158, 11, 0.7);
      color: #fef3c7;
    }

    .flip-group {
      display: inline-flex;
      align-items: center;
      height: 30px;
      background: #08090c;
      border: 1px solid #232734;
      border-radius: 7px;
      padding: 2px;
      gap: 2px;
    }

    .flip-btn {
      appearance: none;
      width: 26px;
      height: 24px;
      border: 1px solid transparent;
      border-radius: 5px;
      background: transparent;
      color: #cbd2df;
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }

    .flip-btn:hover {
      background: #191c26;
      color: #f4f6fa;
    }

    .flip-btn:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: -1px;
    }

    .flip-btn.btn-active {
      background: rgba(56, 189, 248, 0.14);
      border-color: rgba(56, 189, 248, 0.55);
      color: #7dd3fc;
    }

    .flip-btn.btn-active:hover {
      background: rgba(56, 189, 248, 0.22);
      border-color: #38bdf8;
      color: #bae6fd;
    }

    /* Status Banner */
    .status-banner {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.35);
      color: #fca5a5;
      border-radius: 7px;
      padding: 5px 9px;
      font-size: 11.5px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .status-banner.info {
      background: rgba(56, 189, 248, 0.1);
      border-color: rgba(56, 189, 248, 0.32);
      color: #bae6fd;
    }

    /* Zoom Loupe Drawer */
    .zoom-drawer {
      border-top: 1px solid #1b1e27;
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
      color: #8790a2;
      font-size: 11.5px;
    }

    .zoom-viewport {
      position: relative;
      width: 100%;
      height: 280px;
      background: #06070a;
      border: 1px solid #232734;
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
      background: rgba(10, 11, 15, 0.88);
      border: 1px solid #2a2e3b;
      border-radius: 6px;
      padding: 3px 7px;
      font-size: 11px;
      color: #f4f6fa;
      pointer-events: none;
    }

    /* Filmstrip Drawer */
    .filmstrip-drawer {
      border-top: 1px solid #1b1e27;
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
      color: #8790a2;
    }

    .filmstrip-track {
      display: flex;
      gap: 7px;
      overflow-x: auto;
      padding: 2px 1px 5px;
      scrollbar-width: thin;
      scrollbar-color: #2e3446 transparent;
    }

    .thumb-card {
      appearance: none;
      padding: 0;
      text-align: left;
      flex: 0 0 auto;
      width: 132px;
      background: #08090c;
      border: 1.5px solid #232734;
      border-radius: 7px;
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      color: inherit;
      transition: transform 0.1s ease, border-color 0.12s ease;
    }

    .thumb-card:hover {
      border-color: #525b73;
      transform: translateY(-1px);
    }

    .thumb-card.is-origin {
      border-color: #f59e0b;
    }

    .thumb-card.is-selected {
      border-color: #ef4444;
      box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.35);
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
      color: #8790a2;
    }

    /* Shortcuts Modal Dialog ([?] button) */
    .shortcuts-modal {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      background: rgba(4, 5, 8, 0.62);
      backdrop-filter: blur(2px);
      display: grid;
      place-items: center;
      padding: 16px;
    }

    .shortcuts-dialog {
      width: min(376px, calc(100vw - 28px));
      background: #0e0f12;
      border: 1px solid #2a2e3b;
      border-radius: 10px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.78);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px 10px 14px;
      border-bottom: 1px solid #1f222b;
    }

    .dialog-heading {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12.5px;
      font-weight: 700;
      color: #f4f6fa;
    }

    .dialog-heading svg {
      color: #8790a2;
      flex-shrink: 0;
    }

    .shortcut-list {
      padding: 11px 14px 13px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .shortcut-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
      line-height: 1.35;
    }

    .shortcut-desc {
      color: #cbd2df;
      min-width: 0;
    }

    .shortcut-keys {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      gap: 3px;
      flex-shrink: 0;
    }

    .kbd-sep {
      color: #5e6678;
      font-size: 10.5px;
      padding: 0 1px;
    }

    kbd {
      display: inline-block;
      padding: 1px 5px;
      min-width: 18px;
      text-align: center;
      font-size: 10.5px;
      font-weight: 600;
      line-height: 1.35;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: #08090c;
      border: 1px solid #2a2e3b;
      border-radius: 4px;
      color: #f4f6fa;
    }
  `;

  function createViewerUI(controller, transformController) {
    let host = null;
    let shadow = null;
    let isOpen = false;
    const visibilityListeners = new Set();
    let isFloating = false;
    let floatPos = null;
    let panelDrag = null;
    let hintsOpen = false;
    let jumpMode = false;
    let zoomOpen = false;
    let zoomScale = 2;
    let panX = 0;
    let panY = 0;
    let isDraggingZoom = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let capturedFilmstrip = null;
    let scanProgressText = '';
    let selectedRadius = 6;
    let banner = null;
    let bannerTimer = null;
    let lastQualitySig = '';
    let lastSpeedSig = '';
    let currentSpeedList = BASE_SPEED_RATES;
    let toggleShortcut = ShortcutConfig ? ShortcutConfig.DEFAULT_SHORTCUT : 'Alt+Shift+F';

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

    function renderHintToggleKeycaps() {
      if (!els.hintToggleKeycaps) return;
      const parts = ShortcutConfig
        ? ShortcutConfig.formatShortcutParts(toggleShortcut)
        : toggleShortcut.split('+');
      els.hintToggleKeycaps.innerHTML = '';
      parts.forEach((part) => {
        const cap = document.createElement('kbd');
        cap.textContent = part;
        els.hintToggleKeycaps.appendChild(cap);
      });
    }

    function setToggleShortcut(nextShortcut) {
      toggleShortcut = ShortcutConfig
        ? ShortcutConfig.normalizeShortcut(nextShortcut)
        : nextShortcut || 'Alt+Shift+F';
      renderHintToggleKeycaps();
    }

    function clampFloatPosition(x, y) {
      const vw = Math.max(320, window.innerWidth || 1280);
      const vh = Math.max(240, window.innerHeight || 720);
      const rect = host ? host.getBoundingClientRect() : { width: 640, height: 110 };
      const w = rect.width > 0 ? rect.width : Math.min(940, vw - 24);
      const h = rect.height > 0 ? rect.height : 104;
      const margin = 8;
      return {
        x: Math.round(Math.max(margin, Math.min(x, vw - w - margin))),
        y: Math.round(Math.max(margin, Math.min(y, vh - h - margin))),
      };
    }

    function setShortcutsDialogOpen(nextOpen) {
      hintsOpen = Boolean(nextOpen);
      if (els.btnToggleHints) {
        els.btnToggleHints.classList.toggle('btn-active', hintsOpen);
      }
      if (els.shortcutsModal) {
        els.shortcutsModal.classList.toggle('hidden', !hintsOpen);
      }
    }

    function closeShortcutsDialogIfOpen() {
      if (!hintsOpen) return false;
      setShortcutsDialogOpen(false);
      return true;
    }

    function applyFloatingCoords() {
      if (!host) return;
      const isCurrentlyFloating = host.classList.contains('ytfb-floating');
      if (!isCurrentlyFloating || !floatPos) {
        host.style.removeProperty('left');
        host.style.removeProperty('right');
        host.style.removeProperty('top');
        host.style.removeProperty('bottom');
        host.style.removeProperty('margin');
        return;
      }
      const clamped = clampFloatPosition(floatPos.x, floatPos.y);
      floatPos = clamped;
      host.style.left = `${clamped.x}px`;
      host.style.right = 'auto';
      host.style.top = `${clamped.y}px`;
      host.style.bottom = 'auto';
      host.style.margin = '0';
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
        <div id="deck-top" class="deck-top">
          <div class="cluster">
            <span id="drag-grip" class="drag-grip" data-i18n-title="viewer.dragTitle">
              <svg viewBox="0 0 12 18" width="10" height="15" fill="currentColor" aria-hidden="true">
                <circle cx="3.5" cy="3.5" r="1.3"></circle>
                <circle cx="8.5" cy="3.5" r="1.3"></circle>
                <circle cx="3.5" cy="9" r="1.3"></circle>
                <circle cx="8.5" cy="9" r="1.3"></circle>
                <circle cx="3.5" cy="14.5" r="1.3"></circle>
                <circle cx="8.5" cy="14.5" r="1.3"></circle>
              </svg>
            </span>

            <span class="brand-mark" data-i18n-title="viewer.brand" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2.5" y="4.5" width="19" height="15" rx="2.5"></rect>
                <path d="M6.5 4.5v15M17.5 4.5v15"></path>
                <polygon points="10.5,9.2 14.8,12 10.5,14.8" fill="currentColor" stroke="none"></polygon>
              </svg>
            </span>

            <div class="readout-bay">
              <button type="button" id="ts-chip" class="ts-chip mono" data-i18n-title="viewer.tsChipTitle">00:00.000</button>
              <form id="jump-form" class="jump-form hidden">
                <input id="jump-input" class="jump-input" type="text" data-i18n-placeholder="viewer.jumpPlaceholder" />
                <button type="submit" class="btn-jump-mini" data-i18n="viewer.jumpGo">Go</button>
                <button type="button" id="jump-cancel" class="btn-jump-mini" data-i18n-title="viewer.jumpCancel">×</button>
              </form>
              <span class="bay-sep" aria-hidden="true"></span>
              <span id="frame-chip" class="frame-chip mono">#0</span>
              <span id="quality-sep" class="bay-sep hidden" aria-hidden="true"></span>
              <select id="quality-select" class="quality-bay-select mono hidden" data-i18n-title="viewer.qualitySelectTitle"></select>
            </div>

            <select id="fps-select" class="select-dark" data-i18n-title="viewer.fpsTitle">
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

          <div class="cluster">
            <div class="anchor-module">
              <button type="button" id="btn-pin-anchor" class="btn btn-ghost" data-i18n-title="viewer.pinAnchorTitle">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 17v5"></path>
                  <path d="M8 3h8l-1.5 6 2.5 2.5V14H7v-2.5L9.5 9 8 3Z"></path>
                </svg>
                <span data-i18n="viewer.pinAnchor">Pin ts₀</span>
              </button>
              <span id="anchor-active-group" class="anchor-active-group hidden">
                <span class="anchor-readout mono">ts₀ <span id="anchor-ts"></span><span id="anchor-delta" class="anchor-delta"></span></span>
                <button type="button" id="btn-jump-anchor" class="btn btn-ghost" data-i18n="viewer.jumpAnchor" data-i18n-title="viewer.jumpAnchorTitle">To ts₀</button>
                <button type="button" id="btn-clear-anchor" class="btn btn-icon-mini" data-i18n-title="viewer.clearAnchorTitle">×</button>
              </span>
            </div>

            <button type="button" id="btn-toggle-float" class="btn" data-i18n-title="viewer.floatTitle">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4.5" width="18" height="15" rx="2"></rect>
                <rect x="11.5" y="10.5" width="7.5" height="6" rx="1"></rect>
              </svg>
              <span id="float-label">Float</span>
            </button>

            <button type="button" id="btn-toggle-hints" class="btn btn-icon" data-i18n-title="viewer.shortcutsToggleTitle" data-i18n-aria-label="viewer.shortcutsToggleTitle">?</button>

            <button type="button" id="btn-close" class="btn btn-icon" data-i18n-title="viewer.closeTitle" data-i18n-aria-label="viewer.closeTitle">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12"></path>
              </svg>
            </button>
          </div>
        </div>

        <div class="deck-controls">
          <div class="cluster">
            <div class="step-track">
              <button type="button" class="btn-step mono" data-step="-10" data-i18n-title="viewer.stepBack10Title">-10f</button>
              <button type="button" class="btn-step mono" data-step="-5" data-i18n-title="viewer.stepBack5Title">-5f</button>
              <button type="button" class="btn-step mono" data-step="-1" data-i18n-title="viewer.stepBack1Title">-1f</button>
              <button type="button" id="btn-play-pause" class="btn-play-center" data-i18n-title="viewer.playPauseTitle" data-i18n-aria-label="viewer.playPauseTitle">
                <svg id="icon-play" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
                  <polygon points="7.5,5.2 18.5,12 7.5,18.8"></polygon>
                </svg>
                <svg id="icon-pause" class="hidden" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
                  <rect x="6.5" y="5.2" width="4" height="13.6" rx="0.9"></rect>
                  <rect x="13.5" y="5.2" width="4" height="13.6" rx="0.9"></rect>
                </svg>
              </button>
              <button type="button" class="btn-step mono" data-step="1" data-i18n-title="viewer.stepFwd1Title">+1f</button>
              <button type="button" class="btn-step mono" data-step="5" data-i18n-title="viewer.stepFwd5Title">+5f</button>
              <button type="button" class="btn-step mono" data-step="10" data-i18n-title="viewer.stepFwd10Title">+10f</button>
            </div>

            <div class="speed-stepper" data-i18n-title="viewer.speedTitle">
              <button type="button" id="btn-speed-down" class="speed-adj mono" data-i18n-title="viewer.speedDownTitle" data-i18n-aria-label="viewer.speedDownTitle">−</button>
              <select id="speed-select" class="speed-select mono" data-i18n-aria-label="viewer.speedTitle"></select>
              <button type="button" id="btn-speed-up" class="speed-adj mono" data-i18n-title="viewer.speedUpTitle" data-i18n-aria-label="viewer.speedUpTitle">+</button>
            </div>
          </div>

          <div class="cluster">
            <button type="button" id="btn-reset-video-transform" class="btn btn-transform-reset mono hidden" data-i18n-title="viewer.resetTransformTitle">1x · 0°</button>

            <div class="flip-group" role="group">
              <button type="button" id="btn-flip-h" class="flip-btn" aria-pressed="false" data-i18n-title="viewer.flipHTitle" data-i18n-aria-label="viewer.flipHTitle">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 4v16"></path>
                  <polygon points="9,7.5 4,12 9,16.5"></polygon>
                  <polygon points="15,7.5 20,12 15,16.5" fill="currentColor"></polygon>
                </svg>
              </button>
              <button type="button" id="btn-flip-v" class="flip-btn" aria-pressed="false" data-i18n-title="viewer.flipVTitle" data-i18n-aria-label="viewer.flipVTitle">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 12h16"></path>
                  <polygon points="7.5,9 12,4 16.5,9"></polygon>
                  <polygon points="7.5,15 12,20 16.5,15" fill="currentColor"></polygon>
                </svg>
              </button>
            </div>

            <button type="button" id="btn-zoom" class="btn" data-i18n-title="viewer.zoomBtnTitle">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m20 20-3.8-3.8"></path>
                <path d="M11 8v6M8 11h6"></path>
              </svg>
              <span data-i18n="viewer.zoomBtn">Zoom Loupe</span>
            </button>

            <button type="button" id="btn-save-png" class="btn" data-i18n-title="viewer.savePngTitle">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3v11"></path>
                <path d="m7.5 9.5 4.5 4.5 4.5-4.5"></path>
                <path d="M4 17.5v1.5a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-1.5"></path>
              </svg>
              <span data-i18n="viewer.savePngBtn">Save PNG</span>
            </button>

            <div class="scan-combo">
              <select id="radius-select" class="select-dark mono" data-i18n-title="viewer.radiusTitle">
                <option value="4">±4f</option>
                <option value="6" selected>±6f</option>
                <option value="10">±10f</option>
              </select>
              <button type="button" id="btn-scan-strip" class="btn btn-accent" data-i18n-title="viewer.scanBtnTitle">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="2.5" y="5" width="19" height="14" rx="2"></rect>
                  <path d="M9 5v14M15 5v14"></path>
                </svg>
                <span data-i18n="viewer.scanBtn">Scan Strip</span>
              </button>
            </div>
          </div>
        </div>

        <div id="banner" class="status-banner hidden">
          <span id="banner-text"></span>
          <button type="button" id="banner-close" class="btn btn-icon-mini">×</button>
        </div>

        <div id="zoom-drawer" class="zoom-drawer hidden">
          <div class="zoom-toolbar">
            <span class="mono" id="zoom-info" data-i18n="viewer.zoomInfoInit">Zoom 2x · Drag to pan</span>
            <div class="cluster">
              <div class="speed-group">
                <button type="button" class="speed-btn mono zoom-preset" data-zoom="1">1x</button>
                <button type="button" class="speed-btn mono zoom-preset" data-zoom="2">2x</button>
                <button type="button" class="speed-btn mono zoom-preset" data-zoom="4">4x</button>
                <button type="button" class="speed-btn mono zoom-preset" data-zoom="8">8x</button>
              </div>
              <button type="button" id="btn-zoom-reset" class="btn" data-i18n="viewer.zoomCenter">Center</button>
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
            <div class="cluster">
              <button type="button" id="btn-scan-cancel" class="btn hidden" data-i18n="viewer.scanCancel">Cancel scan</button>
              <button type="button" id="btn-strip-clear" class="btn" data-i18n="viewer.stripHide">Hide strip</button>
            </div>
          </div>
          <div id="filmstrip-track" class="filmstrip-track"></div>
        </div>
      `;

      const shortcutsModal = document.createElement('div');
      shortcutsModal.id = 'shortcuts-modal';
      shortcutsModal.className = 'shortcuts-modal hidden';
      shortcutsModal.innerHTML = `
        <div class="shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="shortcuts-dialog-title">
          <div class="dialog-header">
            <span class="dialog-heading">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2.5" y="5" width="19" height="14" rx="2.2"></rect>
                <path d="M6.5 9.5h.01M10 9.5h.01M14 9.5h.01M17.5 9.5h.01M6.5 13.5h.01M17.5 13.5h.01M9.5 13.5h5"></path>
              </svg>
              <span id="shortcuts-dialog-title" data-i18n="popup.shortcuts.title">YouTube Shortcuts</span>
            </span>
            <button type="button" id="btn-shortcuts-close" class="btn btn-icon-mini" data-i18n-title="viewer.hint.close" data-i18n-aria-label="viewer.hint.close">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12"></path>
              </svg>
            </button>
          </div>

          <div class="shortcut-list">
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="popup.shortcuts.toggle">Open / close viewer at ts</span>
              <span id="hint-toggle-keycaps" class="shortcut-keys"></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="popup.shortcuts.step1">Step back / forward 1 frame</span>
              <span class="shortcut-keys"><kbd>←</kbd><kbd>→</kbd><span class="kbd-sep">/</span><kbd>,</kbd><kbd>.</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="popup.shortcuts.step5">Step back / forward 5 frames</span>
              <span class="shortcut-keys"><kbd>Shift</kbd><span class="kbd-sep">+</span><kbd>←</kbd><kbd>→</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="popup.shortcuts.playPause">Play / Pause video</span>
              <span class="shortcut-keys"><kbd>Space</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc"><span data-i18n="popup.shortcuts.pinAnchor">Pin ts₀ anchor</span> · <span data-i18n="popup.shortcuts.jumpAnchor">Jump to ts₀</span></span>
              <span class="shortcut-keys"><kbd>A</kbd><span class="kbd-sep">/</span><kbd>R</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc"><span data-i18n="popup.shortcuts.scan">Scan frame strip</span> · <span data-i18n="popup.shortcuts.savePng">Save PNG</span></span>
              <span class="shortcut-keys"><kbd>C</kbd><span class="kbd-sep">/</span><kbd>S</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc"><span data-i18n="popup.shortcuts.flipH">Flip horizontal</span> · <span data-i18n="popup.shortcuts.flipV">Flip vertical</span></span>
              <span class="shortcut-keys"><kbd>H</kbd><span class="kbd-sep">/</span><kbd>V</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="popup.shortcuts.zoom">(on video) Zoom at cursor</span>
              <span class="shortcut-keys"><kbd>Shift</kbd><span class="kbd-sep">+</span><kbd>Wheel</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="popup.shortcuts.rotate">(on video) Rotate around cursor</span>
              <span class="shortcut-keys"><kbd>Shift</kbd><span class="kbd-sep">+</span><kbd>Alt</kbd><span class="kbd-sep">+</span><kbd>Wheel</kbd></span>
            </div>
            <div class="shortcut-row">
              <span class="shortcut-desc" data-i18n="viewer.hint.close">Close</span>
              <span class="shortcut-keys"><kbd>Esc</kbd></span>
            </div>
          </div>
        </div>
      `;

      shadow.appendChild(panel);
      shadow.appendChild(shortcutsModal);
      if (I18n) {
        I18n.applyToDom(shadow);
      }

      els.deckTop = shadow.getElementById('deck-top');
      els.dragGrip = shadow.getElementById('drag-grip');
      els.tsChip = shadow.getElementById('ts-chip');
      els.jumpForm = shadow.getElementById('jump-form');
      els.jumpInput = shadow.getElementById('jump-input');
      els.jumpCancel = shadow.getElementById('jump-cancel');
      els.frameChip = shadow.getElementById('frame-chip');
      els.qualitySep = shadow.getElementById('quality-sep');
      els.qualitySelect = shadow.getElementById('quality-select');
      els.fpsSelect = shadow.getElementById('fps-select');
      els.btnPinAnchor = shadow.getElementById('btn-pin-anchor');
      els.anchorActiveGroup = shadow.getElementById('anchor-active-group');
      els.anchorTs = shadow.getElementById('anchor-ts');
      els.anchorDelta = shadow.getElementById('anchor-delta');
      els.btnJumpAnchor = shadow.getElementById('btn-jump-anchor');
      els.btnClearAnchor = shadow.getElementById('btn-clear-anchor');
      els.btnToggleFloat = shadow.getElementById('btn-toggle-float');
      els.floatLabel = shadow.getElementById('float-label');
      els.btnToggleHints = shadow.getElementById('btn-toggle-hints');
      els.btnClose = shadow.getElementById('btn-close');
      els.btnPlayPause = shadow.getElementById('btn-play-pause');
      els.iconPlay = shadow.getElementById('icon-play');
      els.iconPause = shadow.getElementById('icon-pause');
      els.btnSpeedDown = shadow.getElementById('btn-speed-down');
      els.speedSelect = shadow.getElementById('speed-select');
      els.btnSpeedUp = shadow.getElementById('btn-speed-up');
      els.btnZoom = shadow.getElementById('btn-zoom');
      els.btnFlipH = shadow.getElementById('btn-flip-h');
      els.btnFlipV = shadow.getElementById('btn-flip-v');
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
      els.shortcutsModal = shadow.getElementById('shortcuts-modal');
      els.btnShortcutsClose = shadow.getElementById('btn-shortcuts-close');
      els.hintToggleKeycaps = shadow.getElementById('hint-toggle-keycaps');

      renderHintToggleKeycaps();
      wireEvents();
    }

    function isInteractiveDragTarget(target) {
      if (!target || typeof target.closest !== 'function') return false;
      return Boolean(target.closest('button, select, input, form, a, label'));
    }

    function wireEvents() {
      els.btnClose.addEventListener('click', () => close({ persist: true }));

      els.btnToggleFloat.addEventListener('click', () => {
        isFloating = !isFloating;
        mountHost();
        updateFloatLabel();
      });

      els.btnToggleHints.addEventListener('click', () => {
        setShortcutsDialogOpen(!hintsOpen);
      });

      els.btnShortcutsClose.addEventListener('click', () => {
        setShortcutsDialogOpen(false);
      });

      els.shortcutsModal.addEventListener('click', (e) => {
        if (e.target === els.shortcutsModal) {
          setShortcutsDialogOpen(false);
        }
      });

      els.dragGrip.addEventListener('dblclick', (e) => {
        e.preventDefault();
        floatPos = null;
        applyFloatingCoords();
      });

      els.deckTop.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || !host || !host.classList.contains('ytfb-floating')) return;
        if (isInteractiveDragTarget(e.target)) return;
        e.preventDefault();
        const rect = host.getBoundingClientRect();
        panelDrag = {
          offsetX: e.clientX - rect.left,
          offsetY: e.clientY - rect.top,
        };
        host.classList.add('is-dragging-panel');
      });

      window.addEventListener('mousemove', (e) => {
        if (panelDrag && host) {
          floatPos = clampFloatPosition(
            e.clientX - panelDrag.offsetX,
            e.clientY - panelDrag.offsetY
          );
          applyFloatingCoords();
        }
        if (isDraggingZoom) {
          panX = e.clientX - dragStartX;
          panY = e.clientY - dragStartY;
          applyZoomTransform();
        }
      });

      window.addEventListener('mouseup', () => {
        if (panelDrag && host) {
          panelDrag = null;
          host.classList.remove('is-dragging-panel');
        }
        isDraggingZoom = false;
      });

      window.addEventListener('resize', () => {
        if (isOpen && floatPos && host && host.classList.contains('ytfb-floating')) {
          applyFloatingCoords();
        }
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

      els.qualitySelect.addEventListener('change', async () => {
        const val = els.qualitySelect.value;
        if (!val || val === 'dims' || typeof controller.setVideoQuality !== 'function') return;
        const selectedOpt = els.qualitySelect.children.find
          ? els.qualitySelect.children.find((o) => o.value === val)
          : Array.from(els.qualitySelect.options || []).find((o) => o.value === val);
        const cleanLabel = selectedOpt
          ? selectedOpt.textContent.replace(/\s*·\s*MAX$/, '')
          : val;
        await controller.setVideoQuality(val);
        refreshZoomCanvasIfOpen();
        showBanner(t('banner.qualityChanged', { quality: cleanLabel }), 'info', 2200);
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

      els.speedSelect.addEventListener('change', () => {
        const nextRate = Number(els.speedSelect.value);
        if (Number.isFinite(nextRate) && nextRate > 0) {
          controller.setPlaybackRate(nextRate);
        }
      });

      els.btnSpeedDown.addEventListener('click', () => {
        const cur = Number(controller.getState().playbackRate) || 1;
        const prevCandidates = currentSpeedList.filter((r) => r < cur - 0.005);
        if (prevCandidates.length > 0) {
          controller.setPlaybackRate(prevCandidates[prevCandidates.length - 1]);
        }
      });

      els.btnSpeedUp.addEventListener('click', () => {
        const cur = Number(controller.getState().playbackRate) || 1;
        const nextCandidate = currentSpeedList.find((r) => r > cur + 0.005);
        if (nextCandidate !== undefined) {
          controller.setPlaybackRate(nextCandidate);
        }
      });

      els.btnZoom.addEventListener('click', () => {
        zoomOpen = !zoomOpen;
        els.btnZoom.classList.toggle('btn-active', zoomOpen);
        els.zoomDrawer.classList.toggle('hidden', !zoomOpen);
        if (zoomOpen) {
          refreshZoomCanvasIfOpen(true);
        }
        if (floatPos) applyFloatingCoords();
      });

      els.btnResetVideoTransform.addEventListener('click', () => {
        if (transformController) {
          transformController.reset();
        }
      });

      els.btnFlipH.addEventListener('click', () => {
        if (transformController && typeof transformController.toggleFlipX === 'function') {
          transformController.toggleFlipX();
        }
      });

      els.btnFlipV.addEventListener('click', () => {
        if (transformController && typeof transformController.toggleFlipY === 'function') {
          transformController.toggleFlipY();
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
        isDraggingZoom = true;
        dragStartX = e.clientX - panX;
        dragStartY = e.clientY - panY;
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
        if (floatPos) applyFloatingCoords();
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
      if (!els.floatLabel || !els.btnToggleFloat) return;
      const currentlyFloating = Boolean(host && host.classList.contains('ytfb-floating'));
      els.floatLabel.textContent = currentlyFloating ? t('viewer.dock') : t('viewer.float');
      els.btnToggleFloat.classList.toggle('btn-active', isFloating);
    }

    function updateZoomPresetButtons() {
      if (!shadow) return;
      shadow.querySelectorAll('.zoom-preset').forEach((btn) => {
        const presetVal = Number(btn.getAttribute('data-zoom'));
        btn.classList.toggle('active', Math.abs(zoomScale - presetVal) < 0.05);
      });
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
      updateZoomPresetButtons();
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
      if (!isOpen) {
        const opened = await open({ autoScan: false });
        if (!opened) {
          return { ok: false, error: t('error.videoNotReady') };
        }
      }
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
        const errorMsg = (res && res.error) || t('banner.scanFailed');
        showBanner(errorMsg, 'error');
        if (!capturedFilmstrip) {
          els.filmstripDrawer.classList.add('hidden');
        }
        return { ok: false, error: errorMsg };
      }

      capturedFilmstrip = res;
      buildFilmstripCards();
      updateFilmstripSelection(controller.getState());
      refreshZoomCanvasIfOpen();
      if (floatPos) applyFloatingCoords();
      return {
        ok: true,
        aborted: Boolean(res.aborted),
        count: Array.isArray(res.frames) ? res.frames.length : 0,
      };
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
      if (originCard && typeof originCard.scrollIntoView === 'function') {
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
      const wasFloating = host.classList.contains('ytfb-floating');
      const fullscreenEl = document.fullscreenElement;
      const belowEl = document.querySelector('#below');
      const shouldFloat = isFloating || Boolean(fullscreenEl) || !belowEl;

      host.classList.toggle('ytfb-floating', shouldFloat);
      updateFloatLabel();

      if (fullscreenEl) {
        if (host.parentElement !== fullscreenEl) {
          fullscreenEl.appendChild(host);
        }
      } else if (!shouldFloat && belowEl) {
        const launcherEl = belowEl.querySelector('#ytfb-below-launcher');
        const anchorTarget = launcherEl ? launcherEl.nextSibling : belowEl.firstElementChild;
        if (host.parentElement !== belowEl || host.previousElementSibling !== launcherEl) {
          belowEl.insertBefore(host, anchorTarget);
        }
      } else if (host.parentElement !== document.body) {
        document.body.appendChild(host);
      }

      applyFloatingCoords();
      if (isOpen && wasFloating !== shouldFloat) {
        notifyVisibility({ persist: false });
      }
    }

    function renderQualitySelect(state) {
      if (!els.qualitySelect || !els.qualitySep) return;
      const qualities = Array.isArray(state.availableQualities) ? state.availableQualities : [];
      const hasDims = state.videoWidth > 0 && state.videoHeight > 0;

      if (qualities.length === 0 && !hasDims) {
        els.qualitySep.classList.add('hidden');
        els.qualitySelect.classList.add('hidden');
        return;
      }

      els.qualitySep.classList.remove('hidden');
      els.qualitySelect.classList.remove('hidden');
      els.qualitySelect.title = hasDims
        ? `${t('viewer.qualitySelectTitle')}: ${state.videoWidth}×${state.videoHeight}`
        : t('viewer.qualitySelectTitle');

      if (qualities.length === 0) {
        const dimsSig = `dims:${state.videoWidth}x${state.videoHeight}`;
        if (dimsSig !== lastQualitySig) {
          lastQualitySig = dimsSig;
          els.qualitySelect.innerHTML = '';
          const opt = document.createElement('option');
          opt.value = 'dims';
          opt.textContent = `${state.videoWidth}×${state.videoHeight}`;
          els.qualitySelect.appendChild(opt);
        }
        els.qualitySelect.disabled = true;
        els.qualitySelect.classList.remove('is-max');
        els.qualitySelect.value = 'dims';
        return;
      }

      els.qualitySelect.disabled = false;

      let selectedVal = 'auto';
      if (state.qualityMode === 'auto') {
        selectedVal = 'auto';
      } else if (state.qualityMode && qualities.some((q) => q.value === state.qualityMode)) {
        selectedVal = state.qualityMode;
      } else if (state.currentQuality) {
        const matched = qualities.find(
          (q) => q.value === state.currentQuality || q.quality === state.currentQuality
        );
        if (matched) selectedVal = matched.value;
      }

      const bestBase = state.bestQuality ? String(state.bestQuality).split(':')[0] : null;
      const isMax = Boolean(
        state.bestQuality &&
          (selectedVal === state.bestQuality ||
            (selectedVal !== 'auto' && String(selectedVal).split(':')[0] === bestBase) ||
            (selectedVal === 'auto' && state.currentQuality && state.currentQuality === bestBase))
      );
      els.qualitySelect.classList.toggle('is-max', isMax);

      const curTier = state.currentQuality
        ? qualities.find(
            (q) => q.value === state.currentQuality || q.quality === state.currentQuality
          )
        : null;
      const autoLabel =
        selectedVal === 'auto' && curTier
          ? `${t('viewer.qualityAuto')} (${curTier.label})`
          : t('viewer.qualityAuto');

      const sig = JSON.stringify({
        q: qualities.map((item) => `${item.value}:${item.label}`),
        best: state.bestQuality,
        autoLabel,
      });

      if (sig !== lastQualitySig && (!shadow || shadow.activeElement !== els.qualitySelect)) {
        lastQualitySig = sig;
        els.qualitySelect.innerHTML = '';
        qualities.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent =
            item.value === state.bestQuality ? `${item.label} · MAX` : item.label;
          els.qualitySelect.appendChild(opt);
        });
        const autoOpt = document.createElement('option');
        autoOpt.value = 'auto';
        autoOpt.textContent = autoLabel;
        els.qualitySelect.appendChild(autoOpt);
      }

      if (!shadow || shadow.activeElement !== els.qualitySelect) {
        els.qualitySelect.value = selectedVal;
      }
    }

    function renderSpeedControl(state) {
      if (!els.speedSelect || !els.btnSpeedDown || !els.btnSpeedUp) return;
      const curRate =
        Number.isFinite(state.playbackRate) && state.playbackRate > 0
          ? Math.round(state.playbackRate * 100) / 100
          : 1;
      currentSpeedList = buildSpeedRateList(state.maxPlaybackRate, curRate);

      const sig = currentSpeedList.join(',');
      if (sig !== lastSpeedSig && (!shadow || shadow.activeElement !== els.speedSelect)) {
        lastSpeedSig = sig;
        els.speedSelect.innerHTML = '';
        currentSpeedList.forEach((r) => {
          const opt = document.createElement('option');
          opt.value = String(r);
          opt.textContent = formatRateLabel(r);
          els.speedSelect.appendChild(opt);
        });
      }

      if (!shadow || shadow.activeElement !== els.speedSelect) {
        const matched =
          currentSpeedList.find((r) => Math.abs(r - curRate) < 0.005) ?? curRate;
        els.speedSelect.value = String(matched);
      }

      els.btnSpeedDown.disabled = curRate <= currentSpeedList[0] + 0.005;
      els.btnSpeedUp.disabled =
        curRate >= currentSpeedList[currentSpeedList.length - 1] - 0.005;
    }

    function render(state) {
      if (!isOpen || !host) return;

      if (!jumpMode) {
        els.tsChip.textContent = state.formattedTime;
      }
      els.frameChip.textContent = `#${state.frameIndex}`;

      renderQualitySelect(state);

      const autoOpt = els.fpsSelect.querySelector('option[value="auto"]');
      if (autoOpt) {
        const suffix = state.fpsSource === 'est' ? ' ~' : '';
        autoOpt.textContent = t('viewer.fpsAutoWithVal', {
          value: `${state.fpsLabel}${suffix}`,
        });
      }
      if (state.fpsSource !== 'manual') {
        els.fpsSelect.value = 'auto';
      }

      const isPaused = state.paused !== false;
      els.btnPlayPause.classList.toggle('is-playing', !isPaused);
      els.iconPlay.classList.toggle('hidden', !isPaused);
      els.iconPause.classList.toggle('hidden', isPaused);

      renderSpeedControl(state);

      if (state.anchorTime !== null && state.anchorTime !== undefined && state.anchorDelta) {
        els.anchorActiveGroup.classList.remove('hidden');
        els.anchorTs.textContent = state.anchorFormatted || '';
        els.anchorDelta.textContent = FrameMath.formatSignedDelta(
          state.anchorDelta.deltaFrames,
          state.anchorDelta.deltaSeconds
        );
      } else {
        els.anchorActiveGroup.classList.add('hidden');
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

    function formatTransformSummaryFallback(tr) {
      if (root.YTZoomTransform && typeof root.YTZoomTransform.formatTransformSummary === 'function') {
        return root.YTZoomTransform.formatTransformSummary(tr, { panLabel: t('transform.pan') });
      }
      const parts = [];
      if (Math.abs(tr.scale - 1) >= 0.005) {
        parts.push(`${tr.scale.toFixed(2)}x`);
      }
      if (Math.abs(tr.rotationDeg) >= 0.05) {
        const sign = tr.rotationDeg > 0 ? '+' : '';
        parts.push(`${sign}${tr.rotationDeg}°`);
      }
      if (tr.flipX) parts.push('Flip H');
      if (tr.flipY) parts.push('Flip V');
      if (!parts.length) parts.push(t('transform.pan'));
      return parts.join(' · ');
    }

    function renderVideoTransformStatus() {
      if (!transformController) return;
      const tr = transformController.getState();
      if (els.btnFlipH) {
        const activeX = Boolean(tr.flipX);
        els.btnFlipH.classList.toggle('btn-active', activeX);
        els.btnFlipH.setAttribute('aria-pressed', String(activeX));
      }
      if (els.btnFlipV) {
        const activeY = Boolean(tr.flipY);
        els.btnFlipV.classList.toggle('btn-active', activeY);
        els.btnFlipV.setAttribute('aria-pressed', String(activeY));
      }
      if (!els.btnResetVideoTransform) return;
      if (tr.isIdentity) {
        els.btnResetVideoTransform.classList.add('hidden');
        return;
      }
      els.btnResetVideoTransform.classList.remove('hidden');
      els.btnResetVideoTransform.textContent = `${t('transform.reset')} ${formatTransformSummaryFallback(tr)}`;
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
            refreshZoomCanvasIfOpen();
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
      isDraggingZoom = false;
      panelDrag = null;
      setShortcutsDialogOpen(false);
      controller.cancelFilmstripScan();
      if (host) {
        host.classList.remove('is-dragging-panel');
        if (host.parentElement) {
          host.parentElement.removeChild(host);
        }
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
      lastQualitySig = '';
      I18n.applyToDom(shadow);
      renderHintToggleKeycaps();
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
      isFloating: () => Boolean(host && host.classList.contains('ytfb-floating')),
      onVisibilityChange,
      mountHost,
      triggerFilmstripScan,
      refreshZoomCanvasIfOpen,
      showBanner,
      setToggleShortcut,
      closeShortcutsDialogIfOpen,
    };
  }

  root.YTFrameViewerUI = {
    createViewerUI,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
