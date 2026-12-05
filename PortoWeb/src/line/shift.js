// Shift Mode rules (DESIGN-v2 §1). Pure: unit-tested in tests/shift.test.js.
import { clamp01 } from './timeline.js';

/**
 * Home has 7 stations in the DOM (OP 45 Shop floor was inserted, §5.1) but the 3D line has 6.
 * OP 45 holds the OP 40 side view with the robots still walking (no new 3D work), then OP 50 follows.
 * domS: 0..7 (station index + progress over the 7 DOM stations) -> scene s: 0..6.
 */
export function sceneLinePos(domS) {
  if (domS < 4) return domS;                    // OP 00 .. OP 30
  if (domS < 6) return Math.min(domS, 4.999);   // OP 40, then OP 45 holds the end of the test run
  return domS - 1;                              // OP 50
}

// Lock-in thresholds in scene s (the moment the last part seats: end of each assembly window).
// FiammettaV2 arrives pre-assembled: it locks when the belt stops (OP 30 p 0.15).
export const LOCK_AT = { fiamv1: 1.8, phynix2: 2.8, fiammettav2: 3.15 };
const STATION = { fiamv1: 1, phynix2: 2, fiammettav2: 3 };
export const UNIT_DOF = { fiamv1: 12, phynix2: 26, fiammettav2: 20 };

/** Which units are LOCKED IN at scene s. Reduced motion: as soon as the unit's station is reached. */
export function lockState(s, reduced = false) {
  const out = {};
  for (const id of Object.keys(LOCK_AT)) out[id] = s >= (reduced ? STATION[id] : LOCK_AT[id]);
  return out;
}

/** Live "ASSEMBLING n/DOF" count while the unit is being built (assembly window of its station). */
export function jointsFitted(id, s, reduced = false) {
  const dof = UNIT_DOF[id];
  if (lockState(s, reduced)[id]) return dof;
  const p = s - STATION[id];
  if (p < 0) return 0;
  const [a0, a1] = id === 'fiamv1' ? [0.3, 0.8] : id === 'phynix2' ? [0.1, 0.8] : [0, 0.15];
  return Math.floor(clamp01((p - a0) / (a1 - a0)) * dof);
}

export const unitsLocked = (s, reduced = false) => Object.values(lockState(s, reduced)).filter(Boolean).length;

// ---------- Kill feed (§1.3): 3 lock-ins + ROUTE COMPLETE, first forward crossing only ----------
export const FEED_TEXT = {
  fiamv1: 'FIAMV1 ▸ LOCKED IN · 12 DOF',
  phynix2: 'PHYNIX2 ▸ LOCKED IN · 26 DOF',
  fiammettav2: 'FIAMMETTAV2 ▸ LOCKED IN · 20 DOF',
  route: 'LINE ▸ ROUTE COMPLETE',
};
export const SPOKEN = {
  fiamv1: 'Fiamv1 locked in', phynix2: 'Phynix2 locked in', fiammettav2: 'FiammettaV2 locked in', route: 'Route complete',
};

/**
 * Events newly crossed going forward from prev to next (scene s), and route completion (`complete`),
 * skipping any already in `fired` (a Set, mutated). Scrubbing back never posts; nothing re-posts.
 */
export function feedEvents(prev, next, complete, fired, reduced = false) {
  const out = [];
  if (next > prev) {
    const before = lockState(prev, reduced);
    const after = lockState(next, reduced);
    for (const id of Object.keys(LOCK_AT)) if (after[id] && !before[id] && !fired.has(id)) { fired.add(id); out.push(id); }
  }
  if (complete && !fired.has('route')) { fired.add('route'); out.push('route'); }
  return out;
}

/** Max-1 queue: show the newest; at most one item is on screen at any time. */
export function feedQueue(queue, event, max = 1) {
  return [...queue, event].slice(-max);
}
