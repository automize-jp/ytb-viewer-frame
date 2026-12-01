'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const extDir = path.resolve(__dirname, '../extension');
const mainBridgeCode = fs.readFileSync(path.join(extDir, 'src/main-bridge.js'), 'utf8');

function createMainBridgeHarness(playerMock) {
  const listeners = new Map();

  class CustomEventPolyfill {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  const windowObj = {
    CustomEvent: CustomEventPolyfill,
    document: {
      getElementById: (id) => (id === 'movie_player' ? playerMock : null),
      querySelector: () => playerMock,
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(ev) {
      for (const fn of listeners.get(ev.type) || []) {
        fn(ev);
      }
    },
  };
  windowObj.window = windowObj;
  windowObj.globalThis = windowObj;

  const ctx = vm.createContext(windowObj);
  vm.runInContext(mainBridgeCode, ctx, { filename: 'main-bridge.js' });

  function query(payload) {
    let response = null;
    const capture = (ev) => {
      const parsed = JSON.parse(ev.detail);
      if (parsed.requestId === payload.requestId) {
        response = parsed;
      }
    };
    if (!listeners.has('ytfb-player-info')) listeners.set('ytfb-player-info', []);
    listeners.get('ytfb-player-info').push(capture);
    windowObj.dispatchEvent(
      new CustomEventPolyfill('ytfb-query-player', {
        detail: JSON.stringify(payload),
      })
    );
    const arr = listeners.get('ytfb-player-info');
    arr.splice(arr.indexOf(capture), 1);
    return response;
  }

  return { query };
}

test('main-bridge filters paygated tiers, preserves unlocked Premium variants, and switches quality / auto', () => {
  const calls = [];
  let activeQuality = 'hd720';

  const player = {
    getAvailableQualityData() {
      return [
        // Locked paygated stream for non-Premium user -> must be excluded
        {
          quality: 'hd2160',
          qualityLabel: '2160p Premium',
          isPlayable: true,
          paygatedQualityDetails: { paygatedIndicatorText: 'Premium' },
        },
        // Unlocked Premium bitrate variant + standard 1080p variant
        { quality: 'hd1080', qualityLabel: '1080p60 Premium', formatId: 616, isPlayable: true },
        { quality: 'hd1080', qualityLabel: '1080p60', formatId: 299, isPlayable: true },
        { quality: 'hd720', qualityLabel: '720p60', formatId: 298, isPlayable: true },
      ];
    },
    getPlaybackQuality: () => activeQuality,
    getAvailablePlaybackRates: () => [0.25, 0.5, 1, 1.5, 2],
    setPlaybackQualityRange(...args) {
      calls.push({ fn: 'setPlaybackQualityRange', args });
    },
    setPlaybackQuality(q) {
      calls.push({ fn: 'setPlaybackQuality', args: [q] });
      if (q !== 'auto') activeQuality = q;
    },
  };

  const { query } = createMainBridgeHarness(player);

  const info = query({ requestId: 'q1', action: 'query' });
  assert.deepEqual(
    info.availableQualities.map((q) => ({ value: q.value, label: q.label })),
    [
      { value: 'hd1080', label: '1080p60 Premium' },
      { value: 'hd1080:299', label: '1080p60' },
      { value: 'hd720', label: '720p60' },
    ]
  );
  assert.equal(info.bestQuality, 'hd1080');
  assert.equal(info.maxPlaybackRate, 2);

  // Switch to specific formatId variant hd1080:299
  const switched = query({ requestId: 'q2', action: 'setQuality', quality: 'hd1080:299' });
  assert.equal(switched.qualitySwitched, true);
  assert.equal(switched.currentQuality, 'hd1080');
  assert.deepEqual(calls[0], {
    fn: 'setPlaybackQualityRange',
    args: ['hd1080', 'hd1080', 299],
  });

  // Reset back to Auto ABR
  calls.length = 0;
  const autoRes = query({ requestId: 'q3', action: 'setQuality', quality: 'auto' });
  assert.equal(autoRes.qualitySwitched, true);
  assert.deepEqual(calls, [
    { fn: 'setPlaybackQualityRange', args: ['default', 'default'] },
    { fn: 'setPlaybackQuality', args: ['auto'] },
  ]);
});

test('main-bridge detects 4x Premium playback rate cap and forwards setPlaybackRate', () => {
  let appliedRate = 1;
  const player = {
    getAvailableQualityLevels: () => ['hd1080', 'hd720'],
    getPlaybackQuality: () => 'hd1080',
    getAvailablePlaybackRates: () => [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4],
    setPlaybackRate(r) {
      appliedRate = r;
    },
  };

  const { query } = createMainBridgeHarness(player);
  const res = query({ requestId: 'r1', action: 'setPlaybackRate', rate: 3.5 });
  assert.equal(res.maxPlaybackRate, 4);
  assert.equal(appliedRate, 3.5);
});
