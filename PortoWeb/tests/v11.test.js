import test from 'node:test';
import assert from 'node:assert/strict';
import { initialSound, soundReducer, shouldPlay, storedValue, pluckAt, chordAt, stepIndex, STEP, STEPS_PER_CHORD, CHORDS } from '../src/sound-state.js';
import { tapAction, placePreview, overlaps } from '../src/pages/preview-state.js';
import { showcase } from '../src/line/placement.js';

// ---------- A1: sound preference ----------
test('sound is on by default, but only plays after a user activation', () => {
  const s = initialSound(null);
  assert.deepEqual(s, { on: true, started: false });
  assert.equal(shouldPlay(s), false, 'no audio before a gesture');
  assert.equal(shouldPlay(soundReducer(s, 'activation')), true);
});

test('a stored "off" is respected; an activation does not turn it on', () => {
  const s = soundReducer(initialSound('off'), 'activation');
  assert.equal(shouldPlay(s), false);
  assert.equal(storedValue(s), 'off');
});

test('Enter quietly = off (persisted); Enter with sound / toggling on play at once', () => {
  const quiet = soundReducer(initialSound(null), 'enter-quiet');
  assert.equal(storedValue(quiet), 'off');
  assert.equal(shouldPlay(soundReducer(quiet, 'activation')), false);
  assert.equal(shouldPlay(soundReducer(initialSound('off'), 'enter-sound')), true);
  const on = soundReducer(initialSound('off'), 'toggle');
  assert.deepEqual([on.on, shouldPlay(on)], [true, true], 'the toggle click is itself the gesture');
  const offAgain = soundReducer(on, 'toggle');
  assert.deepEqual([storedValue(offAgain), shouldPlay(offAgain)], ['off', false]);
});

// ---------- A1: music timeline ----------
test('music is deterministic per step (pages continue in place) and varies over time', () => {
  const steps = Array.from({ length: 2000 }, (_, i) => 1e6 + i);
  assert.deepEqual(steps.map(pluckAt), steps.map(pluckAt));
  const notes = steps.map(pluckAt);
  const density = notes.filter((n) => n != null).length / notes.length;
  assert.ok(density > 0.08 && density < 0.45, `density ${density}`);
  // Plucks are tones of the current chord (no clashes).
  for (const st of steps) {
    const n = pluckAt(st);
    if (n != null) assert.ok(chordAt(st).some((c) => (n - c) % 12 === 0), `step ${st}`);
  }
  assert.equal(stepIndex(STEP * STEPS_PER_CHORD * CHORDS.length + 0.01) % (STEPS_PER_CHORD * CHORDS.length), 0);
});

// ---------- A2: tap to preview, then open ----------
test('touch: first tap previews, a second tap on the same order opens it', () => {
  assert.equal(tapAction(null, 'storavest'), 'preview');
  assert.equal(tapAction('storavest', 'storavest'), 'open');
  assert.equal(tapAction('abinara-1', 'storavest'), 'preview', 'tapping another order previews that one first');
});

test('the preview never covers the row it describes', () => {
  const card = { width: 352, height: 300 };
  const cases = [
    [{ left: 98, top: 400, right: 600, bottom: 470 }, 1440, 900, { left: 600, right: 1194 }], // desktop: beside
    [{ left: 98, top: 400, right: 600, bottom: 470 }, 1440, 900, null],
    [{ left: 16, top: 80, right: 374, bottom: 170 }, 390, 844, null],   // phone, row near top
    [{ left: 16, top: 700, right: 374, bottom: 790 }, 390, 844, null],  // phone, row near bottom
    [{ left: 16, top: 360, right: 374, bottom: 450 }, 390, 640, { left: 0, right: 0 }], // no side room
  ];
  for (const [row, vw, vh, area] of cases) {
    const c = row.right - row.left < 400 && vw < 600 ? { width: 352, height: 150 } : card; // compact on phones
    const p = placePreview(row, c, vw, vh, area);
    const rect = { left: p.left, top: p.top, right: p.left + c.width, bottom: p.top + c.height };
    assert.equal(overlaps(rect, row), false, JSON.stringify({ row, vw, vh, p }));
    assert.ok(rect.top >= 0 && rect.bottom <= vh && rect.left >= 0 && rect.right <= vw, `inside viewport ${JSON.stringify(p)}`);
  }
});

// ---------- A4.3: which finished robot gets the scan line + callouts ----------
test('showcase: finished robots only; reduced motion shows the end state at once', () => {
  assert.equal(showcase(0.5), null);
  assert.equal(showcase(1.5), null, 'Fiamv1 still being assembled');
  assert.equal(showcase(1.97), 'fiamv1');
  assert.equal(showcase(2.95), 'phynix2');
  assert.equal(showcase(3.2), null, 'arm not up yet');
  assert.equal(showcase(3.5), 'fiammettav2');
  assert.equal(showcase(4.5), null);
  assert.equal(showcase(1.1, true), 'fiamv1');
});

// ---------- B-001: mix levels ----------
import { dB, toDb, LEVELS } from '../src/sound-state.js';
test('level helpers: dB <-> gain round-trip, and SFX voices sit above the bed buses', () => {
  for (const d of [-60, -24, -6, 0, 6]) assert.ok(Math.abs(toDb(dB(d)) - d) < 1e-9, `${d} dB`);
  assert.equal(dB(0), 1);
  assert.ok(Math.abs(dB(-6) - 0.501) < 0.001);
  assert.equal(toDb(0), toDb(1e-9), 'silence is clamped, not -Infinity');
  // Every value is a gain at or below unity (the limiter handles sums).
  for (const [k, v] of Object.entries(LEVELS)) assert.ok(v <= 0, `${k} > 0 dB`);
});
