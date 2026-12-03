import test from 'node:test';
import assert from 'node:assert/strict';
import { easeServo, linePosition, stationAt, assembly, doneStations, damp, span } from '../src/line/timeline.js';

test('easeServo starts at 0, ends at 1, overshoots about 3 %', () => {
  assert.equal(easeServo(0), 0);
  assert.equal(easeServo(1), 1);
  let max = 0;
  for (let t = 0; t <= 1; t += 0.001) max = Math.max(max, easeServo(t));
  assert.ok(max > 1.015 && max < 1.045, `overshoot ${max}`);
});

test('linePosition is continuous and monotonic across sections', () => {
  const sections = [{ top: 0, height: 900 }, { top: 900, height: 1800 }, { top: 2700, height: 1350 }];
  const max = 4050 + 300 - 900;
  let prev = -1;
  for (let y = 0; y <= max; y += 10) {
    const s = linePosition(y, 450, sections, max);
    assert.ok(s >= prev - 1e-9, `not monotonic at ${y}`);
    assert.ok(s - prev < 0.05 || prev < 0, `jump at ${y}`);
    prev = s;
  }
  assert.equal(linePosition(max, 450, sections, max), 3, 'last station reaches p = 1 at the end of scroll');
});

test('assembly seats parts in order and is reversible (pure function of p)', () => {
  const a = assembly(0.45, 4, 0.2, 0.6);
  assert.deepEqual(a.parts.map((x) => x.visible), [true, true, true, false]);
  assert.equal(a.parts[0].f, 0);
  assert.equal(a.active, 2);
  assert.deepEqual(assembly(0.45, 4, 0.2, 0.6), a);
  const none = assembly(0.1, 4, 0.2, 0.6);
  assert.ok(none.parts.every((x) => !x.visible && x.f === 1));
});

test('stations stamp PASS behind the visitor; Dispatch only near the end', () => {
  assert.deepEqual(doneStations(0.5), [false, false, false, false, false, false]);
  assert.deepEqual(doneStations(2.2), [true, true, false, false, false, false]);
  assert.equal(doneStations(5.5)[5], false);
  assert.equal(doneStations(5.95)[5], true);
  assert.deepEqual(stationAt(6), { i: 5, p: 1 });
});

test('damp converges and span clamps', () => {
  let x = 0;
  for (let i = 0; i < 120; i++) x = damp(x, 1, 10, 1 / 60);
  assert.ok(Math.abs(1 - x) < 1e-6);
  assert.equal(span(2, 0, 1), 1);
  assert.equal(span(-1, 0, 1), 0);
});
