// Page text effects (BRIEF §10 A4.4): decode/typing reveals and PASS stamps that thump in with ink.
// Rules: nothing is hidden at first paint (only elements that scroll INTO view animate), the h1 and
// the CV/email links never animate, nothing changes size (typing = clip-path over the real text;
// decode only scrambles monospace text, so widths stay identical: no layout shift).
// Off under reduced motion and Pause line.
import { $$, mqReduced } from './common.js';

const html = document.documentElement;
const off = () => mqReduced.matches || html.hasAttribute('data-paused');
const GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789/·';

/** Scramble then settle left to right; spaces stay spaces. Text is aria-hidden (decorative strips). */
function decode(el) {
  const spans = el.children.length ? [...el.children] : [el];
  for (const sp of spans) {
    const final = sp.textContent;
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 520);
      const fixed = Math.floor(k * final.length);
      sp.textContent = [...final].map((ch, i) => (i < fixed || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
      if (k < 1) requestAnimationFrame(step); else sp.textContent = final;
    };
    requestAnimationFrame(step);
  }
}

const targets = [
  ...$$('.titleblock').map((el) => [el, () => decode(el)]),
  ...$$('.station__title, .lite-station__text h2, .sheet__body h2').map((el) => [el, () => el.classList.add('fx-type')]),
  ...$$('.log__stamp .stamp').map((el) => [el, () => el.classList.add('fx-stamp')]),
];
const run = new Map(targets);
let first = true;
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    io.unobserve(e.target);
    // Already on screen when the page loaded: leave it as painted.
    if (first || off()) continue;
    run.get(e.target)();
  }
  first = false;
}, { rootMargin: '0px 0px -12% 0px' });
for (const [el] of targets) io.observe(el);

// Page transitions are CSS (@view-transition in main.css). A browser may skip one (e.g. no GPU
// compositing, hidden tab); its promises then reject. Handle them so nothing is logged as an error.
const quiet = (e) => {
  const vt = e.viewTransition;
  if (!vt) return;
  vt.ready.catch(() => {});
  vt.finished.catch(() => {});
  vt.updateCallbackDone?.catch(() => {});
};
addEventListener('pageswap', quiet);
addEventListener('pagereveal', quiet);
