'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const FpsDetector = require('../extension/src/core/fpsDetector.js');

test('snapFps snaps NTSC and integer broadcast frame rates accurately', () => {
  assert.equal(FpsDetector.snapFps(23.975).label, '23.976');
  assert.equal(FpsDetector.snapFps(24.01).label, '24');
  assert.equal(FpsDetector.snapFps(29.97).label, '29.97');
  assert.equal(FpsDetector.snapFps(30.02).label, '30');
  assert.equal(FpsDetector.snapFps(59.93).label, '59.94');
  assert.equal(FpsDetector.snapFps(60.04).label, '60');

  const custom = FpsDetector.snapFps(15.5);
  assert.equal(custom.snapped, false);
  assert.equal(custom.fps, 15.5);
  assert.equal(FpsDetector.snapFps(-5), null);
});

test('estimateFpsFromDeltas computes robust median while rejecting outliers', () => {
  assert.equal(FpsDetector.estimateFpsFromDeltas([1 / 60, 1 / 60]), null);

  const noisy60 = [1 / 60, 1 / 60, 0.01667, 0.05, 1 / 60, 0.01666];
  const est = FpsDetector.estimateFpsFromDeltas(noisy60);
  assert.equal(est.label, '60');

  const ntsc24 = [1001 / 24000, 1001 / 24000, 1001 / 24000, 1001 / 24000];
  assert.equal(FpsDetector.estimateFpsFromDeltas(ntsc24).label, '23.976');
});

test('parseFpsFromYouTubeResolution extracts FPS from Stats for Nerds strings', () => {
  assert.equal(FpsDetector.parseFpsFromYouTubeResolution('1920x1080@60').label, '60');
  assert.equal(
    FpsDetector.parseFpsFromYouTubeResolution('3840x2160@24 / 3840x2160@24').label,
    '24'
  );
  assert.equal(FpsDetector.parseFpsFromYouTubeResolution('1280x720'), null);
  assert.equal(FpsDetector.parseFpsFromYouTubeResolution(null), null);
});

test('createRvfcTracker accumulates frame callbacks and resets cleanly', () => {
  const tracker = FpsDetector.createRvfcTracker({ minSamples: 3 });
  const step = 1 / 60;

  assert.equal(tracker.recordFrame(1.0, 60), null);
  assert.equal(tracker.recordFrame(1.0 + step, 61), null);
  assert.equal(tracker.recordFrame(1.0 + step * 2, 62), null);
  const est = tracker.recordFrame(1.0 + step * 4, 64); // 2-frame jump still yields 1/60 per frame
  assert.ok(est);
  assert.equal(est.label, '60');
  assert.equal(tracker.getSampleCount(), 3);

  tracker.reset();
  assert.equal(tracker.getEstimate(), null);
  assert.equal(tracker.getSampleCount(), 0);
});
