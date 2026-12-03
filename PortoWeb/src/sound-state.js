// Pure sound logic (unit-tested): the visitor's preference, and the music timeline.

// ---------- Preference (BRIEF §10 A1) ----------
// `on`: the visitor wants sound (persisted; default on). `started`: a user activation has happened
// on this page, so the browser lets audio play.
export const initialSound = (stored) => ({ on: stored !== 'off', started: false });

export function soundReducer(s, event) {
  switch (event) {
    case 'toggle': return { on: !s.on, started: s.started || !s.on }; // switching on is itself a gesture
    case 'enter-sound': return { on: true, started: true };
    case 'enter-quiet': return { on: false, started: s.started };
    case 'activation': return { on: s.on, started: s.started || s.on };
    default: return s;
  }
}
export const shouldPlay = (s) => s.on && s.started;
export const storedValue = (s) => (s.on ? 'on' : 'off');

// ---------- Music bed ----------
// Positions come from the wall clock, so every page picks the music up where the last one left it.
export const STEP = 0.75; // s per arp step
export const STEPS_PER_CHORD = 12; // 9 s per chord
// A-minor colour, low and open: Am9, Fmaj9, Cmaj7(add9), Em7. MIDI numbers.
export const CHORDS = [
  [45, 52, 57, 60, 64, 71],
  [41, 48, 57, 60, 64, 67],
  [36, 43, 55, 59, 62, 64],
  [40, 47, 55, 59, 62, 67],
];
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76]; // A minor pentatonic + 9ths, upper register

export const stepIndex = (seconds) => Math.floor(seconds / STEP);
export const chordAt = (step) => CHORDS[Math.floor(step / STEPS_PER_CHORD) % CHORDS.length];

// Deterministic hash -> [0, 1): the same step gives the same note on every page.
const rand = (n) => {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

/** The pluck at this step (MIDI note), or null for a rest. Density drifts slowly (~3 min cycle). */
export function pluckAt(step) {
  const density = 0.22 + 0.18 * Math.sin((step * STEP * 2 * Math.PI) / 190);
  if (rand(step) > density) return null;
  const chord = chordAt(step);
  const pool = SCALE.filter((n) => chord.some((c) => (n - c) % 12 === 0)); // chord tones only
  return pool[Math.floor(rand(step + 7919) * pool.length)];
}

// ---------- Mix levels (B-001) ----------
// Bed (music + ambience) RMS target about -24 dBFS; SFX peaks sit 6-10 dB above it.
// Everything is in dBFS at the master; `gain()` converts. Measured with tools/measure_audio.py.
export const dB = (d) => 10 ** (d / 20);
export const toDb = (g) => 20 * Math.log10(Math.max(g, 1e-9));
// SFX values are voice gains, calibrated so the measured peaks land on the comment (the voices
// lose level to envelopes and band-pass filters, so gain != peak).
export const LEVELS = {
  music: -9,       // music bus gain (voices are summed under it)
  ambience: -15,   // ambience bus gain          -> bed ~ -24 dBFS RMS
  thunk: -10.5,    // PASS stamp                 -> peak ~ -16 dBFS
  click: -6,       // servo click (part seats)   -> peak ~ -17 dBFS
  gate: -18,       // dispatch gate              -> peak ~ -15.5 dBFS
  footfall: -5,    // under the bed on purpose   -> peak ~ -32 dBFS
  spark: -21,      // weld crackle, under the bed -> peak ~ -32 dBFS
};
