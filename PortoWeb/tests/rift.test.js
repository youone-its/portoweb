import test from 'node:test';
import assert from 'node:assert/strict';
import { cracks, oldBands, newStrips, riftCss, VERTS, RIFT } from '../src/site/rift.js';

// Is point (x, y) (in %) inside a band whose edges are polylines over xs?
const at = (xs, ys, x) => { for (let i = 1; i < xs.length; i++) if (x <= xs[i]) { const k = (x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1); return ys[i - 1] + (ys[i] - ys[i - 1]) * k; } return ys.at(-1); };
const cs = cracks();
const coverOld = (ms) => {
  const b = oldBands(ms, cs);
  const xsTop = [Array.from({ length: VERTS }, (_, i) => cs[0].x[i]), cs[0].x, cs[1].x, cs[2].x];
  const xsBot = [cs[0].x, cs[1].x, cs[2].x, cs[2].x];
  return (x, y) => b.some((band, i) => y >= at(xsTop[i], band.top, x) && y <= at(xsBot[i], band.bottom, x));
};
const coverNew = (ms) => { const s = newStrips(ms, cs); return (x, y) => s.some((st) => y >= at(st.x, st.top, x) && y <= at(st.x, st.bottom, x)); };
const share = (inside) => { let n = 0; let t = 0; for (let x = 0.5; x < 100; x += 2) for (let y = 0.5; y < 100; y += 1) { t++; if (inside(x, y)) n++; } return n / t; };

test('rift geometry: 3 cracks of 14 vertices each, deterministic', () => {
  assert.equal(cs.length, 3);
  for (const c of cs) { assert.equal(c.x.length, VERTS); assert.equal(c.x[0], 0); assert.equal(c.x.at(-1), 100); }
  assert.equal(riftCss(), riftCss(), 'same CSS every build');
});

test('every keyframe has the same vertex count, so clip-path interpolates', () => {
  const css = riftCss();
  for (const name of ['rift-old', 'rift-new', 'rift-crack-out', 'rift-crack-in']) {
    const block = css.split(`@keyframes ${name}`)[1].split('\n}')[0];
    const counts = [...block.matchAll(/polygon\(([^)]*)\)/g)].map((m) => m[1].split(',').length);
    assert.ok(counts.length >= 6, name);
    assert.ok(counts.every((n) => n === counts[0]), `${name}: ${counts}`);
  }
});

test('old page covers everything at 0 ms and is gone by 460 ms; new page covers everything at 520 ms', () => {
  assert.ok(share(coverOld(0)) > 0.99, `old @0: ${share(coverOld(0))}`);
  assert.ok(share(coverOld(RIFT.OLD_MS)) < 0.02, `old @460: ${share(coverOld(RIFT.OLD_MS))}`);
  assert.ok(share(coverNew(0)) < 0.01, 'new page hidden at the start');
  assert.ok(share(coverNew(RIFT.NEW_MS)) > 0.99, `new @520: ${share(coverNew(RIFT.NEW_MS))}`);
});

test('mid-tear: cracks show light (neither page) and both pages are partly visible', () => {
  const o = coverOld(300); const n = coverNew(300);
  const light = share((x, y) => !o(x, y) && !n(x, y));
  assert.ok(light > 0.002 && light < 0.2, `crack light share ${light}`);
  assert.ok(share(o) > 0.1 && share(n) > 0.1);
});
