import { $$ } from './common.js';
import './fx.js';

// Route card: mark the station currently in view.
const links = $$('.route__link');
const sections = $$('.lite-station');
const inView = new Set();
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) inView.add(e.target); else inView.delete(e.target);
  }
  const idx = Math.max(0, sections.findIndex((s) => inView.has(s)));
  links.forEach((a, k) => {
    if (k === idx) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => io.observe(s));
