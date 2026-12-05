// Scans what actually ships: every text file in dist/ and the CV PDF (BRIEF §9: no phone, no GPA, no old email).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const TEXT = /\.(html|js|css|json|svg|txt|webmanifest|xml)$/;
const FORBIDDEN = [
  [/\+\s?62[\d\s-]{6,}/, 'phone (+62…)'],
  // Local form needs the leading 0: bare 8xxxxxxxx digit runs occur in minified vendor code (e.g. 0x33333333 = 858993459).
  // Bare digits are still checked in the CV text by tools/public_cv.py --check (below).
  [/(?<![\d.])08\d{2}[\s-]?\d{3,4}[\s-]?\d{3,5}(?![\d.])/, 'phone (08… local form)'],
  [/(?<![\d.])3\.53(?![\d])/, 'GPA 3.53'],
  [/\/4\.00\b/, 'GPA scale /4.00'],
  [/yuanalbyan13/i, 'old email'],
  [/tel:/i, 'tel: link'],
];

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

test('dist/ exists (npm test builds first)', () => assert.ok(existsSync(join(dist, 'index.html')), 'run npm run build first'));

test('no phone, GPA or old email in any shipped text file', () => {
  const files = walk(dist).filter((f) => TEXT.test(f) && !/draco_/.test(f)); // vendor decoder: minified binary-ish
  assert.ok(files.length > 20, `only ${files.length} files scanned`);
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const [re, what] of FORBIDDEN) {
      const m = text.match(re);
      assert.equal(m, null, `${f.slice(dist.length)}: ${what}`);
    }
  }
});

test('raw CAD models, the old decoder copy and the original portrait do not ship', () => {
  const all = walk(dist).map((f) => f.slice(dist.length));
  assert.deepEqual(all.filter((f) => /^\/models\/[^/]+\.glb$/.test(f) && !f.endsWith('.opt.glb')), []);
  assert.deepEqual(all.filter((f) => /^\/(draco|image)\//.test(f) || /me\.jpe?g$|operator\.jpg$|\/cv\.pdf$/.test(f)), []);
});

test('the shipped CV PDF passes the redaction check', () => {
  const pdfs = walk(join(dist, 'cv')).filter((f) => f.endsWith('.pdf'));
  assert.equal(pdfs.length, 1);
  const py = join(root, '.venv/bin/python');
  if (existsSync(py)) {
    const r = spawnSync(py, ['-I', join(root, 'tools/public_cv.py'), '--check', ...pdfs], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } else {
    const r = spawnSync('pdftotext', [pdfs[0], '-'], { encoding: 'utf8' });
    assert.equal(r.status, 0, 'neither the venv nor pdftotext is available to read the PDF');
    for (const [re, what] of FORBIDDEN) assert.equal(r.stdout.match(re), null, `CV: ${what}`);
  }
});

// ---------- v2 media (DESIGN-v2 §5, T-016) ----------
test('media: clips within caps and silent; no image metadata; no source originals ship', () => {
  const media = walk(join(dist, 'media'));
  const name = (f) => f.split('/').pop();
  assert.ok(media.length >= 20, `only ${media.length} media files`);
  for (const f of media.filter((x) => x.endsWith('.mp4'))) {
    const buf = readFileSync(f);
    const cap = name(f).includes('preview') ? 400_000 : 1_500_000;
    assert.ok(buf.length <= cap, `${name(f)}: ${buf.length} B > ${cap}`);
    assert.ok(!buf.includes(Buffer.from('soun')), `${name(f)}: has an audio track`);
  }
  for (const f of media.filter((x) => x.endsWith('-poster.avif'))) assert.ok(statSync(f).size <= 60_000, `${name(f)} > 60 KB`);
  const images = [...media, ...walk(join(dist, 'img'))].filter((f) => /\.(avif|webp|jpe?g|png)$/.test(f));
  for (const f of images) {
    const buf = readFileSync(f);
    assert.ok(!buf.includes(Buffer.from('Exif\0\0')), `${name(f)}: EXIF`);
    assert.ok(!buf.includes(Buffer.from('http://ns.adobe.com/xap/')), `${name(f)}: XMP`);
  }
  // pinix.mp4 / interaksiku.mp4 keep their source names after re-encoding; the size cap and the no-audio check
  // above prove they are not the originals (17 MB / 3.3 MB, with audio).
  const originals = /^(RL|brics|balikpapan|fia1|sign)\.mp4$|^(ara|gm|hiling|firstday|mentorarm|fia2|storavest|profile|me)\.jpe?g$|^(fia3|bisnis|rahmat|brics)\.png$/;
  const shipped = walk(dist).map(name);
  assert.deepEqual(shipped.filter((n) => originals.test(n)), [], 'source originals in dist/');
});
