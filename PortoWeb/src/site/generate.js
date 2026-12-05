// Writes the static HTML entry points from src/site/*. Run by vite.config.js (build and dev).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function generate(root, { prod = false } = {}) {
  // Absolute URL (vite bundles the config, so relative imports would break), cache-busted for dev edits.
  const url = pathToFileURL(resolve(root, 'src/site/pages.js'));
  url.searchParams.set('t', String(Date.now()));
  const { pages } = await import(url.href);
  // Rift transition keyframes (DESIGN-v2 §4), generated once per build into the stylesheet.
  const rift = await import(pathToFileURL(resolve(root, 'src/site/rift.js')).href);
  writeFileSync(resolve(root, 'src/styles/rift.css'), rift.riftCss());
  const input = {};
  for (const [file, doc] of pages({ prod })) {
    const out = resolve(root, file);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, String(doc));
    input[file.replace(/\/?index\.html$|\.html$/, '') || 'main'] = out;
  }
  return input;
}
