import { $, $$, bus, prefs, mqReduced, sfx, soundEvent, getAudio, session } from './common.js';
import { linePosition, stationAt, doneStations, assembly, clamp01 } from '../line/timeline.js';
import { initPreview } from './preview.js';
import './fx.js';

const sections = $$('.station');
const panels = sections.map((s) => $('.panel', s));
const route = $('.route');
const routeLinks = $$('.route__link');
const routeNow = $('.route__now');
const ticks = $$('.route__ticks i');
const routeComplete = $('.route__complete');
const partRows = $$('.part');
const woRows = $$('.wo');
const logRows = $$('.log__row');
const mqDesktop = matchMedia('(min-width: 1024px)');
const mqTablet = matchMedia('(min-width: 600px)');
const mqFine = matchMedia('(pointer: fine)');

// Shared with the scene; the scene only reads it.
const state = {
  s: 0, pointer: null, wo: -1, logRobot: null,
  paused: prefs.paused, reduced: mqReduced.matches,
  frameX: 0.5, frameY: 0.5,
};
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
  const headerH = $('.site-header').offsetHeight;
  // Sticky panels taller than the viewport stick by their bottom edge instead (nothing is hidden).
  if (mqDesktop.matches) {
    const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-5')) * 16 || 24;
    for (const p of panels) p.style.setProperty('--stick', `${Math.min(headerH + gap, innerHeight - p.offsetHeight - gap)}px`);
  }
  // Where the robot should sit on screen.
  const railLeft = route.getBoundingClientRect().left;
  if (mqDesktop.matches) {
    const panelRight = panels[1].getBoundingClientRect().right;
    state.frameX = (panelRight + railLeft) / 2 / innerWidth;
    state.frameY = 0.55;
  } else {
    state.frameX = mqTablet.matches ? railLeft / 2 / innerWidth : 0.5;
    state.frameY = (headerH + innerHeight * 0.25) / innerHeight;
  }
  scene?.resize();
  onScroll();
}

// ---------- Scroll -> line position -> route card ----------
let uiQueued = false;
function onScroll() {
  state.s = linePosition(scrollY, anchor, geo, maxScroll);
  if (!uiQueued) { uiQueued = true; requestAnimationFrame(updateUI); }
  // Scrolling past dismisses the boot panel but leaves the sound choice alone (scroll isn't a user activation).
  if (bootOpen && scrollY > innerHeight * 0.25) enter();
}

let lastDone = [];
let routeKey = '';
let partsKey = '';
function updateUI() {
  uiQueued = false;
  const { s } = state;
  const { i } = stationAt(s);
  const done = doneStations(s);
  // The DOM is only touched when the route state actually changes.
  const key = `${i}|${done.join()}`;
  if (key !== routeKey) {
    routeKey = key;
    routeLinks.forEach((a, k) => {
      if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      a.classList.toggle('is-done', done[k]);
      $('.route__done', a).textContent = done[k] ? ' (done)' : '';
      if (done[k] && lastDone[k] === false) sfx('thunk');
    });
    ticks.forEach((t, k) => t.classList.toggle('on', done[k] || k === i));
    const complete = done.every(Boolean);
    routeComplete.hidden = !complete;
    const a = routeLinks[i];
    routeNow.textContent = complete ? 'Route complete · OP 50 / 50' : `${$('.route__code', a).textContent} / 50 · ${$('.route__name', a).textContent}`;
    lastDone = done;
  }

  // OP 20: mark parts as they are fitted (same schedule as the 3D).
  const asm = assembly(clamp01(s - 2), partRows.length, 0.1, 0.8);
  const fitted = asm.parts.map((pt) => (state.reduced ? s >= 2 : pt.t >= 1));
  const pk = `${fitted.join()}|${state.reduced ? -1 : asm.active}`;
  if (pk !== partsKey) {
    partsKey = pk;
    partRows.forEach((row, k) => {
      row.classList.toggle('is-fitted', fitted[k]);
      row.classList.toggle('is-active', k === asm.active && !state.reduced);
    });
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

// Phone strip: one 44 px button opens the station list.
const routeToggle = $('.route__toggle');
routeToggle.addEventListener('click', () => {
  const open = !route.classList.contains('is-open');
  route.classList.toggle('is-open', open);
  routeToggle.setAttribute('aria-expanded', String(open));
});
route.addEventListener('click', (e) => {
  if (e.target.closest('.route__link')) { route.classList.remove('is-open'); routeToggle.setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && route.classList.contains('is-open')) { route.classList.remove('is-open'); routeToggle.setAttribute('aria-expanded', 'false'); routeToggle.focus(); }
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
  // Desktop: the free canvas strip between the panel and the route card; elsewhere above/below the row.
  area: () => {
    if (!mqDesktop.matches) return null;
    const panel = panels[3].getBoundingClientRect();
    return { left: panel.right, right: route.getBoundingClientRect().left };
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
const live = $('[data-boot-live]');
const fallbackBox = $('[data-boot-fallback]');
const booted = session.get('booted') === '1';

function showLiteOffer() {
  const weak = (navigator.deviceMemory || 8) <= 2;
  $('[data-lite-offer]').hidden = !(weak || state.reduced);
}
showLiteOffer();

function setProgress(k) {
  const v = Math.round(clamp01(k) * 100);
  pct.textContent = String(v).padStart(3, '0');
  fill.style.transform = `scaleX(${v / 100})`;
  bar.setAttribute('aria-valuenow', String(v));
}
function addLog(label, status) {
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
document.addEventListener('click', (e) => { if (bootOpen && e.target.closest('a[href^="#"], .nav__link, .route__link')) enter(); });

function hasWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // free the probe context
    return !!gl;
  } catch { return false; }
}

async function startLine() {
  const saveData = navigator.connection?.saveData;
  if (!hasWebGL2() || saveData) { fallback(); return; }
  if (!booted) { boot.hidden = false; bootOpen = true; setProgress(0); }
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
    measure();
    setProgress(1);
    scene.powerOn();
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
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
if (document.readyState === 'complete') idle(startLine, { timeout: 1500 });
else addEventListener('load', () => idle(startLine, { timeout: 1500 }), { once: true });
