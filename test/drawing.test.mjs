// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { isPinching } from '../gesture.js';
import { repeat, smooth } from '../strokes.js';

const handWithGap = (gap, scale = 1) => {
  const hand = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  hand[9] = { x: 0, y: 0.4 * scale };          // the palm is 0.4 tall
  hand[8] = { x: 0, y: gap * 0.4 * scale };    // the thumb tip stays at 0
  return hand;
};

test('starting a pinch is stricter than keeping one', () => {
  assert.equal(isPinching(handWithGap(0.2), false), true);
  assert.equal(isPinching(handWithGap(0.35), false), false);
  assert.equal(isPinching(handWithGap(0.35), true), true);
  assert.equal(isPinching(handWithGap(0.5), true), false);
});

test('distance from the camera does not change a pinch', () => {
  assert.equal(isPinching(handWithGap(0.2, 0.3), false), true);
  assert.equal(isPinching(handWithGap(0.35, 0.3), false), false);
});

test('mirror puts the copy on the other side', () => {
  assert.deepEqual(repeat({ x: 0.25, y: 0.4 }, 2, 4 / 3), [{ x: 0.25, y: 0.4 }, { x: 0.75, y: 0.4 }]);
});

test('copies around the centre keep the same distance from it', () => {
  const aspect = 4 / 3;
  const far = (p) => Math.hypot((p.x - 0.5) * aspect, p.y - 0.5);
  const copies = repeat({ x: 0.7, y: 0.6 }, 6, aspect);
  assert.equal(copies.length, 6);
  for (const p of copies) assert.ok(Math.abs(far(p) - far(copies[0])) < 1e-9);
});

test('smoothing moves part of the way', () => {
  assert.deepEqual(smooth({ x: 0, y: 0 }, { x: 1, y: 2 }, 0.5), { x: 0.5, y: 1 });
  assert.deepEqual(smooth(null, { x: 1, y: 2 }), { x: 1, y: 2 });
});
