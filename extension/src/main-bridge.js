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

  const QUALITY_FALLBACK_LABEL = {
    highres: '4320p',
    hd2880: '2880p',
    hd2160: '2160p',
    hd1440: '1440p',
    hd1080: '1080p',
    hd720: '720p',
    large: '480p',
    medium: '360p',
    small: '240p',
    tiny: '144p',
  };

  function findPlayer() {
    return (
      document.getElementById('movie_player') ||
      document.querySelector('.html5-video-player')
    );
  }

  function extractPlayableQualities(player) {
    if (!player) return [];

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
            playable.sort((a, b) => {
              const rankDiff = (QUALITY_RANK[b.quality] || 0) - (QUALITY_RANK[a.quality] || 0);
              if (rankDiff !== 0) return rankDiff;
              const aPrem = /premium/i.test(String(a.qualityLabel || '')) ? 1 : 0;
              const bPrem = /premium/i.test(String(b.qualityLabel || '')) ? 1 : 0;
              return bPrem - aPrem;
            });

            const seenQualities = new Set();
            const seenLabels = new Set();
            const list = [];

            for (const item of playable) {
              const label =
                item.qualityLabel || QUALITY_FALLBACK_LABEL[item.quality] || item.quality;
              if (seenLabels.has(label)) continue;

              let value = item.quality;
              if (seenQualities.has(item.quality)) {
                if (item.formatId) {
                  value = `${item.quality}:${item.formatId}`;
                } else {
                  continue;
                }
              } else {
                seenQualities.add(item.quality);
              }

              seenLabels.add(label);
              list.push({
                value,
                quality: item.quality,
                formatId: item.formatId || null,
                label,
              });
            }
            if (list.length > 0) return list;
          }
        }
      }
    } catch (_) {}

    try {
      if (typeof player.getAvailableQualityLevels === 'function') {
        const levels = player.getAvailableQualityLevels();
        if (Array.isArray(levels) && levels.length > 0) {
          const unique = [];
          const seen = new Set();
          for (const q of levels) {
            if (!q || q === 'auto' || q === 'unknown' || seen.has(q)) continue;
            seen.add(q);
            unique.push(q);
          }
          unique.sort((a, b) => (QUALITY_RANK[b] || 0) - (QUALITY_RANK[a] || 0));
          return unique.map((q) => ({
            value: q,
            quality: q,
            formatId: null,
            label: QUALITY_FALLBACK_LABEL[q] || q,
          }));
        }
      }
    } catch (_) {}

    return [];
  }

  function applyQualityToPlayer(player, targetValue) {
    if (!player || !targetValue) return false;
    try {
      if (targetValue === 'auto') {
        if (typeof player.setPlaybackQualityRange === 'function') {
          player.setPlaybackQualityRange('default', 'default');
        }
        if (typeof player.setPlaybackQuality === 'function') {
          player.setPlaybackQuality('auto');
        }
        return true;
      }

      const [rawQuality, rawFmt] = String(targetValue).split(':');
      const fmtId = rawFmt ? Number(rawFmt) : undefined;
      if (typeof player.setPlaybackQualityRange === 'function') {
        if (fmtId && Number.isFinite(fmtId)) {
          player.setPlaybackQualityRange(rawQuality, rawQuality, fmtId);
        } else {
          player.setPlaybackQualityRange(rawQuality, rawQuality);
        }
      }
      if (typeof player.setPlaybackQuality === 'function') {
        player.setPlaybackQuality(rawQuality);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  window.addEventListener(QUERY_EVENT, function (event) {
    let requestId = null;
    let action = 'query';
    let payload = null;
    try {
      payload = typeof event.detail === 'string' ? JSON.parse(event.detail) : event.detail;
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
      availableQualities: [],
      maxPlaybackRate: 2,
      qualitySwitched: false,
    };

    if (player) {
      const qualities = extractPlayableQualities(player);
      result.availableQualities = qualities.map((q) => ({
        value: q.value,
        quality: q.quality,
        label: q.label,
      }));

      if (qualities.length > 0) {
        result.bestQuality = qualities[0].value;
        result.bestQualityLabel = qualities[0].label;
      }

      try {
        if (typeof player.getPlaybackQuality === 'function') {
          result.currentQuality = player.getPlaybackQuality() || null;
        }
      } catch (_) {}

      try {
        if (typeof player.getAvailablePlaybackRates === 'function') {
          const rates = player.getAvailablePlaybackRates();
          if (Array.isArray(rates) && rates.length > 0) {
            const numeric = rates.filter((r) => typeof r === 'number' && Number.isFinite(r) && r > 0);
            if (numeric.length > 0) {
              result.maxPlaybackRate = Math.max(2, ...numeric);
            }
          }
        }
      } catch (_) {}

      if (action === 'setMaxQuality' && qualities.length > 0) {
        const best = qualities[0];
        if (result.currentQuality !== best.quality || best.formatId) {
          if (applyQualityToPlayer(player, best.value)) {
            result.qualitySwitched = true;
            result.currentQuality = best.quality;
          }
        }
      } else if (action === 'setQuality' && payload && payload.quality) {
        const target = String(payload.quality);
        if (applyQualityToPlayer(player, target)) {
          result.qualitySwitched = true;
          if (target !== 'auto') {
            result.currentQuality = target.split(':')[0];
          } else {
            try {
              if (typeof player.getPlaybackQuality === 'function') {
                result.currentQuality = player.getPlaybackQuality() || result.currentQuality;
              }
            } catch (_) {}
          }
        }
      } else if (action === 'setPlaybackRate' && payload && Number.isFinite(Number(payload.rate))) {
        try {
          if (typeof player.setPlaybackRate === 'function') {
            player.setPlaybackRate(Number(payload.rate));
          }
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
