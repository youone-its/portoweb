// Project clips (DESIGN-v2 §5.4): muted loops that autoplay only when >= 50 % in view, and never with
// reduced motion, Save-Data or Pause line. Each has a 44 px Pause button (aria-pressed = paused).
// The visible FIG caption is the text alternative (the clips are silent).
import { $$, mqReduced } from './common.js';

const html = document.documentElement;
export const autoplayAllowed = () => !mqReduced.matches && !navigator.connection?.saveData && !html.hasAttribute('data-paused');

export function play(video) {
  if (!video) return;
  const p = video.play();
  p?.catch(() => {}); // autoplay can be refused; the poster stays
}

const figs = $$('[data-video]');
for (const fig of figs) {
  const video = fig.querySelector('video');
  const btn = fig.querySelector('[data-video-toggle]');
  let userPaused = !autoplayAllowed(); // reduced motion / Save-Data / Pause line: poster + Play
  let inView = false;
  const sync = () => btn.setAttribute('aria-pressed', String(video.paused));
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  btn.setAttribute('aria-pressed', 'true');
  btn.addEventListener('click', () => {
    if (video.paused) { userPaused = false; play(video); } else { userPaused = true; video.pause(); }
  });
  new IntersectionObserver(([e]) => {
    inView = e.intersectionRatio >= 0.5;
    if (inView && !userPaused && autoplayAllowed()) play(video); else if (!inView) video.pause();
  }, { threshold: [0, 0.5] }).observe(fig);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause(); else if (inView && !userPaused && autoplayAllowed()) play(video);
  });
}
