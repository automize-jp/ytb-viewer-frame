'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const FrameMath = require('../extension/src/core/frameMath.js');

test('timeToFrameIndex and frameIndexToSeekTime preserve frame identity across standard FPS', () => {
  const rates = [24000 / 1001, 24, 25, 30000 / 1001, 30, 50, 60000 / 1001, 60];
  for (const fps of rates) {
    for (const idx of [0, 1, 29, 30, 150, 1800, 54321]) {
      const seekTime = FrameMath.frameIndexToSeekTime(idx, fps, 3600);
      assert.equal(FrameMath.timeToFrameIndex(seekTime, fps), idx);
    }
  }
});

test('computeStepTarget steps accurately and clamps at [0, duration]', () => {
  const stepFwd = FrameMath.computeStepTarget(10.0, 1, 30, 100);
  assert.equal(stepFwd.currentFrame, 300);
  assert.equal(stepFwd.targetFrame, 301);
  assert.ok(stepFwd.targetTime > 301 / 30 && stepFwd.targetTime < 302 / 30);

  const clampStart = FrameMath.computeStepTarget(0.05, -10, 30, 100);
  assert.equal(clampStart.targetFrame, 0);
  assert.equal(clampStart.targetTime, 0);

  const clampEnd = FrameMath.computeStepTarget(99.95, 20, 30, 100);
  assert.equal(clampEnd.targetFrame, 3000);
  assert.equal(clampEnd.targetTime, 100);

  const withBase = FrameMath.computeStepTarget(10.0, -2, 60, 100, 605);
  assert.equal(withBase.currentFrame, 605);
  assert.equal(withBase.targetFrame, 603);
});

test('formatTimestamp and parseTimestamp handle sub-hour, hour, and invalid inputs', () => {
  assert.equal(FrameMath.formatTimestamp(0), '00:00.000');
  assert.equal(FrameMath.formatTimestamp(83.456), '01:23.456');
  assert.equal(FrameMath.formatTimestamp(3661.007), '01:01:01.007');

  assert.equal(FrameMath.parseTimestamp('83.456'), 83.456);
  assert.equal(FrameMath.parseTimestamp('01:23.456'), 83.456);
  assert.equal(FrameMath.parseTimestamp('1:01:01.007'), 3661.007);

  assert.equal(FrameMath.parseTimestamp(''), null);
  assert.equal(FrameMath.parseTimestamp('01:75.000'), null);
  assert.equal(FrameMath.parseTimestamp('abc'), null);
});

test('parseJumpInput supports #frame, fFrame, and timestamp strings', () => {
  const byHash = FrameMath.parseJumpInput('#150', 30, 100);
  assert.equal(byHash.type, 'frame');
  assert.equal(byHash.frameIndex, 150);
  assert.equal(FrameMath.timeToFrameIndex(byHash.time, 30), 150);

  const byF = FrameMath.parseJumpInput('f90', 30, 100);
  assert.equal(byF.type, 'frame');
  assert.equal(byF.frameIndex, 90);

  const byTime = FrameMath.parseJumpInput('00:12.500', 30, 100);
  assert.equal(byTime.type, 'time');
  assert.equal(byTime.time, 12.5);
  assert.equal(byTime.frameIndex, 375);

  assert.equal(FrameMath.parseJumpInput('not-valid', 30, 100), null);
});

test('buildFilmstripPlan centers at ts and skips out-of-range frames', () => {
  const midPlan = FrameMath.buildFilmstripPlan(10.0, 30, 4, 60);
  assert.equal(midPlan.length, 9);
  assert.equal(midPlan[0].offset, -4);
  assert.equal(midPlan[4].offset, 0);
  assert.equal(midPlan[4].isCenter, true);
  assert.equal(midPlan[4].seekTime, 10.0);
  assert.equal(midPlan[8].offset, 4);

  const nearStart = FrameMath.buildFilmstripPlan(0.034, 30, 4, 60);
  assert.equal(nearStart[0].frameIndex, 0);
  assert.ok(nearStart.some((x) => x.isCenter));
  assert.equal(nearStart.length, 6); // offsets -1, 0, +1, +2, +3, +4
});

test('computeAnchorDelta and formatSignedDelta report exact frame and time deltas', () => {
  const fwd = FrameMath.computeAnchorDelta(10.1, 10.0, 30);
  assert.equal(fwd.deltaFrames, 3);
  assert.ok(Math.abs(fwd.deltaMs - 100) < 0.01);
  assert.equal(FrameMath.formatSignedDelta(fwd.deltaFrames, fwd.deltaSeconds), '+3f (+100.0ms)');

  const back = FrameMath.computeAnchorDelta(9.9, 10.0, 30);
  assert.equal(back.deltaFrames, -3);
  assert.equal(FrameMath.formatSignedDelta(back.deltaFrames, back.deltaSeconds), '-3f (-100.0ms)');
});
