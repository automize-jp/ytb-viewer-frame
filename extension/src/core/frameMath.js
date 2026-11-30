(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YTFrameMath = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function clampTime(time, duration) {
    const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
    if (Number.isFinite(duration) && duration > 0) {
      return Math.min(safeTime, duration);
    }
    return safeTime;
  }

  function getMaxFrameIndex(fps, duration) {
    if (!Number.isFinite(fps) || fps <= 0) return Infinity;
    if (!Number.isFinite(duration) || duration <= 0) return Infinity;
    return Math.max(0, Math.floor(duration * fps));
  }

  function timeToFrameIndex(time, fps) {
    if (!Number.isFinite(time) || time <= 0) return 0;
    if (!Number.isFinite(fps) || fps <= 0) return 0;
    return Math.max(0, Math.round(time * fps));
  }

  /**
   * Convert a frame index to a seek timestamp slightly inside the frame window
   * so media decoders reliably land on `frameIndex` instead of `frameIndex - 1`.
   */
  function frameIndexToSeekTime(frameIndex, fps, duration) {
    if (!Number.isFinite(fps) || fps <= 0) return 0;
    const safeIndex = Math.max(0, Math.round(frameIndex));
    if (safeIndex === 0) return 0;
    const offsetInsideFrame = 0.15;
    return clampTime((safeIndex + offsetInsideFrame) / fps, duration);
  }

  function computeStepTarget(currentTime, deltaFrames, fps, duration, baseFrameIndex) {
    const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
    const currentFrame =
      typeof baseFrameIndex === 'number' && Number.isFinite(baseFrameIndex)
        ? Math.max(0, Math.round(baseFrameIndex))
        : timeToFrameIndex(currentTime, safeFps);
    const maxFrame = getMaxFrameIndex(safeFps, duration);
    const rawTarget = currentFrame + Math.round(deltaFrames);
    const targetFrame = Math.max(0, Math.min(rawTarget, maxFrame));
    const targetTime = frameIndexToSeekTime(targetFrame, safeFps, duration);

    return {
      currentFrame,
      targetFrame,
      targetTime,
    };
  }

  function pad2(n) {
    return String(Math.floor(n)).padStart(2, '0');
  }

  function pad3(n) {
    return String(Math.floor(n)).padStart(3, '0');
  }

  function formatTimestamp(seconds, showHours) {
    const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const totalMs = Math.round(safe * 1000);
    const ms = totalMs % 1000;
    const totalSeconds = Math.floor(totalMs / 1000);
    const s = totalSeconds % 60;
    const totalMinutes = Math.floor(totalSeconds / 60);
    const m = totalMinutes % 60;
    const h = Math.floor(totalMinutes / 60);

    const includeHours = showHours === true || (showHours !== false && h > 0);
    if (includeHours) {
      return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad3(ms)}`;
    }
    return `${pad2(m)}:${pad2(s)}.${pad3(ms)}`;
  }

  function formatSignedDelta(deltaFrames, deltaSeconds) {
    const sign = deltaFrames > 0 ? '+' : deltaFrames < 0 ? '-' : '';
    const absFrames = Math.abs(deltaFrames);
    const absMs = Math.abs(deltaSeconds * 1000);
    const msText = absMs >= 1000 ? `${(absMs / 1000).toFixed(3)}s` : `${absMs.toFixed(1)}ms`;
    const fSign = deltaFrames === 0 ? '' : sign;
    return `${fSign}${absFrames}f (${fSign}${msText})`;
  }

  function parseTimestamp(input) {
    if (typeof input !== 'string') return null;
    const trimmed = input.trim();
    if (!trimmed) return null;

    if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
      const val = Number(trimmed);
      return Number.isFinite(val) ? val : null;
    }

    const parts = trimmed.split(':');
    if (parts.length < 2 || parts.length > 3) return null;

    const nums = parts.map((p, idx) => {
      if (idx === parts.length - 1) {
        return /^\d{1,2}(?:\.\d+)?$/.test(p) ? Number(p) : NaN;
      }
      return /^\d{1,3}$/.test(p) ? Number(p) : NaN;
    });

    if (nums.some((n) => !Number.isFinite(n))) return null;

    if (nums.length === 2) {
      const [m, s] = nums;
      if (s >= 60) return null;
      return m * 60 + s;
    }
    const [h, m, s] = nums;
    if (m >= 60 || s >= 60) return null;
    return h * 3600 + m * 60 + s;
  }

  function parseJumpInput(input, fps, duration) {
    if (typeof input !== 'string') return null;
    const trimmed = input.trim();
    if (!trimmed) return null;

    const frameMatch = trimmed.match(/^(?:#|f)(\d+)$/i);
    if (frameMatch) {
      const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
      const maxFrame = getMaxFrameIndex(safeFps, duration);
      const frameIndex = Math.max(0, Math.min(Number(frameMatch[1]), maxFrame));
      return {
        type: 'frame',
        frameIndex,
        time: frameIndexToSeekTime(frameIndex, safeFps, duration),
      };
    }

    const parsedTime = parseTimestamp(trimmed);
    if (parsedTime === null) return null;
    const clamped = clampTime(parsedTime, duration);
    return {
      type: 'time',
      frameIndex: timeToFrameIndex(clamped, fps),
      time: clamped,
    };
  }

  function buildFilmstripPlan(centerTime, fps, radius, duration) {
    const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
    const safeRadius = Math.max(1, Math.min(24, Math.floor(radius || 6)));
    const centerFrame = timeToFrameIndex(centerTime, safeFps);
    const maxFrame = getMaxFrameIndex(safeFps, duration);

    const items = [];
    for (let offset = -safeRadius; offset <= safeRadius; offset += 1) {
      const frameIndex = centerFrame + offset;
      if (frameIndex < 0 || frameIndex > maxFrame) continue;
      items.push({
        offset,
        frameIndex,
        seekTime: offset === 0 ? clampTime(centerTime, duration) : frameIndexToSeekTime(frameIndex, safeFps, duration),
        isCenter: offset === 0,
      });
    }
    return items;
  }

  function computeAnchorDelta(currentTime, anchorTime, fps) {
    const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
    const deltaSeconds = currentTime - anchorTime;
    const deltaFrames = timeToFrameIndex(currentTime, safeFps) - timeToFrameIndex(anchorTime, safeFps);
    return {
      deltaSeconds,
      deltaMs: deltaSeconds * 1000,
      deltaFrames,
    };
  }

  return {
    clampTime,
    getMaxFrameIndex,
    timeToFrameIndex,
    frameIndexToSeekTime,
    computeStepTarget,
    formatTimestamp,
    formatSignedDelta,
    parseTimestamp,
    parseJumpInput,
    buildFilmstripPlan,
    computeAnchorDelta,
  };
});
