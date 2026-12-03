(function (root) {
  'use strict';

  const I18n = root.YTI18n;
  const ZoomMath = root.YTZoomTransform;

  function findPlayerContainer(video) {
    if (!video) return null;
    return (
      video.closest('#movie_player, #shorts-player, .html5-video-player') ||
      video.parentElement
    );
  }

  function isInsidePlayerChrome(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        '.ytp-chrome-bottom, .ytp-chrome-top, .ytp-popup, .ytp-settings-menu, #ytfb-viewer-host, #ytfb-transform-hud'
      )
    );
  }

  function createVideoTransformController(findActiveVideo) {
    let activeVideo = null;
    let activeContainer = null;
    let state = ZoomMath.createDefaultState();
    let hudEl = null;
    let resetBtnEl = null;
    let hudHideTimer = null;

    let dragging = false;
    let didDrag = false;
    let suppressNextClick = false;
    let lastClientX = 0;
    let lastClientY = 0;

    const listeners = new Set();

    function notify() {
      const snapshot = getState();
      listeners.forEach((cb) => {
        try {
          cb(snapshot);
        } catch (_) {}
      });
    }

    function getState() {
      return {
        ...state,
        isIdentity: ZoomMath.isIdentityTransform(state),
      };
    }

    function ensureHud(container) {
      if (!container) return null;
      if (!hudEl) {
        hudEl = document.createElement('div');
        hudEl.id = 'ytfb-transform-hud';
        Object.assign(hudEl.style, {
          position: 'absolute',
          top: '12px',
          right: '12px',
          zIndex: '65',
          display: 'none',
          alignItems: 'center',
          gap: '8px',
          padding: '5px 9px',
          borderRadius: '7px',
          background: 'rgba(10, 11, 14, 0.92)',
          border: '1px solid #2a2e3b',
          color: '#f4f6fa',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontVariantNumeric: 'tabular-nums',
          fontSize: '12px',
          fontWeight: '600',
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
          backdropFilter: 'blur(6px)',
          pointerEvents: 'auto',
          userSelect: 'none',
        });

        const label = document.createElement('span');
        label.className = 'ytfb-hud-label';
        hudEl.appendChild(label);

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.textContent = I18n ? I18n.t('transform.reset') : 'Reset';
        resetBtnEl = resetBtn;
        Object.assign(resetBtn.style, {
          border: '1px solid rgba(239, 68, 68, 0.55)',
          background: '#221518',
          color: '#fecaca',
          borderRadius: '5px',
          padding: '2px 7px',
          fontSize: '11px',
          fontWeight: '600',
          cursor: 'pointer',
        });
        resetBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          reset();
        });
        resetBtn.addEventListener('mousedown', (e) => e.stopPropagation());
        hudEl.appendChild(resetBtn);
      }

      if (hudEl.parentElement !== container) {
        container.appendChild(hudEl);
      }
      return hudEl;
    }

    function updateHud() {
      const container = activeContainer || findPlayerContainer(activeVideo);
      if (!container) return;
      const hud = ensureHud(container);
      if (!hud) return;

      const label = hud.querySelector('.ytfb-hud-label');
      const isIdentity = ZoomMath.isIdentityTransform(state);

      if (hudHideTimer) {
        clearTimeout(hudHideTimer);
        hudHideTimer = null;
      }

      if (isIdentity) {
        if (hud.style.display === 'flex') {
          label.textContent = '1.00x · 0°';
          hudHideTimer = setTimeout(() => {
            if (ZoomMath.isIdentityTransform(state) && hudEl) {
              hudEl.style.display = 'none';
            }
          }, 900);
        }
        return;
      }

      label.textContent = ZoomMath.formatTransformSummary(state, {
        panLabel: I18n ? I18n.t('transform.pan') : 'Pan',
      });
      hud.style.display = 'flex';
    }

    function applyToVideo() {
      if (!activeVideo) return;
      const css = ZoomMath.toCssTransform(state);
      if (!css) {
        activeVideo.style.removeProperty('transform');
        activeVideo.style.removeProperty('transform-origin');
      } else {
        activeVideo.style.transformOrigin = '50% 50%';
        activeVideo.style.transform = css;
      }
      updateHud();
      notify();
    }

    function bindVideo(video) {
      if (activeVideo === video) return;
      if (activeVideo) {
        activeVideo.style.removeProperty('transform');
        activeVideo.style.removeProperty('transform-origin');
      }
      activeVideo = video;
      activeContainer = findPlayerContainer(video);
      state = ZoomMath.createDefaultState();
      if (hudEl && hudEl.parentElement) {
        hudEl.style.display = 'none';
      }
      notify();
    }

    function reset() {
      state = ZoomMath.createDefaultState();
      applyToVideo();
    }

    function toggleFlip(axis) {
      const video = findActiveVideo() || activeVideo;
      if (!video) return getState();
      bindVideo(video);
      activeContainer = findPlayerContainer(video);
      state = ZoomMath.toggleFlip(state, axis);
      applyToVideo();
      return getState();
    }

    function isPointerInVideoViewport(clientX, clientY, event) {
      const video = findActiveVideo();
      if (!video) return null;
      const container = findPlayerContainer(video);
      if (!container) return null;

      const path = event && typeof event.composedPath === 'function' ? event.composedPath() : [];
      for (const node of path) {
        if (node && node.id === 'ytfb-viewer-host') return null;
      }

      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      if (!inside) return null;

      return { video, container };
    }

    function onWheel(e) {
      const isZoom = e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey;
      const isRotate = e.shiftKey && e.altKey && !e.ctrlKey && !e.metaKey;
      if (!isZoom && !isRotate) return;

      const hit = isPointerInVideoViewport(e.clientX, e.clientY, e);
      if (!hit) return;

      const delta = ZoomMath.extractWheelDelta(e);
      if (delta === 0) return;

      e.preventDefault();
      e.stopPropagation();

      bindVideo(hit.video);
      activeContainer = hit.container;

      const rect = hit.video.getBoundingClientRect();
      const rectCenterX = rect.left + rect.width / 2;
      const rectCenterY = rect.top + rect.height / 2;

      if (isRotate) {
        state = ZoomMath.applyRotationDelta(state, delta, {
          pointerX: e.clientX,
          pointerY: e.clientY,
          rectCenterX,
          rectCenterY,
        });
      } else {
        state = ZoomMath.applyZoomAtPoint(state, {
          delta,
          pointerX: e.clientX,
          pointerY: e.clientY,
          rectCenterX,
          rectCenterY,
        });
      }

      applyToVideo();
    }

    function onMouseDown(e) {
      if (e.button !== 0 || state.scale <= 1.01) return;
      const target =
        typeof e.composedPath === 'function' && e.composedPath().length > 0
          ? e.composedPath()[0]
          : e.target;
      if (isInsidePlayerChrome(target)) return;

      const hit = isPointerInVideoViewport(e.clientX, e.clientY, e);
      if (!hit) return;

      bindVideo(hit.video);
      dragging = true;
      didDrag = false;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    }

    function onMouseMove(e) {
      if (!dragging) return;
      const dx = e.clientX - lastClientX;
      const dy = e.clientY - lastClientY;
      if (!didDrag && Math.hypot(dx, dy) < 4) return;

      didDrag = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      state = ZoomMath.applyPanDelta(state, dx, dy);
      applyToVideo();
    }

    function onMouseUp() {
      if (!dragging) return;
      dragging = false;
      if (didDrag) {
        suppressNextClick = true;
        setTimeout(() => {
          suppressNextClick = false;
        }, 80);
      }
      didDrag = false;
    }

    function onClickCapture(e) {
      if (!suppressNextClick) return;
      suppressNextClick = false;
      e.preventDefault();
      e.stopPropagation();
    }

    function attach() {
      window.addEventListener('wheel', onWheel, { passive: false, capture: true });
      window.addEventListener('mousedown', onMouseDown, true);
      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('mouseup', onMouseUp, true);
      window.addEventListener('click', onClickCapture, true);
    }

    function subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    }

    if (I18n) {
      I18n.onChange(() => {
        if (resetBtnEl) {
          resetBtnEl.textContent = I18n.t('transform.reset');
        }
        if (hudEl && hudEl.style.display === 'flex') {
          updateHud();
        }
      });
    }

    return {
      attach,
      reset,
      toggleFlipX: () => toggleFlip('x'),
      toggleFlipY: () => toggleFlip('y'),
      bindVideo,
      getState,
      subscribe,
    };
  }

  root.YTVideoTransformController = {
    createVideoTransformController,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
