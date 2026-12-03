// Pure preview logic (unit-tested).

/**
 * Touch: the first tap on a work order previews it, a second tap on the same one opens it.
 * `shown` is the slug currently previewed (or null).
 */
export const tapAction = (shown, slug) => (shown === slug ? 'open' : 'preview');

/**
 * Where to put the preview card so it never covers the row it describes (WCAG 2.4.11).
 * row/area: {left, top, right, bottom} in viewport px; card: {width, height}; vw/vh: viewport.
 * `area` is a region to the side that is free to use (e.g. the canvas right of the home panel) or null.
 * Tries: beside (in `area`), below, above. Returns {left, top, side}.
 */
export function placePreview(row, card, vw, vh, area = null, gap = 12, margin = 8) {
  const clampX = (x) => Math.min(Math.max(margin, x), vw - card.width - margin);
  const clampY = (y) => Math.min(Math.max(margin, y), vh - card.height - margin);
  if (area && area.right - area.left >= card.width + 2 * gap) {
    return { side: 'beside', left: area.left + gap, top: clampY(row.top) };
  }
  if (row.bottom + gap + card.height <= vh - margin) {
    return { side: 'below', left: clampX(row.left), top: row.bottom + gap };
  }
  if (row.top - gap - card.height >= margin) {
    return { side: 'above', left: clampX(row.left), top: row.top - gap - card.height };
  }
  // No room above or below: put it beside the row on whichever side is wider.
  const right = vw - row.right;
  const left = right >= row.left ? Math.min(row.right + gap, vw - card.width - margin) : Math.max(margin, row.left - gap - card.width);
  return { side: 'side', left, top: clampY(row.top) };
}

export const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
