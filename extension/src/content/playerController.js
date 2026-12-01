(function (root) {
  'use strict';

  const I18n = root.YTI18n;
  const FrameMath = root.YTFrameMath;
  const FpsDetector = root.YTFpsDetector;

  function msg(key, fallback) {
    return I18n ? I18n.t(key) : fallback;
  }

  function findActiveVideo() {
    const preferred = [
      document.querySelector('#movie_player video.html5-main-video'),
      document.querySelector('#shorts-player video.html5-main-video'),
      document.querySelector('video.html5-main-video'),
    ];
    for (const v of preferred) {
      if (v && v.readyState >= 1) return v;
    }
    const allVideos = Array.from(document.querySelectorAll('video'));
    let best = null;
    let bestArea = 0;
    for (const v of allVideos) {
      if (v.readyState < 1) continue;
      const rect = v.getBoundingClientRect();
      const area = rect.width * rect.height;
      if (area > bestArea) {
        best = v;
        bestArea = area;
      }
    }
    return best || preferred.find(Boolean) || null;
  }

  function queryMainBridge(action = 'query', timeoutMs = 180, extra = {}) {
    return new Promise((resolve) => {
      const requestId = `ytfb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('ytfb-player-info', onResponse);
        resolve(null);
      }, timeoutMs);

      function onResponse(event) {
        try {
          const data = typeof event.detail === 'string' ? JSON.parse(event.detail) : event.detail;
          if (!data || data.requestId !== requestId) return;
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          window.removeEventListener('ytfb-player-info', onResponse);
          resolve(data);
        } catch (_) {
          // Ignore malformed bridge response
        }
      }

      window.addEventListener('ytfb-player-info', onResponse);
      window.dispatchEvent(
        new CustomEvent('ytfb-query-player', {
          detail: JSON.stringify({ ...extra, requestId, action }),
        })
      );
    });
  }

  function waitForSeekAndFrame(video, timeoutMs = 700) {
    return new Promise((resolve) => {
      let done = false;
      let latestMediaTime = null;

      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        video.removeEventListener('seeked', onSeeked);
        resolve({ mediaTime: latestMediaTime });
      };

      const onSeeked = () => {
        if (typeof video.requestVideoFrameCallback === 'function') {
          let rafFallback = setTimeout(finish, 120);
          video.requestVideoFrameCallback((_, meta) => {
            clearTimeout(rafFallback);
            if (meta && Number.isFinite(meta.mediaTime)) {
              latestMediaTime = meta.mediaTime;
            }
            finish();
          });
        } else {
          requestAnimationFrame(() => requestAnimationFrame(finish));
        }
      };

      const timer = setTimeout(finish, timeoutMs);
      video.addEventListener('seeked', onSeeked, { once: true });
    });
  }

  function createPlayerController() {
    let video = null;
    let rvfcHandle = null;
    const rvfcTracker = FpsDetector.createRvfcTracker({ maxSamples: 24, minSamples: 3 });

    let manualFps = null;
    let ytMeta = {
      videoId: null,
      title: null,
      resolution: null,
      ytFps: null,
      isLive: false,
      currentQuality: null,
      bestQuality: null,
      bestQualityLabel: null,
      availableQualities: [],
      qualityMode: null,
      maxPlaybackRate: 2,
    };

    let lastMediaTime = null;
    let internalSeekInProgress = false;
    let trackedFrameIndex = null;
    let anchorTime = null;
    let scanAbortFlag = false;
    let isScanning = false;
    let stepQueue = Promise.resolve();
    const listeners = new Set();

    function notify() {
      const state = getState();
      listeners.forEach((cb) => {
        try {
          cb(state);
        } catch (_) {
          // Keep notifying remaining listeners
        }
      });
    }

    function getEffectiveFpsInfo() {
      if (manualFps && Number.isFinite(manualFps.fps)) {
        return {
          fps: manualFps.fps,
          label: manualFps.label,
          source: 'manual',
        };
      }
      const rvfcEst = rvfcTracker.getEstimate();
      if (rvfcEst) {
        return {
          fps: rvfcEst.fps,
          label: rvfcEst.label,
          source: 'auto',
        };
      }
      if (ytMeta.ytFps) {
        return {
          fps: ytMeta.ytFps.fps,
          label: ytMeta.ytFps.label,
          source: 'yt',
        };
      }
      return {
        fps: 30,
        label: '30',
        source: 'est',
      };
    }

    function startRvfcLoop(targetVideo) {
      if (!targetVideo || typeof targetVideo.requestVideoFrameCallback !== 'function') return;
      if (rvfcHandle !== null) {
        try {
          targetVideo.cancelVideoFrameCallback(rvfcHandle);
        } catch (_) {}
        rvfcHandle = null;
      }

      const tick = (_, metadata) => {
        if (video !== targetVideo) return;
        if (metadata && Number.isFinite(metadata.mediaTime)) {
          lastMediaTime = metadata.mediaTime;
          if (!targetVideo.paused && !internalSeekInProgress) {
            rvfcTracker.recordFrame(
              metadata.mediaTime,
              metadata.presentedFrames,
              targetVideo.playbackRate
            );
            trackedFrameIndex = null;
          }
        }
        rvfcHandle = targetVideo.requestVideoFrameCallback(tick);
      };

      rvfcHandle = targetVideo.requestVideoFrameCallback(tick);
    }

    function handleVideoTimeUpdate() {
      if (!video || internalSeekInProgress) return;
      if (!video.paused) {
        trackedFrameIndex = null;
      }
      notify();
    }

    function handleExternalSeeked() {
      if (!video || internalSeekInProgress) return;
      trackedFrameIndex = null;
      notify();
    }

    function handlePlayPause() {
      if (!video) return;
      if (!video.paused) {
        trackedFrameIndex = null;
      }
      notify();
    }

    function detachVideo() {
      if (!video) return;
      if (rvfcHandle !== null && typeof video.cancelVideoFrameCallback === 'function') {
        try {
          video.cancelVideoFrameCallback(rvfcHandle);
        } catch (_) {}
      }
      rvfcHandle = null;
      video.removeEventListener('timeupdate', handleVideoTimeUpdate);
      video.removeEventListener('seeked', handleExternalSeeked);
      video.removeEventListener('play', handlePlayPause);
      video.removeEventListener('pause', handlePlayPause);
      video.removeEventListener('ratechange', handleVideoTimeUpdate);
      video.removeEventListener('loadedmetadata', handleExternalSeeked);
      video.removeEventListener('resize', handleVideoResize);
      video = null;
    }

    function handleVideoResize() {
      refreshVideoAndMeta();
    }

    async function refreshVideoAndMeta() {
      const nextVideo = findActiveVideo();
      if (nextVideo !== video) {
        detachVideo();
        video = nextVideo;
        rvfcTracker.reset();
        lastMediaTime = null;
        trackedFrameIndex = null;
        anchorTime = null;

        if (video) {
          video.addEventListener('timeupdate', handleVideoTimeUpdate);
          video.addEventListener('seeked', handleExternalSeeked);
          video.addEventListener('play', handlePlayPause);
          video.addEventListener('pause', handlePlayPause);
          video.addEventListener('ratechange', handleVideoTimeUpdate);
          video.addEventListener('loadedmetadata', handleExternalSeeked);
          video.addEventListener('resize', handleVideoResize);
          startRvfcLoop(video);
        }
      }

      const bridgeInfo = await queryMainBridge('query');
      if (bridgeInfo && bridgeInfo.available) {
        const videoChanged = bridgeInfo.videoId && bridgeInfo.videoId !== ytMeta.videoId;
        if (videoChanged) {
          rvfcTracker.reset();
          trackedFrameIndex = null;
          anchorTime = null;
        }
        ytMeta = {
          videoId: bridgeInfo.videoId || ytMeta.videoId,
          title: bridgeInfo.title || document.title.replace(/ - YouTube$/, ''),
          resolution: bridgeInfo.resolution || null,
          ytFps: FpsDetector.parseFpsFromYouTubeResolution(bridgeInfo.resolution),
          isLive: Boolean(bridgeInfo.isLive),
          currentQuality: bridgeInfo.currentQuality || null,
          bestQuality: bridgeInfo.bestQuality || null,
          bestQualityLabel: bridgeInfo.bestQualityLabel || null,
          availableQualities: Array.isArray(bridgeInfo.availableQualities)
            ? bridgeInfo.availableQualities
            : ytMeta.availableQualities || [],
          qualityMode: videoChanged ? null : ytMeta.qualityMode,
          maxPlaybackRate:
            Number.isFinite(bridgeInfo.maxPlaybackRate) && bridgeInfo.maxPlaybackRate > 0
              ? bridgeInfo.maxPlaybackRate
              : ytMeta.maxPlaybackRate || 2,
        };
      } else {
        ytMeta.title = document.title.replace(/ - YouTube$/, '');
      }

      notify();
      return video;
    }

    async function refreshPausedFrameAfterQualitySwitch() {
      const v = ensureVideo();
      if (!v || !v.paused || !Number.isFinite(v.currentTime)) return;
      await enqueue(async () => {
        await performSeek(v, v.currentTime);
        notify();
      });
    }

    async function ensureHighestQuality() {
      const res = await queryMainBridge('setMaxQuality', 250);
      if (res && res.available) {
        ytMeta.currentQuality = res.currentQuality || ytMeta.currentQuality;
        ytMeta.bestQuality = res.bestQuality || ytMeta.bestQuality;
        ytMeta.bestQualityLabel = res.bestQualityLabel || ytMeta.bestQualityLabel;
        if (res.bestQuality) {
          ytMeta.qualityMode = res.bestQuality;
        }
        if (Array.isArray(res.availableQualities) && res.availableQualities.length > 0) {
          ytMeta.availableQualities = res.availableQualities;
        }
        if (res.resolution) {
          ytMeta.resolution = res.resolution;
          ytMeta.ytFps = FpsDetector.parseFpsFromYouTubeResolution(res.resolution) || ytMeta.ytFps;
        }
        notify();
        if (res.qualitySwitched) {
          refreshPausedFrameAfterQualitySwitch();
          setTimeout(() => refreshVideoAndMeta(), 600);
          setTimeout(() => refreshVideoAndMeta(), 1500);
        }
      }
      return res;
    }

    async function setVideoQuality(targetQuality) {
      if (!targetQuality) return null;
      const res = await queryMainBridge('setQuality', 250, { quality: targetQuality });
      if (res && res.available) {
        ytMeta.qualityMode = targetQuality;
        ytMeta.currentQuality = res.currentQuality || ytMeta.currentQuality;
        ytMeta.bestQuality = res.bestQuality || ytMeta.bestQuality;
        ytMeta.bestQualityLabel = res.bestQualityLabel || ytMeta.bestQualityLabel;
        if (Array.isArray(res.availableQualities) && res.availableQualities.length > 0) {
          ytMeta.availableQualities = res.availableQualities;
        }
        if (res.resolution) {
          ytMeta.resolution = res.resolution;
          ytMeta.ytFps = FpsDetector.parseFpsFromYouTubeResolution(res.resolution) || ytMeta.ytFps;
        }
        notify();
        if (res.qualitySwitched) {
          await refreshPausedFrameAfterQualitySwitch();
          setTimeout(() => refreshVideoAndMeta(), 600);
          setTimeout(() => refreshVideoAndMeta(), 1500);
        }
      }
      return res;
    }

    function ensureVideo() {
      const active = findActiveVideo();
      if (active && active !== video) {
        refreshVideoAndMeta();
      }
      return video || active;
    }

    function getState() {
      const v = video || findActiveVideo();
      const fpsInfo = getEffectiveFpsInfo();
      if (!v) {
        return {
          hasVideo: false,
          currentTime: 0,
          duration: 0,
          formattedTime: '00:00.000',
          frameIndex: 0,
          fps: fpsInfo.fps,
          fpsLabel: fpsInfo.label,
          fpsSource: fpsInfo.source,
          paused: true,
          playbackRate: 1,
          videoWidth: 0,
          videoHeight: 0,
          anchorTime: null,
          anchorDelta: null,
          mediaTime: null,
          isScanning,
          ...ytMeta,
        };
      }

      const currentTime = Number.isFinite(v.currentTime) ? v.currentTime : 0;
      const duration = Number.isFinite(v.duration) ? v.duration : 0;
      const frameIndex =
        trackedFrameIndex !== null
          ? trackedFrameIndex
          : FrameMath.timeToFrameIndex(currentTime, fpsInfo.fps);
      const anchorDelta =
        anchorTime !== null
          ? FrameMath.computeAnchorDelta(currentTime, anchorTime, fpsInfo.fps)
          : null;

      return {
        hasVideo: true,
        currentTime,
        duration,
        formattedTime: FrameMath.formatTimestamp(currentTime),
        frameIndex,
        fps: fpsInfo.fps,
        fpsLabel: fpsInfo.label,
        fpsSource: fpsInfo.source,
        paused: v.paused,
        playbackRate: v.playbackRate || 1,
        videoWidth: v.videoWidth || 0,
        videoHeight: v.videoHeight || 0,
        anchorTime,
        anchorFormatted: anchorTime !== null ? FrameMath.formatTimestamp(anchorTime) : null,
        anchorDelta,
        mediaTime: lastMediaTime,
        isScanning,
        ...ytMeta,
        title: ytMeta.title || document.title.replace(/ - YouTube$/, ''),
      };
    }

    async function performSeek(v, targetTime) {
      internalSeekInProgress = true;
      try {
        const clamped = FrameMath.clampTime(targetTime, v.duration);
        const waitPromise = waitForSeekAndFrame(v, 700);
        v.currentTime = clamped;
        const result = await waitPromise;
        if (result && Number.isFinite(result.mediaTime)) {
          lastMediaTime = result.mediaTime;
        }
        return result;
      } finally {
        internalSeekInProgress = false;
      }
    }

    function enqueue(task) {
      stepQueue = stepQueue.then(task, task);
      return stepQueue;
    }

    function pauseAtCurrentTs() {
      const v = ensureVideo();
      if (!v) return null;
      if (!v.paused) {
        v.pause();
      }
      const { fps } = getEffectiveFpsInfo();
      trackedFrameIndex = FrameMath.timeToFrameIndex(v.currentTime, fps);
      notify();
      return getState();
    }

    function togglePlayPause() {
      const v = ensureVideo();
      if (!v) return null;
      if (v.paused) {
        trackedFrameIndex = null;
        v.play().catch(() => {});
      } else {
        v.pause();
      }
      notify();
      return getState();
    }

    function setPlaybackRate(rate) {
      const v = ensureVideo();
      if (!v || !Number.isFinite(rate) || rate <= 0) return null;
      const maxAllowed = Math.max(2, Number(ytMeta.maxPlaybackRate) || 2);
      const clampedRate = Math.max(0.1, Math.min(Math.round(rate * 100) / 100, maxAllowed));
      if (clampedRate >= 0.25) {
        queryMainBridge('setPlaybackRate', 180, { rate: clampedRate });
      }
      v.playbackRate = clampedRate;
      notify();
      return getState();
    }

    function setManualFps(rateObjOrNull) {
      manualFps = rateObjOrNull;
      trackedFrameIndex = null;
      notify();
      return getState();
    }

    function pinAnchor() {
      const v = ensureVideo();
      if (!v) return null;
      anchorTime = v.currentTime;
      notify();
      return getState();
    }

    function clearAnchor() {
      anchorTime = null;
      notify();
      return getState();
    }

    function jumpToAnchor() {
      if (anchorTime === null) return Promise.resolve(getState());
      return seekToTime(anchorTime);
    }

    function stepFrames(deltaFrames) {
      return enqueue(async () => {
        const v = ensureVideo();
        if (!v || !Number.isFinite(deltaFrames) || deltaFrames === 0) return getState();
        if (!v.paused) v.pause();

        const { fps } = getEffectiveFpsInfo();
        const prevMedia = lastMediaTime;
        const plan = FrameMath.computeStepTarget(
          v.currentTime,
          deltaFrames,
          fps,
          v.duration,
          trackedFrameIndex
        );

        let result = await performSeek(v, plan.targetTime);

        // If a single-frame step landed on the exact same decoded mediaTime, nudge once inside target frame.
        if (
          Math.abs(deltaFrames) === 1 &&
          prevMedia !== null &&
          result &&
          Number.isFinite(result.mediaTime) &&
          Math.abs(result.mediaTime - prevMedia) < 0.0004
        ) {
          const nudgeDir = deltaFrames > 0 ? 1 : -1;
          const nudged = FrameMath.clampTime(
            plan.targetTime + (nudgeDir * 0.45) / fps,
            v.duration
          );
          if (Math.abs(nudged - v.currentTime) > 0.0001) {
            await performSeek(v, nudged);
          }
        }

        trackedFrameIndex = plan.targetFrame;
        notify();
        return getState();
      });
    }

    function seekToTime(targetTime) {
      return enqueue(async () => {
        const v = ensureVideo();
        if (!v || !Number.isFinite(targetTime)) return getState();
        if (!v.paused) v.pause();
        const { fps } = getEffectiveFpsInfo();
        await performSeek(v, targetTime);
        trackedFrameIndex = FrameMath.timeToFrameIndex(v.currentTime, fps);
        notify();
        return getState();
      });
    }

    function seekToFrame(frameIndex) {
      const v = ensureVideo();
      if (!v) return Promise.resolve(getState());
      const { fps } = getEffectiveFpsInfo();
      const targetTime = FrameMath.frameIndexToSeekTime(frameIndex, fps, v.duration);
      return seekToTime(targetTime).then((state) => {
        trackedFrameIndex = Math.max(0, Math.round(frameIndex));
        notify();
        return state;
      });
    }

    function captureCurrentFrameCanvas(maxWidth = 0) {
      const v = ensureVideo();
      if (!v || !v.videoWidth || !v.videoHeight) {
        return { ok: false, error: msg('error.videoNotReadyCapture', 'Video is not ready to capture a frame.') };
      }

      let width = v.videoWidth;
      let height = v.videoHeight;
      if (maxWidth > 0 && width > maxWidth) {
        height = Math.max(1, Math.round((height * maxWidth) / width));
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      try {
        ctx.drawImage(v, 0, 0, width, height);
        // Probe pixel access to detect DRM / cross-origin taint early
        canvas.toDataURL('image/png');
        return { ok: true, canvas, width, height };
      } catch (_) {
        return {
          ok: false,
          error: msg(
            'error.drmOrCorsPixel',
            'Video is DRM-protected or CORS-restricted, so pixels cannot be read.'
          ),
        };
      }
    }

    function downloadCurrentFramePng() {
      const v = ensureVideo();
      if (!v) return { ok: false, error: msg('error.videoNotFound', 'Video not found.') };
      const cap = captureCurrentFrameCanvas(0);
      if (!cap.ok) return cap;

      const { fps } = getEffectiveFpsInfo();
      const frameIdx =
        trackedFrameIndex !== null
          ? trackedFrameIndex
          : FrameMath.timeToFrameIndex(v.currentTime, fps);
      const tsStr = FrameMath.formatTimestamp(v.currentTime).replace(/[:.]/g, '-');
      const vid = ytMeta.videoId || 'youtube';
      const filename = `yt-${vid}-${tsStr}-f${frameIdx}.png`;

      const link = document.createElement('a');
      link.href = cap.canvas.toDataURL('image/png');
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return { ok: true, filename };
    }

    function cancelFilmstripScan() {
      scanAbortFlag = true;
    }

    function captureFilmstrip({ radius = 6, onProgress } = {}) {
      return enqueue(async () => {
        const v = ensureVideo();
        if (!v || !v.videoWidth || !v.videoHeight) {
          return { ok: false, error: msg('error.videoNotReady', 'Video is not ready.') };
        }

        if (!v.paused) v.pause();

        const originTime = v.currentTime;
        const { fps } = getEffectiveFpsInfo();
        const plan = FrameMath.buildFilmstripPlan(originTime, fps, radius, v.duration);
        if (!plan.length) {
          return {
            ok: false,
            error: msg('error.noValidFrames', 'No valid frames around current timestamp.'),
          };
        }

        isScanning = true;
        scanAbortFlag = false;
        notify();

        const thumbW = 160;
        const thumbH = Math.max(45, Math.round((thumbW * v.videoHeight) / v.videoWidth));
        const canvas = document.createElement('canvas');
        canvas.width = thumbW;
        canvas.height = thumbH;
        const ctx = canvas.getContext('2d');

        const frames = [];
        let taintedError = null;

        try {
          for (let i = 0; i < plan.length; i += 1) {
            if (scanAbortFlag) break;

            const item = plan[i];
            if (typeof onProgress === 'function') {
              onProgress({
                current: i + 1,
                total: plan.length,
                offset: item.offset,
              });
            }

            const res = await performSeek(v, item.seekTime);
            const actualTime =
              res && Number.isFinite(res.mediaTime) ? res.mediaTime : v.currentTime;

            try {
              ctx.drawImage(v, 0, 0, thumbW, thumbH);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
              frames.push({
                offset: item.offset,
                frameIndex: item.frameIndex,
                seekTime: item.seekTime,
                actualTime,
                formattedTime: FrameMath.formatTimestamp(actualTime),
                isCenter: item.isCenter,
                dataUrl,
              });
            } catch (_) {
              taintedError = msg(
                'error.drmOrCorsThumb',
                'Video is DRM-protected or CORS-restricted, so thumbnails cannot be captured.'
              );
              break;
            }
          }
        } finally {
          await performSeek(v, originTime);
          trackedFrameIndex = FrameMath.timeToFrameIndex(originTime, fps);
          isScanning = false;
          notify();
        }

        if (taintedError) {
          return { ok: false, error: taintedError };
        }

        return {
          ok: true,
          aborted: scanAbortFlag,
          originTime,
          fps,
          frames,
        };
      });
    }

    function subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    }

    return {
      refreshVideoAndMeta,
      ensureHighestQuality,
      setVideoQuality,
      getState,
      pauseAtCurrentTs,
      togglePlayPause,
      setPlaybackRate,
      setManualFps,
      pinAnchor,
      clearAnchor,
      jumpToAnchor,
      stepFrames,
      seekToTime,
      seekToFrame,
      captureCurrentFrameCanvas,
      downloadCurrentFramePng,
      captureFilmstrip,
      cancelFilmstripScan,
      subscribe,
    };
  }

  root.YTFramePlayerController = {
    createPlayerController,
    findActiveVideo,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
