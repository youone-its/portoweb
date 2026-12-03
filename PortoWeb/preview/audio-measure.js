// Dev only: renders the bed and each SFX offline with the real graph (src/audio.js) for measurement.
import { createBed, createLimiter, makeSfx } from '../src/audio.js';

const RATE = 48000;
const b64 = (f32) => {
  const bytes = new Uint8Array(f32.buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

async function renderBed(seconds) {
  const c = new OfflineAudioContext(1, RATE * seconds, RATE);
  const lim = createLimiter(c);
  lim.connect(c.destination);
  const bed = createBed(c, lim);
  bed.master.gain.value = 1; // level after bedOn()'s fade-in
  const T0 = 1000; // any point on the shared wall clock
  for (let w = 0; w < seconds; w += 0.5) bed.schedule(T0 + w, (wall) => wall - T0);
  return b64((await c.startRendering()).getChannelData(0));
}

async function renderSfx(name) {
  const c = new OfflineAudioContext(1, RATE * 0.8, RATE);
  const lim = createLimiter(c);
  lim.connect(c.destination);
  const bus = c.createGain();
  bus.connect(lim);
  makeSfx(c, bus)[name]();
  return b64((await c.startRendering()).getChannelData(0));
}

window.measure = async (seconds = 20) => {
  const out = { rate: RATE, bed: await renderBed(seconds), sfx: {} };
  for (const n of ['thunk', 'click', 'gate', 'footfall', 'spark']) out.sfx[n] = await renderSfx(n);
  return out;
};
document.title = 'ready';
