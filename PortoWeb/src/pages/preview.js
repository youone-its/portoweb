// Work-order preview (BRIEF §10 A2), shared by home OP 30 and /projects/.
// Mouse: hover. Keyboard: focus the link; Esc dismisses. Touch: first tap previews, second opens.
// The card is hoverable and stays until dismissed (WCAG 1.4.13) and never covers its row (2.4.11).
import { $, $$ } from './common.js';
import { tapAction, placePreview } from './preview-state.js';
import { autoplayAllowed, play } from './video.js';

/**
 * rows: elements with data-slug containing one link. area(): free side region or null.
 * render(slug, cardEl) may show it somewhere else (the /projects/ desktop viewer) and return true.
 */
export function initPreview({ rows, area = () => null, render = null, onShow = () => {}, onHide = () => {} }) {
  const tpl = $('#wo-previews');
  const card = $('#wo-preview');
  if (!tpl || !card || !rows.length) return;
  const cards = new Map($$('[data-slug]', tpl.content).map((el) => [el.dataset.slug, el]));
  let shown = null;
  let row = null;
  let link = null;
  let hideTimer = 0;
  let touch = false;
  let viaRender = false; // the page rendered it elsewhere (e.g. the /projects/ desktop viewer)
  let outTimer = 0;
  const OUT_MS = 120;

  // Animation (CSS, v1.2): data-anim = in (prints out from the row side; image scans in),
  // swap (another row while open: glide + crossfade, no flicker) or out (fast fade back).
  // Only transform/opacity/clip-path animate; the position is a transform too (no layout shift).
  function animate(kind) {
    card.dataset.anim = '';
    void card.offsetWidth; // restart the CSS animation
    card.dataset.anim = kind;
  }

  function place() {
    if (!row || card.hidden) return;
    const r = row.getBoundingClientRect();
    const pos = placePreview(r, { width: card.offsetWidth, height: card.offsetHeight }, innerWidth, innerHeight, area());
    card.dataset.side = pos.side;
    card.style.transform = `translate(${Math.round(pos.left)}px, ${Math.round(pos.top)}px)`;
  }

  function show(r, viaTouch = false) {
    clearTimeout(hideTimer);
    clearTimeout(outTimer);
    const open = !card.hidden && card.dataset.anim !== 'out';
    const slug = r.dataset.slug;
    if (shown === slug && (viaRender || !card.hidden)) return; // already showing
    hideLink();
    row = r;
    link = $('a', r);
    shown = slug;
    rows.forEach((x) => x.classList.toggle('is-previewed', x === r));
    onShow(r, slug);
    viaRender = render?.(slug, cards.get(slug)) === true;
    if (viaRender) { card.hidden = true; return; }
    const paper = document.createElement('div');
    paper.className = 'wo-preview__paper';
    paper.append(cards.get(slug).cloneNode(true));
    if (viaTouch) {
      const hint = document.createElement('p');
      hint.className = 'wo-card__hint mono';
      hint.textContent = 'Tap again to open';
      paper.append(hint);
    }
    card.replaceChildren(paper);
    // Glide between rows only when it is already open; a fresh card appears in place, then prints.
    card.classList.toggle('is-moving', open);
    card.hidden = false;
    link.setAttribute('aria-describedby', card.id); // immediately: never waits for the animation
    place();
    animate(open ? 'swap' : 'in');
    // WO-01 preview loop (§5.4): plays only when motion is allowed; otherwise its poster shows.
    if (autoplayAllowed()) play(card.querySelector('[data-preview-video]'));
  }

  function hideLink() { link?.removeAttribute('aria-describedby'); }
  function hide() {
    clearTimeout(hideTimer);
    if (!shown) return;
    hideLink();
    rows.forEach((x) => x.classList.remove('is-previewed'));
    if (!card.hidden) {
      animate('out');
      card.querySelector('video')?.pause();
      outTimer = setTimeout(() => { card.hidden = true; card.dataset.anim = ''; }, OUT_MS);
    }
    onHide(shown);
    shown = null;
    row = null;
    link = null;
  }
  const hideSoon = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 250); };

  for (const r of rows) {
    r.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; });
    r.addEventListener('mouseenter', () => { if (!touch) show(r); });
    r.addEventListener('mouseleave', () => { if (!touch && !viaRender) hideSoon(); });
    // A tap focuses the link before its click: let the click decide (preview vs open).
    r.addEventListener('focusin', () => { if (!touch) show(r); });
    r.addEventListener('focusout', (e) => { if (!r.contains(e.relatedTarget) && !viaRender) hideSoon(); });
    r.addEventListener('click', (e) => {
      if (!touch || !e.target.closest('a')) return;
      if (tapAction(shown, r.dataset.slug) === 'preview') {
        e.preventDefault(); // first tap: preview only
        show(r, true);
      }
    });
  }
  // The card itself is hoverable (moving onto it keeps it open).
  card.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  card.addEventListener('mouseleave', hideSoon);
  // Tapping elsewhere dismisses on touch.
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && shown && !row?.contains(e.target) && !card.contains(e.target)) hide();
  });
  document.addEventListener('keydown', (e) => {
    touch = false; // keyboard use: focus previews again
    if (e.key === 'Escape' && shown) { hide(); }
  });
  addEventListener('scroll', () => requestAnimationFrame(place), { passive: true });
  addEventListener('resize', place);
}
