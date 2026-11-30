(function () {
  'use strict';

  const QUERY_EVENT = 'ytfb-query-player';
  const RESPONSE_EVENT = 'ytfb-player-info';

  const QUALITY_RANK = {
    highres: 100,
    hd2880: 95,
    hd2160: 90,
    hd1440: 80,
    hd1080: 70,
    hd720: 60,
    large: 50,
    medium: 40,
    small: 30,
    tiny: 20,
  };

  function findPlayer() {
    return (
      document.getElementById('movie_player') ||
      document.querySelector('.html5-video-player')
    );
  }

  function pickHighestPlayableQuality(player) {
    if (!player) return null;

    try {
      if (typeof player.getAvailableQualityData === 'function') {
        const data = player.getAvailableQualityData();
        if (Array.isArray(data) && data.length > 0) {
          const playable = data.filter(
            (item) =>
              item &&
              item.quality &&
              item.quality !== 'auto' &&
              item.quality !== 'unknown' &&
              item.isPlayable !== false &&
              !item.paygatedQualityDetails
          );
          if (playable.length > 0) {
            playable.sort(
              (a, b) => (QUALITY_RANK[b.quality] || 0) - (QUALITY_RANK[a.quality] || 0)
            );
            return {
              quality: playable[0].quality,
              qualityLabel: playable[0].qualityLabel || playable[0].quality,
            };
          }
        }
      }
    } catch (_) {}

    try {
      if (typeof player.getAvailableQualityLevels === 'function') {
        const levels = player.getAvailableQualityLevels();
        if (Array.isArray(levels) && levels.length > 0) {
          const candidates = levels.filter((q) => q && q !== 'auto' && q !== 'unknown');
          if (candidates.length > 0) {
            candidates.sort((a, b) => (QUALITY_RANK[b] || 0) - (QUALITY_RANK[a] || 0));
            return {
              quality: candidates[0],
              qualityLabel: candidates[0],
            };
          }
        }
      }
    } catch (_) {}

    return null;
  }

  window.addEventListener(QUERY_EVENT, function (event) {
    let requestId = null;
    let action = 'query';
    try {
      const payload = typeof event.detail === 'string' ? JSON.parse(event.detail) : event.detail;
      requestId = payload && payload.requestId ? payload.requestId : null;
      action = payload && payload.action ? payload.action : 'query';
    } catch (_) {
      requestId = null;
    }

    const player = findPlayer();
    const result = {
      requestId,
      available: Boolean(player),
      resolution: null,
      codecs: null,
      videoId: null,
      title: null,
      isLive: false,
      currentQuality: null,
      bestQuality: null,
      bestQualityLabel: null,
      qualitySwitched: false,
    };

    if (player) {
      const best = pickHighestPlayableQuality(player);
      if (best) {
        result.bestQuality = best.quality;
        result.bestQualityLabel = best.qualityLabel;
      }

      try {
        if (typeof player.getPlaybackQuality === 'function') {
          result.currentQuality = player.getPlaybackQuality() || null;
        }
      } catch (_) {}

      if (action === 'setMaxQuality' && best && result.currentQuality !== best.quality) {
        try {
          if (typeof player.setPlaybackQualityRange === 'function') {
            player.setPlaybackQualityRange(best.quality, best.quality);
          }
          if (typeof player.setPlaybackQuality === 'function') {
            player.setPlaybackQuality(best.quality);
          }
          result.qualitySwitched = true;
          result.currentQuality = best.quality;
        } catch (_) {}
      }

      try {
        if (typeof player.getStatsForNerds === 'function') {
          const stats = player.getStatsForNerds(0);
          if (stats && typeof stats === 'object') {
            result.resolution = stats.resolution || stats.optimal_format || null;
            result.codecs = stats.codecs || null;
          }
        }
      } catch (_) {}

      try {
        if (typeof player.getVideoData === 'function') {
          const data = player.getVideoData();
          if (data && typeof data === 'object') {
            result.videoId = data.video_id || null;
            result.title = data.title || null;
            result.isLive = Boolean(data.isLive);
          }
        }
      } catch (_) {}
    }

    window.dispatchEvent(
      new CustomEvent(RESPONSE_EVENT, {
        detail: JSON.stringify(result),
      })
    );
  });
})();
