import test from 'node:test';
import assert from 'node:assert/strict';
import { placement, REST_PAST_GATE, HOME } from '../src/line/placement.js';

const CAST = ['fiamv1', 'phynix2', 'fiammettav2'];

// B2 regression: past s = 5.6 robots used to fall back into the OP 30 "waiting" branch.
for (const s of [5.5, 5.7, 6.0]) {
  test(`dispatch at s = ${s}, normal motion: walking off, never back at a station`, () => {
    for (const name of CAST) {
      const pl = placement(name, s, false);
      assert.equal(pl.phase, 'dispatch', name);
      assert.ok(pl.x > REST_PAST_GATE[name] - 5 && pl.x !== HOME[name], `${name} x=${pl.x}`);
      assert.equal(typeof pl.walk, 'number');
    }
  });
  test(`dispatch at s = ${s}, reduced motion: standing past the gate, visible`, () => {
    for (const name of CAST) {
      assert.deepEqual(placement(name, s, true), { phase: 'dispatch', visible: true, x: REST_PAST_GATE[name], walk: null }, name);
    }
  });
}

test('normal motion: robots are mid walk-off at 5.5 and out of frame once p >= 0.6', () => {
  assert.ok(CAST.some((n) => placement(n, 5.5, false).visible));
  for (const n of CAST) {
    assert.equal(placement(n, 5.7, false).visible, false, n);
    assert.equal(placement(n, 6.0, false).visible, false, n);
  }
});

test('no robot ever returns to an earlier phase after OP 40', () => {
  for (const name of CAST) {
    for (let s = 4; s <= 6.0001; s += 0.01) {
      for (const reduced of [false, true]) {
        const { phase } = placement(name, s, reduced);
        assert.ok(phase === 'test' || phase === 'dispatch', `${name} s=${s.toFixed(2)} reduced=${reduced}: ${phase}`);
      }
    }
  }
});

test('stations: hook, assembly, present, test in order', () => {
  assert.equal(placement('fiamv1', 0.2).phase, 'hook');
  assert.equal(placement('fiamv1', 1.5).phase, 'assembly');
  assert.equal(placement('phynix2', 1.5).phase, 'hidden');
  assert.equal(placement('phynix2', 2.5).phase, 'assembly');
  assert.equal(placement('fiammettav2', 3.5).phase, 'present');
  assert.equal(placement('fiamv1', 3.7).visible, false, 'moved to the test bay while out of shot');
  assert.equal(placement('fiamv1', 4.5).phase, 'test');
  assert.equal(placement('fiamv1', 1.5, true).p, 1, 'reduced motion: end state');
});
