import test from 'node:test';
import assert from 'node:assert/strict';
import { splashDecision, splashPath, windowFrame } from '../src/splash-state.js';

const ok = { seen: false, hash: '', path: '/', reload: false, backForward: false, reduced: false, saveData: false, lite: false, paused: false, webgl2: true };

test('splash plays only on a clean first home visit (§3.1 / W1)', () => {
  assert.equal(splashDecision(ok), true);
  for (const [k, v] of Object.entries({ seen: true, hash: '#op-50', path: '/lite/', reload: true, backForward: true, reduced: true, saveData: true, lite: true, paused: true, webgl2: false })) {
    assert.equal(splashDecision({ ...ok, [k]: v }), false, `${k}=${v} must block the splash`);
  }
});

test('?splash=1 replays despite the session/reload rules, but never against reduced motion etc.', () => {
  for (const k of ['seen', 'reload', 'backForward']) assert.equal(splashDecision({ ...ok, [k]: true, force: true }), true, k);
  for (const k of ['reduced', 'saveData', 'lite', 'paused']) assert.equal(splashDecision({ ...ok, [k]: true, force: true }), false, k);
  assert.equal(splashDecision({ ...ok, webgl2: false, force: true }), false);
});

test('the inline head script embeds the tested function verbatim', async () => {
  const { inlineScript } = await import('../src/site/layout.js');
  assert.ok(inlineScript('home').includes(splashDecision.toString()));
  assert.ok(!inlineScript('other').includes('splashDecision'), 'only home decides');
});

test('camera: starts on the street, ends exactly on the hero pose, crosses the window pane', () => {
  const hero = { pos: [-3.6, 2.1, 4.6], target: [3.2, 0.35, 0] };
  const { Q, h } = windowFrame(hero);
  const start = splashPath(0, hero);
  assert.ok(Math.hypot(start.pos[0] - Q[0], start.pos[2] - Q[2]) > 13, 'street is ~14 m out');
  assert.equal(start.inside, false);
  for (const t of [3.2, 3.6]) {
    const end = splashPath(t, hero);
    end.pos.forEach((v, i) => assert.ok(Math.abs(v - hero.pos[i]) < 1e-9));
    end.target.forEach((v, i) => assert.ok(Math.abs(v - hero.target[i]) < 1e-9));
  }
  // Signed distance to the wall plane goes from street side (<0) to line side (>0) around 1.7 s.
  const side = (t) => { const p = splashPath(t, hero).pos; return (p[0] - Q[0]) * h[0] + (p[2] - Q[2]) * h[2]; };
  let cross = 0;
  for (let t = 1.4; t <= 2.0; t += 0.01) if (!cross && side(t) > 0) cross = t;
  assert.ok(cross > 1.6 && cross < 1.95, `crosses the glass at ${cross.toFixed(2)} s (spec: about 1.7)`);
  assert.equal(splashPath(cross + 0.02, hero).inside, true);
  assert.equal(splashPath(cross - 0.05, hero).inside, false);
});
