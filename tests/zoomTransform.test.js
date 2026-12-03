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
  const rx = sx * cos - sy * sin;
  const ry = sx * sin + sy * cos;
  const fx = state.flipX ? -1 : 1;
  const fy = state.flipY ? -1 : 1;
  return {
    x: centerX + state.tx + fx * rx,
    y: centerY + state.ty + fy * ry,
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
  const css = ZoomTransform.toCssTransform({
    scale: 2,
    tx: 10.5,
    ty: -4,
    rotationDeg: 90,
    flipX: false,
    flipY: false,
  });
  assert.equal(css, 'translate(10.50px, -4.00px) rotate(90deg) scale(2.0000)');
});

test('toggleFlip flips horizontally/vertically, preserves flip across zoom/rotate, and formats CSS/summary', () => {
  let st = ZoomTransform.createDefaultState();
  assert.equal(ZoomTransform.isIdentityTransform(st), true);

  st = ZoomTransform.toggleFlip(st, 'x');
  assert.equal(st.flipX, true);
  assert.equal(st.flipY, false);
  assert.equal(ZoomTransform.isIdentityTransform(st), false);
  assert.equal(
    ZoomTransform.toCssTransform(st),
    'translate(0.00px, 0.00px) scale(-1, 1) rotate(0deg) scale(1.0000)'
  );
  assert.equal(ZoomTransform.formatTransformSummary(st), 'Flip H');

  // Zoom in and zoom all the way out: flip state must be preserved
  st = ZoomTransform.applyZoomAtPoint(st, {
    delta: -120,
    pointerX: 700,
    pointerY: 300,
    rectCenterX: 640,
    rectCenterY: 360,
  });
  assert.ok(st.scale > 1);
  assert.equal(st.flipX, true);
  assert.match(ZoomTransform.formatTransformSummary(st), /x · Flip H$/);

  st = ZoomTransform.applyZoomAtPoint(
    { ...st, scale: 1.05, tx: 50, ty: -30 },
    {
      delta: 120,
      pointerX: 640,
      pointerY: 360,
      rectCenterX: 640,
      rectCenterY: 360,
    }
  );
  assert.equal(st.scale, 1);
  assert.equal(st.tx, 0);
  assert.equal(st.ty, 0);
  assert.equal(st.flipX, true);

  // Flip vertical too -> outer scale(-1, -1)
  st = ZoomTransform.toggleFlip(st, 'y');
  assert.equal(st.flipY, true);
  assert.equal(
    ZoomTransform.toCssTransform(st),
    'translate(0.00px, 0.00px) scale(-1, -1) rotate(0deg) scale(1.0000)'
  );
  assert.equal(ZoomTransform.formatTransformSummary(st), 'Flip H · Flip V');

  // Toggling both back returns to identity
  st = ZoomTransform.toggleFlip(ZoomTransform.toggleFlip(st, 'x'), 'y');
  assert.equal(ZoomTransform.isIdentityTransform(st), true);
  assert.equal(ZoomTransform.toCssTransform(st), '');
});

test('screen-space flip mirrors around viewport center when rotated/panned and preserves cursor pivot on subsequent rotate/zoom', () => {
  const center = { x: 640, y: 360 };
  const localPoint = { x: 110, y: -45 };
  const initialState = {
    scale: 2,
    tx: 45,
    ty: -30,
    rotationDeg: 35,
    flipX: false,
    flipY: false,
  };

  const before = mapLocalPointToScreen(localPoint.x, localPoint.y, center.x, center.y, initialState);

  // Flip H mirrors around viewport center and keeps rotationDeg unchanged
  const flippedH = ZoomTransform.toggleFlip(initialState, 'x');
  assert.equal(flippedH.rotationDeg, 35);
  assert.equal(flippedH.tx, -45);
  assert.equal(flippedH.ty, -30);
  const afterH = mapLocalPointToScreen(localPoint.x, localPoint.y, center.x, center.y, flippedH);
  assert.ok(Math.abs((afterH.x - center.x) + (before.x - center.x)) < 1e-6);
  assert.ok(Math.abs(afterH.y - before.y) < 1e-6);

  // Flip V on top mirrors vertically around viewport center too
  const flippedHV = ZoomTransform.toggleFlip(flippedH, 'y');
  assert.equal(flippedHV.tx, -45);
  assert.equal(flippedHV.ty, 30);
  const afterHV = mapLocalPointToScreen(localPoint.x, localPoint.y, center.x, center.y, flippedHV);
  assert.ok(Math.abs((afterHV.x - center.x) + (before.x - center.x)) < 1e-6);
  assert.ok(Math.abs((afterHV.y - center.y) + (before.y - center.y)) < 1e-6);

  // Subsequent rotation while single-flipped rotates clockwise on screen and keeps pointer fixed
  const pointer = mapLocalPointToScreen(localPoint.x, localPoint.y, center.x, center.y, flippedH);
  const rotatedAfterFlip = ZoomTransform.applyRotationDelta(flippedH, 100, {
    pointerX: pointer.x,
    pointerY: pointer.y,
    rectCenterX: center.x + flippedH.tx,
    rectCenterY: center.y + flippedH.ty,
  });
  // Parity -1 compensates rotationDeg by -5 so effective screen rotation advances +5 deg clockwise
  assert.equal(rotatedAfterFlip.rotationDeg, 30);
  const afterRotate = mapLocalPointToScreen(
    localPoint.x,
    localPoint.y,
    center.x,
    center.y,
    rotatedAfterFlip
  );
  assert.ok(Math.abs(afterRotate.x - pointer.x) < 1e-6);
  assert.ok(Math.abs(afterRotate.y - pointer.y) < 1e-6);

  // Subsequent zoom while single-flipped also keeps pointer fixed
  const zoomedAfterFlip = ZoomTransform.applyZoomAtPoint(rotatedAfterFlip, {
    delta: -120,
    pointerX: pointer.x,
    pointerY: pointer.y,
    rectCenterX: center.x + rotatedAfterFlip.tx,
    rectCenterY: center.y + rotatedAfterFlip.ty,
  });
  const afterZoom = mapLocalPointToScreen(
    localPoint.x,
    localPoint.y,
    center.x,
    center.y,
    zoomedAfterFlip
  );
  assert.ok(Math.abs(afterZoom.x - pointer.x) < 1e-6);
  assert.ok(Math.abs(afterZoom.y - pointer.y) < 1e-6);
});
