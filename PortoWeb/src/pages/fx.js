// Page text effects (BRIEF §10 A4.4, quieted by DESIGN-v2 §0.3): a typing reveal on station h2 titles
// only, once, <= 300 ms. No decode on labels, body copy, buttons or numbers; PASS tags are static (the
// one animated stamp is ROUTE COMPLETE, home.js).
// Rules: nothing is hidden at first paint (only elements that scroll INTO view animate), the h1 and
// the CV/email links never animate, nothing changes size (typing = clip-path over the real text).
// Off under reduced motion and Pause line.
import { $$, mqReduced } from './common.js';

const html = document.documentElement;
const off = () => mqReduced.matches || html.hasAttribute('data-paused');

const targets = $$('.station__title, .lite-station__text h2');
let first = true;
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    io.unobserve(e.target);
    // Already on screen when the page loaded: leave it as painted.
    if (first || off()) continue;
    e.target.classList.add('fx-type');
  }
  first = false;
}, { rootMargin: '0px 0px -12% 0px' });
for (const el of targets) io.observe(el);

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
