// Pure splash logic (DESIGN-v2 §3). Unit-tested; splashDecision is also embedded verbatim in the
// inline <head> script (layout.js uses Function.prototype.toString), so tested code = shipped code.

/**
 * Should the full-screen splash play? §3.1 contract + BRIEF §12 W1. Must stay ES5-safe and self-contained.
 * e.force (`/?splash=1`, a replay override for testing) skips only the once-per-session / reload /
 * back-forward rules; reduced motion, Save-Data, Lite, Pause line and missing WebGL2 still block it.
 */
export function splashDecision(e) {
  return (e.force || (!e.seen && !e.reload && !e.backForward)) && !e.hash && e.path === '/'
    && !e.reduced && !e.saveData && !e.lite && !e.paused && !!e.webgl2;
}

export const SPLASH_REPLAY_READY_MS = 8000; // ?splash=1: wait longer for the 3D (dev server, slow devices)

export const SPLASH_MS = 3600; // --dur-splash
export const SPLASH_READY_MAX_MS = 1500; // --splash-ready-max: no fly-through if the scene is later

// ---------- Camera storyboard (§3.5), in seconds ----------
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const easeIn = (t) => { t = Math.min(1, Math.max(0, t)); return t ** 1.6; }; // accelerate into the glass
const easeOut = (t) => { t = Math.min(1, Math.max(0, t)); return 1 - (1 - t) ** 3; };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/**
 * The window the camera flies through, placed on the line just behind the hero pose.
 * hero: { pos: [x,y,z], target: [x,y,z] }. Returns the frame: h (unit, street -> line), across
 * (unit along the wall), centre W, and Q = centre of the upper-left pane (the camera's way in,
 * so it never meets the mullion cross).
 */
export function windowFrame(hero) {
  const dx = hero.target[0] - hero.pos[0];
  const dz = hero.target[2] - hero.pos[2];
  const len = Math.hypot(dx, dz);
  const h = [dx / len, 0, dz / len];
  const across = [-h[2], 0, h[0]];
  const W = [hero.pos[0] - h[0] * 1.6, 2.0, hero.pos[2] - h[2] * 1.6];
  const Q = [W[0] - across[0] * 0.4, W[1] + 0.25, W[2] - across[2] * 0.4];
  return { h, across, W, Q };
}

/** Camera at splash time t (s). inside: true once through the glass (exterior hidden). */
export function splashPath(t, hero) {
  const { h, Q } = windowFrame(hero);
  const at = (d, y) => [Q[0] - h[0] * d, y, Q[2] - h[2] * d];
  const street = at(14, 1.6);
  const near = at(3, Q[1]);
  const through = at(-1.0, Q[1]);
  const look = [Q[0] + h[0] * 10, 1.1, Q[2] + h[2] * 10];
  let pos;
  let target = look;
  if (t < 0.4) pos = street;                                         // 1 Establish
  else if (t < 1.4) pos = mix(street, near, smooth((t - 0.4) / 1.0)); // 2 Approach
  else if (t < 2.0) pos = mix(near, through, easeIn((t - 1.4) / 0.6)); // 3 Through the glass
  else {                                                              // 4 Land, 5 Hold
    const k = easeOut((t - 2.0) / 1.2);
    pos = mix(through, hero.pos, k);
    target = mix(look, hero.target, k);
  }
  // Through the glass once on the line side of the wall plane (exterior is hidden from then on).
  const inside = (pos[0] - Q[0]) * h[0] + (pos[2] - Q[2]) * h[2] > 0;
  return { pos, target, inside };
}
