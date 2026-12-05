import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneLinePos, lockState, jointsFitted, unitsLocked, feedEvents, feedQueue, FEED_TEXT } from '../src/line/shift.js';

test('7 DOM stations map onto the 6-station line; OP 45 holds the test run', () => {
  assert.equal(sceneLinePos(2.5), 2.5);
  assert.equal(sceneLinePos(4.6), 4.6);
  assert.ok(sceneLinePos(5.2) > 4.99 && sceneLinePos(5.2) < 5, 'OP 45 stays in the walking test run');
  assert.equal(sceneLinePos(6.5), 5.5);
  let prev = -1;
  for (let s = 0; s <= 7; s += 0.01) { const v = sceneLinePos(s); assert.ok(v >= prev - 1e-9); prev = v; }
});

test('lock-in fires when the last part seats; reduced motion locks on arrival', () => {
  assert.deepEqual(lockState(1.79), { fiamv1: false, phynix2: false, fiammettav2: false });
  assert.deepEqual(lockState(1.8), { fiamv1: true, phynix2: false, fiammettav2: false });
  assert.equal(unitsLocked(3.2), 3);
  assert.deepEqual(lockState(1.05, true), { fiamv1: true, phynix2: false, fiammettav2: false });
  assert.equal(jointsFitted('phynix2', 2.1), 0);
  assert.equal(jointsFitted('phynix2', 2.45), 13);
  assert.equal(jointsFitted('phynix2', 2.85), 26);
});

test('kill feed: 3 lock-ins + route complete, forward only, once each, max 1 on screen', () => {
  const fired = new Set();
  assert.deepEqual(feedEvents(1.0, 1.9, false, fired), ['fiamv1']);
  assert.deepEqual(feedEvents(1.9, 1.5, false, fired), [], 'scrubbing back posts nothing');
  assert.deepEqual(feedEvents(1.5, 1.95, false, fired), [], 'crossing again does not re-post');
  assert.deepEqual(feedEvents(1.95, 3.5, false, fired), ['phynix2', 'fiammettav2']);
  assert.deepEqual(feedEvents(3.5, 5.9, true, fired), ['route']);
  assert.deepEqual(feedEvents(5.9, 6.0, true, fired), []);
  assert.equal(Object.keys(FEED_TEXT).length, 4, 'exactly 4 kinds of event per visit');
  assert.deepEqual(feedQueue(['phynix2'], 'fiammettav2'), ['fiammettav2']);
});
