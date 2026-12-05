import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { html, esc } from '../src/site/html.js';
import { createHash } from 'node:crypto';
import { pages } from '../src/site/pages.js';
import { CSP } from '../src/site/layout.js';
import { projects, skills, person } from '../src/site/content.js';

const all = pages().map(([file, doc]) => [file, String(doc)]);
const prod = pages({ prod: true }).map(([file, doc]) => [file, String(doc)]);

test('templating escapes interpolated values', () => {
  assert.equal(String(html`<p>${'<img src=x onerror=alert(1)>'}</p>`), '<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  assert.equal(esc(`"'&`), '&quot;&#39;&amp;');
  assert.equal(String(html`<b>${html`<i>ok</i>`}</b>`), '<b><i>ok</i></b>');
});

test('BRIEF §9: right email, tagline, no phone number, no GPA, no old email', () => {
  assert.equal(person.email, 'yuanalbyan7@gmail.com');
  for (const [file, doc] of all) {
    assert.ok(!/yuanalbyan13/i.test(doc), `${file}: old email`);
    assert.ok(!/\bGPA\b|IPK|3\.53/i.test(doc), `${file}: GPA`);
    assert.ok(!/(\+62|\b08)\d[\d\s-]{7,}/.test(doc), `${file}: phone-like number`);
    assert.ok(!/tel:/i.test(doc), `${file}: tel link`);
  }
  assert.ok(all.find(([f]) => f === 'index.html')[1].includes('Learn it till I earn it.'));
});

test('six project pages; real media or an honest NO CAPTURE ON FILE figure, never placeholder art (v2 §5.4)', () => {
  const slugs = projects.map((p) => p.slug);
  assert.equal(new Set(slugs).size, 6);
  for (const s of slugs) assert.ok(all.some(([f]) => f === `projects/${s}/index.html`));
  const noMedia = projects.filter((p) => !p.image && !p.figures).map((p) => p.slug);
  assert.deepEqual(noMedia, ['balikpapan-ar-tour', 'its-robotic-platform', 'wonderful-photostudio'], 'BRIEF §12 W4');
  for (const [file, doc] of all) assert.ok(!doc.includes('wo-placeholder.svg'), `${file}: placeholder art`);
  for (const slug of noMedia) assert.ok(all.find(([f]) => f === `projects/${slug}/index.html`)[1].includes('No capture on file'));
});

test('every page: one h1, lang, skip link, external links rel=noopener, images sized', () => {
  for (const [file, doc] of all) {
    assert.equal((doc.match(/<h1\b/g) || []).length, 1, `${file}: h1 count`);
    assert.ok(doc.includes('<html lang="en"'), file);
    assert.ok(doc.includes('class="skip" href="#main"'), file);
    for (const a of doc.match(/<a [^>]*target="_blank"[^>]*>/g) || []) assert.ok(a.includes('rel="noopener"'), `${file}: ${a}`);
    for (const img of doc.match(/<img [^>]*>/g) || []) assert.ok(/width="\d+"/.test(img) && /height="\d+"/.test(img) && /alt="/.test(img), `${file}: ${img}`);
  }
});

test('skill parts exist as body nodes in the Phynix2 GLB', () => {
  const b = readFileSync(new URL('../public/models/phynix2.opt.glb', import.meta.url));
  const len = b.readUInt32LE(12);
  const names = new Set(JSON.parse(b.subarray(20, 20 + len).toString()).nodes.map((n) => n.name));
  for (const k of skills) assert.ok(names.has(k.part), k.part);
});

test('production pages: CSP meta first in <head>, and it allows exactly their inline script', () => {
  for (const [file, doc] of prod) {
    const headStart = doc.indexOf('<head>');
    const cspAt = doc.indexOf('http-equiv="Content-Security-Policy"');
    assert.ok(cspAt > headStart && cspAt < doc.indexOf('<script'), `${file}: CSP must precede scripts`);
    assert.ok(doc.includes('<meta name="referrer" content="strict-origin-when-cross-origin">'), file);
    const inline = [...doc.matchAll(/<script>([^<]*)<\/script>/g)].map((m) => m[1]);
    assert.equal(inline.length, 1, file);
    const hash = `'sha256-${createHash('sha256').update(inline[0]).digest('base64')}'`;
    assert.ok(CSP.includes(hash), `${file}: inline script hash not in CSP`);
  }
  for (const [file, doc] of all) assert.ok(!doc.includes('Content-Security-Policy'), `${file}: dev pages carry no CSP`);
});
