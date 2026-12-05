import { $, $$ } from './common.js';
import { initPreview } from './preview.js';
import { autoplayAllowed, play } from './video.js';
import './fx.js';

// Desktop (>= 1024 px) shows the fixed viewer region (DESIGN 7.4, not a popup); smaller screens
// use the floating preview card. Both get the same content and the same tap-to-open rule.
const slot = $('[data-viewer-card]');
const link = $('[data-viewer-link]');
const name = $('[data-viewer-name]');
const mqDesktop = matchMedia('(min-width: 1024px)');

initPreview({
  rows: $$('.ledger__row'),
  render: (slug, card) => {
    if (!mqDesktop.matches) return false; // viewer hidden below 1024 px: use the card
    const fresh = card.cloneNode(true);
    fresh.classList.add('fx-print'); // same scan-in as the floating card (CSS)
    slot.replaceChildren(fresh);
    if (autoplayAllowed()) play(fresh.querySelector('[data-preview-video]'));
    link.href = `/projects/${slug}/`;
    name.textContent = ` ${$('.wo-card__title', card).textContent}`;
    return true;
  },
});
