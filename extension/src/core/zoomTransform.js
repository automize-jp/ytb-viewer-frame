(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YTZoomTransform = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_MIN_SCALE = 1;
  const DEFAULT_MAX_SCALE = 12;

  function createDefaultState() {
    return {
      scale: 1,
      tx: 0,
      ty: 0,
      rotationDeg: 0,
      flipX: false,
      flipY: false,
    };
  }

  /**
   * Normalize WheelEvent deltas across deltaMode (pixel/line/page) and
   * handle Shift+Wheel horizontal axis remapping done by macOS/browsers.
   */
  function extractWheelDelta(eventLike) {
    if (!eventLike) return 0;
    const dx = Number(eventLike.deltaX) || 0;
    const dy = Number(eventLike.deltaY) || 0;
    let raw = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
    if (!Number.isFinite(raw) || raw === 0) return 0;

    if (eventLike.deltaMode === 1) {
      raw *= 32;
    } else if (eventLike.deltaMode === 2) {
      raw *= 400;
    }
    return raw;
  }

  function normalizeRotationDeg(deg) {
    if (!Number.isFinite(deg)) return 0;
    let wrapped = ((deg % 360) + 360) % 360;
    if (wrapped > 180) wrapped -= 360;
    if (Math.abs(wrapped) < 0.05) return 0;
    if (Math.abs(Math.abs(wrapped) - 180) < 0.05) return 180;
    return Math.round(wrapped * 2) / 2;
  }

  /**
   * Compute next zoom state keeping the video point under `pointer` stationary
   * in screen space regardless of current rotation or translation.
   *
   * `rectCenter` is the center of `video.getBoundingClientRect()`.
   */
  function applyZoomAtPoint(state, {
    delta,
    pointerX,
    pointerY,
    rectCenterX,
    rectCenterY,
    minScale = DEFAULT_MIN_SCALE,
    maxScale = DEFAULT_MAX_SCALE,
  }) {
    const current = state || createDefaultState();
    if (!Number.isFinite(delta) || delta === 0) return { ...current };

    const clampedDelta = Math.max(-240, Math.min(240, delta));
    const factor = Math.exp(-clampedDelta * 0.0018);
    let nextScale = current.scale * factor;
    nextScale = Math.max(minScale, Math.min(maxScale, nextScale));

    // Snap cleanly back to 1x and re-center when zooming all the way out
    if (nextScale <= minScale + 0.015 && clampedDelta > 0) {
      return {
        scale: minScale,
        tx: 0,
        ty: 0,
        rotationDeg: current.rotationDeg,
        flipX: Boolean(current.flipX),
        flipY: Boolean(current.flipY),
      };
    }

    const ratio = nextScale / current.scale;
    const dx = (Number.isFinite(pointerX) ? pointerX : rectCenterX) - rectCenterX;
    const dy = (Number.isFinite(pointerY) ? pointerY : rectCenterY) - rectCenterY;

    return {
      ...current,
      scale: nextScale,
      tx: current.tx + (1 - ratio) * dx,
      ty: current.ty + (1 - ratio) * dy,
      rotationDeg: current.rotationDeg,
      flipX: Boolean(current.flipX),
      flipY: Boolean(current.flipY),
    };
  }

  function applyRotationDelta(state, delta, pivot) {
    const current = state || createDefaultState();
    if (!Number.isFinite(delta) || delta === 0) return { ...current };

    const clampedDelta = Math.max(-240, Math.min(240, delta));
    // ~5 degrees per standard 100px mouse wheel notch; proportional for smooth trackpads
    const stepDeg = clampedDelta * 0.05;
    const parity = Boolean(current.flipX) !== Boolean(current.flipY) ? -1 : 1;
    const nextRotationDeg = normalizeRotationDeg(current.rotationDeg + parity * stepDeg);

    if (
      !pivot ||
      !Number.isFinite(pivot.pointerX) ||
      !Number.isFinite(pivot.pointerY) ||
      !Number.isFinite(pivot.rectCenterX) ||
      !Number.isFinite(pivot.rectCenterY)
    ) {
      return {
        ...current,
        rotationDeg: nextRotationDeg,
      };
    }

    const actualDeltaRad = (parity * (nextRotationDeg - current.rotationDeg) * Math.PI) / 180;
    const cos = Math.cos(actualDeltaRad);
    const sin = Math.sin(actualDeltaRad);
    const dx = pivot.pointerX - pivot.rectCenterX;
    const dy = pivot.pointerY - pivot.rectCenterY;

    const rotatedDx = dx * cos - dy * sin;
    const rotatedDy = dx * sin + dy * cos;

    let nextTx = current.tx + (dx - rotatedDx);
    let nextTy = current.ty + (dy - rotatedDy);

    if (Math.abs(current.scale - 1) < 0.001 && Math.abs(nextRotationDeg) < 0.05) {
      nextTx = 0;
      nextTy = 0;
    }

    return {
      ...current,
      tx: nextTx,
      ty: nextTy,
      rotationDeg: nextRotationDeg,
    };
  }

  function applyPanDelta(state, dx, dy) {
    const current = state || createDefaultState();
    return {
      ...current,
      tx: current.tx + (Number.isFinite(dx) ? dx : 0),
      ty: current.ty + (Number.isFinite(dy) ? dy : 0),
    };
  }

  function toggleFlip(state, axis) {
    const current = state || createDefaultState();
    const flipX = Boolean(current.flipX);
    const flipY = Boolean(current.flipY);
    if (axis === 'x') {
      return {
        ...current,
        tx: current.tx ? -current.tx : 0,
        flipX: !flipX,
        flipY,
      };
    }
    if (axis === 'y') {
      return {
        ...current,
        ty: current.ty ? -current.ty : 0,
        flipX,
        flipY: !flipY,
      };
    }
    return { ...current, flipX, flipY };
  }

  function isIdentityTransform(state) {
    if (!state) return true;
    return (
      Math.abs(state.scale - 1) < 0.001 &&
      Math.abs(state.tx) < 0.25 &&
      Math.abs(state.ty) < 0.25 &&
      Math.abs(state.rotationDeg) < 0.05 &&
      !state.flipX &&
      !state.flipY
    );
  }

  function toCssTransform(state) {
    if (!state || isIdentityTransform(state)) {
      return '';
    }
    const flipX = Boolean(state.flipX);
    const flipY = Boolean(state.flipY);
    const flipPart = flipX || flipY ? `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1}) ` : '';
    return `translate(${state.tx.toFixed(2)}px, ${state.ty.toFixed(2)}px) ${flipPart}rotate(${state.rotationDeg}deg) scale(${state.scale.toFixed(4)})`;
  }

  function formatTransformSummary(state, { panLabel = 'Pan' } = {}) {
    if (!state || isIdentityTransform(state)) return '';
    const parts = [];
    if (Math.abs(state.scale - 1) >= 0.005) {
      parts.push(`${state.scale.toFixed(2)}x`);
    }
    if (Math.abs(state.rotationDeg) >= 0.05) {
      const sign = state.rotationDeg > 0 ? '+' : '';
      parts.push(`${sign}${state.rotationDeg}°`);
    }
    if (state.flipX) parts.push('Flip H');
    if (state.flipY) parts.push('Flip V');
    if (!parts.length) {
      parts.push(panLabel);
    }
    return parts.join(' · ');
  }

  return {
    DEFAULT_MIN_SCALE,
    DEFAULT_MAX_SCALE,
    createDefaultState,
    extractWheelDelta,
    normalizeRotationDeg,
    applyZoomAtPoint,
    applyRotationDelta,
    applyPanDelta,
    toggleFlip,
    isIdentityTransform,
    toCssTransform,
    formatTransformSummary,
  };
});
