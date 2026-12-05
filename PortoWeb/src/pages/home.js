import { $, $$, bus, prefs, mqReduced, sfx, soundEvent, getAudio, session } from './common.js';
import { linePosition, stationAt, doneStations, assembly, clamp01 } from '../line/timeline.js';
import { sceneLinePos, lockState, unitsLocked, jointsFitted, feedEvents, FEED_TEXT, SPOKEN } from '../line/shift.js';
import { initPreview } from './preview.js';
import { SPLASH_MS, SPLASH_READY_MAX_MS, SPLASH_REPLAY_READY_MS } from '../splash-state.js';
import './fx.js';

const sections = $$('.station');
const panels = sections.map((s) => $('.panel', s));
const shift = $('.shift');
const segs = $$('.shift__seg');
const shiftNow = $('[data-shift-now]');
const shiftTicks = $$('.shift__ticks i');
const opsOut = $('[data-ops]');
const unitsOut = $('[data-units]');
const unitsShort = $('[data-shift-units]');
const shiftStation = $('[data-shift-station]');
const routeStamp = $('[data-route-stamp]');
const statusOut = $('[data-status]');
const feedBox = $('.feed');
const unitCards = new Map($$('.unit').map((u) => [u.dataset.unit, u]));
const rosterRows = new Map($$('[data-roster]').map((r) => [r.dataset.roster, r]));
const partRows = $$('.part');
const pipSets = $$('.ability').map((a) => $$('.ability__pips i', a));
const woRows = $$('.wo');
const logRows = $$('.log__row');
const N = sections.length; // 7 DOM stations (OP 45 inserted), the 3D line has 6
const mqDesktop = matchMedia('(min-width: 1024px)');
const mqTablet = matchMedia('(min-width: 600px)');
const mqFine = matchMedia('(pointer: fine)');

// Shared with the scene; the scene only reads it. state.s is the SCENE line position.
const state = {
  s: 0, pointer: null, wo: -1, logRobot: null,
  paused: prefs.paused, reduced: mqReduced.matches,
  frameX: 0.5, frameY: 0.5,
};
let domS = 0;
const heroHeading = $('#op-00-h');
let scene = null;
let bootOpen = false; // boot panel showing its Enter buttons
let entered = false;
let humState = '';

// ---------- Layout measurement ----------
let geo = [];
let anchor = 0;
let maxScroll = 0;
function measure() {
  geo = sections.map((el) => ({ top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight }));
  anchor = innerHeight * 0.5;
  maxScroll = document.documentElement.scrollHeight - innerHeight;
  const headerH = $('.site-header').offsetHeight + (mqTablet.matches ? shift.offsetHeight : 0);
  // Sticky panels taller than the viewport stick by their bottom edge instead (nothing is hidden).
  if (mqDesktop.matches) {
    const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-5')) * 16 || 24;
    for (const p of panels) p.style.setProperty('--stick', `${Math.min(headerH + gap, innerHeight - p.offsetHeight - gap)}px`);
  }
  // Where the robot should sit on screen: between the panel and the unit cards (desktop), or in the window.
  if (mqDesktop.matches) {
    const panelRight = panels[1].getBoundingClientRect().right;
    state.frameX = (panelRight + innerWidth * 0.78) / 2 / innerWidth;
    state.frameY = 0.5;
  } else {
    state.frameX = 0.5;
    state.frameY = (headerH + innerHeight * 0.22) / innerHeight;
  }
  scene?.resize();
  onScroll();
}

// ---------- Scroll -> line position -> shift bar ----------
let uiQueued = false;
function onScroll() {
  domS = linePosition(scrollY, anchor, geo, maxScroll);
  state.s = sceneLinePos(domS);
  if (!uiQueued) { uiQueued = true; requestAnimationFrame(updateUI); }
  // Scrolling past dismisses the boot panel but leaves the sound choice alone (scroll isn't a user activation).
  if (bootOpen && scrollY > innerHeight * 0.25) enter();
}

// ---------- Kill feed (§1.3): max 1 on screen; aria-hidden; one coalesced polite status ----------
const fired = new Set();
let feedTimer = 0;
let lastSpoken = 0;
let speakTimer = 0;
const spokenQueue = [];
function announce(text) {
  spokenQueue.push(text);
  if (speakTimer) return;
  const flush = () => {
    speakTimer = 0;
    if (!spokenQueue.length) return;
    statusOut.textContent = spokenQueue.splice(0).join('. ');
    lastSpoken = performance.now();
  };
  speakTimer = setTimeout(flush, Math.max(0, 2000 - (performance.now() - lastSpoken)));
}
function post(id) {
  announce(SPOKEN[id]);
  if (state.paused) return; // Pause line: feed suppressed
  const item = document.createElement('p');
  item.className = 'feed__item chamfer-m mono';
  const glyph = document.createElement('span');
  glyph.className = `feed__glyph feed__glyph--${id}`;
  item.append(glyph, document.createTextNode(FEED_TEXT[id]));
  feedBox.replaceChildren(item); // max 1 on screen
  clearTimeout(feedTimer);
  const hold = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--feed-hold')) || 3200;
  feedTimer = setTimeout(() => { item.classList.add('is-out'); setTimeout(() => item.remove(), 260); }, hold);
}
// Hidden while keyboard focus is inside a station panel (2.4.11).
// Keyboard focus only (:focus-visible): a mouse click that moves focus programmatically doesn't count.
document.addEventListener('focusin', (e) => feedBox.classList.toggle('is-hidden', !!e.target.closest?.('.panel') && e.target.matches(':focus-visible')));

let lastDone = [];
let routeKey = '';
let partsKey = '';
let prevScene = 0;
const chipsUntil = { at: 0, id: null };
function updateUI() {
  uiQueued = false;
  const s = state.s;
  const { i } = stationAt(domS, N);
  const done = doneStations(domS, N);
  const complete = done.every(Boolean);
  const locks = lockState(s, state.reduced);
  const nLocked = unitsLocked(s, state.reduced);
  // The DOM is only touched when the route state actually changes.
  const key = `${i}|${done.join()}|${nLocked}`;
  if (key !== routeKey) {
    routeKey = key;
    segs.forEach((a, k) => {
      if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      a.classList.toggle('is-done', done[k]);
      $('.shift__done', a).textContent = done[k] ? ' (done)' : '';
    });
    shiftTicks.forEach((t, k) => t.classList.toggle('on', done[k] || k === i));
    const ops = done.filter(Boolean).length;
    opsOut.textContent = String(ops).padStart(2, '0');
    unitsOut.textContent = String(nLocked).padStart(2, '0');
    unitsShort.textContent = String(nLocked);
    const a = segs[i];
    const name = $('.shift__name', a).textContent;
    shiftStation.textContent = ` · ${name}`;
    shiftNow.textContent = complete ? 'Route complete · OP 50 / 50' : `${name.split(' · ')[0]} / 50 · ${name.split(' · ')[1]}`;
    // The one animated, inked stamp of the visit (§0.3): ROUTE COMPLETE at OP 50.
    if (complete && routeStamp.hidden) { routeStamp.hidden = false; sfx('thunk'); }
    lastDone = done;
  }

  // Unit cards + roster: LOCKED IN as each unit's last part seats; live joint count while building.
  for (const [id, card] of unitCards) {
    card.classList.toggle('is-locked', locks[id]);
    $('[data-joints]', card).textContent = String(jointsFitted(id, s, state.reduced));
  }
  for (const [id, row] of rosterRows) $('[data-roster-state]', row).textContent = locks[id] ? 'Locked in' : 'Assembling';
  for (const id of feedEvents(prevScene, s, complete, fired, state.reduced)) {
    post(id);
    if (id !== 'route') {
      sfx('lockin');
      chipsUntil.at = performance.now() + 2500;
      chipsUntil.id = id;
      setTimeout(() => showCallouts(null), 2600); // also when the render loop is asleep
    }
  }
  prevScene = s;

  // OP 20: mark parts as they are fitted (same schedule as the 3D), and fill the ability charge pips.
  const asm = assembly(clamp01(s - 2), partRows.length, 0.1, 0.8);
  const fitted = asm.parts.map((pt) => (state.reduced ? s >= 2 : pt.t >= 1));
  const pk = `${fitted.join()}|${state.reduced ? -1 : asm.active}`;
  if (pk !== partsKey) {
    partsKey = pk;
    partRows.forEach((row, k) => {
      row.classList.toggle('is-fitted', fitted[k]);
      row.classList.toggle('is-active', k === asm.active && !state.reduced);
    });
    let k = 0;
    for (const pips of pipSets) for (const pip of pips) pip.classList.toggle('on', fitted[k++]);
  }

  // Touch: no hover, so the work order nearest the viewport centre drives the arm.
  if (!mqFine.matches && i === 3 && woRows.length && previewWo < 0) state.wo = nearestRow(woRows);
  // Phones: only the robot for the log row nearest the centre walks.
  state.logRobot = !mqTablet.matches && i === 4 ? nearestRow(logRows) : null;
  updateHum();
}

function nearestRow(rows) {
  const mid = innerHeight / 2;
  let best = 0;
  let bestD = Infinity;
  rows.forEach((r, k) => {
    const b = r.getBoundingClientRect();
    const d = Math.abs(b.top + b.height / 2 - mid);
    if (d < bestD) { bestD = d; best = k; }
  });
  return best;
}

// Phones: the shift bar is one 44 px button that opens the station list.
const shiftToggle = $('.shift__toggle');
const closeShift = () => { shift.classList.remove('is-open'); shiftToggle.setAttribute('aria-expanded', 'false'); };
shiftToggle.addEventListener('click', () => {
  const open = !shift.classList.contains('is-open');
  shift.classList.toggle('is-open', open);
  shiftToggle.setAttribute('aria-expanded', String(open));
});
shift.addEventListener('click', (e) => { if (e.target.closest('.shift__seg')) closeShift(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && shift.classList.contains('is-open')) { closeShift(); shiftToggle.focus(); }
});

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', measure);
new ResizeObserver(measure).observe($('#main'));
measure();

// ---------- Interaction feeding the scene ----------
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  state.pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 };
}, { passive: true });
document.addEventListener('pointerleave', () => { state.pointer = null; });
// Work-order preview (A2). The previewed order is also where FiammettaV2's arm points (P1).
let previewWo = -1;
initPreview({
  rows: woRows,
  // Desktop: the free canvas strip right of the panel; elsewhere above/below the row.
  area: () => {
    if (!mqDesktop.matches) return null;
    const panel = panels[3].getBoundingClientRect();
    return { left: panel.right, right: innerWidth - 16 };
  },
  onShow: (row) => {
    const k = woRows.indexOf(row);
    if (state.wo !== k) sfx('click');
    previewWo = k;
    state.wo = k;
  },
  onHide: () => { previewWo = -1; state.wo = -1; },
});

// Holographic measurement callouts: solid chips (AA text) tracking the robot on show.
const calloutBox = $('.callouts');
const [chipH, chipId] = $$('.callout', calloutBox);
let calloutKey = '';
function showCallouts(c) {
  const r = Math.round;
  const lockWindow = state.reduced || (performance.now() < chipsUntil.at && c && c.name.toLowerCase() === chipsUntil.id);
  if (!lockWindow) c = null;
  const key = c ? [c.name, c.height.toFixed(2), r(c.mid.x), r(c.mid.y), r(c.top.x), r(c.top.y)].join('|') : '';
  if (key === calloutKey) return;
  calloutKey = key;
  calloutBox.hidden = !c;
  if (!c) return;
  chipH.textContent = `H ${c.height.toFixed(2)} m · W ${c.width.toFixed(2)} m`;
  chipId.textContent = `${c.name} · ${c.dof} DOF`;
  chipH.style.transform = `translate(${r(c.mid.x + 10)}px, ${r(c.mid.y)}px) translateY(-50%)`;
  chipId.style.transform = `translate(${r(c.top.x)}px, ${r(c.top.y - 8)}px) translate(-50%, -100%)`;
}

bus.addEventListener('theme', () => scene?.setTheme());
// Navigating away (rift transition): a live WebGL context on the outgoing page makes Chromium drop the
// incoming page's view transition ("opt-in disabled"; reproduced on the production build, and fixed
// by this). So release the 3D first: dispose + context loss + canvas removed. pageswap covers
// navigations that don't start from a link click.
let leftLine = false;
const leave = () => { if (!scene) return; leftLine = true; scene.dispose(); scene = null; };
bus.addEventListener('leave', leave);
addEventListener('pageswap', leave);
// Back/forward cache restore after leaving: reload so the line restarts cleanly.
addEventListener('pageshow', (e) => { if (e.persisted && leftLine) location.reload(); });
bus.addEventListener('pause', (e) => { state.paused = e.detail; scene?.invalidate(); });
bus.addEventListener('sound', () => { humState = ''; updateHum(); });
mqReduced.addEventListener('change', () => { state.reduced = mqReduced.matches; showLiteOffer(); scene?.invalidate(); });

// The bed itself is site-wide (common.js); the line only dips it to 40 % at the end (DESIGN §10).
function updateHum() {
  const want = state.s > 5.6 ? 'low' : 'on';
  const a = getAudio(); // never loads or starts audio by itself
  if (!a || want === humState) return;
  humState = want;
  a.bedLevel(want === 'low' ? 0.4 : 1);
}

// ---------- Boot + sound gate ----------
const boot = $('[data-boot]');
const pct = $('[data-boot-pct]');
const fill = $('[data-boot-fill]');
const bar = $('.boot__bar');
const log = $('[data-boot-log]');
const actions = $('[data-boot-actions]');
const live = $('[data-status]');
const fallbackBox = $('[data-boot-fallback]');
const root = document.documentElement;
// The inline head script decided before first paint (DESIGN-v2 §3.2). On splash visits the splash
// makes the sound choice, so the in-hero Enter pair never appears.
const splashVisit = root.hasAttribute('data-splash');
const booted = session.get('booted') === '1' || splashVisit;
let lineReady = false;

function showLiteOffer() {
  const weak = (navigator.deviceMemory || 8) <= 2;
  $('[data-lite-offer]').hidden = !(weak || state.reduced);
}
showLiteOffer();

const splashPct = $('[data-splash-pct]');
const splashFill = $('[data-splash-fill]');
const splashLog = $('[data-splash-log]');
function setProgress(k) {
  const v = Math.round(clamp01(k) * 100);
  for (const el of [pct, splashPct]) el.textContent = String(v).padStart(3, '0');
  for (const el of [fill, splashFill]) el.style.transform = `scaleX(${v / 100})`;
  bar.setAttribute('aria-valuenow', String(v));
}
function addLog(label, status) {
  if (splashLog) splashLog.textContent = `${label}  ${status}`;
  const li = document.createElement('li');
  const a = document.createElement('span');
  const b = document.createElement('span');
  a.textContent = label;
  b.textContent = status;
  li.append(a, b);
  log.append(li);
  while (log.children.length > 4) log.firstChild.remove();
}

// Hiding a control that has focus would drop focus to <body> (WCAG 2.4.3): move it to the hero heading.
function keepFocus(container, hide) {
  const had = container.contains(document.activeElement);
  hide();
  if (had) heroHeading.focus();
}

let aborted = false;
function fallback() {
  aborted = true;
  scene?.dispose();
  scene = null;
  boot.hidden = false;
  keepFocus(boot, () => { for (const el of [$('.boot__readout'), bar, log, actions]) el.hidden = true; });
  fallbackBox.hidden = false;
  bootOpen = false;
}

/** Close the boot panel. mode: 'sound' | 'quiet' (explicit buttons) | undefined (scrolled/navigated past). */
function enter(mode) {
  if (entered) return;
  entered = true;
  bootOpen = false;
  session.set('booted', '1');
  keepFocus(boot, () => { boot.hidden = true; });
  if (mode === 'sound') soundEvent('enter-sound'); // inside the click: starts the bed
  else if (mode === 'quiet') soundEvent('enter-quiet'); // "Enter quietly" = sound off (persisted)
}
actions.addEventListener('click', (e) => {
  const b = e.target.closest('[data-enter]');
  if (b) enter(b.dataset.enter);
});
// Any nav click counts as "enter quietly".
document.addEventListener('click', (e) => { if (bootOpen && e.target.closest('a[href^="#"], .nav__link, .shift__seg')) enter(); });

function hasWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // free the probe context
    return !!gl;
  } catch { return false; }
}

// ---------- Splash lifecycle (DESIGN-v2 §3) ----------
let splashState = splashVisit ? 'plate' : 'off'; // plate -> flying -> done
let splashStart = performance.now();
// ?splash=1 replay: wait longer for the 3D, then play the whole fly-through from the takeover.
const replay = root.hasAttribute('data-splash-replay');
const readyMax = replay ? SPLASH_REPLAY_READY_MS : SPLASH_READY_MAX_MS;
function endSplash({ instant = false } = {}) {
  if (splashState === 'done' || splashState === 'off') return;
  const flying = splashState === 'flying';
  splashState = 'done';
  root.removeAttribute('data-splash');
  root.setAttribute('data-splash-ended', '');
  setTimeout(() => root.removeAttribute('data-splash-ended'), 250);
  if (!lineReady) { boot.hidden = false; for (const el of [actions]) el.hidden = true; } // counter continues in the hero
  if (!flying) return;
  // Shot 5: the canvas retracts onto its hero region (desktop: right of the panel; phone: the window).
  const panel = panels[0].getBoundingClientRect();
  root.style.setProperty('--splash-retract', mqDesktop.matches ? `inset(0 0 0 ${Math.round(panel.right)}px)`
    : `inset(0 0 ${Math.round(100 - (panel.top / innerHeight) * 100)}% 0)`);
  root.toggleAttribute('data-splash-instant', instant);
  root.setAttribute('data-splash-retract', '');
  scene?.endSplash();
  setTimeout(() => {
    for (const a of ['data-splash-3d', 'data-splash-retract', 'data-splash-instant']) root.removeAttribute(a);
    root.style.removeProperty('--splash-retract');
  }, instant ? 30 : 420);
}
if (splashVisit) {
  // Any key/click/wheel/touch (head script) or a Skip button removes data-splash: skip to the end state.
  new MutationObserver(() => { if (!root.hasAttribute('data-splash') && splashState !== 'done') endSplash({ instant: true }); })
    .observe(root, { attributes: true, attributeFilter: ['data-splash'] });
  $('.splash').addEventListener('click', (e) => {
    const b = e.target.closest('[data-splash-skip]');
    if (!b) return;
    soundEvent(b.dataset.splashSkip === 'quiet' ? 'enter-quiet' : 'enter-sound'); // inside the gesture
    endSplash({ instant: true });
  });
  // No 3D by the ready deadline: the plate simply fades (no fly-through).
  setTimeout(() => { if (splashState === 'plate') endSplash(); }, readyMax);
  if (!replay) setTimeout(() => endSplash(), SPLASH_MS);
}

async function startLine() {
  const saveData = navigator.connection?.saveData;
  if (!hasWebGL2() || saveData) { endSplash({ instant: true }); fallback(); return; }
  if (!booted) { boot.hidden = false; bootOpen = true; setProgress(0); }
  if (splashState === 'plate') state.splash = { t: () => (performance.now() - splashStart) / 1000 };
  const timeout = setTimeout(() => { fallback(); live.textContent = '3D line unavailable. The lite line is linked in the hero.'; }, 12000);
  try {
    const { createLine } = await import('../line/scene.js');
    if (aborted) return;
    const host = $('.line-canvas');
    // Effect tiers (BRIEF §10 A4): post-processing bloom only on desktop-class devices within a
    // pixel budget; phones also skip dust haze (effects.js) and callouts (CSS).
    const mobile = !mqTablet.matches || !mqFine.matches;
    const pixels = innerWidth * innerHeight * Math.min(devicePixelRatio, 2) ** 2;
    const tier = { mobile, wide: mqTablet.matches, bloom: !mobile && pixels <= 9e6 };
    const line = await createLine({
      host, state, tier,
      onProgress: (k) => { if (!aborted) setProgress(k); },
      onLog: (a, b) => { if (!aborted) addLog(a, b); },
      onEvent: (name) => sfx(name === 'seat' ? 'click' : name),
      onCallouts: showCallouts,
      onLost: () => { scene = null; fallback(); live.textContent = '3D line stopped. The lite line is linked in the hero.'; },
    });
    // Timed out while loading: the page already shows the fallback, so drop the late scene.
    if (aborted) { line.dispose(); return; }
    scene = line;
    clearTimeout(timeout);
    lineReady = true;
    measure();
    setProgress(1);
    if (splashState === 'plate' && performance.now() - splashStart <= readyMax) {
      splashState = 'flying';
      root.setAttribute('data-splash-3d', ''); // canvas rises above the page; the plate keeps its HUD
      if (replay) { splashStart = performance.now(); setTimeout(() => endSplash(), SPLASH_MS); }
    } else {
      if (state.splash) scene.endSplash();
      scene.powerOn();
    }
    live.textContent = '3D line ready';
    if (booted || !bootOpen) {
      enter(); // sound resumes on the first activation (common.js)
    } else {
      actions.hidden = false;
    }
  } catch (err) {
    clearTimeout(timeout);
    if (aborted) return;
    console.warn('3D line failed, falling back:', err);
    fallback();
  }
}

// LCP never waits on WebGL: start after load, when the main thread is idle.
// Splash visits start right away (the plate covers the wait; the h1 is already painted).
const idle = splashVisit ? (fn) => requestAnimationFrame(() => setTimeout(fn, 0)) : window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
if (splashVisit) idle(startLine);
else if (document.readyState === 'complete') idle(startLine, { timeout: 1500 });
else addEventListener('load', () => idle(startLine, { timeout: 1500 }), { once: true });
