// Pure functions: scroll progress -> line state. No DOM, no three.js (unit-tested in tests/).

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
/** Local 0..1 progress of p inside [a, b]. */
export const span = (p, a, b) => clamp01((p - a) / (b - a));

/**
 * "Servo" ease: ease-out with a small (~3 %) overshoot, like a part seating.
 * Matches --ease-servo in spirit (cubic-bezier(0.3, 1.35, 0.55, 1)).
 */
const S = 0.9; // peak overshoot = 4S^3 / (27 (S+1)^2) = 3.0 %
export const easeServo = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  t -= 1;
  return 1 + t * t * ((S + 1) * t + S);
};

/** Critically damped follow: x += (target - x) * (1 - e^(-lambda*dt)). */
export const damp = (x, target, lambda, dt) => x + (target - x) * (1 - Math.exp(-lambda * dt));

/**
 * Global line position s in [0, n]: index of the station under the anchor line plus its progress.
 * sections: [{top, height}] in document px, in order. The last section maps to the end of scroll
 * so Dispatch can always reach p = 1.
 */
export function linePosition(scrollY, anchor, sections, maxScroll) {
  const y = scrollY + anchor;
  const n = sections.length;
  for (let i = n - 1; i >= 0; i--) {
    const s = sections[i];
    if (y >= s.top || i === 0) {
      if (i === n - 1) {
        const start = s.top - anchor;
        const len = Math.max(1, maxScroll - start);
        return i + clamp01((scrollY - start) / len);
      }
      return i + clamp01((y - s.top) / s.height);
    }
  }
  return 0;
}

/** Split s into station index and progress. s = 5 means Dispatch complete. */
export function stationAt(s, n = 6) {
  const i = Math.min(n - 1, Math.floor(s));
  return { i, p: s - i };
}

/**
 * Assembly schedule. Parts seat one after another inside [from, to] of station progress.
 * Returns, per part, f in 0..1 where 1 = still detached (hidden before its window) and 0 = seated,
 * plus `visible`. `active` is the index of the part currently seating (-1 if none).
 */
export function assembly(p, count, from, to) {
  const w = (to - from) / count;
  const parts = [];
  let active = -1;
  for (let k = 0; k < count; k++) {
    const t = span(p, from + k * w, from + (k + 1) * w);
    if (t > 0 && t < 1) active = k;
    parts.push({ visible: p >= from + k * w, f: 1 - easeServo(t), t });
  }
  return { parts, active };
}

/** Which stations count as done (stamped PASS) at line position s. */
export function doneStations(s, n = 6) {
  const { i, p } = stationAt(s, n);
  return Array.from({ length: n }, (_, k) => k < i || (k === i && k === n - 1 && p > 0.9));
}
