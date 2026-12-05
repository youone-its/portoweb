// Rift fallback for browsers without CROSS-DOCUMENT View Transitions (e.g. Firefox 155). Pure helpers
// (unit-tested in tests/rift-fallback.test.js); the overlay itself is CSS (main.css, html::before/::after).
//
// Detection: `CSSViewTransitionRule` is the CSSOM interface of the `@view-transition` at-rule, so it
// exists exactly where cross-document transitions are supported (Chromium 126+, Safari 18.2+).
// `document.startViewTransition` is NOT a valid test: Firefox has same-document transitions but
// ignores `@view-transition`. No user-agent sniffing.
export const needsRiftFallback = (win) => !('CSSViewTransitionRule' in win);

/**
 * The href to animate to, or null to leave the click alone. Same filters as the audio fade: plain
 * left clicks on same-origin links only; not modified clicks, new tabs, downloads or same-page hashes.
 * ev: { button, metaKey, ctrlKey, shiftKey, altKey, defaultPrevented }
 * a:  { href, origin, pathname, hash, target, download } (download: has the attribute)
 * loc: { origin, pathname }
 */
export function riftLinkTarget(ev, a, loc) {
  if (!a || ev.defaultPrevented || ev.button !== 0) return null;
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return null;
  const isDownload = Boolean(a.hasAttribute?.('download') || a.download);
  if (a.origin !== loc.origin || isDownload || (a.target && a.target !== '_self')) return null;
  if (a.pathname === loc.pathname && a.hash) return null; // in-page anchor
  if (/\.(pdf|zip|avif|webp|jpe?g|png|mp4)$/i.test(a.pathname)) return null; // files, not pages
  return a.href;
}

export const RIFT_FALLBACK_MS = 392; // each half (collapse out, tear open in): ~728-784 ms total
