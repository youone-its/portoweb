// Rift page transition geometry (DESIGN-v2 §4), generated once at build time into CSS keyframes.
// Pure and deterministic (seeded): unit-tested in tests/rift.test.js.
//
// 3 jagged horizontal cracks (y = 22 / 50 / 78 %), each a 14-vertex polyline with 2 fork dips.
// Old page = 4 bands (one polygon; bands joined by zero-width bridges along x = 0). It cracks open
// to ~3 px (0-140 ms), then each band tears shut (140-460 ms, middle bands first, 30 ms stagger).
// New page = 3 strips around the cracks that grow ~2 px behind the old edges and meet by 520 ms.

export const CRACKS = [22, 50, 78];
export const VERTS = 14;
const GAP = 0.35;    // % of height: "3 px" opening at 860 px
const BEHIND = 0.25; // % of height: the new page trails the old edge by ~2 px (crack light seam)
const OLD_MS = 460;
const NEW_MS = 520;

// Deterministic PRNG (mulberry32) so the build output never changes between builds.
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The 3 crack polylines: [{x[], y[]}] in % (x 0..100, y in % of height). */
export function cracks(seed = 45) {
  const r = rng(seed);
  return CRACKS.map((cy) => {
    const xs = Array.from({ length: VERTS }, (_, i) => {
      if (i === 0) return 0;
      if (i === VERTS - 1) return 100;
      return Math.min(99, Math.max(1, (i / (VERTS - 1)) * 100 + (r() - 0.5) * 6)); // evenly spaced +/-3 %
    });
    const forks = [2 + Math.floor(r() * 4), 8 + Math.floor(r() * 4)]; // 2 fork dips
    const ys = xs.map((_, i) => cy + (r() - 0.5) * 1.6 + (forks.includes(i) ? 1.6 : 0));
    return { x: xs, y: ys };
  });
}

// cubic-bezier(x1,y1,x2,y2) evaluated by bisection (build time only).
function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0; let hi = 1;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < x) lo = m; else hi = m; }
    return f(y1, y2, (lo + hi) / 2);
  };
}
const snap = bezier(0.2, 0, 0, 1);  // --ease-snap
const tear = bezier(0.7, 0, 0.2, 1); // --ease-tear
const clamp = (v) => Math.min(1, Math.max(0, v));

/** Edges of the 4 old-page bands at time ms: [{top: y[], bottom: y[]}] (per crack vertex x). */
export function oldBands(ms, cs = cracks()) {
  const open = GAP * snap(ms / 140) / 2;
  const t = (delay) => tear(clamp((ms - 140 - delay) / (320 - delay)));
  const k = [t(30), t(0), t(0), t(30)]; // middle bands tear first
  const edges = [];
  for (let b = 0; b < 4; b++) {
    const above = b === 0 ? null : cs[b - 1];
    const below = b === 3 ? null : cs[b];
    const top0 = above ? above.y.map((y) => y + open) : Array(VERTS).fill(0);
    const bot0 = below ? below.y.map((y) => y - open) : Array(VERTS).fill(100);
    // Outer bands collapse onto the page edge, middle bands onto their own centre line.
    const anchor = b === 0 ? Array(VERTS).fill(0) : b === 3 ? Array(VERTS).fill(100) : top0.map((y, i) => (y + bot0[i]) / 2);
    edges.push({
      top: top0.map((y, i) => y + (anchor[i] - y) * k[b]),
      bottom: bot0.map((y, i) => y + (anchor[i] - y) * k[b]),
    });
  }
  return edges;
}

/** New page: 3 strips around the cracks, half-height growing ~2 px behind the old edges. */
export function newStrips(ms, cs = cracks()) {
  const bands = oldBands(Math.min(ms, OLD_MS), cs);
  const sealed = clamp((ms - OLD_MS) / (NEW_MS - OLD_MS)); // last 60 ms: close the final seam
  return cs.map((c, k) => {
    // Opening between band k (above) and band k+1 (below), minus the trailing seam.
    const up = c.y.map((y, i) => Math.max(0, y - bands[k].bottom[i] - BEHIND) + sealed * 60);
    const down = c.y.map((y, i) => Math.max(0, bands[k + 1].top[i] - y - BEHIND) + sealed * 60);
    return { top: c.y.map((y, i) => y - up[i]), bottom: c.y.map((y, i) => y + down[i]), x: c.x };
  });
}

const f = (v) => `${Math.round(v * 10) / 10}%`;
const OLD_STOPS = [0, 140, 220, 300, 380, 460];
const NEW_STOPS = [0, 140, 220, 300, 380, 460, 520];

/** The generated CSS (keyframes only; the rules using them live in main.css). */
export function riftCss(seed = 45) {
  const cs = cracks(seed);
  const xFor = (b) => cs[Math.min(b, 2)].x;
  const oldFrame = (ms) => {
    const bands = oldBands(ms, cs);
    // Each band's x positions: band b's top follows crack b-1, bottom follows crack b; use the
    // crack above (or below for band 0) so vertex counts match in every frame.
    const pts = [];
    bands.forEach((b, bi) => {
      const xt = bi === 0 ? xFor(0) : cs[bi - 1].x;
      const xb = bi === 3 ? cs[2].x : cs[bi].x;
      xt.forEach((x, i) => pts.push(`${f(x)} ${f(b.top[i])}`));
      for (let i = VERTS - 1; i >= 0; i--) pts.push(`${f(xb[i])} ${f(b.bottom[i])}`);
    });
    return `polygon(${pts.join(',')})`;
  };
  const newFrame = (ms) => {
    const strips = newStrips(ms, cs);
    const pts = [];
    strips.forEach((s) => {
      s.x.forEach((x, i) => pts.push(`${f(x)} ${f(s.top[i])}`));
      for (let i = VERTS - 1; i >= 0; i--) pts.push(`${f(s.x[i])} ${f(s.bottom[i])}`);
    });
    return `polygon(${pts.join(',')})`;
  };
  const kf = (name, stops, total, frame) => `@keyframes ${name} {\n${stops.map((ms) => `  ${Math.round((ms / total) * 1000) / 10}% { clip-path: ${frame(ms)}; }`).join('\n')}\n}`;
  const crackOutFrame = (ms) => newFrame(ms === 0 ? 155 : Math.min(NEW_MS, ms + 18));
  const crackInFrame = (ms) => oldFrame(ms === OLD_MS ? OLD_MS : Math.max(0, ms - 25));
  return `/* Generated by src/site/rift.js at build time (DESIGN-v2 §4). Do not edit. */\n`
    + `${kf('rift-old', OLD_STOPS, OLD_MS, oldFrame)}\n`
    + `${kf('rift-new', NEW_STOPS, NEW_MS, newFrame)}\n`
    + `${kf('rift-crack-out', NEW_STOPS, NEW_MS, crackOutFrame)}\n`
    + `${kf('rift-crack-in', OLD_STOPS, OLD_MS, crackInFrame)}\n`;
}

export const RIFT = { OLD_MS, NEW_MS, OLD_STOPS, NEW_STOPS };
