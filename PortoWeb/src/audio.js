// Synthesised sound (DESIGN §10 + BRIEF §10 A1). Zero audio files. Nothing is created before a
// user gesture: the AudioContext comes from pages/common.js, made inside the activating event.
//
// Graph: [bed master] ─┐
//        [sfx bus]   ──┴─> limiter (DynamicsCompressor) ─> speakers
// Bed = ambience (hum harmonics, mid-band machinery, conveyor rhythm) + music (pad + plucks).
// Levels come from sound-state.js LEVELS and were checked by rendering offline (tools/measure_audio.py):
// the bed sits around -24 dBFS RMS with most energy above 150 Hz, so laptop speakers reproduce it.
import { STEP, STEPS_PER_CHORD, stepIndex, chordAt, pluckAt, dB, LEVELS } from './sound-state.js';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function noiseBuffer(c, seconds, brown = false) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return buf;
}

/** A final limiter so bed + SFX never clip. */
export function createLimiter(c) {
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -10;
  lim.knee.value = 6;
  lim.ratio.value = 8;
  lim.attack.value = 0.005;
  lim.release.value = 0.2;
  return lim;
}

/**
 * The bed, built on any BaseAudioContext (live or OfflineAudioContext) into `out`.
 * schedule(wallSeconds) places music + conveyor events for the next 1.5 s on the wall-clock grid.
 */
export function createBed(c, out) {
  const master = c.createGain();
  master.gain.value = 0;
  master.connect(out);
  const white = noiseBuffer(c, 7.3);
  const loop = (buffer) => { const n = c.createBufferSource(); n.buffer = buffer; n.loop = true; n.start(0, Math.random() * buffer.duration); return n; };
  const filter = (type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
  const lfo = (f, depth, param) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(gain(depth)).connect(param); o.start(); };

  // ---------- Ambience: energy in 120 Hz - 3 kHz (small speakers roll off below ~150 Hz) ----------
  const amb = gain(dB(LEVELS.ambience));
  amb.connect(master);
  // Mains hum as heard on a factory floor: 100 Hz sawtooth harmonics, band-limited to 120-500 Hz.
  const hum = c.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 100;
  hum.connect(filter('highpass', 120)).connect(filter('lowpass', 500)).connect(gain(0.16)).connect(amb);
  hum.start();
  // Machinery: mid-band noise that swells slowly (two unrelated LFOs, so it never loops audibly).
  const mach = gain(0.22);
  loop(white).connect(filter('bandpass', 700, 0.6)).connect(mach).connect(amb);
  lfo(0.071, 0.08, mach.gain);
  lfo(0.013, 0.06, mach.gain);
  const air = gain(0.05);
  loop(white).connect(filter('bandpass', 2400, 1.2)).connect(air).connect(amb);

  // ---------- Music: pad + plucks, mid register, filter sweeping ~900-2700 Hz ----------
  const mus = gain(dB(LEVELS.music));
  const lp = filter('lowpass', 1800, 0.5);
  lfo(0.021, 900, lp.frequency);
  mus.connect(lp).connect(master);
  const delay = c.createDelay(2); delay.delayTime.value = STEP * 1.5;
  const fb = gain(0.32);
  delay.connect(fb).connect(delay);
  delay.connect(gain(0.45)).connect(mus);

  function pad(chord, when, dur) {
    const notes = chord.slice(0, 5).map((m) => m + 12); // up an octave: roots 110-220 Hz, voices to ~1 kHz
    notes.forEach((m, k) => {
      for (const det of [-6, 6]) {
        const o = c.createOscillator();
        o.type = k === 0 ? 'sine' : 'triangle';
        o.frequency.value = hz(m);
        o.detune.value = det;
        const g = c.createGain();
        const peak = k === 0 ? 0.07 : 0.045;
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(peak, when + 2.5);    // 2.5 s in ...
        g.gain.setValueAtTime(peak, when + dur);
        g.gain.linearRampToValueAtTime(0, when + dur + 3);    // ... 3 s out: chords crossfade
        o.connect(g).connect(mus);
        o.start(when);
        o.stop(when + dur + 3.1);
      }
    });
  }

  function pluck(midi, when) {
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = hz(midi);
    const g = c.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.16, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 1.4);
    o.connect(g);
    g.connect(mus);
    g.connect(delay);
    o.start(when);
    o.stop(when + 1.5);
  }

  // Conveyor: a soft clack every 2 steps (1.5 s), a lower roller thud every 8; mid-band, quiet.
  function conveyor(st, when) {
    if (st % 2) return;
    const n = c.createBufferSource(); n.buffer = white;
    const g = c.createGain();
    const peak = st % 8 === 0 ? 0.34 : 0.2;
    g.gain.setValueAtTime(peak, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
    n.connect(filter('bandpass', st % 8 === 0 ? 420 : 1300, 3)).connect(g).connect(amb);
    n.start(when, Math.random() * 5, 0.08);
  }

  let lastStep = -1;
  return {
    master,
    /** Place events up to 1.5 s ahead. wall: seconds on the shared clock; ctxAt(wall) -> context time. */
    schedule(wall, ctxAt) {
      const from = Math.max(lastStep + 1, stepIndex(wall));
      const to = stepIndex(wall + 1.5);
      for (let st = from; st <= to; st++) {
        const when = Math.max(c.currentTime, ctxAt(st * STEP));
        if (st % STEPS_PER_CHORD === 0 || lastStep < 0) {
          // A chord starts here (or we joined mid-chord: play the rest of it).
          pad(chordAt(st), when, (STEPS_PER_CHORD - (st % STEPS_PER_CHORD)) * STEP);
        }
        const n = pluckAt(st);
        if (n != null) pluck(n + 12, when);
        conveyor(st, when);
        lastStep = st;
      }
    },
    rejoin() { lastStep = -1; },
  };
}

// ---------- Live context ----------
let ctx = null;
let limiter = null;
let sfxBus = null;
let sfx = null;
let bed = null;
let clankTimer = 0;
let schedTimer = 0;
let level = 1;
const recent = [];

const ramp = (param, to, seconds) => {
  const t = ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setValueAtTime(param.value, t);
  param.linearRampToValueAtTime(to, t + seconds);
};

/** Pass the AudioContext created inside a user gesture. */
export function start(context) {
  if (!ctx) {
    ctx = context;
    limiter = createLimiter(ctx);
    limiter.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.connect(limiter);
    sfx = makeSfx(ctx, sfxBus);
  }
  return ctx.resume();
}

export const ready = () => !!ctx && ctx.state === 'running';
export function suspend() { ctx?.suspend(); }
export function resume() { ctx?.resume(); }
/** For diagnostics: current bed master gain (null before the bed exists). */
export const bedGain = () => (bed ? bed.master.gain.value : null);

function scheduleNow() {
  const now = Date.now() / 1000;
  bed.schedule(now, (wall) => ctx.currentTime + (wall - now));
}

function scheduleClank() {
  clearTimeout(clankTimer);
  clankTimer = setTimeout(() => {
    if (ready()) sfx.burst({ freq: 900 + Math.random() * 600, q: 8, dur: 0.35, gain: dB(-30), out: bed.master });
    scheduleClank();
  }, 8000 + Math.random() * 7000);
}

/** Start (or fade back in) the bed: ambience + music. */
export function bedOn(fade = 1.2) {
  if (!ctx) return;
  bed ??= createBed(ctx, limiter);
  if (!schedTimer) { scheduleNow(); schedTimer = setInterval(scheduleNow, 500); }
  scheduleClank();
  ramp(bed.master.gain, level, fade);
}

/** Fade the bed out (sound off, Enter quietly, leaving the page). */
export function bedOff(fade = 0.4) {
  if (!ctx || !bed) return;
  ramp(bed.master.gain, 0, fade);
  clearTimeout(clankTimer);
  clearInterval(schedTimer);
  schedTimer = 0;
  bed.rejoin(); // rejoin the wall-clock grid on the next bedOn()
}

/** Overall bed level 0..1 (e.g. 0.4 at the end of the line). */
export function bedLevel(k) {
  level = k;
  if (ctx && bed && schedTimer) ramp(bed.master.gain, k, 0.8);
}

// ---------- SFX (peaks 6-10 dB above the bed RMS; footfalls/sparks sit under it) ----------
/** SFX voices on any context (live, or offline for measurement). Each plays at c.currentTime. */
export function makeSfx(c, bus) {
  function burst({ freq, q, dur, gain, out = bus }) {
    const t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = noiseBuffer(c, dur);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp).connect(g).connect(out);
    n.start(t);
  }
  return {
    burst,
    /** Servo click: 40-80 ms click + short whine, +/-5 % pitch. */
    click(levelDb = LEVELS.click) {
      const t = c.currentTime;
      const k = 1 + (Math.random() - 0.5) * 0.1;
      const dur = 0.04 + Math.random() * 0.04;
      const o = c.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(700 * k, t);
      o.frequency.exponentialRampToValueAtTime(1100 * k, t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(dB(levelDb) * 0.6, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + dur + 0.01);
      burst({ freq: 3200 * k, q: 3, dur: 0.02, gain: dB(levelDb) });
    },
    /** PASS stamp: short thump (with a 2nd harmonic so small speakers hear it). */
    thunk() {
      const t = c.currentTime;
      for (const [f0, f1, v] of [[190, 90, 1], [380, 180, 0.5]]) {
        const o = c.createOscillator();
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f1, t + 0.12);
        const g = c.createGain();
        g.gain.setValueAtTime(dB(LEVELS.thunk) * v, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g).connect(bus);
        o.start(t); o.stop(t + 0.13);
      }
    },
    footfall() { burst({ freq: 2400 + Math.random() * 400, q: 6, dur: 0.03, gain: dB(LEVELS.footfall) }); },
    /** Lock-in (DESIGN-v2 §1.4): a clamp (sine 140 -> 70 Hz, 90 ms) then a two-blip confirm (523 / 784 Hz). */
    lockin() {
      const t = c.currentTime;
      const o = c.createOscillator();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
      const g = c.createGain();
      g.gain.setValueAtTime(dB(LEVELS.thunk - 2), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + 0.1);
      [[523.25, 0.12], [783.99, 0.2]].forEach(([f, at]) => {
        const b = c.createOscillator(); b.type = 'square'; b.frequency.value = f;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
        const bg = c.createGain();
        bg.gain.setValueAtTime(0, t + at);
        bg.gain.linearRampToValueAtTime(dB(LEVELS.click - 4), t + at + 0.005);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.05);
        b.connect(lp).connect(bg).connect(bus);
        b.start(t + at); b.stop(t + at + 0.06);
      });
    },
    /** Welding spark crackle (part seats). */
    spark() { burst({ freq: 5200 + Math.random() * 1500, q: 1.2, dur: 0.12, gain: dB(LEVELS.spark) }); },
    /** Dispatch gate: rising servo whine, 600 ms. */
    gate() {
      const t = c.currentTime;
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(180, t);
      o.frequency.linearRampToValueAtTime(520, t + 0.6);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(dB(LEVELS.gate), t + 0.05);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.6);
      o.connect(lp).connect(g).connect(bus);
      o.start(t); o.stop(t + 0.62);
    },
  };
}

// Fast scrubbing must not machine-gun: at most 8 clicks per second.
function allow() {
  const now = performance.now();
  while (recent.length && now - recent[0] > 1000) recent.shift();
  if (recent.length >= 8) return false;
  recent.push(now);
  return true;
}
export function click() { if (ready() && allow()) sfx.click(); }
export function thunk() { if (ready()) sfx.thunk(); }
export function footfall() { if (ready()) sfx.footfall(); }
export function spark() { if (ready()) sfx.spark(); }
export function gate() { if (ready()) sfx.gate(); }
export function lockin() { if (ready() && allow()) sfx.lockin(); }
