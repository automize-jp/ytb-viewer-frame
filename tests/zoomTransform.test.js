'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ZoomTransform = require('../extension/src/core/zoomTransform.js');

function mapLocalPointToScreen(localX, localY, centerX, centerY, state) {
  const rad = (state.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const sx = state.scale * localX;
  const sy = state.scale * localY;
  return {
    x: centerX + state.tx + (sx * cos - sy * sin),
    y: centerY + state.ty + (sx * sin + sy * cos),
  };
}

test('extractWheelDelta handles deltaY, macOS Shift+Wheel deltaX remap, and deltaMode', () => {
  assert.equal(ZoomTransform.extractWheelDelta({ deltaX: 0, deltaY: -120, deltaMode: 0 }), -120);
  // macOS converts Shift+Wheel vertical scroll into deltaX
  assert.equal(ZoomTransform.extractWheelDelta({ deltaX: 100, deltaY: 0, deltaMode: 0 }), 100);
  assert.equal(ZoomTransform.extractWheelDelta({ deltaX: 0, deltaY: -3, deltaMode: 1 }), -96);
  assert.equal(ZoomTransform.extractWheelDelta({ deltaX: 0, deltaY: 0, deltaMode: 0 }), 0);
});

test('applyZoomAtPoint keeps the point under the cursor stationary even when rotated and translated', () => {
  const unTransformedCenter = { x: 640, y: 360 };
  const initialState = { scale: 1.5, tx: 40, ty: -25, rotationDeg: 37.5 };
  const pointer = { x: 810, y: 270 };

  // Compute local video point under pointer before zoom
  const rad = (initialState.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(-rad);
  const sin = Math.sin(-rad);
  const dxScreen = pointer.x - (unTransformedCenter.x + initialState.tx);
  const dyScreen = pointer.y - (unTransformedCenter.y + initialState.ty);
  const localPoint = {
    x: (dxScreen * cos - dyScreen * sin) / initialState.scale,
    y: (dxScreen * sin + dyScreen * cos) / initialState.scale,
  };

  const nextState = ZoomTransform.applyZoomAtPoint(initialState, {
    delta: -120,
    pointerX: pointer.x,
    pointerY: pointer.y,
    rectCenterX: unTransformedCenter.x + initialState.tx,
    rectCenterY: unTransformedCenter.y + initialState.ty,
  });

  assert.ok(nextState.scale > initialState.scale);
  assert.equal(nextState.rotationDeg, initialState.rotationDeg);

  const afterScreen = mapLocalPointToScreen(
    localPoint.x,
    localPoint.y,
    unTransformedCenter.x,
    unTransformedCenter.y,
    nextState
  );
  assert.ok(Math.abs(afterScreen.x - pointer.x) < 1e-6);
  assert.ok(Math.abs(afterScreen.y - pointer.y) < 1e-6);
});

test('applyZoomAtPoint snaps back to 1x and re-centers when zooming all the way out', () => {
  const zoomedOut = ZoomTransform.applyZoomAtPoint(
    { scale: 1.05, tx: 120, ty: -80, rotationDeg: 45 },
    {
      delta: 120,
      pointerX: 500,
      pointerY: 300,
      rectCenterX: 640,
      rectCenterY: 360,
    }
  );
  assert.equal(zoomedOut.scale, 1);
  assert.equal(zoomedOut.tx, 0);
  assert.equal(zoomedOut.ty, 0);
  assert.equal(zoomedOut.rotationDeg, 45);
});

test('applyRotationDelta wraps cleanly and keeps pivot point under cursor stationary', () => {
  let st = ZoomTransform.createDefaultState();
  st = ZoomTransform.applyRotationDelta(st, 100); // +5 deg without pivot
  assert.equal(st.rotationDeg, 5);

  st = ZoomTransform.applyRotationDelta({ ...st, rotationDeg: 178 }, 100); // 183 -> -177
  assert.equal(st.rotationDeg, -177);

  st = ZoomTransform.applyRotationDelta({ ...st, rotationDeg: -5 }, 100); // 0
  assert.equal(st.rotationDeg, 0);

  // Pivot rotation test when already zoomed, translated, and rotated
  const unTransformedCenter = { x: 640, y: 360 };
  const initialState = { scale: 2.25, tx: -60, ty: 35, rotationDeg: 25 };
  const pointer = { x: 920, y: 190 };

  const rad = (initialState.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(-rad);
  const sin = Math.sin(-rad);
  const dxScreen = pointer.x - (unTransformedCenter.x + initialState.tx);
  const dyScreen = pointer.y - (unTransformedCenter.y + initialState.ty);
  const localPoint = {
    x: (dxScreen * cos - dyScreen * sin) / initialState.scale,
    y: (dxScreen * sin + dyScreen * cos) / initialState.scale,
  };

  const rotatedState = ZoomTransform.applyRotationDelta(initialState, 140, {
    pointerX: pointer.x,
    pointerY: pointer.y,
    rectCenterX: unTransformedCenter.x + initialState.tx,
    rectCenterY: unTransformedCenter.y + initialState.ty,
  });

  assert.equal(rotatedState.rotationDeg, 32);
  const afterScreen = mapLocalPointToScreen(
    localPoint.x,
    localPoint.y,
    unTransformedCenter.x,
    unTransformedCenter.y,
    rotatedState
  );
  assert.ok(Math.abs(afterScreen.x - pointer.x) < 1e-6);
  assert.ok(Math.abs(afterScreen.y - pointer.y) < 1e-6);
});

test('toCssTransform returns empty string for identity and valid CSS transform otherwise', () => {
  assert.equal(ZoomTransform.toCssTransform(ZoomTransform.createDefaultState()), '');
  const css = ZoomTransform.toCssTransform({ scale: 2, tx: 10.5, ty: -4, rotationDeg: 90 });
  assert.equal(css, 'translate(10.50px, -4.00px) rotate(90deg) scale(2.0000)');
});
