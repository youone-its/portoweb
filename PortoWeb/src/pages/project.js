import { $ } from './common.js';
import './fx.js';
import './video.js';

// Abinara-1 only: click-to-load 3D viewer (never part of LCP).
const box = $('[data-viewer3d]');
if (box) {
  const btn = $('[data-viewer3d-load]', box);
  const poster = $('.viewer3d__poster', box);
  const controls = $('[data-viewer3d-controls]', box);
  const showPoster = (label) => {
    poster.hidden = false;
    controls.hidden = true;
    btn.hidden = false;
    btn.disabled = false;
    btn.textContent = label;
  };
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = 'Loading…';
    try {
      const { mountViewer } = await import('../line/viewer.js');
      await mountViewer(box, { onLost: () => showPoster('3D stopped. Load it again') });
      btn.hidden = true;
      poster.hidden = true;
      controls.hidden = false;
      $('input', controls).focus();
    } catch (err) {
      console.warn('3D viewer failed:', err);
      showPoster('3D isn’t available on this device');
      btn.focus();
    }
  });
}
