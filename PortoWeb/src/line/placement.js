// Where each robot is, and what it is doing, at line position s. Pure (unit-tested):
// the scene turns a placement into poses. Phases:
//   hidden | hook (bare chassis on the OP 10 hook) | assembly | waiting | present (FiammettaV2, OP 30)
//   | test (OP 40 treadmill) | dispatch (OP 50)
import { stationAt, span, smoothstep, lerp } from './timeline.js';

export const BELT_Y = 0.32;
export const LINE_TO = 21;
export const STATION_X = [0, 3, 7, 11, 15, 19.5];
export const SLOT_X = { fiamv1: 14.35, phynix2: 15.05, fiammettav2: 15.85 };
export const GATE_X = 18.6;
// Reduced motion: no walking; robots stand just past the raised gate (DESIGN M6 fallback).
export const REST_PAST_GATE = { fiamv1: 18.95, phynix2: 19.4, fiammettav2: 19.95 };
const DISPATCH_END = STATION_X[5] + 4.5; // walk-off target, out of frame
const HIDE_X = STATION_X[5] + 4.2;
export const HOME = { fiamv1: STATION_X[1], phynix2: STATION_X[2], fiammettav2: STATION_X[3] };
export const OWN = { fiamv1: 1, phynix2: 2, fiammettav2: 3 };

/** Belt height drop once a robot walks past the end roller. */
export const groundY = (x) => (x < LINE_TO ? BELT_Y : Math.max(0, BELT_Y - (x - LINE_TO) * 0.6));

export function placement(name, s, reduced = false) {
  const own = OWN[name];
  const home = HOME[name];

  if (s >= 5) {
    if (reduced) return { phase: 'dispatch', visible: true, x: REST_PAST_GATE[name], walk: null };
    const { p } = stationAt(s);
    const dist = span(p, 0, 0.6) * (DISPATCH_END - SLOT_X[name]);
    const x = SLOT_X[name] + dist;
    return { phase: 'dispatch', visible: x <= HIDE_X, x, walk: dist };
  }
  if (s >= 4) {
    const p = reduced ? 1 : s - 4;
    const x = name === 'fiammettav2' ? lerp(home, SLOT_X[name], smoothstep(span(p, 0, 0.25))) : SLOT_X[name];
    return { phase: 'test', visible: true, x, p, walking: !reduced && p > 0.25 };
  }
  if (s < own) {
    if (name === 'fiamv1') return { phase: 'hook', visible: true, x: home };
    if (name === 'fiammettav2' && s > 2.6) return { phase: 'waiting', visible: true, x: home - 2.5 };
    return { phase: 'hidden', visible: false, x: home };
  }
  if (own < 3 && s < own + 1) return { phase: 'assembly', visible: true, x: home, p: reduced ? 1 : s - own };
  if (name === 'fiammettav2') {
    const p = reduced ? 1 : s - 3;
    return { phase: 'present', visible: true, x: home - 2.5 * (1 - smoothstep(span(p, 0, 0.15))), p };
  }
  // Built and waiting at its own station; moved to the test bay while out of shot.
  return { phase: 'waiting', visible: s < 3.6, x: home };
}

/**
 * The finished robot on show at s (laser scan + measurement callouts), or null.
 * OP 10 / OP 20 once assembled and standing, OP 30 once the arm is up. Reduced motion: as soon as
 * the station is reached (end state).
 */
export function showcase(s, reduced = false) {
  const { i, p } = stationAt(s);
  const ready = (from) => reduced || p >= from;
  if (i === 1 && ready(0.95)) return 'fiamv1';
  if (i === 2 && ready(0.9)) return 'phynix2';
  if (i === 3 && ready(0.35)) return 'fiammettav2';
  return null;
}
