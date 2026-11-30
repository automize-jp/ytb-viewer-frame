(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YTFpsDetector = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STANDARD_RATES = [
    { label: '23.976', fps: 24000 / 1001 },
    { label: '24', fps: 24 },
    { label: '25', fps: 25 },
    { label: '29.97', fps: 30000 / 1001 },
    { label: '30', fps: 30 },
    { label: '48', fps: 48 },
    { label: '50', fps: 50 },
    { label: '59.94', fps: 60000 / 1001 },
    { label: '60', fps: 60 },
    { label: '120', fps: 120 },
  ];

  const SNAP_TOLERANCE_RATIO = 0.005;

  function snapFps(rawFps) {
    if (!Number.isFinite(rawFps) || rawFps <= 0) return null;

    let best = null;
    let bestDiffRatio = Infinity;
    for (const rate of STANDARD_RATES) {
      const diffRatio = Math.abs(rawFps - rate.fps) / rate.fps;
      if (diffRatio <= SNAP_TOLERANCE_RATIO && diffRatio < bestDiffRatio) {
        best = rate;
        bestDiffRatio = diffRatio;
      }
    }

    if (best) {
      return {
        fps: best.fps,
        label: best.label,
        snapped: true,
      };
    }

    const rounded = Math.round(rawFps * 100) / 100;
    return {
      fps: rounded,
      label: String(rounded),
      snapped: false,
    };
  }

  function median(values) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }
    return sorted[mid];
  }

  function estimateFpsFromDeltas(deltasSeconds, minSamples = 3) {
    if (!Array.isArray(deltasSeconds)) return null;
    const valid = deltasSeconds.filter((d) => Number.isFinite(d) && d >= 0.004 && d <= 0.15);
    if (valid.length < minSamples) return null;

    const med = median(valid);
    if (!med || med <= 0) return null;
    return snapFps(1 / med);
  }

  function parseFpsFromYouTubeResolution(resolutionStr) {
    if (typeof resolutionStr !== 'string') return null;
    const match = resolutionStr.match(/@(\d+(?:\.\d+)?)/);
    if (!match) return null;
    const parsed = Number(match[1]);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 240) return null;
    return snapFps(parsed);
  }

  function createRvfcTracker(options = {}) {
    const maxSamples = options.maxSamples || 24;
    const minSamples = options.minSamples || 3;
    let deltas = [];
    let lastMediaTime = null;
    let lastPresentedFrames = null;
    let lastResult = null;

    return {
      reset() {
        deltas = [];
        lastMediaTime = null;
        lastPresentedFrames = null;
        lastResult = null;
      },
      recordFrame(mediaTime, presentedFrames, playbackRate = 1) {
        if (!Number.isFinite(mediaTime) || !Number.isFinite(presentedFrames)) {
          return lastResult;
        }
        if (
          lastMediaTime !== null &&
          lastPresentedFrames !== null &&
          playbackRate > 0
        ) {
          const frameDiff = presentedFrames - lastPresentedFrames;
          const timeDiff = mediaTime - lastMediaTime;
          if (frameDiff >= 1 && frameDiff <= 4 && timeDiff > 0) {
            const perFrameDelta = timeDiff / frameDiff;
            if (perFrameDelta >= 0.004 && perFrameDelta <= 0.15) {
              deltas.push(perFrameDelta);
              if (deltas.length > maxSamples) {
                deltas.shift();
              }
              const est = estimateFpsFromDeltas(deltas, minSamples);
              if (est) {
                lastResult = est;
              }
            }
          }
        }
        lastMediaTime = mediaTime;
        lastPresentedFrames = presentedFrames;
        return lastResult;
      },
      getEstimate() {
        return lastResult;
      },
      getSampleCount() {
        return deltas.length;
      },
    };
  }

  return {
    STANDARD_RATES,
    snapFps,
    estimateFpsFromDeltas,
    parseFpsFromYouTubeResolution,
    createRvfcTracker,
  };
});
