// Shared by every page: theme, sound and pause toggles, the menu sheet, the Lite preference.
import { initialSound, soundReducer, shouldPlay, storedValue } from '../sound-state.js';
import { needsRiftFallback, riftLinkTarget, RIFT_FALLBACK_MS } from '../rift-fallback.js';
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Storage can throw (site data blocked, private mode): every access goes through these.
const guarded = (area) => ({
  get(k) { try { return window[area].getItem(k); } catch { return null; } },
  set(k, v) { try { window[area].setItem(k, v); } catch { /* storage unavailable */ } },
});
export const store = guarded('localStorage');
export const session = guarded('sessionStorage');

const html = document.documentElement;
const mqDark = matchMedia('(prefers-color-scheme: dark)');
export const mqReduced = matchMedia('(prefers-reduced-motion: reduce)');
export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

export const isDark = () => (html.dataset.theme ? html.dataset.theme === 'dark' : mqDark.matches);

function sync(name, on) {
  for (const b of $$(`[data-toggle="${name}"]`)) {
    b.setAttribute('aria-pressed', String(on));
    const st = b.querySelector('.toggle__state');
    if (st) st.textContent = on ? ' on' : ' off';
  }
}

// ---------- Theme ----------
sync('theme', isDark());
mqDark.addEventListener('change', () => {
  if (html.dataset.theme) return;
  sync('theme', isDark());
  emit('theme');
});

// ---------- Sound and pause (state persists) ----------
// Sound is on by default (BRIEF §10 A1) and plays once the visitor has interacted with the page.

let sound = initialSound(store.get('sound'));
export const prefs = {
  get sound() { return sound.on; },
  paused: store.get('pause') === 'on',
};
sync('sound', sound.on);
sync('pause', prefs.paused);

// The AudioContext is created synchronously inside the activating event (iOS/Safari require it);
// the synth module itself is only fetched once sound is actually going to play.
let audioCtx = null;
let audio = null;
function unlockAudio() {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume();
  } catch { /* no Web Audio */ }
}
async function loadAudio() {
  unlockAudio();
  audio ??= await import('../audio.js');
  if (audioCtx) await audio.start(audioCtx);
  return audio;
}
/** The synth if it is loaded and running, else null (never loads it). */
export const getAudio = () => (audio?.ready() ? audio : null);
export const sfx = (name) => { if (sound.on) getAudio()?.[name](); };

/** Feed a sound event through the reducer, persist, and start/stop the bed. Call inside the gesture. */
export function soundEvent(event) {
  const before = shouldPlay(sound);
  sound = soundReducer(sound, event);
  store.set('sound', storedValue(sound));
  sync('sound', sound.on);
  if (shouldPlay(sound)) {
    unlockAudio(); // synchronously, still inside the gesture
    if (!before) loadAudio().then((a) => { if (shouldPlay(sound)) a.bedOn(session.get('heard') ? 0.8 : 1.2); session.set('heard', '1'); emit('sound', true); });
  } else if (before) {
    audio?.bedOff();
    emit('sound', false);
  }
}

// Browsers only allow audio after a user activation: click, key press or touchend.
// Scrolling (wheel/touchmove) is NOT a user activation, so it can't start sound.
const ACTIVATION = ['click', 'keydown', 'touchend'];
function onActivation(e) {
  // A click on the Sound toggle or the Enter buttons is handled by them (no blip before "off").
  if (e.target.closest?.('[data-toggle="sound"], [data-enter], [data-splash-skip]')) return;
  for (const t of ACTIVATION) removeEventListener(t, onActivation, true);
  soundEvent('activation');
}
for (const t of ACTIVATION) addEventListener(t, onActivation, true);

let riftBusy = false;
if (html.dataset.rift === 'in') {
  const doneIn = () => { if (html.dataset.rift === 'in') delete html.dataset.rift; };
  html.addEventListener('animationend', (e) => { if (e.target === html && e.animationName === 'rift-crack-in') doneIn(); }, { once: true });
  setTimeout(doneIn, RIFT_FALLBACK_MS + 120);
}
addEventListener('pageshow', () => {
  riftBusy = false;
  if (html.dataset.rift === 'out') delete html.dataset.rift;
});

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-toggle]');
  if (t) {
    const name = t.dataset.toggle;
    if (name === 'theme') {
      const next = isDark() ? 'light' : 'dark';
      html.dataset.theme = next;
      store.set('theme', next);
      sync('theme', next === 'dark');
      emit('theme');
    } else if (name === 'sound') {
      soundEvent('toggle');
    } else if (name === 'pause') {
      prefs.paused = !prefs.paused;
      store.set('pause', prefs.paused ? 'on' : 'off');
      html.toggleAttribute('data-paused', prefs.paused);
      sync('pause', prefs.paused);
      emit('pause', prefs.paused);
    }
    sfx('click');
    return;
  }
  const line = e.target.closest('[data-line]');
  if (line) store.set('line', line.dataset.line);
  // Leaving for another page on this site: fade the bed out (the next page fades it back in
  // at the same musical position; documents can't share one AudioContext, so no true crossfade).
  const a = e.target.closest('a[href]');
  const target = riftLinkTarget(e, a, location);
  if (a && !e.defaultPrevented && a.origin === location.origin && !a.hasAttribute('download') && a.target !== '_blank'
      && !(a.pathname === location.pathname && a.hash) && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    getAudio()?.bedOff(0.25);
    emit('leave'); // pages stop heavy work so the rift transition's snapshot isn't starved
  }
  if (target && needsRiftFallback(window) && !mqReduced.matches && !html.hasAttribute('data-paused')) {
    e.preventDefault();
    if (riftBusy) return;
    riftBusy = true;
    if (menu?.open) menu.close();
    session.set('rift', '1');
    html.dataset.rift = 'out';
    setTimeout(() => location.assign(target), RIFT_FALLBACK_MS);
  }
});

// Audio stops when the tab is hidden.
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) audio.suspend(); else if (shouldPlay(sound)) audio.resume();
});

// ---------- Menu sheet (modal <dialog>) ----------
const menu = $('#menu');
const menuBtn = $('.menu-btn');
if (menu && menuBtn) {
  menuBtn.addEventListener('click', () => {
    menu.showModal();
    menuBtn.setAttribute('aria-expanded', 'true');
    menu.querySelector('a, button:not([data-close])')?.focus();
  });
  menu.addEventListener('close', () => { menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); });
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target.closest('a[href]')) menu.close();
  });
}
