import test from 'node:test';
import assert from 'node:assert/strict';
import { needsRiftFallback, riftLinkTarget } from '../src/rift-fallback.js';

test('fallback only where cross-document View Transitions are missing (feature detection)', () => {
  assert.equal(needsRiftFallback({ CSSViewTransitionRule: function () {} }), false, 'Chromium/Safari: native path');
  assert.equal(needsRiftFallback({ startViewTransition: () => {} }), true, 'same-document VT alone (Firefox) is not enough');
  assert.equal(needsRiftFallback({}), true);
});

test('click filter: plain same-site page links only', () => {
  const loc = { origin: 'https://yba.test', pathname: '/' };
  const ev = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
  const a = (href, extra = {}) => { const u = new URL(href, 'https://yba.test/'); return { href: u.href, origin: u.origin, pathname: u.pathname, hash: u.hash, target: '', download: false, ...extra }; };
  assert.equal(riftLinkTarget(ev, a('/projects/'), loc), 'https://yba.test/projects/');
  assert.equal(riftLinkTarget(ev, a('/projects/storavest/'), { ...loc, pathname: '/projects/' }), 'https://yba.test/projects/storavest/');
  assert.equal(riftLinkTarget(ev, a('/#op-50'), loc), null, 'same-page hash');
  assert.equal(riftLinkTarget(ev, a('https://github.com/x'), loc), null, 'other origin');
  assert.equal(riftLinkTarget(ev, a('/cv/yuan-banny-albyan-cv.pdf', { download: true }), loc), null, 'download');
  assert.equal(riftLinkTarget(ev, a('/custom-export', { download: '', hasAttribute: (k) => k === 'download' }), loc), null, 'DOM download attribute with empty value');
  assert.equal(riftLinkTarget(ev, a('/media/floor-ara-full.avif'), loc), null, 'file, not a page');
  assert.equal(riftLinkTarget(ev, a('/lite/', { target: '_blank' }), loc), null, 'new tab');
  for (const k of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) assert.equal(riftLinkTarget({ ...ev, [k]: true }, a('/lite/'), loc), null, k);
  assert.equal(riftLinkTarget({ ...ev, button: 1 }, a('/lite/'), loc), null, 'middle click');
  assert.equal(riftLinkTarget({ ...ev, defaultPrevented: true }, a('/lite/'), loc), null, 'handled elsewhere (e.g. tap-to-preview)');
  assert.equal(riftLinkTarget(ev, null, loc), null);
});
